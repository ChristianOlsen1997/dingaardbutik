"use server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {requireUser} from "@/lib/portal/auth";
import type {FormResult} from "./actions";
export async function changeEmail(_state:FormResult,form:FormData):Promise<FormResult> {
  const {client,user}=await requireUser();
  const email=z.email().max(254).safeParse(String(form.get("email") || "").trim().toLowerCase());
  const password=String(form.get("currentPassword") || "");
  if(!email.success) return {error:"Skriv en gyldig e-mailadresse."};
  if(email.data===user.email?.toLowerCase()) return {error:"Du bruger allerede denne e-mailadresse."};
  if(!password || password.length>128 || !user.email) return {error:"Skriv dit nuværende kodeord for at ændre e-mail."};
  const {data,error:loginError}=await client.auth.signInWithPassword({email:user.email,password});
  if(loginError || data.user?.id!==user.id) return {error:loginError?.status===429 ? "For mange forsøg. Vent lidt og prøv igen." : "Kodeordet er ikke korrekt."};
  const origin=process.env.PORTAL_SITE_URL || "https://www.dingaardbutik.dk";
  const {error}=await client.auth.updateUser({email:email.data},{emailRedirectTo:origin+"/auth/callback"});
  if(error) return {error:error.status===429 ? "Vent lidt, før du prøver igen." : "E-mailen kunne ikke ændres. Kontrollér adressen og prøv igen."};
  revalidatePath("/min-gaard/oplysninger");
  return {success:"Tjek både din nuværende og nye indbakke, og følg bekræftelseslinkene. Din e-mail ændres først, når den er bekræftet."};
}
