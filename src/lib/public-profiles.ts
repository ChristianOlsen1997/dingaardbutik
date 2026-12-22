import { reviewedHoursFor } from "../../shared/opening-hours";
import type { Location } from "@/types/locations";
import { productSearchText, type FarmProduct } from "../../shared/products";
import type { LocationImage } from "../../shared/location-media";
export type PublicProfile = {
  owner_assortment?: import("../../shared/assortment").OwnerAssortment | null;
  ownerUpdated: boolean;
  premium?: boolean;
  name?: string;
  description?: string;
  location?: { address: string; postalCode: string; city: string; region: import("@/types/regions").RegionId; coordinates: { latitude: number; longitude: number }; mapPosition: { x: number; y: number } };
  logo?: {src: string; dark: boolean};
  phone: string | null;
  website: string | null;
  hours: string | null;
  hoursSource?: string | null;
  images?: LocationImage[];
  products: FarmProduct[];
  productImageBase: string;
};
export function applyPublicProfile<T extends { id: string }>(
  farm: T,
  profile?: PublicProfile,
): T {
  if (!profile) {
    const fallback = reviewedHoursFor(farm.id);
    if (!fallback) return farm;
    return {
      ...farm,
      openingHoursNote: fallback.opening_hours_note || undefined,
      openingHoursSource: fallback.opening_hours_source_url || undefined,
    };
  }
  const products=profile.products || [];
  const withProducts={...farm, owner_assortment:profile.owner_assortment, premium:profile.premium === true, products, productSearchText:productSearchText(products), productCategoryIds:[...new Set(products.filter(p=>p.is_available).flatMap(p=>p.category_ids))]};
  const withHours = {
    ...withProducts,
    openingHoursNote: profile.hours || undefined,
    openingHoursSource: profile.hoursSource || undefined,
  };
  if (!profile.ownerUpdated) return withHours;
  return {
    ...withHours,
    ...(profile.location || {}),
    source: undefined,
    phone: profile.phone || undefined,
    website: profile.website || "",
  };
}

/** Include approved farms added after deployment, retaining editorial fallback records. */
export function mergePublicLocations(fallback: Location[], profiles: Record<string, PublicProfile>): Location[] {
  const known = new Set(fallback.map(farm => farm.id));
  const added: Location[] = Object.entries(profiles).flatMap(([id, profile]) => {
    if (known.has(id) || !profile.location || !profile.name || !profile.description) return [];
    return [{id,kind:"farm",name:profile.name,description:profile.description,...profile.location}];
  });
  return [...fallback, ...added].map(farm => applyPublicProfile(farm, profiles[farm.id]));
}
