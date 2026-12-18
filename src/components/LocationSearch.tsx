"use client";

import { ProductionFilters, useProductionFilters } from "./ProductionFilters";
import { useId, useState } from "react";
import { useDirectoryContent } from './DirectoryContent';
import styles from "./LocationSearch.module.css";
import { LocationItem } from "@/components/LocationItem";
import { onlineShops } from "@/data/online-shops";
import { ProductResults } from "./ProductResults";
import productStyles from "./ProductResults.module.css";
import { productResults } from "@/lib/product-results";
import { ProductSelect } from "./ProductSelect";
import { RegionSelect } from "./RegionSelect";
import { regions, regionArea } from "@/data/regions";
import type { DirectoryEntry } from "@/types/locations";
import type { RegionId } from "@/types/regions";
import { ProductHints, matchingGoods } from "./ProductHints";
import { searchLocations } from "@/lib/location-search";

export function LocationSearch({ regionId, onLocationSelect, query, onQueryChange, selectedId, onRegionSelect, pinnedId, showAll = false }: {
  regionId?: RegionId;
  showAll?: boolean;
  onRegionSelect?: (regionId: RegionId | null) => void;
  onLocationSelect: (entry: DirectoryEntry | null) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selectedId: string | null;
  pinnedId?: string | null;
}) {
  const inputId = useId();
  const [page, setPage] = useState({ scope: "", count: 10 });
  const filters = useProductionFilters();
  const { productsOnly } = filters;
  const {enrich,locations,profiles,productStatus} = useDirectoryContent();
  const searching = query.trim().length > 0;
  const region = regions.find((region) => region.id === regionId);
  const area = region ? regionArea(region) : "i hele Danmark";
  const entries: DirectoryEntry[] = [...locations, ...onlineShops].map(enrich).filter(filters.accepts);
  const { matches, postcode, center, productQuery } = searchLocations(entries, query, regionId, filters.productCategory || undefined, filters.offersOnly);
  const orderedMatches = pinnedId
    ? [...matches.filter(({ location }) => location.id === pinnedId), ...matches.filter(({ location }) => location.id !== pinnedId)]
    : matches;
  const scopeKey = JSON.stringify([productsOnly, regionId, query, filters.organic, filters.sprayFree, filters.grassFed, filters.offersOnly, filters.productCategory, pinnedId]);
  const visibleCount = page.scope === scopeKey ? page.count : 10;
  const visibleMatches = orderedMatches.slice(0, visibleCount);
  const goods = productsOnly ? productResults(orderedMatches, productQuery, filters.productCategory, filters.offersOnly) : [];
  const count = productsOnly ? goods.length : matches.length;
  const shown = Math.min(count, visibleCount);
  const resultLabel = productsOnly ? `${count} ${count === 1 ? "vare" : "varer"}` : `${matches.length} ${matches.length === 1 ? "gårdbutik" : "gårdbutikker"}`;

  function changeQuery(value: string) {
    onQueryChange(value);
    onLocationSelect(null);
  }

  return (
    <div className="location-search">
      <div className={productStyles.mode} role="group" aria-label="Søg efter" data-products={productsOnly}>
        {[false, true].map(value => <button key={String(value)} type="button" aria-pressed={productsOnly === value}
          onClick={() => {
            if (value === productsOnly) return;
            filters.setProductsOnly(value);
            filters.setOffersOnly(false);
            onLocationSelect(null);
          }}>{value ? "Varer" : "Gårdbutikker"}</button>)}
      </div>
      <div className={onRegionSelect ? styles.searchRow : undefined}>
        <div className={styles.searchColumn}>
          <label htmlFor={inputId}>Søg {area}</label>
          <div className="search-field">
            <input id={inputId} type="search" value={query} onChange={(event) => changeQuery(event.target.value)} placeholder={productsOnly ? "Vare, by eller postnr." : "Butik, vare eller by"} aria-describedby={`${inputId}-status`} />
            {query && <button type="button" onClick={() => changeQuery("")} aria-label="Ryd søgning">Ryd</button>}
          </div>
        </div>
        {onRegionSelect && <RegionSelect value={regionId ?? (showAll ? null : undefined)} onChange={onRegionSelect} /> }
      </div>
      <ProductHints query={query} productQuery={productQuery} onChoose={changeQuery} />
      <ProductSelect onChange={() => onLocationSelect(null)} />
      <div className={styles.actions}>
        <ProductionFilters onChange={() => onLocationSelect(null)} />
      </div>
      {center && <div className="postcode-options"><p>Butikker inden for 50 km af {postcode} {center.name}. Afstande er i luftlinje fra postnummerets omtrentlige centrum{regionId ? ", inden for den valgte region" : ""}.</p></div>}
      <h2 id={`${inputId}-status`} className={styles.resultsHeading} aria-live="polite" aria-atomic="true">
        {productsOnly && productStatus !== "ready"
          ? (productStatus === "loading" ? "Henter varer…" : "Varerne kunne ikke opdateres. Prøv igen senere.")
          : `${resultLabel} ${area}`}
      </h2>
      {(showAll || regionId || searching || filters.active) && <div className="location-list">
        {productsOnly ? <ProductResults items={goods.slice(0, visibleCount)} selectedId={selectedId} imageBase={id => profiles[id].productImageBase} /> : visibleMatches.map(({ location, distance, promoted }) => <LocationItem goods={matchingGoods(location, productQuery, filters.productCategory, filters.offersOnly)} key={location.id} location={location} distance={distance} promoted={promoted} expanded={selectedId === location.id} onExpandedChange={(item, expanded) => onLocationSelect(expanded ? item : null)} />)}
        {visibleCount < count && <button className="load-more-shops" type="button" onClick={() => setPage({ scope: scopeKey, count: visibleCount + 10 })}>Hent flere <span>Viser {shown} af {count}</span></button>}
        {productsOnly && productStatus === "ready" && count === 0 && <div className="empty-state">
          <p>{filters.offersOnly ? "Ingen tilbud lige nu. Slå Kun tilbud fra for at se alle matchende varer." :
            searching || filters.productCategory || regionId || filters.organic || filters.grassFed || filters.sprayFree
            ? "Ingen varer matcher din søgning. Prøv en anden vare eller færre filtre."
            : "Gårdbutikkerne har endnu ikke lagt varer op."}</p>
        </div>}
        {!productsOnly && matches.length === 0 && <div className="empty-state"><p>{center ? "Vi har endnu ingen registrerede butikker, der matcher inden for 50 km. Prøv en by eller se hele regionen." : postcode ? "Postnummeret kunne ikke matches med en butik i oversigten. Prøv en by eller vælg en region på kortet." : "Ingen registrerede gårdbutikker matcher din søgning. Prøv et andet navn, en by eller en vare."}</p><p>Det betyder ikke, at der ikke findes gårdbutikker i området.</p><a href="mailto:info@dingaardbutik.dk?subject=Forslag%20til%20g%C3%A5rdbutik">Foreslå en gårdbutik ↗</a></div>}
      </div>}
    </div>
  );
}
