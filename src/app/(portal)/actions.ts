"use server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { parseSpecialties } from "../../../shared/assortment";
import { productCategories } from "../../../shared/products";
import { notifyApproval } from "@/lib/portal/approval-mail";
import { resolveProfileAddress, mapPosition, type ProfileLocation } from "@/lib/portal/address";
import {
  authConfigured,
  portalClient,
  requireUser,
  requireAdmin,
  requireFarm,
} from "@/lib/portal/auth";
export type FormResult = { error?: string; success?: string; notice?: string };
const errorText = (error: { message: string } | null) =>
  error?.message || "Noget gik galt. Prøv igen.";
const passwordSchema = z.string().min(10).max(128);
const portalOrigin = () => process.env.PORTAL_SITE_URL || "https://www.dingaardbutik.dk";
export async function passwordLogin(_state: FormResult, form: FormData): Promise<FormResult> {
  if (!authConfigured()) return {error: "Login er endnu ikke tilsluttet."};
  const email = z.email().safeParse(String(form.get("email") || "").trim());
  const password = String(form.get("password") || "");
  if (!email.success || !password || password.length > 128) return {error: "Udfyld e-mail og kodeord."};
  const client = await portalClient();
  const {error} = await client.auth.signInWithPassword({email: email.data, password});
  if (error) return {error: error.status === 429 ? "For mange forsøg. Vent lidt og prøv igen." : "Login lykkedes ikke. Kontrollér e-mail og kodeord, og at din e-mail er bekræftet."};
  const {data} = await client.rpc("is_portal_admin");
  redirect(data === true ? "/admin" : "/min-gaard");
}
export async function passwordSignup(_state: FormResult, form: FormData): Promise<FormResult> {
  if (!authConfigured()) return {error: "Login er endnu ikke tilsluttet."};
  const email = z.email().safeParse(String(form.get("email") || "").trim());
  const password = passwordSchema.safeParse(form.get("password"));
  if (!email.success || !password.success) return {error: "Skriv en gyldig e-mail og et kodeord på 10–128 tegn."};
  if (password.data !== form.get("confirmPassword")) return {error: "De to kodeord er ikke ens."};
  if (form.get("website")) return {success: "Tjek din indbakke."};
  const farmType = z.enum(["new", "existing"]).safeParse(form.get("farmType"));
  if (!farmType.success) return {error:"Vælg ny eller eksisterende gårdbutik."};
  const client = await portalClient();
  const preference: Record<string, string> = {requested_farm_type: farmType.data};
  if (farmType.data === "new") {
    const name = z.string().trim().min(2).max(160).safeParse(form.get("farmName"));
    if (!name.success) return {error:"Skriv gårdbutikkens navn (2–160 tegn)."};
    preference.requested_farm_name = name.data;
  } else {
    const requestedFarm = z.string().regex(/^[a-z0-9-]+$/).max(200).safeParse(form.get("farm"));
    if (!requestedFarm.success) return {error:"Vælg din gårdbutik, før du opretter kontoen."};
    const {data:farm,error:farmError} = await client.from("farms").select("id").eq("id",requestedFarm.data).eq("published",true).maybeSingle();
    if (farmError || !farm) return {error:"Gårdbutikken kunne ikke findes. Vælg den igen, og prøv på ny."};
    preference.requested_farm_id = farm.id;
  }
  // Untrusted metadata is only a form preference, never authorization or publication.
  const {data,error} = await client.auth.signUp({email:email.data,password:password.data,options:{emailRedirectTo:portalOrigin()+"/auth/callback",data:preference}});
  if (error) return {error: error.status === 429 ? "For mange forsøg. Vent lidt og prøv igen." : "Kontoen kunne ikke oprettes. Prøv senere, eller brug Glemt kodeord, hvis du allerede har en konto."};
  if (data.session) redirect("/min-gaard");
  return {success:"Tjek din indbakke, og bekræft din e-mail i samme browser. Derefter kan du udfylde og sende din ansøgning. Har du allerede en konto, kan du logge ind eller vælge Glemt kodeord."};
}
export async function requestPasswordReset(_state: FormResult, form: FormData): Promise<FormResult> {
  if (!authConfigured()) return {error:"Login er endnu ikke tilsluttet."};
  const email=z.email().safeParse(String(form.get("email") || "").trim());
  if(!email.success) return {error:"Skriv en gyldig e-mailadresse."};
  const client=recoveryClient();
  const {error}=await client.auth.resetPasswordForEmail(email.data,{redirectTo:portalOrigin()+"/auth/password"});
  if (error) {
    console.warn("Password reset request failed", {status:error.status, code:error.code});
    if (error.status === 429 || error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
      return {error:"Der er bestilt for mange mails på kort tid. Vent mindst ét minut fra sidste forsøg, og prøv igen."};
    }
    if (!error.status || error.status >= 500) {
      return {error:"Der er problemer med mailtjenesten. Prøv senere, eller skriv til info@dingaardbutik.dk."};
    }
    return {error:"Vi kunne ikke bestille et link. Prøv igen, eller skriv til info@dingaardbutik.dk."};
  }
  return {success:"Hvis adressen har en konto, modtager du en mail. Brug linket i den nyeste mail til at vælge et nyt kodeord."};
}
// Keep recovery separate from the current browser session, including on shared devices.
function recoveryClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function confirmRecovery(_state: FormResult, form: FormData): Promise<FormResult> {
  if (!authConfigured()) return {error:"Login er midlertidigt utilgængeligt."};
  const password=passwordSchema.safeParse(form.get("password"));
  if(!password.success) return {error:"Brug et kodeord på 10–128 tegn."};
  if(password.data!==form.get("confirmPassword")) return {error:"De to kodeord er ikke ens."};
  const client=recoveryClient();
  const hash=String(form.get("recovery") || "");
  const access_token=String(form.get("access_token") || "");
  const refresh_token=String(form.get("refresh_token") || "");
  const invalid={error:"Linket er udløbet eller allerede brugt. Få et nyt link, og åbn den nyeste mail."};
  if(!hash && (!access_token || !refresh_token)) return invalid;
  const auth = hash
    ? await client.auth.verifyOtp({type:"recovery", token_hash:hash})
    : await client.auth.setSession({access_token,refresh_token});
  if(auth.error || !auth.data.session) return invalid;
  const {error}=await client.auth.updateUser({password:password.data});
  if(error) return {error:error.code==="same_password" ? "Vælg et andet kodeord end dit nuværende." : "Kodeordet kunne ikke gemmes. Få et nyt link, og prøv igen."};
  await client.auth.signOut({scope:"local"});
  return {success:"Dit kodeord er gemt."};
}
export async function setPassword(_state: FormResult, form: FormData): Promise<FormResult> {
  const {client}=await requireUser();
  const password=passwordSchema.safeParse(form.get("password"));
  if(!password.success) return {error:"Brug et kodeord på 10–128 tegn."};
  if(password.data!==form.get("confirmPassword")) return {error:"De to kodeord er ikke ens."};
  const {error}=await client.auth.updateUser({password:password.data});
  if(error) return {error:"Kodeordet kunne ikke gemmes. Brug et nyt kodeord, eller bestil et nyt link via Glemt kodeord."};
  revalidatePath("/min-gaard/oplysninger");
  revalidatePath("/min-gaard");
  return {success:"Dit kodeord er gemt. Fremover logger du ind med e-mail og kodeord."};
}
export async function signOut() {
  const client = await portalClient();
  await client.auth.signOut();
  redirect("/login");
}
export async function requestClaim(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const { client } = await requireUser();
  const parsed = z
    .object({
      farm: z.string().regex(/^[a-z0-9-]+$/),
      name: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(6).max(40),
      evidence: z.string().trim().min(20).max(3000),
      confirm: z.literal("on"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      error:
        "Udfyld alle felter, beskriv din tilknytning (mindst 20 tegn), og bekræft at du repræsenterer gården.",
    };
  const d = parsed.data;
  const { error } = await client.rpc("request_farm_claim", {
    p_farm_id: d.farm,
    p_name: d.name,
    p_phone: d.phone,
    p_evidence: d.evidence,
  });
  if (error)
    return {
      error:
        error.code === "23505"
          ? "Du har allerede en ansøgning til denne gård."
          : errorText(error),
    };
  revalidatePath("/min-gaard");
  revalidatePath("/admin");
  return {
    success:
      "Ansøgningen er sendt. Du kan følge status her på siden. Vi gennemgår din tilknytning, før du får adgang.",
  };
}
const newFarmSchema = z.object({
  farmName: z.string().trim().min(2).max(160),
  address: z.string().trim().min(3).max(200), postal: z.string().regex(/^[0-9]{4}$/),
  city: z.string().trim().min(2).max(100), region: z.enum(["nordjylland", "midtjylland", "syddanmark", "sjaelland", "hovedstaden", "bornholm"]),
  intro: z.string().trim().min(20).max(600),
  farmWebsite: z.string().trim().max(500).refine(v => !v || (/^https?:\/\//.test(v) && z.url().safeParse(v).success)),
  name: z.string().trim().min(2).max(120), phone: z.string().trim().min(6).max(40),
  evidence: z.string().trim().min(20).max(3000), confirm: z.literal("on"),
});
export async function requestNewFarm(_state: FormResult, form: FormData): Promise<FormResult> {
  const {client} = await requireUser();
  const parsed = newFarmSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return {error:"Udfyld gårdbutikkens oplysninger og din tilknytning. Beskrivelse og tilknytning skal være mindst 20 tegn."};
  const d = parsed.data;
  const {error} = await client.rpc("request_new_farm", {
    p_details: {name:d.farmName,address:d.address,postal_code:d.postal,city:d.city,region_id:d.region,intro:d.intro,website_url:d.farmWebsite},
    p_name:d.name,p_phone:d.phone,p_evidence:d.evidence,
  });
  if (error) return {error:error.code === "23505" ? "Du har allerede en ansøgning om denne gårdbutik." : errorText(error)};
  revalidatePath("/min-gaard"); revalidatePath("/admin");
  return {success:"Din nye gårdbutik er sendt til godkendelse. Du kan følge status her. Når vi har godkendt den, kan du redigere profilen og tilføje billeder og produkter."};
}
export async function reviewNewFarm(_state: FormResult, form: FormData): Promise<FormResult> {
  const {client} = await requireAdmin();
  const parsed = z.object({submission:z.uuid(),decision:z.enum(["approve","reject"]),note:z.string().max(2000),confirmed:z.literal("on")}).safeParse(Object.fromEntries(form));
  if (!parsed.success) return {error:"Bekræft at du har kontrolleret ansøgningen."};
  const d = parsed.data;
  let location: ProfileLocation | null = null;
  if (d.decision === "approve") {
    const {data:request,error} = await client.from("farm_submissions").select("address,postal_code,city,region_id,status").eq("id",d.submission).single();
    if (error || !request || request.status !== "pending") return {error:"Ansøgningen findes ikke eller er allerede behandlet."};
    try { location = await resolveProfileAddress({address:request.address,postal:request.postal_code,city:request.city,region:request.region_id}); }
    catch (error) { return {error:error instanceof Error && !["TimeoutError","AbortError","TypeError"].includes(error.name) ? error.message : "Adressen kunne ikke bekræftes lige nu. Prøv igen senere."}; }
  }
  const {data:id,error} = await client.rpc("review_new_farm",{p_submission_id:d.submission,p_approve:d.decision === "approve",p_note:d.note,p_location:location});
  if (error) return {error:errorText(error)};
  revalidatePath("/admin"); revalidatePath("/min-gaard"); revalidatePath("/login");
  revalidatePath("/gaardbutikker/[region]","page"); revalidatePath("/sitemap.xml");
  if (id) refreshFarm(id);
  if (d.decision === "reject") return {success:"Ansøgningen er afvist. Beskeden vises i ansøgerens panel."};
  const mail = await notifyApproval(client, "farm_submissions", d.submission);
  return {success:"Gårdbutikken er oprettet.", notice:"Gårdbutikken er oprettet. " + mail};
}
export async function reviewClaim(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const { client } = await requireAdmin();
  const parsed = z
    .object({
      claim: z.uuid(),
      decision: z.enum(["approve", "reject"]),
      note: z.string().max(2000),
      confirmed: z.literal("on"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "Bekræft at du har kontrolleret ansøgningen." };
  const { error } = await client.rpc("review_farm_claim", {
    p_claim_id: parsed.data.claim,
    p_approve: parsed.data.decision === "approve",
    p_note: parsed.data.note,
  });
  if (error) return { error: errorText(error) };
  revalidatePath("/admin");
  if (parsed.data.decision === "reject") return { success: "Ansøgningen er afvist." };
  const mail = await notifyApproval(client, "farm_claims", parsed.data.claim);
  return { success: "Adgang godkendt.", notice: "Adgang godkendt. " + mail };
}
export async function revokeAccess(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const { client } = await requireAdmin();
  if (form.get("confirmed") !== "on")
    return { error: "Bekræft at ejerens adgang skal fjernes." };
  const { error } = await client.rpc("revoke_farm_access", {
    p_farm_id: String(form.get("farm")),
  });
  if (error) return { error: errorText(error) };
  revalidatePath("/admin");
  return {
    success: "Adgangen er fjernet. Gårdens offentlige profil er bevaret.",
  };
}
export async function saveProfile(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const id = String(form.get("farm"));
  const { client } = await requireFarm(id);
  const parsed = z
    .object({
      intro: z.string().trim().min(10).max(600),
      story: z.string().trim().max(12000),
      phone: z.string().trim().max(40),
      website: z
        .string()
        .max(500)
        .refine(
          (v) => !v || (/^https?:\/\//.test(v) && z.url().safeParse(v).success),
        ),
      hours: z.string().trim().max(2000),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      error:
        "Kontrollér felterne. Kort beskrivelse skal være 10–600 tegn, og hjemmesiden skal begynde med https://.",
    };
  const d = parsed.data;
  const production: Record<string, { enabled: boolean; note: string }> = {};
  for (const key of ["organic", "grass_fed", "spray_free"]) {
    const enabled = form.get(key) === "on";
    const note = String(form.get(key + "_note") || "").trim();
    if (note.length > 1500 || (enabled && note.length < 20)) return { error: "Uddyb hvert valgt filter med 20–1500 tegn, og skriv hvilke varer det gælder." };
    production[key] = { enabled, note };
  }
  const { data: current, error: farmError } = await client.from("farms").select("kind,address,postal_code,city,region_id,latitude,longitude,legacy_map_position").eq("id", id).single();
  if (farmError || !current) return { error: "Adressen kunne ikke indlæses. Prøv igen." };
  let location: ProfileLocation | null = null;
  if (current.kind === "farm") {
    const address = z.object({ address: z.string().trim().min(3).max(200), postal: z.string().regex(/^[0-9]{4}$/), city: z.string().trim().min(2).max(100), region: z.enum(["nordjylland", "midtjylland", "syddanmark", "sjaelland", "hovedstaden", "bornholm"]) }).safeParse(Object.fromEntries(form));
    if (!address.success) return { error: "Udfyld vej og husnummer, et firecifret postnummer, by og region." };
    const a = address.data;
    if (a.address !== current.address || a.postal !== current.postal_code) {
      try { location = await resolveProfileAddress(a); }
      catch (error) { return { error: error instanceof Error && !["TimeoutError", "AbortError", "TypeError"].includes(error.name) ? error.message : "Adresseopslaget er midlertidigt utilgængeligt. Prøv igen. Ingen ændringer er gemt." }; }
    } else if (a.city !== current.city || a.region !== current.region_id) {
      location = { address: a.address, postal_code: a.postal, city: a.city, region_id: a.region, latitude: current.latitude, longitude: current.longitude, legacy_map_position: current.legacy_map_position || mapPosition(current.longitude, current.latitude) };
    }
  }
  const categories = new Set(form.getAll("assortmentCategory").map(String));
  const custom = form.get("assortmentCustom");
  if (typeof custom !== "string" || custom.length > 3000 ||
      [...categories].some(id => !productCategories.some(c => c.id === id))) {
    return { error: "Kontrollér vareudvalget og prøv igen." };
  }
  const specialties = parseSpecialties(custom).filter(label => {
    const known = productCategories.find(c => c.label.toLocaleLowerCase("da") === label.toLocaleLowerCase("da"));
    if (known) categories.add(known.id);
    return !known;
  });
  if (specialties.length > 40 || specialties.some(label => label.length > 60)) {
    return { error: "Skriv højst 40 egne varer med maks. 60 tegn pr. vare." };
  }
  const { error } = await client.rpc("save_profile_with_assortment", {
    p_categories: [...categories],
    p_specialties: specialties,
    p_farm_id: id,
    p_intro: d.intro,
    p_paragraphs: d.story
      .split(/\n\s*\n/)
      .map((x) => x.trim())
      .filter(Boolean),
    p_phone: d.phone,
    p_website: d.website,
    p_hours: d.hours,
    p_expected_updated_at: form.get("updated") || null,
    p_production: production,
    p_location: location,
  });
  if (error) return { error: errorText(error) };
  revalidatePath("/min-gaard");
  revalidatePath("/gaardbutikker/[region]", "page");
  refreshFarm(id);
  return {
    success:
      "Profilen er gemt. Hjemmesiden og appen viser ændringerne, når profilen hentes igen.",
  };
}
function refreshFarm(id: string) {
  revalidatePath("/min-gaard/" + id);
  revalidatePath("/gaardbutik/" + id);
  revalidatePath("/");
}
export async function uploadImage(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const id = String(form.get("farm"));
  const { client } = await requireFarm(id);
  const file = form.get("photo"),
    alt = String(form.get("alt") || "").trim();
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > 3 * 1024 * 1024 ||
    alt.length < 2 ||
    alt.length > 200
  )
    return { error: "Vælg et billede og skriv en kort billedbeskrivelse." };
  const [images, quota] = await Promise.all([
    client.from("farm_images").select("id", {count:"exact",head:true}).eq("farm_id",id),
    client.rpc("farm_image_limit",{p_farm_id:id}),
  ]);
  if (images.error || quota.error || !quota.data) return {error:"Billeder og billedgrænse kunne ikke hentes. Prøv igen."};
  if ((images.count ?? 0) >= quota.data) return {error:quota.data < 10 ? "Opgrader til Plus for at tilføje flere billeder – op til 10 i alt." : "Alle 10 billedpladser er i brug. Vælg et billede for at udskifte det."};
  let bytes: Buffer;
  try {
    bytes = await sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 40000000,
    })
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return { error: "Billedet kunne ikke læses. Brug JPG, PNG eller WebP." };
  }
  if (bytes.length > 2 * 1024 * 1024)
    return { error: "Billedet er for stort. Vælg et mindre billede." };
  const path = id + "/" + crypto.randomUUID() + ".webp";
  const bucket = client.storage.from("owner-farm-images");
  const { error: uploadError } = await bucket.upload(path, bytes, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (uploadError)
    return { error: "Billedet kunne ikke uploades. Prøv igen." };
  const {
    data: { publicUrl },
  } = bucket.getPublicUrl(path);
  const dimensions = await sharp(bytes).metadata();
  const { error } = await client.rpc("add_farm_image", {
    p_farm_id: id,
    p_path: path,
    p_alt: alt,
    p_url: publicUrl,
    p_width: dimensions.width,
    p_height: dimensions.height,
  });
  if (error) {
    await bucket.remove([path]);
    return { error: errorText(error) };
  }
  refreshFarm(id);
  return { success: "Billedet er tilføjet." };
}
export async function replaceImage(_state: FormResult, form: FormData): Promise<FormResult> {
  const farm=String(form.get("farm"));
  const {client}=await requireFarm(farm);
  const image=String(form.get("image")), file=form.get("photo"), alt=String(form.get("caption") || "").trim();
  if(!z.uuid().safeParse(image).success || !(file instanceof File) || !file.size || file.size>3*1024*1024 || alt.length<2 || alt.length>200) return {error:"Vælg et billede og skriv en kort billedtekst."};
  let bytes:Buffer;
  try {
    bytes=await sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40000000}).rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
  } catch { return {error:"Billedet kunne ikke læses. Brug JPG, PNG eller WebP."}; }
  if(bytes.length>2*1024*1024) return {error:"Billedet er for stort. Vælg et mindre billede."};
  const path=farm+"/replace/"+image+"/"+crypto.randomUUID()+".webp";
  const bucket=client.storage.from("owner-farm-images");
  const {error:uploadError}=await bucket.upload(path,bytes,{contentType:"image/webp",cacheControl:"31536000",upsert:false});
  if(uploadError) return {error:"Billedet kunne ikke uploades. Prøv igen."};
  const {data:{publicUrl}}=bucket.getPublicUrl(path);
  const dimensions=await sharp(bytes).metadata();
  const {data:oldUrl,error}=await client.rpc("replace_farm_image",{
    p_farm_id:farm,p_image_id:image,p_path:path,p_alt:alt,p_url:publicUrl,p_width:dimensions.width,p_height:dimensions.height,
    p_expected_url:String(form.get("expected_url") || ""),p_expected_caption:String(form.get("expected_caption") || ""),
  });
  if(error) {
    await bucket.remove([path]);
    return {error:errorText(error)};
  }
  const prefix=process.env.SUPABASE_URL+"/storage/v1/object/public/owner-farm-images/";
  if(typeof oldUrl==="string" && oldUrl.startsWith(prefix+farm+"/") && oldUrl!==publicUrl) await bucket.remove([oldUrl.slice(prefix.length)]);
  refreshFarm(farm);
  return {success:"Billedet er udskiftet."};
}

export async function removeImage(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const id = String(form.get("farm"));
  const { client } = await requireFarm(id);
  if (form.get("confirmed") !== "on")
    return { error: "Bekræft at billedet skal fjernes." };
  const { data: url, error } = await client.rpc("remove_farm_image", {
    p_farm_id: id,
    p_image_id: String(form.get("image")),
  });
  if (error) return { error: errorText(error) };
  const prefix =
    process.env.SUPABASE_URL + "/storage/v1/object/public/owner-farm-images/";
  if (typeof url === "string" && url.startsWith(prefix + id + "/"))
    await client.storage
      .from("owner-farm-images")
      .remove([url.slice(prefix.length)]);
  refreshFarm(id);
  return { success: "Billedet er fjernet fra profilen." };
}
export async function moveImage(
  _state: FormResult,
  form: FormData,
): Promise<FormResult> {
  const id = String(form.get("farm"));
  const { client } = await requireFarm(id);
  const { data: images, error: readError } = await client
    .from("farm_images")
    .select("id")
    .eq("farm_id", id)
    .order("sort_order")
    .order("id");
  if (readError || !images) return { error: "Billederne kunne ikke hentes." };
  const ids = images.map((i) => i.id);
  const from = ids.indexOf(String(form.get("image"))),
    to = from + (form.get("direction") === "up" ? -1 : 1);
  if (from < 0 || to < 0 || to >= ids.length)
    return { error: "Billedet kan ikke flyttes længere." };
  [ids[from], ids[to]] = [ids[to], ids[from]];
  const { error } = await client.rpc("reorder_farm_images", {
    p_farm_id: id,
    p_ids: ids,
  });
  if (error) return { error: errorText(error) };
  refreshFarm(id);
  return { success: "Rækkefølgen er gemt." };
}


export async function saveImageCaption(_state: FormResult, form: FormData): Promise<FormResult> {
  const id=String(form.get("farm"));
  const {client}=await requireFarm(id);
  const {error}=await client.rpc("update_farm_image_caption",{p_farm_id:id,p_image_id:String(form.get("image")),p_caption:String(form.get("caption") || "").trim()});
  if(error) return {error:errorText(error)};
  refreshFarm(id);
  return {success:"Billedteksten er gemt."};
}
export async function reorderImages(farm: string, ids: string[]): Promise<FormResult> {
  const {client}=await requireFarm(farm);
  if(!z.array(z.uuid()).max(10).safeParse(ids).success) return {error:"Ugyldig rækkefølge."};
  const {error}=await client.rpc("reorder_farm_images",{p_farm_id:farm,p_ids:ids});
  if(error) return {error:errorText(error)};
  refreshFarm(farm);
  return {success:"Rækkefølgen er gemt."};
}
