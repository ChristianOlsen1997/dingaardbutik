import type { RegionId } from "@/types/regions";

export type MapPosition = {
  x: number;
  y: number;
};

export type Location = {
  owner_assortment?: import("../../shared/assortment").OwnerAssortment | null;
  premium?: boolean;
  products?: import('../../shared/products').FarmProduct[];
  productSearchText?: string;
  productCategoryIds?: string[];
  editorial?: import('../../shared/content-types').FarmContent;
  kind?: "farm";
  id: string;
  name: string;
  region: RegionId;
  address: string;
  postalCode: string;
  city: string;
  phone?: string;
  website?: string;
  mapPosition: MapPosition;
  coordinates: { latitude: number; longitude: number };
  description: string;
  source?: string;
  openingHoursNote?: string;
  openingHoursSource?: string;
};

export type OnlineShop = {
  owner_assortment?: import("../../shared/assortment").OwnerAssortment | null;
  premium?: boolean;
  products?: import('../../shared/products').FarmProduct[];
  productSearchText?: string;
  productCategoryIds?: string[];
  editorial?: import('../../shared/content-types').FarmContent;
  kind: "webshop";
  id: string;
  name: string;
  description: string;
  website: string;
  phone?: string;
  source?: string;
  openingHoursNote?: string;
  openingHoursSource?: string;
};

export type DirectoryEntry = Location | OnlineShop;
