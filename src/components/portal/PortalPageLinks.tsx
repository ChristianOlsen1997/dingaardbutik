import Link from "next/link";

export function PortalBackLink({ href = "/min-gaard" }: { href?: string }) {
  return <Link href={href} className="portal-link-button">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18" /></svg>
    Tilbage
  </Link>;
}

export function PortalProfileLink({ farm }: { farm: string }) {
  return <a className="portal-link-button" href={"/gaardbutik/" + farm} target="_blank" rel="noreferrer">
      Se offentlig profil
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
      <span className="portal-visually-hidden"> (åbner i en ny fane)</span>
  </a>;
}
