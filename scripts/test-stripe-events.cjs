/* eslint-disable @typescript-eslint/no-require-imports */
require("./lib/load-ts.cjs");
const assert=require("node:assert/strict");
const Stripe=require("stripe");
const {handleStripe,billingReference}=require("../src/lib/portal/stripe-events.ts");
const secret="whsec_local_fixture";
Object.assign(process.env,{PLUS_MODE:"test",STRIPE_SECRET_KEY:"sk_test_fixture",STRIPE_WEBHOOK_SECRET:secret});
const api=new Stripe("sk_test_fixture");
const id="11111111-2222-4333-8444-555555555555";
const session={mode:"subscription",payment_status:"paid",client_reference_id:id};
const subscription={metadata:{billing_id:id}};
const invoice={parent:{subscription_details:subscription}};
async function test(){
  const calls=[];
  async function send(type,object,expected,extra={},tamper=false){
    const payload=JSON.stringify({id:"evt_fixture",type,livemode:false,data:{object},...extra});
    const signature=api.webhooks.generateTestHeaderString({payload,secret});
    const request=new Request("http://localhost/api/plus/stripe",{method:"POST",
      body:payload+(tamper?" ":""),headers:{"stripe-signature":signature}});
    const response=await handleStripe(request,async value=>calls.push(value));
    assert.equal(response.status,expected);
  }
  await send("checkout.session.completed",session,400,{},true);
  await send("checkout.session.completed",session,400,{livemode:true});
  await send("checkout.session.completed",{...session,payment_status:"unpaid"},204);
  await send("invoice.paid",{},204);
  assert.deepEqual(calls,[]);
  await send("checkout.session.completed",session,204);
  await send("checkout.session.async_payment_succeeded",session,204);
  await send("invoice.payment_failed",invoice,204);
  await send("invoice.paid",invoice,204);
  await send("customer.subscription.deleted",subscription,204);
  assert.deepEqual(calls,Array(5).fill(id));
  const fake={charges:{retrieve:async()=>({payment_intent:"pi_test"})},
    invoicePayments:{list:async()=>({data:[{invoice}]})}};
  assert.equal(await billingReference(fake,{id:"evt_fixture",type:"charge.dispute.created",data:{object:{charge:"ch_test"}}}),id);
  console.log("PASS Stripe signatures, environment, unpaid, renewal, dispute and cancellation");
}
test().catch(error=>{console.error(error);process.exitCode=1;});
