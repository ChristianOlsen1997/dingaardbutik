import { hasLocalProductPriority } from "../../shared/product-priority";
import { matchesFarmQuery } from "../../shared/product-search";
import postalCodes from "../data/postal-codes.json";
import { resolveArea } from "../../shared/discovery";
import type { DirectoryEntry } from "@/types/locations";
import type { RegionId } from "@/types/regions";

export function normalize(value: string) {
  return value.toLocaleLowerCase("da").replaceAll("æ", "ae").replaceAll("ø", "oe").replaceAll("å", "aa").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function searchLocations(entries: DirectoryEntry[], query: string, regionId?: RegionId, productCategory?: string, offersOnly = false) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const postcode = terms.find((term) => /^\d{4}$/.test(term));
  const {center,text:productQuery} = resolveArea(query,postalCodes);
  const textTerms = normalize(productQuery).trim().split(/\s+/).filter(Boolean);
  const matches = entries.flatMap<{ location: DirectoryEntry; distance: number | undefined; promoted: boolean }>((location) => {
    if (regionId && (location.kind === "webshop" || location.region !== regionId)) return [];
    if (!matchesFarmQuery(location, productQuery, offersOnly, productCategory)) return [];
    if (center) {
      if (location.kind === "webshop") return [];
      const distance = distanceKm(center, location.coordinates);
      if (distance > 50) return [];
      return [{ location, distance, promoted:hasLocalProductPriority(location.premium,location.products,textTerms.join(" "),distance,productCategory,offersOnly) }];
    }
    return [{ location, distance: undefined, promoted:false }];
  }).sort((a, b) => Number(b.promoted)-Number(a.promoted) || (center ? (a.distance ?? 0) - (b.distance ?? 0) : 0) || a.location.name.localeCompare(b.location.name, "da"));
  return { matches, postcode, center, productQuery };
}
