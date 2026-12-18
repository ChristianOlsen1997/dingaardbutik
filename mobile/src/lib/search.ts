import { useMemo, useState } from "react";
import postalCodes from "../../../src/data/postal-codes.json";
import { findFarms, resolveArea, normalize, SEARCH_RADIUS_KM, type Point } from "../../../shared/discovery";
import { productQuery, productSuggestions } from "../../../shared/product-search";
import { matchesProductionFilters } from "../../../shared/production";
import { useFarms } from "./data";

const areas = Object.entries(postalCodes).map(([code, area]) => ({
  code, name: area.name, normalized: normalize(area.name),
}));
export function useFarmSearch(query: string, position?: Point, mode: "nearby" | "map" = "nearby") {
  const { farms: allFarms, organicOnly, sprayFreeOnly, grassFedOnly, offersOnly } = useFarms();
  const farms = useMemo(() => allFarms.filter(farm => matchesProductionFilters(farm, { organic: organicOnly, sprayFree: sprayFreeOnly, grassFed: grassFedOnly })), [allFarms, organicOnly, sprayFreeOnly, grassFedOnly]);
  const [committed, setCommitted] = useState("");
  const input = query.trim();
  const area = resolveArea(query, postalCodes);
  const numeric = /^\d+$/.test(input);
  const suggestions = useMemo(() => {
    if (!input || area.center) return [];
    const term = normalize(input);
    const seen = new Set<string>();
    const places = areas.filter(a => {
      if (numeric) return a.code.startsWith(term);
      if (!a.normalized.startsWith(term) || seen.has(a.normalized)) return false;
      seen.add(a.normalized);
      return true;
    })
      .slice(0, 5);
    if (numeric) return places;
    const matches = farms.filter(farm => normalize(farm.name).includes(term))
      .sort((a, b) => Number(normalize(b.name).startsWith(term)) - Number(normalize(a.name).startsWith(term)) || a.name.localeCompare(b.name, "da"))
      .slice(0, places.length ? 3 : 5)
      .map(farm => ({ code: "", name: farm.name, farmId: farm.id }));
    const products = productSuggestions(input).map(category => ({code: "", name: category.label, value: category.label}));
    return [...products, ...matches, ...places].slice(0, 5);
  }, [input, numeric, area.center, farms]);
  const pending = (numeric && !area.center) || (!area.center && suggestions.some(suggestion => suggestion.code !== ""));
  // Keep the last completed search visible while a location is being entered.
  if (!pending && committed !== query) setCommitted(query);
  const activeArea = useMemo(() => resolveArea(pending ? committed : query, postalCodes), [pending, committed, query]);
  const center = activeArea.center ?? position;
  const results = useMemo(() => findFarms(farms, activeArea.text, center, mode === "map" && !offersOnly && !productQuery(activeArea.text).requirements.length ? Infinity : SEARCH_RADIUS_KM, offersOnly), [farms, activeArea.text, center, mode, offersOnly]);
  const hint = numeric && !area.center
    ? input.length < 4 ? "Skriv alle 4 cifre i postnummeret." : "Postnummeret blev ikke fundet. Prøv et andet postnummer eller en by."
    : pending ? "Vælg en gårdbutik eller by, eller skriv videre." : undefined;
  return { results, center, label: activeArea.label ?? "din placering", suggestions, hint, pending };
}
