import Stripe from "stripe";

const checkout = new Set(["checkout.session.completed","checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed","checkout.session.expired"]);
const subscriptions = new Set(["customer.subscription.created","customer.subscription.updated",
  "customer.subscription.deleted","customer.subscription.paused","customer.subscription.resumed"]);
const invoices = new Set(["invoice.paid","invoice.payment_failed","invoice.payment_action_required"]);
const risk = new Set(["charge.refunded","charge.dispute.created","charge.dispute.closed","radar.early_fraud_warning.created"]);

export async function billingReference(api:Stripe,event:Stripe.Event){
  const obj=event.data.object;
  if(checkout.has(event.type)){
    const session=obj as Stripe.Checkout.Session;
    if(session.mode!=="subscription" || (event.type==="checkout.session.completed" && session.payment_status!=="paid")) return;
    return session.client_reference_id;
  }
  if(subscriptions.has(event.type)) return (obj as Stripe.Subscription).metadata.billing_id;
  if(invoices.has(event.type)) return (obj as Stripe.Invoice).parent?.subscription_details?.metadata?.billing_id;
  if(!risk.has(event.type)) return;
  const charge=event.type==="charge.refunded" ? obj as Stripe.Charge :
    await api.charges.retrieve(String((obj as Stripe.Dispute).charge));
  const pi=charge.payment_intent;
  if(!pi) return;
  const payments=await api.invoicePayments.list({payment:{type:"payment_intent",
    payment_intent:typeof pi==="string"?pi:pi.id},expand:["data.invoice"]});
  for(const entry of payments.data){
    const bill=entry.invoice;
    if(typeof bill==="string" || bill.deleted) continue;
    const id=bill.parent?.subscription_details?.metadata?.billing_id;
    if(id){
      console.warn("Plus payment needs review",event.id,event.type,id);
      return id;
    }
  }
}

export async function handleStripe(request:Request,refresh:(id:string)=>Promise<void>){
  const {STRIPE_SECRET_KEY:key,STRIPE_WEBHOOK_SECRET:secret,PLUS_MODE:mode}=process.env;
  if(!key || !secret || !["test","live"].includes(mode??"")) return new Response(null,{status:503});
  const api=new Stripe(key,{timeout:8000,maxNetworkRetries:1});
  let event:Stripe.Event;
  try{
    event=api.webhooks.constructEvent(await request.text(),request.headers.get("stripe-signature")??"",secret);
  }catch{
    return new Response(null,{status:400});
  }
  if(event.livemode!==(mode==="live") || event.account) return new Response(null,{status:400});
  try{
    const id=await billingReference(api,event);
    if(id && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) await refresh(id);
    return new Response(null,{status:204});
  }catch{
    console.error("Plus Stripe webhook failed",event.id);
    return new Response(null,{status:503});
  }
}
