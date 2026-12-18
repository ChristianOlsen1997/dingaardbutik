import Link from "next/link";
import Image from "next/image";
import { Fragment } from "react";
import { farmLogo } from "@/lib/farm-logo";
import { requireUser } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { PortalIllustration } from "@/components/portal/PortalIllustration";
import { ClaimForm } from "@/components/portal/Forms";
export default async function MyFarms({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { client, user } = await requireUser();
  const [admin, memberships, claims, farms, password, submissions] = await Promise.all([
    client.rpc("is_portal_admin"),
    client.from("farm_memberships").select("farm_id").eq("user_id", user.id),
    client
      .from("farm_claims")
      .select("id,farm_id,status,review_note,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    client
      .from("farms")
      .select("id,name,city,logo_path,premium_status")
      .eq("published", true)
      .order("name"),
    client.rpc("has_portal_password"),
    client.from("farm_submissions").select("id,name,farm_id,status,review_note,created_at").eq("user_id",user.id).order("created_at",{ascending:false}),
  ]);
  const { notice } = await searchParams;
  const lookup = new Map((farms.data || []).map((f) => [f.id, f]));
  const farmNames = memberships.data?.map(m => lookup.get(m.farm_id)?.name).filter(Boolean).join(", ");
  const statsMembership = memberships.data?.find(m => lookup.get(m.farm_id)?.premium_status === true) || memberships.data?.[0];
  const statsHasPlus = !!statsMembership && lookup.get(statsMembership.farm_id)?.premium_status === true;
  const applications = [
    ...(claims.data || []).map(c => ({...c,name:lookup.get(c.farm_id)?.name || c.farm_id})),
    ...(submissions.data || []),
  ].sort((a,b) => b.created_at.localeCompare(a.created_at));
  return (
    <>
      <div className="portal-heading portal-dashboard-heading">
        <h1>Min Gårdbutik</h1>
        <PortalNav
          email={user.email || ""}
          farmNames={farmNames}
          admin={admin.data === true}
        />
      </div>
      {notice && (
        <p className="portal-message">
          Du har ikke adgang til den valgte side.
        </p>
      )}
      {memberships.error || claims.error || farms.error || submissions.error ? (
        <p role="alert" className="portal-message error">
          Ejerpanelet kunne ikke hente dine oplysninger. Prøv igen senere.
        </p>
      ) : (
        <>
          {!!memberships.data?.length && <div className="portal-dashboard">
            {memberships.data?.map(m => {
              const farm = lookup.get(m.farm_id);
              const logo = farmLogo(m.farm_id, farm?.logo_path, process.env.SUPABASE_URL || "");
              return <Fragment key={m.farm_id}>
                <Link className="portal-card portal-dashboard-card" href={"/min-gaard/" + m.farm_id}>
                  {logo && <span className="portal-dashboard-logo" data-dark={logo.dark}><Image src={logo.src} alt="" width={64} height={64} unoptimized /></span>}
                  <div className="portal-dashboard-content">
                    <h2>{farm?.name || m.farm_id}</h2>
                    <strong className="portal-dashboard-action">Redigér profil <span aria-hidden="true">↗</span></strong>
                  </div>
                </Link>
                <Link className="portal-card portal-dashboard-card" href={"/min-gaard/" + m.farm_id + "/produkter"} aria-label={"Produkter hos " + (farm?.name || m.farm_id)}>
                  <PortalIllustration kind="products"/>
                  <div className="portal-dashboard-content">
                    <h2>Produkter</h2>
                    {(memberships.data?.length || 0)>1 && <p>{farm?.name}</p>}
                    <strong className="portal-dashboard-action">Administrér produkter <span aria-hidden="true">↗</span></strong>
                  </div>
                </Link>
              </Fragment>;
            })}
            {statsMembership && <Link className="portal-card portal-dashboard-card portal-stats-card" href={`/min-gaard/${encodeURIComponent(statsMembership.farm_id)}/opgrader`}>
              <span className="portal-stats-ribbon">{statsHasPlus ? "Statistik kommer snart" : "Opgrader til Plus for at se statistik"}</span>
              <PortalIllustration kind="statistics"/>
              <div className="portal-dashboard-content">
                <h2>Statistik</h2>
                <strong className="portal-dashboard-action">Se statistik <span aria-hidden="true">↗</span></strong>
              </div>
            </Link>}
            <Link className="portal-card portal-dashboard-card" href="/min-gaard/oplysninger">
              <PortalIllustration kind="account"/>
              <div className="portal-dashboard-content">
                <h2>Mine oplysninger</h2>
                <strong className="portal-dashboard-action">{password.data === false ? "Vælg kodeord og redigér konto" : "E-mail og kodeord"} <span aria-hidden="true">↗</span></strong>
              </div>
            </Link>
            {memberships.data?.map(m => {
              const farm = lookup.get(m.farm_id);
              return (
                <Link key={m.farm_id} className="portal-card portal-dashboard-card" href={"/min-gaard/" + encodeURIComponent(m.farm_id) + "/opgrader"} prefetch={false}>
                  <span className="portal-dashboard-icon" aria-hidden="true">
                    <svg width="40" height="40" viewBox="0 0 40 40" fill="#435345">
                      <rect x="2" y="7" width="36" height="26" rx="5" />
                      <path stroke="#edf0e6" strokeWidth="4" d="M2 15h36" />
                      <path stroke="#edf0e6" strokeWidth="3" strokeLinecap="round" d="M9 26h8" />
                    </svg>
                  </span>
                  <div className="portal-dashboard-content">
                    <h2>Mit abonnement</h2>
                    <p>{(memberships.data?.length || 0) > 1 && (farm?.name || m.farm_id) + " · "}{farm?.premium_status ? "Plus" : "Gratis"}</p>
                    <strong className="portal-dashboard-action">{farm?.premium_status ? "Administrér Plus" : "Se muligheder for opgradering"} <span aria-hidden="true">↗</span></strong>
                  </div>
                </Link>
              );
            })}
          </div>}
          {!memberships.data?.length && <div className="portal-columns">
            <section className="portal-card">
              <h2>Din gårdbutik</h2>
              <p>Opret en ny gårdbutik, eller ansøg om at administrere en eksisterende profil. Vi gennemgår din ansøgning, før du får adgang.</p>
              <ClaimForm farms={farms.data || []}
                defaultFarm={typeof user.user_metadata?.requested_farm_id === "string" ? user.user_metadata.requested_farm_id : ""}
                defaultType={user.user_metadata?.requested_farm_type === "new" ? "new" : "existing"}
                defaultName={typeof user.user_metadata?.requested_farm_name === "string" ? user.user_metadata.requested_farm_name.slice(0,160) : ""} />
            </section>
            <aside>
              <section className="portal-card">
                <h2>Dine ansøgninger</h2>
                {!applications.length ? (
                  <div className="portal-empty">
                    <span aria-hidden="true">↗</span>
                    <p>Her kan du følge din ansøgning, når du har sendt den.</p>
                  </div>
                ) : (
                  applications.map((c) => (
                    <article className="portal-claim" key={c.id}>
                      <span className={"portal-tag " + c.status}>
                        {c.status === "pending"
                          ? "Afventer godkendelse"
                          : c.status === "approved"
                            ? "Godkendt"
                            : "Afvist"}
                      </span>
                      <h3>{c.name}</h3>
                      <time>
                        {new Date(c.created_at).toLocaleDateString("da-DK")}
                      </time>
                      {c.review_note && <p>{c.review_note}</p>}
                    </article>
                  ))
                )}
              </section>
              <p className="portal-help">
                <Link href="/min-gaard/oplysninger">Mine oplysninger</Link> · Spørgsmål til din adgang?{" "}
                <a href="mailto:info@dingaardbutik.dk">Skriv til os</a>.
              </p>
            </aside>
          </div>}
        </>
      )}
    </>
  );
}
