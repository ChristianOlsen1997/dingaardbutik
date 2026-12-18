"use server";
import sharp from "sharp";
import {revalidatePath} from "next/cache";
import {requireFarm} from "@/lib/portal/auth";
import type {FormResult} from "./actions";
export async function uploadLogo(_state:FormResult,form:FormData):Promise<FormResult> {
  const farm=String(form.get("farm"));
  const {client}=await requireFarm(farm);
  const file=form.get("photo");
  const expected=String(form.get("expected") || "") || null;
  if(!(file instanceof File) || !file.size || file.size>3*1024*1024) return {error:"Vælg et logo som JPG, PNG eller WebP."};
  const {data:current,error:readError}=await client.from("farms").select("logo_path").eq("id",farm).single();
  if(readError) return {error:"Logoet kunne ikke hentes. Prøv igen."};
  if(current.logo_path!==expected) return {error:"Logoet er ændret. Genindlæs siden."};
  let bytes:Buffer;
  try {
    bytes=await sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40000000}).rotate().resize({width:512,height:512,fit:"inside",withoutEnlargement:true}).webp({quality:90}).toBuffer();
  } catch {return {error:"Logoet kunne ikke læses. Brug JPG, PNG eller WebP."};}
  if(bytes.length>512*1024) return {error:"Logoet er for stort. Vælg et enklere billede."};
  const path=farm+"/"+crypto.randomUUID()+".webp";
  const bucket=client.storage.from("farm-logos");
  const {error:uploadError}=await bucket.upload(path,bytes,{contentType:"image/webp",cacheControl:"31536000",upsert:false});
  if(uploadError) return {error:"Logoet kunne ikke uploades. Prøv igen."};
  const {data:oldPath,error}=await client.rpc("save_farm_logo",{p_farm_id:farm,p_path:path,p_expected_path:expected});
  if(error) {await bucket.remove([path]);return {error:error.message || "Logoet kunne ikke gemmes."};}
  if(typeof oldPath==="string" && oldPath!==path && oldPath.startsWith(farm+"/")) await bucket.remove([oldPath]);
  revalidatePath("/min-gaard");
  revalidatePath("/min-gaard/"+farm);
  revalidatePath("/gaardbutik/"+farm);
  revalidatePath("/");
  return {success:"Logoet er gemt og vises i hjemmesidens liste."};
}
