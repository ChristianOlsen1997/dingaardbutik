import Link from "next/link";
import { StatisticsSettingsButton } from "@/components/PrivacyControls";

export function SiteFooter() {
  return <footer id="tilfoej" className="footer">
    <div>
      <span className="wordmark">dingårdbutik</span>
      <nav className="legal-links" aria-label="Privatliv og oplysninger">
        <Link href="/privatliv">Privatlivspolitik</Link>
        <Link href="/privatliv#butiksoplysninger">Kilder til oplysninger</Link>
        <Link href="/kontakt">Firma og kontakt</Link>
        <StatisticsSettingsButton />
      </nav>
    </div>
    <p>© {new Date().getFullYear()}</p>
  </footer>;
}
