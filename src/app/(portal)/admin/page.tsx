import { NewFarmReviews } from "@/components/portal/NewFarmReviews";
import { AdminOverview, type ViewCounts } from "@/components/portal/AdminOverview";
import { requireAdmin } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { approvalMailEnabled } from "@/lib/portal/approval-mail";
import { reviewClaim } from "../actions";
const formatDate = new Intl.DateTimeFormat("da-DK", { dateStyle: "medium", timeZone: "Europe/Copenhagen" }).format;

export default async function Admin() {
  const { client, user } = await requireAdmin();
  async function getViews(preview: boolean): Promise<ViewCounts[] | null> {
    const { data, error } = await client.rpc("admin_app_profile_views", { p_preview: preview });
    return error ? null : data;
  }
  const [claims, memberships, farms, submissions, visits, previewVisits, web] = await Promise.all([
    client
      .from("farm_claims")
      .select("*")
      .order("created_at", { ascending: false }),
    client.from("farm_memberships").select("farm_id"),
    client
      .from("farms")
      .select("id,name,address,city,postal_code,phone,published")
      .order("name"),
    client.from("farm_submissions").select("*").order("created_at",{ascending:false}),
    getViews(false),
    process.env.NODE_ENV === "development" ? getViews(true) : undefined,
    client.rpc("admin_web_views"),
  ]);
  const pending = claims.data?.filter((c) => c.status === "pending") || [];
  const pendingNew = submissions.data?.filter(c => c.status === "pending") || [];
  const lookup = new Map((farms.data || []).map((f) => [f.id, f]));
  const history = [
    ...(submissions.data ?? []).map(c => ({
      ...c, isNew: true,
      addressLine: [c.address, c.postal_code, c.city].join(" "),
    })),
    ...(claims.data ?? []).map(c => {
      const farm = lookup.get(c.farm_id);
      return {
        ...c, isNew: false, name: farm?.name || c.farm_id,
        addressLine: [farm?.address, farm?.postal_code, farm?.city].filter(Boolean).join(" "),
        website_url: null, intro: null, region_id: null,
      };
    }),
  ].filter(c => c.status !== "pending")
    .sort((a, b) => Date.parse(b.reviewed_at || b.created_at) - Date.parse(a.reviewed_at || a.created_at));
  const claimed = new Set(memberships.data?.map(m => m.farm_id));
  const directory = farms.data?.map(({ id, name, address, city, postal_code, published }) =>
    ({ id, name, address, city, postal_code, published, hasOwner: claimed.has(id) })) ?? null;
  const reviewsUnavailable = claims.error || submissions.error || farms.error;
  return (
    <>
      <div className="portal-dashboard-heading">
        <h1>Administration</h1>
        <PortalNav email={user.email || ""} />
      </div>
      {memberships.error && <p role="alert">Ejeradgange kunne ikke hentes. Genindlæs siden.</p>}
      <AdminOverview farms={directory} visits={visits} web={web.error ? null : web.data} previewVisits={previewVisits}
        pending={reviewsUnavailable ? null : pending.length + pendingNew.length}>
        {reviewsUnavailable ? (
          <p role="alert" className="portal-message error">Ansøgningerne kunne ikke hentes. Genindlæs siden.</p>
        ) : <section>
          <h2>Afventer godkendelse</h2>
          {(pending.length > 0 || pendingNew.length > 0) &&
            <p>Kontrollér ejerskab via gårdens kendte kontaktoplysninger, før du godkender en ansøgning.{" "}
              {approvalMailEnabled() ? "Ved godkendelse får ansøgeren automatisk en mail." : "Automatisk mail ved godkendelse er slået fra."}</p>}
          {!pending.length && !pendingNew.length && (
            <section className="portal-card portal-empty">
              <h3>Du er helt med</h3>
              <p>
                Nye ansøgninger vises her, når en producent søger om adgang.
              </p>
            </section>
          )}
          <div className="portal-admin-grid">
            <NewFarmReviews submissions={pendingNew} />
            {pending.map((c) => {
              const farm = lookup.get(c.farm_id);
              return (
                <article className="portal-card" key={c.id}>
                  <span className="portal-tag pending">Afventer</span>
                  <h2>{farm?.name || c.farm_id}</h2>
                  <p>
                    {farm?.address}, {farm?.city}
                  </p>
                  <dl className="portal-contact">
                    <dt>Ansøger</dt>
                    <dd>{c.contact_name}</dd>
                    <dt>E-mail</dt>
                    <dd>
                      <a href={"mailto:" + c.contact_email}>
                        {c.contact_email}
                      </a>
                    </dd>
                    <dt>Oplyst telefon</dt>
                    <dd>{c.phone}</dd>
                    <dt>Gårdens kendte telefon</dt>
                    <dd>{farm?.phone || "Ikke registreret"}</dd>
                  </dl>
                  <blockquote className="portal-evidence">
                    {c.evidence}
                  </blockquote>
                  <ActionForm action={reviewClaim}>
                    <input type="hidden" name="claim" value={c.id} />
                    <label>
                      Besked til ansøger
                      <textarea name="note" rows={2} maxLength={2000} />
                    </label>
                    <label className="portal-check">
                      <input type="checkbox" name="confirmed" required />
                      Jeg har kontrolleret ansøgningen og min beslutning.
                    </label>
                    <div className="portal-buttons">
                      <Submit name="decision" value="approve">
                        Godkend adgang
                      </Submit>
                      <Submit
                        name="decision"
                        value="reject"
                        className="secondary"
                      >
                        Afvis
                      </Submit>
                    </div>
                  </ActionForm>
                </article>
              );
            })}
          </div>
          {[
            { status: "approved", title: "Godkendte ansøgninger" },
            { status: "rejected", title: "Afviste ansøgninger" },
          ].map(({ status, title }) => {
            const entries = history.filter(c => c.status === status);
            return (
              <details key={status} className="portal-card portal-history">
                <summary>
                  {title} <span className={`portal-tag ${status}`}>{entries.length}</span>
                </summary>
                {!entries.length && <p>Ingen {title.toLowerCase()} endnu.</p>}
                {entries.map(c => (
                  <details key={c.id} className="portal-review">
                    <summary>
                      <strong>{c.name}</strong> · {c.status === "approved" ? (c.isNew ? "Oprettet" : "Godkendt") : "Afvist"}
                      {c.reviewed_at && <> · {formatDate(Date.parse(c.reviewed_at))}</>}
                      <span>{c.contact_name} · {c.contact_email}</span>
                    </summary>
                    <dl className="portal-contact">
                      <dt>Ansøgning</dt><dd>{c.isNew ? "Ny gårdbutik" : "Ejeradgang"} · {formatDate(Date.parse(c.created_at))}</dd>
                      <dt>Ansøger</dt><dd>{c.contact_name}</dd>
                      <dt>E-mail</dt><dd><a href={"mailto:" + c.contact_email}>{c.contact_email}</a></dd>
                      <dt>Telefon</dt><dd>{c.phone}</dd>
                      {c.addressLine && <><dt>Adresse</dt><dd>{c.addressLine}</dd></>}
                      {c.region_id && <><dt>Region</dt><dd>{c.region_id}</dd></>}
                      {c.website_url && <><dt>Hjemmeside</dt><dd>{c.website_url}</dd></>}
                      {c.intro && <><dt>Beskrivelse</dt><dd>{c.intro}</dd></>}
                      <dt>Tilknytning</dt><dd>{c.evidence}</dd>
                      {c.review_note && <><dt>Besked til ansøger</dt><dd>{c.review_note}</dd></>}
                    </dl>
                  </details>
                ))}
              </details>
            );
          })}
        </section>}
      </AdminOverview>
    </>
  );
}
