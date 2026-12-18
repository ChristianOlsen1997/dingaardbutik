import { useMemo } from "react";
import { availableProducts } from "../../../shared/assortment";
import postalCodes from "../../../src/data/postal-codes.json";
import { findFarms, resolveArea, normalize, SEARCH_RADIUS_KM, type Point } from "../../../shared/discovery";
import { productQuery, productSuggestions } from "../../../shared/product-search";
import { matchesProductionFilters } from "../../../shared/production";
import { useFarms } from "./data";

const areas = Object.entries(postalCodes).map(([code, area]) => ({
  code, name: area.name, normalized: normalize(area.name),
}));
type SearchOptions =
  | { mode: "map"; submittedQuery: string }
  | { mode: "nearby" | "products"; offersOnly: boolean };

export function useFarmSearch(query: string, position: Point | undefined, options: SearchOptions) {
  const { mode } = options;
  const { farms: allFarms, organicOnly, sprayFreeOnly, grassFedOnly } = useFarms();
  const offersOnly = options.mode === "products" && options.offersOnly;
  const farms = useMemo(() => allFarms.filter(farm =>
    matchesProductionFilters(farm, { organic: organicOnly, sprayFree: sprayFreeOnly, grassFed: grassFedOnly }) &&
    (mode !== "products" || availableProducts(farm).some(product => !offersOnly || product.is_on_offer))
  ), [allFarms, organicOnly, sprayFreeOnly, grassFedOnly, mode, offersOnly]);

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
    const products = productSuggestions(input).map(category => ({ code: "", name: category.label, value: category.label }));
    if (mode === "products") return products.filter(product => normalize(product.name) !== term);
    const matches = farms.filter(farm => normalize(farm.name).includes(term))
      .sort((a, b) => Number(normalize(b.name).startsWith(term)) - Number(normalize(a.name).startsWith(term)) || a.name.localeCompare(b.name, "da"))
      .slice(0, places.length ? 3 : 5)
      .map(farm => ({ code: "", name: farm.name, farmId: farm.id }));
    return [...products, ...matches, ...places].slice(0, 5);
  }, [input, numeric, area.center, farms, mode]);
  const pending = (numeric && !area.center) || (mode === "map" && !area.center && suggestions.some(suggestion => suggestion.code !== ""));
  // While typing on the map only suggestions change. The pins follow the submitted search.
  const mapQuery = options.mode === "map" ? options.submittedQuery : null;
  const mapArea = mapQuery === null ? null : resolveArea(mapQuery, postalCodes);
  const activeArea = mapArea ?? area;
  const center = activeArea.center ?? position;
  const results = useMemo(() => findFarms(farms, activeArea.text, center, mode === "map" && !productQuery(activeArea.text).requirements.length ? Infinity : SEARCH_RADIUS_KM, offersOnly), [farms, activeArea.text, center, mode, offersOnly]);
  const hint = numeric && !area.center
    ? input.length < 4 ? "Skriv alle 4 cifre i postnummeret." : "Postnummeret blev ikke fundet. Prøv et andet postnummer eller en by."
    : pending ? "Vælg en gårdbutik eller by, eller skriv videre." : undefined;
  return { results, center, text: activeArea.text, label: activeArea.label ?? "din placering", suggestions, hint, pending };
}
