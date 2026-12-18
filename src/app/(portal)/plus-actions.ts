"use server";
import {redirect} from "next/navigation";
import {requireFarm} from "@/lib/portal/auth";
import {checkout,reconcile,upgradePath} from "@/lib/portal/billing";
import {PLUS_PLAN} from "@/lib/portal/plans";

export async function changePlan(farm:string, form:FormData){
  const {client}=await requireFarm(farm);
  const target=upgradePath(farm);
  const choice=form.get("choice");
  let url:string|undefined;
  try {
    if(choice==="stop" && form.get("confirm")==="yes" && typeof form.get("id")==="string"){
      await reconcile(farm,"stop",String(form.get("id")));
    } else if(choice==="card" || choice==="mobilepay"){
      const limit=await client.rpc("farm_product_limit",{p_farm_id:farm});
      if(limit.error) throw Error("Missing quota");
      if(limit.data!==PLUS_PLAN.productLimit) url=await checkout(farm,choice);
    }
  } catch {
    redirect(target+"?payment=error");
  }
  redirect(url || target);
}
