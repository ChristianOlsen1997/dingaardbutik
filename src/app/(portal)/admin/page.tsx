import { NewFarmReviews } from "@/components/portal/NewFarmReviews";
import { AdminOverview, type ViewCounts } from "@/components/portal/AdminOverview";
import { requireAdmin } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { reviewClaim } from "../actions";
export default async function Admin() {
  const { client, user } = await requireAdmin();
  async function getViews(preview: boolean): Promise<ViewCounts[] | null> {
    const { data, error } = await client.rpc("admin_app_profile_views", { p_preview: preview });
    return error ? null : data;
  }
  const [claims, memberships, farms, submissions, visits, previewVisits] = await Promise.all([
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
  ]);
  const pending = claims.data?.filter((c) => c.status === "pending") || [];
  const pendingNew = submissions.data?.filter(c => c.status === "pending") || [];
  const lookup = new Map((farms.data || []).map((f) => [f.id, f]));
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
      <AdminOverview farms={directory} visits={visits} previewVisits={previewVisits}
        pending={reviewsUnavailable ? null : pending.length + pendingNew.length}>
        {reviewsUnavailable ? (
          <p role="alert" className="portal-message error">Ansøgningerne kunne ikke hentes. Genindlæs siden.</p>
        ) : <section>
          <h2>Afventer godkendelse</h2>
          {(pending.length > 0 || pendingNew.length > 0) &&
            <p>Kontrollér ejerskab via gårdens kendte kontaktoplysninger, før du godkender en ansøgning.</p>}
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
          <details className="portal-card portal-history">
            <summary>Behandlede ansøgninger</summary>
            {submissions.data?.filter(c => c.status !== "pending").map(c => <p key={c.id}>{c.name} · {c.contact_email} · {c.status === "approved" ? "Oprettet" : "Afvist"}</p>)}
            {claims.data
              ?.filter((c) => c.status !== "pending")
              .map((c) => (
                <p key={c.id}>
                  {lookup.get(c.farm_id)?.name || c.farm_id} · {c.contact_email}{" "}
                  · {c.status === "approved" ? "Godkendt" : "Afvist"}
                </p>
              ))}
          </details>
        </section>}
      </AdminOverview>
    </>
  );
}
