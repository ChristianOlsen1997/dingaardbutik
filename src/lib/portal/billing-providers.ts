import Stripe from "stripe";
import { z } from "zod";
import { PLUS_PLAN } from "./plans";
import { amount, day, mobilePeriod, stopped, type RecordRow, type Snapshot } from "./billing-core";

const env=process.env;
const stripe=()=>new Stripe(env.STRIPE_SECRET_KEY!,{timeout:8000,maxNetworkRetries:1});
const title=PLUS_PLAN.name;
let cached:{value:string;expires:number}|undefined;
async function mobile(path:string, method="GET", key?:string, body?:object) {
  const host=env.PLUS_MODE==="live"?"https://api.vipps.no":"https://apitest.vipps.no";
  const headers={
    "Content-Type":"application/json","Merchant-Serial-Number":env.VIPPS_MSN!,
    "Ocp-Apim-Subscription-Key":env.VIPPS_SUBSCRIPTION_KEY!,
    "Vipps-System-Name":"dingaardbutik","Vipps-System-Version":"1.0"
  };
  if (!cached || cached.expires<Date.now()) {
    const res=await fetch(host+"/accesstoken/get",{method:"POST",cache:"no-store",signal:AbortSignal.timeout(8000),
      headers:{...headers,client_id:env.VIPPS_CLIENT_ID!,client_secret:env.VIPPS_CLIENT_SECRET!}});
    if(!res.ok) throw Error("MobilePay auth "+res.status);
    const token=z.object({access_token:z.string(),expires_in:z.coerce.number()}).parse(await res.json());
    cached={value:token.access_token,expires:Date.now()+1000*(token.expires_in-120)};
  }
  const res=await fetch(host+"/recurring/v3/agreements"+path,{method,cache:"no-store",signal:AbortSignal.timeout(8000),
    headers:{...headers,Authorization:"Bearer "+cached.value,...(key?{"Idempotency-Key":key}:{})},
    body:body?JSON.stringify(body):undefined});
  if(res.status===401) cached=undefined;
  if(!res.ok) throw Error("MobilePay "+res.status);
  if(method==="DELETE" || method==="PATCH" || res.status===204) return null;
  return res.json();
}

export async function begin(row:RecordRow, url:string) {
  if(row.provider==="card"){
    const api=stripe();
    const id=env.STRIPE_PLUS_PRICE_ID;
    if(!id) throw Error("Missing Plus price");
    const price=await api.prices.retrieve(id,{expand:["product"]});
    const product=price.product;
    if(!price.active || price.livemode!==(row.environment==="live") ||
       price.unit_amount!==amount || price.currency!=="dkk" || price.tax_behavior!=="inclusive" ||
       price.recurring?.interval!=="month" || price.recurring.interval_count!==1 ||
       price.recurring.usage_type!=="licensed" || price.transform_quantity ||
       typeof product==="string" || product.deleted || !product.active ||
       product.metadata.plan!=="dingaardbutik_plus") throw Error("Invalid Plus price");
    const rateId=env.STRIPE_DK_VAT_RATE_ID;
    if(!rateId) throw Error("Missing Danish VAT rate");
    const rate=await api.taxRates.retrieve(rateId);
    if(!rate.active || rate.livemode!==price.livemode || !rate.inclusive ||
       rate.percentage!==25 || rate.country!=="DK" || (rate.tax_type && rate.tax_type!=="vat")){
      throw Error("Invalid Danish VAT rate");
    }
    const session=await api.checkout.sessions.create({
      integration_identifier:"plus-rnqvjkta",
      branding_settings:{display_name:"Din G\u00e5rdbutik"},
      mode:"subscription",allowed_payment_method_types:["card"],locale:"da",
      client_reference_id:row.id,subscription_data:{metadata:{billing_id:row.id},default_tax_rates:[rate.id]},
      line_items:[{quantity:1,price:id}],
      billing_address_collection:"required",
      success_url:url,cancel_url:url
    },{idempotencyKey:row.id});
    if(!session.url) throw Error("Missing checkout");
    return {remote:session.id,checkout:session.url};
  }
  const agreement=z.object({agreementId:z.string(),vippsConfirmationUrl:z.url()}).parse(
    await mobile("","POST",row.id,{
      merchantRedirectUrl:url,merchantAgreementUrl:url,productName:title,
      pricing:{amount,currency:"DKK"},interval:{unit:"MONTH",count:1},
      initialCharge:{amount,description:title,transactionType:"DIRECT_CAPTURE"}
    }));
  return {remote:agreement.agreementId,checkout:agreement.vippsConfirmationUrl};
}

