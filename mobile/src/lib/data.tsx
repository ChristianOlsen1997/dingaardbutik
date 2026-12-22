import { AppState } from "react-native";
import { openingHoursFor } from "../../../shared/opening-hours";
import { productSearchText } from "../../../shared/products";
import { loadFarmContent } from "../../../shared/load-farm-content";
import type { FarmContent } from "../../../shared/content-types";
import { withEditorialImages, withEditorialFarms } from './editorial-images';
import descriptions from "../../../shared/production/reviewed-descriptions.json";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Farm, FarmImage, FarmOpeningDay } from "../../../shared/types/farm";
export type AppFarmImage = FarmImage & { local_source?: number; thumbnail_source?: number };
export type AppFarm = Farm & { logo_path?: string | null; editorial?: FarmContent; farm_images?: AppFarmImage[]; farm_opening_hours?: FarmOpeningDay[] };
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const localData = !url && !key;
async function loadFarms(): Promise<AppFarm[]> {
  if (url || key) {
    if (!url || !key) throw new Error("Supabase-forbindelsen er ikke færdigkonfigureret.");
    // Profile text is shared with the website. A content outage must not hide the map.
    const contentRequest = loadFarmContent(url, key).catch(error => {
      console.warn('Fælles profiltekster kunne ikke hentes; bruger de medfølgende tekster.', error);
      return {} as Record<string, FarmContent>;
    });
    const all: AppFarm[] = [];
    for (let offset = 0; ; offset += 500) {
      const response = await fetch(url.replace(/\/$/, "") + "/rest/v1/farms?select=*,premium_status,farm_images(*),farm_opening_hours(*),farm_products(*)&published=eq.true&order=id&limit=500&offset=" + offset,
        { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error("Butikkerne kunne ikke hentes. Prøv igen om lidt.");
      const page: AppFarm[] = await response.json();
      if (!Array.isArray(page) || page.some(f => typeof f.id !== "string" || typeof f.name !== "string")) throw new Error("Butiksdata har et uventet format.");
      all.push(...page);
      if (page.length < 500) break;
    }
    const content = await contentRequest;
    return withEditorialFarms(all).map(withEditorialImages).map(farm => ({...farm,product_search_text:productSearchText(farm.farm_products || [])})).map(farm => content[farm.id]
      ? { ...farm, editorial: content[farm.id], description: content[farm.id].intro }
      : farm);
  }
  if (__DEV__) {
    // Metro cannot lazy-load files outside its app root; keep this require development-only.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { locations } = require("../../../src/data/locations") as typeof import("../../../src/data/locations");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { onlineShops } = require("../../../src/data/online-shops") as typeof import("../../../src/data/online-shops");
    return [...locations, ...onlineShops].map((entry): AppFarm => {
      const physical = entry.kind !== "webshop" ? entry : null;
      const host = entry.website ? new URL(entry.website).hostname : "";
      const facebook = /(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host);
      return {
        id: entry.id, name: entry.name, description: entry.description, kind: physical ? "farm" : "webshop",
        region_id: physical?.region ?? null, address: physical?.address ?? null,
        postal_code: physical?.postalCode ?? null, city: physical?.city ?? null,
        latitude: physical?.coordinates.latitude ?? null, longitude: physical?.coordinates.longitude ?? null,
        phone: entry.phone ?? null, website_url: facebook ? null : entry.website ?? null,
        facebook_url: facebook ? entry.website ?? null : null, source_url: entry.source ?? null,
        legacy_map_position: physical?.mapPosition ?? null, opening_hours_note: entry.openingHoursNote ?? null,
        opening_hours_source_url: entry.openingHoursNote ? entry.source ?? null : null,
        timezone: "Europe/Copenhagen", published: true,
      };
    }).map(withEditorialImages);
  }
  throw new Error("Appen mangler forbindelse til butiksdatabasen.");
}
type Data = { sprayFreeOnly: boolean; setSprayFreeOnly: (value: boolean) => void; grassFedOnly: boolean; setGrassFedOnly: (value: boolean) => void; filtersActive: boolean; clearFilters: () => void; organicOnly: boolean; setOrganicOnly: (value: boolean) => void; farms: AppFarm[]; loading: boolean; error: string | null; reload: () => void };
const Context = createContext<Data>({ sprayFreeOnly: false, setSprayFreeOnly: () => {}, grassFedOnly: false, setGrassFedOnly: () => {}, filtersActive: false, clearFilters: () => {}, organicOnly: false, setOrganicOnly: () => {}, farms: [], loading: true, error: null, reload: () => {} });
export function FarmProvider({ children }: { children: ReactNode }) {
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sprayFreeOnly, setSprayFreeOnly] = useState(false);
  const [grassFedOnly, setGrassFedOnly] = useState(false);
  const filtersActive = organicOnly || sprayFreeOnly || grassFedOnly;
  function clearFilters() { setOrganicOnly(false); setSprayFreeOnly(false); setGrassFedOnly(false); }
  const [farms, setFarms] = useState<AppFarm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;

    let pending = false;
    let lastRefresh = 0;
    function refresh(background = false) {
      if (pending || (background && (localData || Date.now() - lastRefresh < 60000))) return;
      pending = true;
      lastRefresh = Date.now();
      void loadFarms().then(loaded => {
        const overrides: Record<string, string> = descriptions;
        const data = loaded.map(farm => ({
          ...farm,
          ...openingHoursFor(farm),
          description: (!farm.editorial && overrides[farm.id]) || farm.description,
        }));
        if (active) { setFarms(data); setError(null); } })
        .catch(e => { if (active && !background) setError(e instanceof Error ? e.message : "Der opstod en fejl."); })
        .finally(() => { pending = false; if (active) setLoading(false); });
    }
    refresh();
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") refresh(true);
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") refresh(true);
    }, 300000);
    return () => { active = false; subscription.remove(); clearInterval(timer); };
  }, [attempt]);
  return <Context.Provider value={{ sprayFreeOnly, setSprayFreeOnly, grassFedOnly, setGrassFedOnly, filtersActive, clearFilters, organicOnly, setOrganicOnly, farms, loading, error, reload: () => { setLoading(true); setError(null); setAttempt(n => n + 1); } }}>{children}</Context.Provider>;
}
export const useFarms = () => useContext(Context);
