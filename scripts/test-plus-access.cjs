/* eslint-disable @typescript-eslint/no-require-imports */
require("./lib/load-ts.cjs");
const assert=require("node:assert/strict");

// Sanitized Stripe sandbox response. Substitute checkout IDs and dates for repeatable runs.
const sample={"amount_paid":19900,"amount":19900,"currency":"dkk","paid":true,"refunded":false,"amount_captured":19900,"cancel_at_period_end":true};
module.exports=async function testPlusAccess(db){
  const key=require.resolve("stripe");
  require(key);
  const original=require.cache[key].exports;
  const price=process.env.STRIPE_PLUS_PRICE_ID;
  process.env.STRIPE_PLUS_PRICE_ID="price_fixture";
  let paid=false,stopping=false,expired=false;
  await db.exec(`begin;
    insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published)
      values('stripe-test','farm','Test','Test','nordjylland','Testvej 1','9000','Aalborg',57,10,true);
    insert into auth.users(id,email,email_confirmed_at,encrypted_password)
      values('11111111-2222-4333-8444-555555555555','stripe@example.invalid',now(),'fixture');
    insert into public.farm_memberships(farm_id,user_id) values('stripe-test','11111111-2222-4333-8444-555555555555');
    set local request.jwt.claim.sub='11111111-2222-4333-8444-555555555555';
    set local role plus_worker;
    insert into billing.subscriptions(farm,provider,environment,state,remote) values('stripe-test','card','test','pending','cs_fixture');`);
  try{
    const [row]=(await db.query("select * from billing.subscriptions where farm='stripe-test'")).rows;
    require.cache[key].exports=class StripeFixture{
      checkout={sessions:{retrieve:async()=>({client_reference_id:row.id,livemode:false,status:"complete",subscription:"sub_fixture"})}};
      subscriptions={retrieve:async()=>({metadata:{billing_id:row.id},currency:"dkk",status:expired?"canceled":"active",cancel_at_period_end:stopping})};
      invoices={list:async()=>({data:paid?[{id:"in_fixture",amount_paid:sample.amount_paid,lines:{data:[{
        amount:sample.amount,currency:sample.currency,pricing:{price_details:{price:"price_fixture"}},
        period:{end:Math.floor(Date.now()/1000)+(expired?-3600:86400)}
      }]}}]:[]})};
      invoicePayments={list:async()=>({data:[{payment:{payment_intent:{latest_charge:sample}}}]})};
    };
    const {inspect}=require("../src/lib/portal/billing-providers.ts");
    async function check(state,products,images){
      const result=await inspect(row);
      assert.equal(result.state,state);
      await db.query("update billing.subscriptions set state=$1,paid_until=$2 where id=$3",[result.state,result.until,row.id]);
      await db.exec("set local role authenticated");
      const limits=await db.query("select public.farm_product_limit('stripe-test') products,public.farm_image_limit('stripe-test') images");
      assert.deepEqual(limits.rows[0],{products,images});
      await db.exec("set local role plus_worker");
    }
    await check("late",3,4);
    paid=true;
    await check("active",25,10);
    stopping=sample.cancel_at_period_end;
    await check("stopping",25,10);
    expired=true;
    await check("ended",3,4);
    console.log("PASS Stripe sandbox replay: owner limits 3/4 -> 25/10 -> 25/10 -> 3/4");
  }finally{
    await db.exec("rollback");
    require.cache[key].exports=original;
    delete require.cache[require.resolve("../src/lib/portal/billing-providers.ts")];
    if(price===undefined) delete process.env.STRIPE_PLUS_PRICE_ID;
    else process.env.STRIPE_PLUS_PRICE_ID=price;
  }
};
