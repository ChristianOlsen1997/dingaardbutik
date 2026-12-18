import { createFarmMatcher } from "./product-search";
import { hasLocalProductPriority } from "./product-priority";
import type { Farm } from "./types/farm";
export type Point = { latitude: number; longitude: number };
export const SEARCH_RADIUS_KM = 50;
export const normalize = (text: string) => text.toLowerCase().replaceAll("æ", "ae").replaceAll("ø", "oe").replaceAll("å", "aa").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function distanceKm(a: Point, b: Point) {
  const rad = (v: number) => v * Math.PI / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}
type PostalCodes = Record<string, Point & { name: string }>;

// The postcode catalogue stays the same while the user types.
function indexTowns(codes: PostalCodes) {
  const exact = new Map<string, PostalCodes[string]>();
  const towns = Object.values(codes).map(area => {
    const town = normalize(area.name);
    if (!exact.has(town)) exact.set(town, area);
    return { area, town };
  });
  return { exact, longestFirst: towns.sort((a, b) => b.area.name.length - a.area.name.length) };
}
const townIndexes = new WeakMap<PostalCodes, ReturnType<typeof indexTowns>>();

// Match complete town names, also when a product is searched with a town name.
export function resolveArea(query: string, codes: PostalCodes) {
  const postcode = query.match(/\b\d{4}\b/)?.[0];
  if (postcode && codes[postcode]) return { center: codes[postcode], label: postcode + " " + codes[postcode].name, text: query.replace(postcode, "").trim() };
  if (!query.trim()) return { center: undefined, label: undefined, text: query };
  let index = townIndexes.get(codes);
  if (!index) {
    index = indexTowns(codes);
    townIndexes.set(codes, index);
  }
  const term = normalize(query.trim());
  const exact = index.exact.get(term);
  if (exact) return { center: exact, label: exact.name, text: "" };
  const normalized = term.replace(/\s+/g, " ");
  const combined = normalized.includes(" ") && index.longestFirst.find(({ town }) =>
    normalized.startsWith(town + " ") || normalized.endsWith(" " + town)
  );
  if (combined) {
    const { town, area } = combined;
    const text = normalized.startsWith(town + " ") ? normalized.slice(town.length).trim() : normalized.slice(0,-town.length).trim();
    return { center: area, label: area.name, text };
  }
  // Postal districts have a suffix, but people also search by the city alone.
  for (const [town, code] of [["aarhus", "8000"], ["odense", "5000"], ["koebenhavn", "1050"]]) {
    const center = codes[code];
    if (!center) continue;
    if (normalized === town) return { center, label: center.name, text: "" };
    if (normalized.startsWith(town + " ")) return { center, label: center.name, text: normalized.slice(town.length + 1) };
    if (normalized.endsWith(" " + town)) return { center, label: center.name, text: normalized.slice(0, -town.length - 1) };
  }
  return { center: undefined, label: undefined, text: query };
}
export function findFarms(farms: Farm[], query: string, center?: Point, radius = SEARCH_RADIUS_KM, offersOnly = false) {
  const matches = createFarmMatcher(query, offersOnly);
  return farms.flatMap(farm => {
    if (!matches(farm)) return [];
    const distance = center && farm.kind !== "webshop" && farm.latitude !== null && farm.longitude !== null
      ? distanceKm(center, { latitude: farm.latitude, longitude: farm.longitude }) : undefined;
    if (center && (distance === undefined || distance > radius)) return [];
    return [{ farm, distance, promoted:hasLocalProductPriority(farm.premium_status,farm.farm_products,query,distance,undefined,offersOnly) }];
  }).sort((a,b) => Number(b.promoted) - Number(a.promoted) || (center ? (a.distance ?? Infinity) - (b.distance ?? Infinity) : 0) || a.farm.name.localeCompare(b.farm.name, "da"));
}
