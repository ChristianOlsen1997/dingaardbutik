import { matchesFarmQuery } from "./product-search";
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
// Match complete town names, also when a product is searched with a town name.
export function resolveArea(query: string, codes: Record<string, Point & { name: string }>) {
  const postcode = query.match(/\b\d{4}\b/)?.[0];
  if (postcode && codes[postcode]) return { center: codes[postcode], label: postcode + " " + codes[postcode].name, text: query.replace(postcode, "").trim() };
  const matches = Object.values(codes).filter(area => normalize(area.name) === normalize(query.trim()));
  if (matches.length) return { center: matches[0], label: matches[0].name, text: "" };
  const normalized = normalize(query).trim().replace(/\s+/g, " ");
  const combined = Object.values(codes).filter(area => {
    const town = normalize(area.name);
    return normalized.startsWith(town + " ") || normalized.endsWith(" " + town);
  }).sort((a,b) => b.name.length - a.name.length)[0];
  if (combined) {
    const town = normalize(combined.name);
    const text = normalized.startsWith(town + " ") ? normalized.slice(town.length).trim() : normalized.slice(0,-town.length).trim();
    return {center:combined,label:combined.name,text};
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
  return farms.flatMap(farm => {
    if (!matchesFarmQuery(farm, query, offersOnly)) return [];
    const distance = center && farm.kind !== "webshop" && farm.latitude !== null && farm.longitude !== null
      ? distanceKm(center, { latitude: farm.latitude, longitude: farm.longitude }) : undefined;
    if (center && (distance === undefined || distance > radius)) return [];
    return [{ farm, distance, promoted:hasLocalProductPriority(farm.premium_status,farm.farm_products,query,distance,undefined,offersOnly) }];
  }).sort((a,b) => Number(b.promoted) - Number(a.promoted) || (center ? (a.distance ?? Infinity) - (b.distance ?? Infinity) : 0) || a.farm.name.localeCompare(b.farm.name, "da"));
}
