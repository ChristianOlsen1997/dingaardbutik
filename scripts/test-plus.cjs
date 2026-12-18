/* eslint-disable @typescript-eslint/no-require-imports */
require("./lib/load-ts.cjs");
const assert=require("node:assert/strict");
const {amount,nextMonth,mobilePeriod}=require("../src/lib/portal/billing-core.ts");
let refunded=false;
let stripeStatus="open",paid=false,stopping=false;
const card={id:"test-card",environment:"test",provider:"card",remote:"cs_test"};
process.env.STRIPE_PLUS_PRICE_ID="price_test";
process.env.STRIPE_DK_VAT_RATE_ID="txr_test";
const rate={id:"txr_test",active:true,inclusive:true,percentage:25,country:"DK",tax_type:"vat",livemode:false};
const price={active:true,livemode:false,unit_amount:19900,currency:"dkk",tax_behavior:"inclusive",
  recurring:{interval:"month",interval_count:1,usage_type:"licensed"},
  product:{active:true,metadata:{plan:"dingaardbutik_plus"}}};
const stripeModule=require.resolve("stripe");
require(stripeModule);
const original=require.cache[stripeModule].exports;
require.cache[stripeModule].exports=class FakeStripe {
  taxRates={retrieve:async id=>{assert.equal(id,rate.id);return rate;}};
  prices={retrieve:async id=>{assert.equal(id,"price_test");return price;}};
  checkout={sessions:{
    create:async (params,opts)=>{
      assert.equal(params.mode,"subscription");
      assert.equal(params.branding_settings.display_name,"Din G\u00e5rdbutik");
      assert.deepEqual(params.line_items,[{quantity:1,price:"price_test"}]);
      assert.equal(params.automatic_tax,undefined);
      assert.deepEqual(params.subscription_data.default_tax_rates,["txr_test"]);
      assert.equal(opts.idempotencyKey,card.id);
      return {id:card.remote,url:"https://example.org/card"};
    },
    retrieve:async()=>({client_reference_id:card.id,livemode:false,status:stripeStatus,subscription:"sub_test"}),
  }};
  subscriptions={
    retrieve:async()=>({id:"sub_test",metadata:{billing_id:card.id},currency:"dkk",status:"active",cancel_at_period_end:stopping}),
    update:async(id,data)=>{assert.equal(id,"sub_test");stopping=data.cancel_at_period_end;return this.subscriptions.retrieve();}
  };
  invoicePayments={list:async()=>({data:[{payment:{payment_intent:{latest_charge:{paid:true,amount_captured:19900,currency:'dkk',refunded}}}}]})};
  invoices={list:async()=>({data:paid?[{id:'in_test',amount_paid:19900,lines:{data:[{pricing:{price_details:{price:'price_test'}},amount:19900,currency:"dkk",period:{end:Math.floor(Date.now()/1000)+86400}}]}}]:[]})};
};
async function cardTest(){
  for(const invalid of [{percentage:20},{country:"DE"},{inclusive:false},{active:false},{livemode:true},{tax_type:"sales_tax"}]){
    const valid={...rate};
    Object.assign(rate,invalid);
    await assert.rejects(begin(card,"https://example.org/profile"),/Invalid Danish VAT rate/);
    Object.assign(rate,valid);
  }
  for(const invalid of [{unit_amount:1},{currency:"eur"},{livemode:true},{product:{active:false}},{tax_behavior:"exclusive"},{recurring:{interval:"year"}}]){
    const originalPrice={...price};
    Object.assign(price,invalid);
    await assert.rejects(begin(card,"https://example.org/profile"),/Invalid Plus price/);
    Object.assign(price,originalPrice);
  }
  assert.equal((await begin(card,"https://example.org/profile")).remote,card.remote);
  assert.equal((await inspect(card)).state,"pending");
  stripeStatus="complete";
  assert.equal((await inspect(card)).state,"late");
  paid=true;
  assert.equal((await inspect(card)).state,"active");
  refunded=true;
  assert.equal((await inspect(card)).until,null);
  refunded=false;
  assert.equal((await inspect(card,true)).state,"stopping");
  assert.equal(stopping,true);
  require.cache[stripeModule].exports=original;
  console.log("PASS Stripe mock: subscription checkout, payment verification and cancellation");
}
const {begin,inspect}=require("../src/lib/portal/billing-providers.ts");
assert.equal(amount,19900);
assert.equal(nextMonth("2028-01-31",31),"2028-02-29");
assert.equal(nextMonth("2028-02-29",31),"2028-03-31");
const charge={id:"test",amount,currency:"DKK",status:"CHARGED",due:"2027-01-31",summary:{captured:amount,refunded:0}};
assert.equal(mobilePeriod([charge]).due,"2027-02-28");
for(const invalid of [{amount:1},{currency:"EUR"},{status:"RESERVED"},{summary:{captured:amount,refunded:amount}}]){
  assert.equal(mobilePeriod([{...charge,...invalid}]),null);
}
const row={id:"test",provider:"mobilepay",environment:"test",remote:"agr_test"};
process.env.PLUS_MODE="test";
let charges=[],calls=[];
global.fetch=async (url,options)=>{
  assert(url.startsWith("https://apitest.vipps.no/"));
  calls.push([options.method,url,options.body && JSON.parse(options.body)]);
  if(url.endsWith("/get"))return Response.json({access_token:"test",expires_in:3600});
  if(url.endsWith("/agreements"))return Response.json({agreementId:row.remote,vippsConfirmationUrl:"https://apitest.vipps.no/test"});
  if(options.method==="GET")return Response.json(url.endsWith("/charges")?charges:{status:"ACTIVE"});
  return new Response(null,{status:204});
};
(async()=>{
  await cardTest();
  await begin(row,"https://example.org/profile");
  assert.equal(calls[1][2].initialCharge.amount,19900);
  assert.equal((await inspect(row)).state,"late");
  const {mock}=require("node:test");
  mock.timers.enable({apis:["Date"],now:Date.parse("2030-01-15T12:00:00Z")});
  const due=new Date(Date.now()+3*86400000);
  const previous=new Date(Date.UTC(due.getUTCFullYear(),due.getUTCMonth()-1,Math.min(28,due.getUTCDate())));
  charges=[{...charge,due:previous.toISOString()}];
  const result=await inspect(row,false,true);
  mock.timers.reset();
  {
    assert.equal(result.state,"active");
    assert.equal(calls.at(-1)[2].amount,19900);
  }
  charges.push({...charge,status:"PENDING"});
  await inspect(row,true);
  assert.deepEqual(calls.slice(-2).map(c=>c[0]),["DELETE","PATCH"]);
  console.log("PASS Plus: amount, dates, unpaid/refunded, MobilePay checkout, cancellation");
})().catch(err=>{console.error(err);process.exitCode=1;});
