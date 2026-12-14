import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/Header";
import { StatisticsSettingsButton } from "@/components/PrivacyControls";
import styles from "./page.module.css";

const title = "Hent appen | Din Gårdbutik";
const description = "Find gårdbutikker tæt på dig. Hent Din Gårdbutik som app.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/app" },
  openGraph: {
    title,
    description,
    url: "/app",
    type: "website",
    locale: "da_DK",
    images: [{ url: "/brand-logo.png", width: 128, height: 128, alt: "Din Gårdbutik" }],
  },
};

export default function AppLandingPage() {
  return (
    <div className={styles.page}>
      <div className="page-frame">
        <Header homePage={false} advertisingHref="/#annoncering" />
      </div>
      <main className={styles.content}>
        <Link href="/" className={styles.brand} aria-label="Din Gårdbutik, gå til hjemmesiden">
          <Image src="/brand-logo.png" alt="" width={72} height={72} loading="eager" />
          <span>Din Gårdbutik</span>
        </Link>
        <h1>Hent appen</h1>
        <p className={styles.description}>Find gårdbutikker tæt på dig.</p>
        <div className={styles.stores}>
          <a className={styles.download} href="https://apps.apple.com/dk/app/id6829737371" aria-label="Hent i App Store">
            <Image src="/images/app-store-icon.webp" alt="" width={24} height={24} />
            <span>App Store</span>
          </a>
          <div className={styles.comingSoon}>
            <span className={styles.ribbon}>Kommer snart</span>
            <Image src="/images/google-play-icon.png" alt="" width={22} height={24} />
            <span>Google Play</span>
          </div>
        </div>
      </main>
      <footer className={styles.footer}>
        <Link href="/privatliv/app">Privatliv i appen</Link>
        <StatisticsSettingsButton />
      </footer>
    </div>
  );
}
