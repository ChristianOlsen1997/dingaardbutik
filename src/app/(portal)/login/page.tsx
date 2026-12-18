import { options } from "@/lib/portal/billing";
import Link from "next/link";
import { PLUS_PLAN } from "@/lib/portal/plans";
import { redirect } from "next/navigation";
import { authConfigured, portalClient } from "@/lib/portal/auth";
import { LoginForm } from "@/components/portal/Forms";
import type { ClaimableFarm } from "@/components/portal/FarmPicker";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; mode?: string }> }) {
  const { error, mode: requestedMode } = await searchParams;
  const mode = requestedMode === "signup" ? "signup" : null;
  const configured = authConfigured();
  const available = configured && options().card;
  let farms: ClaimableFarm[] = [];
  let farmsError = false;
  if (configured && (mode || requestedMode === "login")) {
    const client = await portalClient();
    const { data: { user } } = await client.auth.getUser();
    if (user?.email_confirmed_at) {
      const { data } = await client.rpc("is_portal_admin");
      redirect(data === true ? "/admin" : "/min-gaard");
    }
    if (mode === "signup") {
      const result = await client.from("farms").select("id,name,city").eq("published", true).order("name");
      farms = result.data || [];
      farmsError = !!result.error;
    }
  }

  if (!mode) return <section className="portal-entry" aria-labelledby="portal-entry-title">
    <div className="portal-entry-heading">
      <h1 id="portal-entry-title">Min Gårdbutik</h1>
      <p>Din gårdbutik. Samme profil på hjemmesiden og i appen.</p>
    </div>
    <div className="portal-entry-options">
      <article className="portal-card portal-entry-option portal-entry-login">
        <div className="portal-entry-card-heading"><h2>Log ind</h2></div>
        <p>Administrér din gårdbutik.</p>
        <div className="portal-entry-login-form">
          <LoginForm configured={configured} initialMode={requestedMode==="reset" || error==="browser" ? "reset" : "login"} linkError={error} />
        </div>
      </article>
      <article className="portal-card portal-entry-option">
        <div className="portal-entry-card-heading"><h2>Gratis</h2></div>
        <p>Opret en ny gårdbutik, eller få adgang til en eksisterende profil.</p>
        <div className="portal-entry-price"><strong>0 kr.</strong><span>/ måned</span></div>
        <ul className="portal-entry-benefits">
          <li>Bliv fundet på hjemmesiden og i appen</li>
          <li>Vis din gårdbutik med op til 4 billeder</li>
          <li>3 produkter med billeder og priser</li>
          <li>Redigér selv tekst, kontaktinfo og filtre</li>
        </ul>
        <Link href="/login?mode=signup" className="portal-entry-action">Opret gratis profil</Link>
      </article>
      <article className="portal-card portal-entry-option portal-entry-premium">
        <div className="portal-entry-card-heading"><h2>{PLUS_PLAN.label}</h2>{!available && <span className="portal-entry-badge">Kommer snart</span>}</div>
        <p>Vis mere af dit udvalg, og få indblik i interessen for din gårdbutik.</p>
        <div className="portal-entry-price"><strong>{PLUS_PLAN.monthlyPriceDkk} kr.</strong><span>/ måned inkl. moms</span></div>
        <ul className="portal-entry-benefits">
          <li>Alle fordelene fra Gratis</li>
          <li>Op til {PLUS_PLAN.imageLimit} billeder af din gårdbutik</li>
          <li>Op til {PLUS_PLAN.productLimit} produkter med billeder og priser</li>
          <li>Prioritering i lokale søgninger efter dine produkter</li>
          <li>Statistik over besøg og interesse · kommer snart</li>
        </ul>
        {available ? <Link href="/min-gaard" className="portal-entry-action">Log ind og opgrader</Link> : <button type="button" className="portal-entry-action" disabled>Kommer snart</button>}
      </article>
    </div>
    <p className="portal-entry-note">Nye gårdbutikker og adgang til eksisterende profiler godkendes af os.</p>
  </section>;

  return <section className="portal-auth-page" aria-labelledby="portal-auth-title">
    <Link href="/login" className="portal-link-button"><span aria-hidden="true">←</span> Tilbage</Link>
    <div className="portal-auth-heading">
      <h1 id="portal-auth-title">{mode === "signup" ? "Opret gårdbutikprofil" : "Log ind"}</h1>
      <p>{mode === "signup" ? "Opret en ny gårdbutik eller få adgang til en, der allerede er på kortet. Start med en gratis konto, og send din ansøgning efter bekræftelse af din e-mail." : "Velkommen tilbage til din gårdbutik."}</p>
    </div>
    <div className="portal-card portal-auth-card">
      {error && <p role="alert" className="portal-message error">Linket er udløbet eller kunne ikke åbnes. Brug Glemt kodeord for at få et nyt link, og åbn det i samme browser.</p>}
      {farmsError ? <p role="alert" className="portal-message error">Gårdbutikkerne kunne ikke hentes. Genindlæs siden, og prøv igen.</p> : <LoginForm key={mode} configured={configured} initialMode={mode} farms={farms} />}
      {mode === "signup" && <p className="portal-auth-privacy">Vi godkender din ansøgning, før gårdbutikken bliver synlig, eller du får adgang til en eksisterende profil. <Link href="/privatliv">Privatliv</Link>.</p>}
    </div>
    <p className="portal-auth-switch">{mode === "signup" ? "" : "Ny her? "}<Link href="/login">{mode === "signup" ? "Log ind" : "Opret gårdbutikprofil"}</Link></p>
  </section>;
}
