"use client";

import { usePathname } from "next/navigation";
import { Suspense, useRef, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";

const storageKey = "dingaardbutik-statistics-v1";
const changedEvent = "dingaardbutik-consent-changed";
const settingsEvent = "dingaardbutik-consent-settings";
const lifetime = 180 * 24 * 60 * 60 * 1000;
let sessionChoice: "accepted" | "rejected" | null = null;

function getChoice(): "accepted" | "rejected" | null {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (value && (value.choice === "accepted" || value.choice === "rejected") && typeof value.at === "number" && Date.now() - value.at < lifetime) return value.choice;
  } catch { /* With blocked storage, remember the choice only for this visit. */ }
  return sessionChoice;
}

function subscribe(callback: () => void) {
  const notify = () => callback();
  window.addEventListener("storage", notify);
  window.addEventListener(changedEvent, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changedEvent, notify);
  };
}

export function StatisticsSettingsButton() {
  return <button className="text-button" type="button" onClick={() => window.dispatchEvent(new Event(settingsEvent))}>Cookie- og statistikvalg</button>;
}

const activityKey = "dingaardbutik-last-visit";
let lastActivity = 0;
const privatePath = /^\/(login|min-gaard|admin|auth)(\/|$)/;

function WebStatistics() {
  const path = usePathname();
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (!path || previous.current === path || getChoice() !== "accepted") return;
    previous.current = path;
    if (privatePath.test(path)) return;
    const now = Date.now();
    let last = lastActivity;
    try {
      last = Number(sessionStorage.getItem(activityKey));
      sessionStorage.setItem(activityKey, String(now));
    } catch { /* Use in-memory activity when browser storage is blocked. */ }
    lastActivity = now;
    const visit = !last || now - last >= 30 * 60 * 1000;
    const slug = /^\/gaardbutik\/([^/]+)\/?$/.exec(path)?.[1];
    let farm = null;
    if (slug) {
      try { farm = decodeURIComponent(slug); } catch { /* Ignore malformed paths. */ }
    }
    if (!visit && !farm) return;
    void fetch("/api/web-statistics", {
      method: "POST", credentials: "omit", keepalive: true, referrerPolicy: "origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visit, farm }),
    }).catch(() => undefined);
  }, [path]);
  return null;
}

export function PrivacyControls() {
  const choice = useSyncExternalStore(subscribe, getChoice, () => null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener(settingsEvent, open);
    return () => window.removeEventListener(settingsEvent, open);
  }, []);

  function choose(next: "accepted" | "rejected") {
    const previous = getChoice();
    sessionChoice = next;
    if (next === "rejected") {
      lastActivity = 0;
      try { sessionStorage.removeItem(activityKey); } catch { /* Storage blocked. */ }
    }
    try { localStorage.setItem(storageKey, JSON.stringify({ choice: next, at: Date.now() })); } catch { /* Statistics remain optional even if storage is unavailable. */ }
    setSettingsOpen(false);
    window.dispatchEvent(new Event(changedEvent));
    // Reload after withdrawal so the already loaded analytics script is removed.
    if (previous === "accepted" && next === "rejected") window.location.reload();
  }

  return <>
    {choice === "accepted" && <Suspense fallback={null}><WebStatistics /></Suspense>}
    {choice === "accepted" && <Analytics beforeSend={(event) => {
      if (getChoice() !== "accepted") return null;
      const url = new URL(event.url);
      if (privatePath.test(url.pathname)) return null;
      url.search = "";
      url.hash = "";
      return { ...event, url: url.toString() };
    }} />}
    {(choice === null || settingsOpen) && <section className="consent-banner" aria-labelledby="consent-heading">
      <div><h2 id="consent-heading">Må vi måle besøg?</h2><p>Vi bruger valgfri Vercel Web Analytics til besøgsstatistik. Vi tæller besøg og åbninger af gårdprofiler. Vercel måler blandt andet sidevisninger, enhedstype og omtrentligt område uden statistikcookies. Statistik indlæses først, hvis du accepterer. Siden fungerer også uden.</p><p>Dit valg gemmes i din browser i 180 dage. Du kan ændre det via “Cookie- og statistikvalg” nederst på siden. <Link href="/privatliv#statistik">Læs om privatliv og statistik</Link>.</p></div>
      <div className="consent-actions"><button type="button" onClick={() => choose("rejected")}>Afvis statistik</button><button type="button" onClick={() => choose("accepted")}>Acceptér statistik</button>{choice !== null && <button className="text-button" type="button" onClick={() => setSettingsOpen(false)}>Luk uden ændringer</button>}</div>
    </section>}
  </>;
}
