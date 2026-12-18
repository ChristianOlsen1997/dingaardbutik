import Link from "next/link";
import { signOut } from "@/app/(portal)/actions";
import { PortalBackLink } from "./PortalPageLinks";

export function PortalNav({
  email,
  farmNames,
  admin = false,
  backHref,
}: {
  email: string;
  farmNames?: string;
  admin?: boolean;
  backHref?: string;
}) {
  return (
    <nav className="portal-nav portal-nav-compact" aria-label="Konto">
      <div className="portal-nav-actions">
        {backHref && <PortalBackLink href={backHref} />}
        {farmNames && <span className="portal-farm-identity">Logget ind som <strong>{farmNames}</strong></span>}
        <form action={signOut}>
          <button type="submit" className="portal-link-button" aria-label={"Log ud af " + email}>
            Log ud
          </button>
        </form>
      </div>
      {admin && <Link href="/admin" className="portal-nav-admin">Administration</Link>}
    </nav>
  );
}
