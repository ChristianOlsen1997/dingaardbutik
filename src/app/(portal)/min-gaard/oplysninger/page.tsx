import { requireUser } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { setPassword } from "../../actions";
import { changeEmail } from "../../account-actions";
export default async function AccountPage() {
  const {client,user}=await requireUser();
  const [admin,password]=await Promise.all([client.rpc("is_portal_admin"),client.rpc("has_portal_password")]);
  return <>
    <PortalNav email={user.email || ""} admin={admin.data===true} backHref="/min-gaard"/>
    <div className="portal-heading"><h1>Mine oplysninger</h1></div>
    <div className="portal-account-grid">
      <section className="portal-card"><h2>E-mail</h2><p className="portal-help">Din e-mail bruges til login og beskeder om din konto.</p>
        <p className="portal-current-email">{user.email}</p>
        {user.new_email && <p className="portal-message">Afventer bekræftelse: {user.new_email}</p>}
        {password.data===false ? <p className="portal-help">Vælg først et kodeord. Derefter kan du ændre din e-mail her.</p> : <ActionForm action={changeEmail} resetOnSuccess>
          <label>Ny e-mail<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="dig@din-gaard.dk"/></label>
          <label>Nuværende kodeord<input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required/></label>
          <p className="portal-help">Bekræft ændringen via links i din nuværende og nye indbakke.</p>
          <Submit pendingText="Sender bekræftelse…">Skift e-mail</Submit>
        </ActionForm>}
      </section>
      <section className="portal-card" id="kodeord"><h2>{password.data===false ? "Vælg kodeord" : "Kodeord"}</h2><p className="portal-help">Brug mindst 10 tegn. Gerne en lang sætning, du kan huske.</p>
        <ActionForm action={setPassword} resetOnSuccess successNotice="Dit kodeord er gemt.">
          <input type="text" name="username" value={user.email || ""} readOnly autoComplete="username" className="portal-honeypot" tabIndex={-1} aria-hidden="true"/>
          <label>Nyt kodeord<input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required/></label>
          <label>Gentag kodeord<input name="confirmPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} required/></label>
          <Submit>Gem kodeord</Submit>
        </ActionForm>
      </section>
    </div>
  </>;
}
