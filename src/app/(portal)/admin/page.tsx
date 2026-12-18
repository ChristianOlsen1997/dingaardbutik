import { NewFarmReviews } from "@/components/portal/NewFarmReviews";
import Link from "next/link";
import { requireAdmin } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { reviewClaim, revokeAccess } from "../actions";
export default async function Admin() {
  const { client, user } = await requireAdmin();
  const [claims, memberships, farms, submissions] = await Promise.all([
    client
      .from("farm_claims")
      .select("*")
      .order("created_at", { ascending: false }),
    client.from("farm_memberships").select("*"),
    client
      .from("farms")
      .select("id,name,address,city,phone,website_url")
      .eq("published", true)
      .order("name"),
    client.from("farm_submissions").select("*").order("created_at",{ascending:false}),
  ]);
  const pending = claims.data?.filter((c) => c.status === "pending") || [];
  const pendingNew = submissions.data?.filter(c => c.status === "pending") || [];
  const lookup = new Map((farms.data || []).map((f) => [f.id, f]));
  return (
    <>
      <PortalNav email={user.email || ""} admin />
      <div className="portal-heading">
        <p className="eyebrow">Administration</p>
        <h1>Giv de rette mennesker adgang.</h1>
        <p>
          Kontrollér ejerskab via gårdens kendte kontaktoplysninger, før du
          godkender en ansøgning.
        </p>
      </div>
      <div className="portal-stats">
        <div>
          <strong>{pending.length + pendingNew.length}</strong>
          <span>Afventer svar</span>
        </div>
        <div>
          <strong>{memberships.data?.length || 0}</strong>
          <span>Gårde med ejeradgang</span>
        </div>
        <div>
          <strong>{farms.data?.length || 0}</strong>
          <span>Gårdbutikker</span>
        </div>
      </div>
      {claims.error || memberships.error || farms.error || submissions.error ? (
        <p role="alert" className="portal-message error">
          Administrationen kunne ikke indlæses. Kontrollér forbindelsen og prøv
          igen.
        </p>
      ) : (
        <>
          <h2 className="portal-section-title">Ansøgninger</h2>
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
          <h2 className="portal-section-title">Gårdbutikker</h2>
          <section className="portal-card">
            <p>
              Du kan redigere alle profiler. Ejeradgang kan fjernes uden at
              slette gården.
            </p>
            <div className="portal-farm-list">
              {farms.data?.map((f) => {
                const member = memberships.data?.find(
                  (m) => m.farm_id === f.id,
                );
                return (
                  <div key={f.id}>
                    <Link href={"/min-gaard/" + f.id}>
                      <strong>{f.name}</strong>
                      <span>
                        {f.city} ·{" "}
                        {member ? "Har ejeradgang" : "Ingen ejer tilknyttet"}
                      </span>
                    </Link>
                    {member && (
                      <details>
                        <summary>Administrér adgang</summary>
                        <ActionForm action={revokeAccess}>
                          <input name="farm" type="hidden" value={f.id} />
                          <label className="portal-check">
                            <input name="confirmed" type="checkbox" required />
                            Fjern nuværende ejers adgang
                          </label>
                          <Submit className="secondary">Fjern adgang</Submit>
                        </ActionForm>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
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
        </>
      )}
    </>
  );
}
