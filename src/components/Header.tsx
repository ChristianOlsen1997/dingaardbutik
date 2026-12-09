"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./Header.module.css";

export function Header({ homePage = true }: { homePage?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      {/* A full navigation resets the directory, filters and map, even on the homepage. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={`wordmark ${styles.brand}`} href="/" aria-label="dingårdbutik, gå til forsiden">
        <Image className={styles.logo} src="/brand-logo.png" alt="" width={40} height={40} />
        <span>dingårdbutik</span>
      </a>
      <a className="advertising-slot" href="#annoncering" aria-label="Kontakt om ledig annonceplads">
        <strong>Støt lokale gårdbutikker</strong>
        <span>Annoncér her og hjælp flere med at finde dem.</span>
      </a>
      <button className="menu-button" type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((value) => !value)}>
        {open ? "Luk" : "Menu"}
      </button>
      <nav id="site-nav" className={`${open ? "site-nav is-open" : "site-nav"} ${styles.navigation}`} aria-label="Primær navigation">
        <a className={styles.storeLink} href="https://apps.apple.com/dk/app/id6829737371" target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
          <Image src="/images/app-store-icon.webp" alt="" width={22} height={22} />
          <span>Hent i App Store</span>
        </a>
        {!homePage && <Link href="/" onClick={() => setOpen(false)}>Find gårdbutik</Link>}
        <Link href={homePage ? '#om' : '/#om'} onClick={() => setOpen(false)}>Om</Link>
      </nav>
    </header>
  );
}
