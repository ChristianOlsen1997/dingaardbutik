/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const source = fs.readFileSync("src/lib/portal/approval-mail.ts", "utf8");
const env = { VERCEL_ENV: "production", SUPABASE_URL: "https://twwybampjkjbqvdmyhgf.supabase.co", RESEND_API_KEY: "fixture" };
const mail = {};
const calls = [];
const data = {contact_email:"owner@example.com",farms:{name:"Test <gård>"}};
const client = {from(table){this.table=table;return this}, select(){return this},eq(key,value){this[key]=value;return this},single(){return {data}}};
let status = 200;
const fakeFetch = async (url, opts) => {
  assert.equal(url,"https://api.resend.com/emails");
  calls.push(opts);
  return new Response(null,{status});
};
const options={compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}};
new Function("exports","require","process","fetch",ts.transpileModule(source,options).outputText)(
  mail, name=>name==="server-only"?{}:require(name), {env},fakeFetch
);
const send = (table="farm_claims")=>mail.notifyApproval(client,table,"fixture");
(async()=>{
  env.VERCEL_ENV="development";
  await send();
  env.VERCEL_ENV="production";
  env.PLUS_MODE="test";
  await send();
  delete env.PLUS_MODE;
  assert.equal(calls.length,0);
  for(const table of ["farm_submissions","farm_claims"]){
    assert.match(await send(table),/modtaget/);
    assert.equal(client.table,table);
    assert.equal(client.status,"approved");
    const payload=JSON.parse(calls.at(-1).body);
    assert.deepEqual(payload.to,[data.contact_email]);
    assert.match(payload.html,/Test &lt;gård&gt;/);
    assert.match(payload.text,/https:\/\/www.dingaardbutik.dk\/login/);
    assert.match(payload.subject,table==="farm_submissions"?/gårdbutik/:/adgang/);
  }
  status=503;
  assert.match(await send(),/ikke bekræftes/);
  assert.equal(calls.length,4);
  assert.equal(calls[2].headers["Idempotency-Key"],calls[3].headers["Idempotency-Key"]);
  const actions=fs.readFileSync("src/app/(portal)/actions.ts","utf8");
  const reviews=actions.slice(actions.indexOf("export async function reviewNewFarm"),actions.indexOf("export async function revokeAccess"));
  const handlers={};
  let error=null;
  client.single=()=>({data:{status:"pending"}});
  client.rpc=()=>({data:"farm",error});
  const sent=[];
  new Function("exports","requireAdmin","z","resolveProfileAddress","revalidatePath","refreshFarm","notifyApproval","errorText",ts.transpileModule(reviews,options).outputText)(
    handlers,async()=>({client}),require("zod").z,async()=>({}),()=>{},()=>{},async(_,table)=>sent.push(table),()=> "failed"
  );
  for(const [name,key,table] of [["reviewNewFarm","submission","farm_submissions"],["reviewClaim","claim","farm_claims"]]){
    const form=new FormData();
    form.set(key,crypto.randomUUID()); form.set("confirmed","on"); form.set("note","");
    form.set("decision","reject");
    await handlers[name]({},form);
    form.set("decision","approve");
    error={message:"failed"};
    await handlers[name]({},form);
    error=null;
    assert.equal(sent.length,0);
    await handlers[name]({},form);
    assert.deepEqual(sent.splice(0),[table]);
  }
  console.log("PASS approval emails and both review actions (mock only)");
})().catch(err=>{console.error(err);process.exitCode=1});
