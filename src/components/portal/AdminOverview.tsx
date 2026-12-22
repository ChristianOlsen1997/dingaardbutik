"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { revokeAccess } from "@/app/(portal)/actions";
import { ActionForm, Submit } from "./Forms";
import s from "./AdminOverview.module.css";

type Farm = {
  id: string;
  name: string;
  city: string | null;
  postal_code: string | null;
  address: string | null;
  published: boolean;
  hasOwner: boolean;
};
export type ViewCounts = {
  farm_id: string;
  views_7: number;
  views_30: number;
  views_90: number;
};
type Period = 7 | 30 | 90;
type Panel = "farms" | "visits" | "pending";
const pageSize = 20;
const number = new Intl.NumberFormat("da-DK");
const byName = new Intl.Collator("da").compare;

export function AdminOverview({ farms, visits, web, previewVisits, pending, children }: {
  farms: Farm[] | null;
  visits: ViewCounts[] | null;
  web: (Omit<ViewCounts, "farm_id"> & { farm_id: string | null })[] | null;
  previewVisits?: ViewCounts[] | null;
  pending: number | null;
  children: ReactNode;
}) {
  const [panel, setPanel] = useState<Panel>("farms");
  const [period, setPeriod] = useState<Period>(30);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const [preview, setPreview] = useState(false);
  const counts = preview ? previewVisits : visits;
  const metric = `views_${period}` as const;
  const appViews = new Map(counts?.map(row => [row.farm_id, Number(row[metric])]));
  const webViews = new Map(web?.map(row => [row.farm_id, Number(row[metric])]));
  const sessions = webViews.get(null) ?? 0;
  webViews.delete(null);
  const sum = (values: Iterable<number>) => Array.from(values).reduce((a, b) => a + b, 0);
  const appTotal = sum(appViews.values());
  const webTotal = sum(webViews.values());
  const available = !!counts && (preview || !!web);
  const total = appTotal + (preview ? 0 : webTotal);
  const metrics = [
    ["Besøg på hjemmesiden", web && sessions],
    ["Profilvisninger på hjemmesiden", web && webTotal],
    ["Profilvisninger i appen", counts && appTotal],
    ["Profilvisninger i alt", available ? total : null],
  ] as const;
  const term = search.trim().toLocaleLowerCase("da");
  const rows = (farms ?? []).filter(farm =>
    [farm.name, farm.address, farm.city, farm.postal_code].join(" ").toLocaleLowerCase("da").includes(term)
  ).map(farm => ({ ...farm, views: (appViews.get(farm.id) ?? 0) + (preview ? 0 : webViews.get(farm.id) ?? 0) }))
    .sort((a, b) => (panel === "visits" ? b.views - a.views : 0) || byName(a.name, b.name));

  const cards = [
    { key: "farms", title: "Gårdbutikker", count: farms?.length },
    { key: "visits", title: preview ? "Testvisninger" : "Profilvisninger i alt", count: available ? total : null },
    { key: "pending", title: "Afventer godkendelse", count: pending },
  ] as const;
  return <div className={s.root}>
    <div className={s.cards} role="group" aria-label="Vis oversigt">
      {cards.map(({ key, title, count }) => <button key={key} type="button" aria-pressed={key === panel}
        onClick={() => { setPanel(key); setLimit(pageSize); }}>
        <span>{title}</span>
        <strong>{count == null ? "–" : number.format(count)}</strong>
        {key === "visits" && <small>{period} dage</small>}
      </button>)}
    </div>

    {panel === "pending" ? children : <section className={s.directory}>
      <div className={s.heading}>
        <h2>{panel === "visits" ? "Mest besøgte profiler" : "Alle gårdbutikker"}</h2>
        <div className={s.period} role="group" aria-label="Visninger til og med i dag">
          {([7, 30, 90] as const).map(days => <button type="button" key={days}
            aria-pressed={period === days} onClick={() => setPeriod(days)}>{days} dage</button>)}
        </div>
      </div>
      {!preview && <dl className={s.metrics}>
        {metrics.map(([label, count]) => <div key={label}>
          <dt>{label}</dt>
          <dd>{count == null ? "–" : number.format(count)}</dd>
        </div>)}
      </dl>}
      <div className={s.note}>
        <p>{preview ? "Kun testvisninger fra appen." :
          "I alt er summen af profilåbninger i appen og på hjemmesiden. Samme person kan åbne flere profiler."}</p>
        {!preview && <p>Hjemmesiden tæller fra 22. december 2026 med samtykke. Et nyt besøg starter i en ny fane eller efter 30 minutter uden sideskift. Appen tæller fra 18. december 2026.</p>}
        {previewVisits !== undefined && <label>
          <input type="checkbox" checked={preview} onChange={e => setPreview(e.target.checked)} />
          Vis kun Expo-test
        </label>}
      </div>
      {!available ? <p role="alert" className="portal-message error">Besøgstal kunne ikke hentes. Genindlæs siden for at prøve igen.</p> :
        total === 0 && <p className={s.empty}>{preview ? "Ingen testvisninger i perioden." : "Der er endnu ingen registrerede profilvisninger i perioden."}</p>}
      {!farms ? <p role="alert">Butikkerne kunne ikke hentes. Prøv at genindlæse siden.</p> : <>
        <input aria-label="Søg blandt gårdbutikker" type="search" value={search}
          placeholder="Søg på gårdbutik, adresse, postnummer eller by"
          onChange={e => { setSearch(e.target.value); setLimit(pageSize); }} />
        <div className={s.labels}>
          <span aria-live="polite">{number.format(rows.length)} {rows.length === 1 ? "gårdbutik" : "gårdbutikker"}</span>
          <span>{preview ? "Testvisninger" : "Profilvisninger"} · {period} dage</span>
        </div>
        <ul className={s.rows}>
          {rows.slice(0, limit).map(farm => {
            const path = "/min-gaard/" + encodeURIComponent(farm.id);
            return <li key={farm.id}>
              <Link href={path} prefetch={false} className={s.name}>
                <strong>{farm.name} <span aria-hidden="true">↗</span></strong>
                <span>{[farm.postal_code, farm.city].filter(Boolean).join(" ") || "Onlinebutik"}
                  {!farm.published && " · Skjult"}</span>
              </Link>
              <div className={s.views}>
                <strong>{available ? number.format(farm.views) : "–"}</strong>
                {!preview && <small>
                  App {counts ? number.format(appViews.get(farm.id) ?? 0) : "–"} · Web {web ? number.format(webViews.get(farm.id) ?? 0) : "–"}
                </small>}
              </div>
              <div className={s.actions}>
                <Link prefetch={false} href={path}>Redigér profil</Link>
                <Link prefetch={false} href={path + "/produkter"}>Produkter</Link>
                {farm.hasOwner && <details>
                  <summary>Ejeradgang</summary>
                  <ActionForm action={revokeAccess}>
                    <input name="farm" type="hidden" value={farm.id} />
                    <label className="portal-check">
                      <input name="confirmed" type="checkbox" required /> Fjern nuværende ejers adgang
                    </label>
                    <Submit className="secondary">Fjern adgang</Submit>
                  </ActionForm>
                </details>}
              </div>
            </li>;
          })}
        </ul>
        {!rows.length && <p className={s.empty}>Ingen gårdbutikker matcher din søgning.</p>}
        {limit < rows.length && <button className="portal-button secondary" type="button"
          onClick={() => setLimit(limit + pageSize)}>Vis flere gårdbutikker</button>}
      </>}
    </section>}
  </div>;
}
