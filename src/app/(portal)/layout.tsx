import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import "./portal.css";
import { SaveNoticeProvider } from "@/components/portal/SaveNotice";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "For gårdbutikker | Din Gårdbutik",
  robots: { index: false, follow: false },
};
export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SaveNoticeProvider><div className="portal">
      <header className="portal-header">
        <Link className="portal-brand" href="/">
          <Image src="/brand-logo.png" alt="" width={36} height={36} />
          <span>DIN GÅRDBUTIK</span>
        </Link>
        <Link href="/">
          Tilbage til hjemmesiden <span aria-hidden="true">↗</span>
        </Link>
      </header>
      <main className="portal-main">
        {process.env.PLUS_MODE === "test" && (
          <aside className="portal-message" aria-label="Testmiljø">
            <strong>Testmiljø · Kun testkonti</strong>
            <p>Her kan du kun ændre kodeord for en testkonto.</p>
            <a href="https://www.dingaardbutik.dk/login?mode=reset">Nulstil kodeord på den rigtige hjemmeside →</a>
          </aside>
        )}
        {children}
      </main>
      <footer className="portal-footer">
        <Link href="/privatliv">Privatliv</Link>
        <a href="mailto:info@dingaardbutik.dk">Brug for hjælp?</a>
      </footer>
    </div></SaveNoticeProvider>
  );
}
