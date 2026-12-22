import { ImageEditor } from "@/components/portal/ImageEditor";
import { LogoEditor } from "@/components/portal/LogoEditor";
import { farmLogo } from "@/lib/farm-logo";
import { PortalProfileLink } from "@/components/portal/PortalPageLinks";
import { AssortmentFields } from "@/components/portal/AssortmentFields";
import { assortmentForEditor, productCategoryIds } from "../../../../../shared/assortment";
import { ProductionFields } from "@/components/portal/ProductionFields";
import { productionForEditor } from "../../../../../shared/production";
import { RegionField } from "@/components/portal/RegionField";
import { notFound } from "next/navigation";
import { requireFarm } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { saveProfile } from "../../actions";
export default async function EditFarm({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client, user } = await requireFarm(id);
  const [farmResult, contentResult, imagesResult, admin, imageLimit] = await Promise.all([
    client.from("farms").select("*,farm_products(name,category_ids,is_available)").eq("id", id).single(),
    client
      .from("farm_content")
      .select("intro,paragraphs,production,updated_at")
      .eq("farm_id", id)
      .maybeSingle(),
    client
      .from("farm_images")
      .select("*")
      .eq("farm_id", id)
      .order("sort_order")
      .order("id"),
    client.rpc("is_portal_admin"),
    client.rpc("farm_image_limit",{p_farm_id:id}),
  ]);
  const farm = farmResult.data;
  if (!farm) notFound();
  const content = contentResult.data,
    images = imagesResult.data || [];
  return (
    <>
      <PortalNav email={user.email || ""} admin={admin.data === true} backHref={admin.data ? "/admin" : "/min-gaard"} />
      <div className="portal-heading">
        <h1>{farm.name}</h1>
        <div className="portal-address-line">
          <p>{farm.address} · {farm.postal_code} {farm.city}</p>
          {farm.published ? <PortalProfileLink farm={id} /> : <span className="portal-tag">Skjult profil</span>}
        </div>

      </div>
      {contentResult.error || imagesResult.error || imageLimit.error ? (
        <p className="portal-message error">
          Profilen kunne ikke indlæses helt. Genindlæs siden, før du redigerer.
        </p>
      ) : (
        <div className="portal-editor">
          <section className="portal-card">
            <h2>Historien om jeres sted</h2>
            <p>Ændringerne bruges både på hjemmesiden og i appen.</p>
            <ActionForm action={saveProfile} successNotice="Ændringerne er gemt." key={content?.updated_at || "new"}>
              <input type="hidden" name="farm" value={id} />
              <input
                type="hidden"
                name="updated"
                value={content?.updated_at || ""}
              />
              <label>
                Kort beskrivelse
                <textarea
                  name="intro"
                  defaultValue={content?.intro || farm.description}
                  rows={3}
                  minLength={10}
                  maxLength={600}
                  required
                />
                <span className="portal-help">
                  Et kort overblik over gården og jeres varer. Højst 600 tegn.
                </span>
              </label>
              <label>
                Mere om gårdbutikken
                <textarea
                  name="story"
                  defaultValue={content?.paragraphs?.join("\n\n") || ""}
                  rows={10}
                  maxLength={12000}
                />
                <span className="portal-help">
                  Brug en tom linje mellem afsnit.
                </span>
              </label>
              <AssortmentFields
                initial={assortmentForEditor(farm)}
                automatic={farm.farm_products.filter((p: { is_available: boolean }) => p.is_available).flatMap(productCategoryIds)}
              />
              {farm.kind === "farm" && <div className="portal-profile-address">
                <h3>Besøgsadresse</h3>
                <label>Vej og husnummer<input name="address" autoComplete="street-address" defaultValue={farm.address || ""} minLength={3} maxLength={200} required /></label>
                <div className="portal-address-row">
                  <label>Postnummer<input name="postal" inputMode="numeric" autoComplete="postal-code" defaultValue={farm.postal_code || ""} pattern="[0-9]{4}" maxLength={4} required /></label>
                  <label>By<input name="city" autoComplete="address-level2" defaultValue={farm.city || ""} minLength={2} maxLength={100} required /></label>
                </div>
                <RegionField defaultValue={farm.region_id} />
                <p className="portal-help">Brug adressen, hvor kunderne besøger jer. Når du ændrer adressen, opdateres kortplaceringen også. Vælg den rigtige region, hvis I er flyttet.</p>
              </div>}
              <div className="portal-field-pair">
                <label>
                  Telefon
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={farm.phone || ""}
                    maxLength={40}
                  />
                </label>
                <label>
                  Hjemmeside
                  <input
                    name="website"
                    type="url"
                    defaultValue={farm.website_url || ""}
                    placeholder="https://"
                    maxLength={500}
                  />
                </label>
              </div>
              <label>
                Åbningstider og praktisk information
                <textarea
                  name="hours"
                  defaultValue={farm.opening_hours_note || ""}
                  rows={4}
                  maxLength={2000}
                />
                <span className="portal-help">
                  Hvis du ændrer åbningstiderne, erstatter teksten den tidligere
                  ugeplan. Skriv derfor alle åbningstider her.
                </span>
              </label>
              <ProductionFields production={productionForEditor(id, content)} />
              <Submit>Gem profil</Submit>
            </ActionForm>
          </section>
          <div className="portal-editor-media">
            <LogoEditor key={farm.logo_path || "default-logo"} farm={id} name={farm.name} path={farm.logo_path} current={farmLogo(id,farm.logo_path,process.env.SUPABASE_URL || "")} />
            <ImageEditor key={images.map(p=>p.id+p.url+p.alt_text+(p.caption || "")).join("|")} farm={id} images={images} limit={imageLimit.data ?? 4} />
          </div>

        </div>
      )}
    </>
  );
}