async function cardStatus(row:RecordRow,cancel:boolean):Promise<Snapshot>{
  const api=stripe();
  const session=await api.checkout.sessions.retrieve(row.remote!);
  if(session.client_reference_id!==row.id || session.livemode!==(row.environment==="live")) throw Error("Checkout mismatch");
  if(session.status==="open" && cancel) {
    await api.checkout.sessions.expire(session.id);
    return stopped(null);
  }
  if(session.status==="expired") return stopped(null);
  if(session.status!=="complete" || typeof session.subscription!=="string") return {state:"pending",until:null};
  let sub=await api.subscriptions.retrieve(session.subscription);
  if(sub.metadata.billing_id!==row.id || sub.currency!=="dkk") throw Error("Subscription mismatch");
  if(cancel && !sub.cancel_at_period_end && !["canceled","incomplete_expired"].includes(sub.status)){
    sub=await api.subscriptions.update(sub.id,{cancel_at_period_end:true},{idempotencyKey:"stop-"+row.id});
  }
  const invoices=await api.invoices.list({subscription:sub.id,status:"paid",limit:1});
  const bill=invoices.data[0];
  const line=bill?.lines.data.find(l=>{
    const price=l.pricing?.price_details?.price;
    return l.amount===amount && l.currency==="dkk" &&
      (typeof price==="string"?price:price?.id)===env.STRIPE_PLUS_PRICE_ID;
  });
  let until:Date|null=null;
  if(line && bill?.amount_paid===amount){
    const payments=await api.invoicePayments.list({invoice:bill.id,status:"paid",
      expand:["data.payment.payment_intent.latest_charge"]});
    for(const entry of payments.data){
      const intent=entry.payment.payment_intent;
      const charge=typeof intent==="object" && intent?.latest_charge;
      if(charge && typeof charge!=="string" && charge.paid && charge.amount_captured===amount &&
         charge.currency==="dkk" && !charge.refunded){
        until=new Date(line.period.end*1000);
        break;
      }
    }
  }
  if(["canceled","incomplete_expired"].includes(sub.status) || sub.cancel_at_period_end) return stopped(until);
  return {state:until && until>new Date()?"active":"late",until};
}

const chargeList=z.array(z.object({id:z.string(),amount:z.number(),currency:z.string(),due:z.string(),status:z.string(),
  summary:z.object({captured:z.number(),refunded:z.number()}).optional()}));

async function mobileStatus(row:RecordRow,cancel:boolean,schedule:boolean):Promise<Snapshot>{
  const path="/"+encodeURIComponent(row.remote!);
  const {status}=z.object({status:z.enum(["ACTIVE","PENDING","STOPPED","EXPIRED"])}).parse(await mobile(path));
  if(status==="PENDING") return {state:"pending",until:null};
  if(status==="EXPIRED") return stopped(null);
  const charges=chargeList.parse(await mobile(path+"/charges"));
  const period=mobilePeriod(charges);
  const until=period?.until??null;
  if(status==="STOPPED") return stopped(until);
  const pending=charges.filter(c=>["PENDING","DUE"].includes(c.status));
  if(cancel){
    for(const c of pending) await mobile(path+"/charges/"+encodeURIComponent(c.id),"DELETE","cancel-"+c.id);
    await mobile(path,"PATCH","stop-"+row.id,{status:"STOPPED"});
    return stopped(until);
  }
  if(schedule && period && !pending.length){
    const due=period.due;
    const days=(Date.parse(due)-Date.parse(day(new Date())))/86400000;
    if(days>=1 && days<=5 && !charges.some(c=>day(new Date(c.due))===due)){
      await mobile(path+"/charges","POST",row.id+"-"+due,{
        amount,due,description:title,retryDays:3,transactionType:"DIRECT_CAPTURE",type:"RECURRING"
      });
    }
  }
  return {state:until && until>new Date()?"active":"late",until};
}

export function inspect(row:RecordRow,cancel=false,schedule=false){
  return row.provider==="card"?cardStatus(row,cancel):mobileStatus(row,cancel,schedule);
}
