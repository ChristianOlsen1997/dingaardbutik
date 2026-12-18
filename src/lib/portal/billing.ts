import "server-only";
import postgres from "postgres";
import { begin, inspect } from "./billing-providers";
import type { Provider, RecordRow } from "./billing-core";

const env=process.env;
let pool: ReturnType<typeof postgres> | undefined;
function db(){
  return pool ??= postgres(env.PLUS_DATABASE_URL!,{ssl:env.PLUS_DATABASE_CA ? {ca:Buffer.from(env.PLUS_DATABASE_CA,"base64").toString("utf8"),rejectUnauthorized:true} : "verify-full",prepare:false,max:3,idle_timeout:15,connect_timeout:6});
}
export function options(){
  const mode=env.PLUS_MODE;
  const enabled=!!(env.PLUS_DATABASE_URL && env.CRON_SECRET && env.PORTAL_SITE_URL &&
    (mode==="test" || (mode==="live" && env.VERCEL_ENV==="production" && env.PLUS_DATABASE_CA && env.SUPABASE_URL==="https://twwybampjkjbqvdmyhgf.supabase.co" && env.PORTAL_SITE_URL==="https://www.dingaardbutik.dk")));
  const card=enabled && !!env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_") && !!env.STRIPE_DK_VAT_RATE_ID?.startsWith("txr_") && !!env.STRIPE_PLUS_PRICE_ID?.startsWith("price_") &&
    ["sk","rk"].some(prefix=>env.STRIPE_SECRET_KEY?.startsWith(prefix+"_"+mode+"_"));
  const mobilepay=enabled && mode==="test" && !!(env.PORTAL_SITE_URL?.startsWith("https://") && env.VIPPS_MSN &&
    env.VIPPS_CLIENT_ID && env.VIPPS_CLIENT_SECRET && env.VIPPS_SUBSCRIPTION_KEY);
  return {card,mobilepay,test:mode==="test"};
}

export function upgradePath(farm:string){
  return "/min-gaard/"+encodeURIComponent(farm)+"/opgrader";
}
export async function current(farm:string){
  const sql=db();
  const [row]=await sql<RecordRow[]>`select * from billing.subscriptions where farm=${farm} and state <> 'ended'`;
  if(row && row.environment!==env.PLUS_MODE) throw Error("Billing environment mismatch");
  return row;
}

// Commit the idempotency key before contacting either provider.
export async function checkout(farm:string,provider:Provider){
  if(!options()[provider]) throw Error("Provider disabled");
  const sql=db();
  await sql`insert into billing.subscriptions(farm,provider,environment)
    values(${farm},${provider},${env.PLUS_MODE!}) on conflict do nothing`;
  const row=await current(farm);
  if(!row || row.provider!==provider || !["starting","pending"].includes(row.state)) return;
  if(row.checkout) return row.checkout;
  if(Date.now()-row.created_at.getTime()>3600000) throw Error("Manual reconciliation required");
  const result=await begin(row,env.PORTAL_SITE_URL+upgradePath(farm));
  const [saved]=await sql`update billing.subscriptions set remote=${result.remote},checkout=${result.checkout},state='pending'
    where id=${row.id} and state='starting' returning id`;
  if(saved) return result.checkout;
}

export async function reconcile(farm:string,action:"refresh"|"stop"|"schedule"="refresh",expected?:string){
  const sql=db();
  return sql.begin(async tx=>{
    const [row]=await tx<RecordRow[]>`select * from billing.subscriptions where farm=${farm} and state <> 'ended' for update`;
    if(!row || (action==="stop" && !expected) || (expected && row.id!==expected)) return;
    if(!options()[row.provider] || row.environment!==env.PLUS_MODE) throw Error("Provider unavailable");
    if(!row.remote) return row;
    const result=await inspect(row,action==="stop",action==="schedule");
    await tx`update billing.subscriptions set state=${result.state},paid_until=${result.until},checked_at=now(),
      checkout=case when ${result.state}='pending' then checkout else null end where id=${row.id}`;
    return result.state==="ended"?undefined:{...row,state:result.state,paid_until:result.until};
  });
}

// Re-read current Stripe state under the same lock as scheduled sync and user actions.
export async function refreshCard(id:string){
  const sql=db();
  const [row]=await sql<RecordRow[]>`select farm,remote from billing.subscriptions
    where id=${id} and provider='card' and environment=${env.PLUS_MODE!} and state <> 'ended'`;
  if(!row) return;
  if(!row.remote) throw Error("Checkout not committed yet");
  await reconcile(row.farm,"refresh",id);
}

export async function syncBatch(){
  const sql=db();
  const rows=await sql<RecordRow[]>`select farm,id from billing.subscriptions
    where environment=${env.PLUS_MODE!} and state not in ('ended','starting')
    and (checked_at is null or checked_at<now()-interval '10 minutes')
    order by checked_at nulls first limit 20`;
  let failed=0;
  for(let i=0;i<rows.length;i+=4){
    await Promise.all(rows.slice(i,i+4).map(async row=>{
      try{await reconcile(row.farm,"schedule",row.id);}
      catch{
        failed++;
        await sql`update billing.subscriptions set checked_at=now() where id=${row.id}`;
        console.error("Plus sync failed",row.id);
      }
    }));
  }
  return {checked:rows.length,failed};
}
