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
      <button className={`menu-button ${styles.menuButton}`} type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((value) => !value)}>
        {open ? "Luk" : "Menu"}
      </button>
      <nav id="site-nav" className={`${open ? "site-nav is-open" : "site-nav"} ${styles.navigation}`} aria-label="Primær navigation">
        <Link href="/app" onClick={() => setOpen(false)}>
          <span>Hent app</span>
        </Link>
        {!homePage && <Link href="/" onClick={() => setOpen(false)}>Find gårdbutik</Link>}
        <Link className={styles.ownerLink} href="/login" onClick={() => setOpen(false)}>Min Gårdbutik</Link>
        <Link href="/om" onClick={() => setOpen(false)}>Om</Link>
        <div className={styles.social}>
          <a href="https://www.instagram.com/dingaardbutik.dk/" aria-label="Instagram" target="_blank" rel="noopener noreferrer">
            <Image src="/images/footer-instagram.webp" alt="" width={20} height={20} />
          </a>
          <a href="https://www.facebook.com/profile.php?id=61595876462539" aria-label="Facebook" target="_blank" rel="noopener noreferrer">
            <Image src="/images/footer-facebook.png" alt="" width={20} height={20} />
          </a>
        </div>
      </nav>
    </header>
  );
}
