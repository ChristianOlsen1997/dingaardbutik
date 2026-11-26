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
// Exact town names avoid moving the map on every partially typed search.
export function resolveArea(query: string, codes: Record<string, Point & { name: string }>) {
  const postcode = query.match(/\b\d{4}\b/)?.[0];
  if (postcode && codes[postcode]) return { center: codes[postcode] as Point, label: postcode + " " + codes[postcode].name, text: query.replace(postcode, "").trim() };
  const matches = Object.values(codes).filter(area => normalize(area.name) === normalize(query.trim()));
  if (matches.length) return { center: matches[0] as Point, label: matches[0].name, text: "" };
  return { center: undefined, label: undefined, text: query };
}
export function findFarms(farms: Farm[], query: string, center?: Point, radius = SEARCH_RADIUS_KM) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return farms.flatMap(farm => {
    const haystack = normalize([farm.name, farm.description, farm.city, farm.postal_code, farm.address, farm.kind === "webshop" ? "online webshop" : ""].join(" "));
    if (!words.every(w => haystack.includes(w))) return [];
    const distance = center && farm.kind !== "webshop" && farm.latitude !== null && farm.longitude !== null
      ? distanceKm(center, { latitude: farm.latitude, longitude: farm.longitude }) : undefined;
    if (center && (distance === undefined || distance > radius)) return [];
    return [{ farm, distance }];
  }).sort((a,b) => (center ? (a.distance ?? Infinity) - (b.distance ?? Infinity) : 0) || a.farm.name.localeCompare(b.farm.name, "da"));
}
