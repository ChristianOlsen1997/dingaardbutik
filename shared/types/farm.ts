/** Shared discovery contract. Existing web rendering remains unchanged. */
export type FarmRegion = "nordjylland" | "midtjylland" | "syddanmark" | "sjaelland" | "hovedstaden" | "bornholm";
export interface Farm {
  owner_assortment?: import("../assortment").OwnerAssortment | null;
  premium_status?: boolean;
  farm_products?: import("../products").FarmProduct[];
  product_search_text?: string;
  /** Existing URL-friendly ID; never regenerate when renaming a farm. */
  id: string;
  kind: "farm" | "webshop";
  name: string;
  description: string;
  region_id: FarmRegion | null;
  address: string | null;
  postal_code: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  website_url: string | null;
  facebook_url: string | null;
  source_url: string | null;
  /** Coordinates for the existing website SVG only. */
  legacy_map_position: { x: number; y: number } | null;
  opening_hours_note: string | null;
  opening_hours_source_name?: string | null;
  opening_hours_source_url?: string | null;
  opening_hours_checked_at?: string | null;
  timezone: "Europe/Copenhagen";
  published: boolean;
  gallery_managed?: boolean;
}
/** Missing day means unknown, never closed. ISO weekdays, local HH:mm times. */
export interface FarmOpeningDay {
  farm_id: string;
  weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  status: "open" | "closed" | "appointment" | "all_day";
  periods: { opens: string; closes: string }[];
}
export interface FarmImage {
  id: string;
  farm_id: string;
  url: string;
  alt_text: string;
  caption: string | null;
  sort_order: number;
}
