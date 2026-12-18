"use server";
import { z } from "zod";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { requireFarm } from "@/lib/portal/auth";
import type { FormResult } from "./actions";
import { productCategories } from "../../../shared/products";
function refresh(farm: string) {
  revalidatePath("/min-gaard/"+farm+"/produkter");
  revalidatePath("/min-gaard");
  revalidatePath("/gaardbutik/"+farm);
  revalidatePath("/");
}
export async function saveProduct(_state: FormResult, form: FormData): Promise<FormResult> {
  const farm=String(form.get("farm"));
  const {client}=await requireFarm(farm);
  const parsed=z.object({
    id:z.uuid(),name:z.string().trim().min(2).max(120),
    price:z.string().regex(/^\d{1,7}([.,]\d{1,2})?$/),
    quantity:z.string().regex(/^\d{1,7}([.,]\d{1,3})?$/),
    unit:z.enum(["g","kg","ml","l","stk"]),
  }).safeParse(Object.fromEntries(form));
  if(!parsed.success) return {error:"Udfyld navn, pris og mængde. Brug fx 35,00 kr. og 500 g."};
  const d=parsed.data;
  const price=Math.round(Number(d.price.replace(",","."))*100),quantity=Number(d.quantity.replace(",","."));
  const isOnOffer=form.get("offer")==="on";
  const previousRaw=isOnOffer ? String(form.get("previous_price") || "").trim() : "";
  if(previousRaw && !/^\d{1,7}([.,]\d{1,2})?$/.test(previousRaw)) return {error:"Skriv en gyldig førpris, fx 35,00 kr., eller lad feltet stå tomt."};
  const previousPrice=previousRaw ? Math.round(Number(previousRaw.replace(",","."))*100) : null;
  if(previousPrice!==null && (previousPrice<=price || previousPrice>100000000)) return {error:"Førprisen skal være højere end tilbudsprisen og højst 1.000.000 kr."};
  const categories=form.getAll("category").map(String);
  if(price>100000000 || quantity<=0 || quantity>1000000) return {error:"Kontrollér pris og mængde."};
  if(categories.length<1 || categories.length>8 || new Set(categories).size!==categories.length || categories.some(id=>!productCategories.some(c=>c.id===id))) return {error:"Vælg 1–8 varekategorier."};
  const {data:existing,error:readError}=await client.from("farm_products").select("image_path,updated_at").eq("farm_id",farm).eq("id",d.id).maybeSingle();
  if(readError) return {error:"Produktet kunne ikke hentes."};
  const expected=String(form.get("updated") || "");
  if((existing && existing.updated_at!==expected) || (!existing && expected)) return {error:"Produktet er ændret. Genindlæs siden."};
  const file=form.get("photo");
  let newPath: string | undefined;
  const bucket=client.storage.from("farm-product-images");
  if(file instanceof File && file.size) {
    if(file.size>3*1024*1024) return {error:"Billedet er for stort. Vælg et mindre billede."};
    let bytes:Buffer;
    try {
      bytes=await sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40000000}).rotate().resize({width:1200,height:1200,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
    } catch { return {error:"Billedet kunne ikke læses. Brug JPG, PNG eller WebP."}; }
    if(bytes.length>2*1024*1024) return {error:"Billedet er for stort."};
    newPath=farm+"/"+d.id+"/"+crypto.randomUUID()+".webp";
    const {error}=await bucket.upload(newPath,bytes,{contentType:"image/webp",cacheControl:"31536000",upsert:false});
    if(error) return {error:"Billedet kunne ikke uploades. Kontrollér produktgrænsen og prøv igen."};
  }
  const path=newPath || existing?.image_path;
  if(!path) return {error:"Vælg et billede til produktet."};
  const {error}=await client.rpc("save_farm_product_with_offer",{
    p_farm_id:farm,p_id:d.id,p_name:d.name,p_price_ore:price,p_quantity:quantity,p_unit:d.unit,
    p_image_path:path,p_category_ids:categories,p_available:form.get("available")==="on",
    p_expected_updated_at:expected || null,p_is_on_offer:isOnOffer,p_previous_price_ore:previousPrice
  });
  if(error) {
    if(newPath) await bucket.remove([newPath]);
    return {error:error.message || "Produktet kunne ikke gemmes."};
  }
  if(newPath && existing?.image_path && existing.image_path!==newPath) await bucket.remove([existing.image_path]);
  refresh(farm);
  return {success:"Produktet er gemt."};
}
export async function removeProduct(_state: FormResult,form: FormData): Promise<FormResult> {
  const farm=String(form.get("farm"));
  const {client}=await requireFarm(farm);
  if(form.get("confirmed")!=="on") return {error:"Bekræft at produktet skal slettes."};
  const {data,error}=await client.rpc("remove_farm_product",{p_farm_id:farm,p_id:String(form.get("id")),p_expected_updated_at:String(form.get("updated"))});
  if(error) return {error:error.message};
  if(typeof data==="string" && data.startsWith(farm+"/")) await client.storage.from("farm-product-images").remove([data]);
  refresh(farm);
  return {success:"Produktet er slettet."};
}
