import { farmLogo } from "./farm-logo";
import { mapPosition } from "./map-position";
import type { FarmProduct } from "../../shared/products";
import "server-only";
import { formatOpeningHours, openingHoursFor } from "../../shared/opening-hours";
import type { FarmOpeningDay } from "../../shared/types/farm";
import type { PublicProfile } from "./public-profiles";
export async function readPublicProfiles(
  id?: string,
): Promise<Record<string, PublicProfile>> {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Butiksdata er ikke tilsluttet.");
  const result: Record<string, PublicProfile> = {};
  for (let offset = 0; ; offset += 500) {
    const query = new URLSearchParams({
      select:
        "id,name,description,owner_assortment,premium_status,kind,address,postal_code,city,region_id,latitude,longitude,logo_path,phone,website_url,opening_hours_note,opening_hours_source_name,opening_hours_source_url,opening_hours_checked_at,farm_opening_hours(farm_id,weekday,status,periods),owner_profile_updated_at,gallery_managed,farm_images(id,url,alt_text,caption,sort_order,width,height),farm_products(id,farm_id,name,price_ore,quantity,unit,image_path,category_ids,is_available,updated_at,is_on_offer,previous_price_ore)",
      published: "eq.true",
      order: "id",
      limit: "500",
      offset: String(offset),
    });
    if (id) query.set("id", "eq." + id);
    const response = await fetch(url + "/rest/v1/farms?" + query, {
      headers: { apikey: key },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Butiksdata kunne ikke hentes.");
    const rows = (await response.json()) as {
      owner_assortment: PublicProfile["owner_assortment"];
      id: string; name: string; description: string; premium_status: boolean;
      kind: string; address: string | null; postal_code: string | null; city: string | null;
      region_id: import("@/types/regions").RegionId | null; latitude: number | null; longitude: number | null;
      logo_path: string | null;
      phone: string | null;
      website_url: string | null;
      opening_hours_note: string | null;
      opening_hours_source_name: string | null;
      opening_hours_source_url: string | null;
      opening_hours_checked_at: string | null;
      farm_opening_hours: FarmOpeningDay[];
      owner_profile_updated_at: string | null;
      gallery_managed: boolean;
      farm_products: FarmProduct[];
      farm_images: {
        id: string;
        url: string;
        alt_text: string;
        caption: string | null;
        sort_order: number;
        width: number | null;
        height: number | null;
      }[];
    }[];
    if (!Array.isArray(rows)) throw new Error("Ugyldige butiksdata.");
    for (const row of rows) {
      const images = [...(row.farm_images || [])]
        .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
        .map((p) => ({
          src: p.url.startsWith("https://www.dingaardbutik.dk/images/")
            ? new URL(p.url).pathname
            : p.url,
          alt: p.alt_text,
          caption: p.caption || undefined,
          width: p.width || 1600,
          height: p.height || 900,
        }));
      const hours = openingHoursFor(row);
      result[row.id] = {
        owner_assortment: row.owner_assortment,
        name:row.name,description:row.description,premium:row.premium_status === true,
        logo: farmLogo(row.id,row.logo_path,url),
        products:(row.farm_products || []).filter(p=>p.is_available),
        productImageBase:url,
        ownerUpdated: Boolean(row.owner_profile_updated_at),
        ...(row.kind === "farm" && row.address && row.postal_code && row.city && row.region_id && row.latitude !== null && row.longitude !== null ? { location: { address: row.address, postalCode: row.postal_code, city: row.city, region: row.region_id, coordinates: { latitude: row.latitude, longitude: row.longitude }, mapPosition: mapPosition(row.longitude, row.latitude) } } : {}),
        phone: row.phone,
        website: row.website_url,
        hours: formatOpeningHours(hours),
        hoursSource: hours.opening_hours_source_url,
        ...(row.gallery_managed || images.length ? { images } : {}),
      };
    }
    if (rows.length < 500) return result;
  }
}
