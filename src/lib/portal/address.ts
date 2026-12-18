import proj4 from "proj4";
import { mapPosition } from "../map-position";
export { mapPosition } from "../map-position";

export type ProfileLocation = {
  address: string; postal_code: string; city: string; region_id: string;
  latitude: number; longitude: number; legacy_map_position: { x: number; y: number };
};
const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase("da");
const invalid = "Adressen kunne ikke findes entydigt. Kontrollér vejnavn, husnummer og postnummer. Der er ikke gemt nogen ændringer.";

export async function resolveProfileAddress(input: { address: string; postal: string; city: string; region: string }, fetcher: typeof fetch = fetch): Promise<ProfileLocation> {
  // KDS's documented public token until authentication is introduced. Configurable for that transition.
  const token = process.env.ADDRESS_LOOKUP_TOKEN || "adressevaelger123";
  async function get(path: string, query: Record<string, string> = {}) {
    const response = await fetcher("https://adressevaelger.dk/" + path + "?" + new URLSearchParams({ ...query, token }), { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Adresseopslaget er midlertidigt utilgængeligt. Prøv igen om lidt. Der er ikke gemt nogen ændringer.");
    return response.json();
  }
  const search = await get("husnumre/soeg", { tekst: input.address + ", " + input.postal });
  const candidates = Array.isArray(search.fund) ? search.fund.filter((hit: {type?: string; id?: string; vejnavn?: string; husnummer?: string}) => hit.type === "husnummer" && typeof hit.id === "string" && /^[a-f0-9-]{36}$/i.test(hit.id) && normalize((hit.vejnavn || "") + " " + (hit.husnummer || "")) === normalize(input.address)) : [];
  if (!candidates.length || candidates.length > 5) throw new Error(invalid);
  const matches: ProfileLocation[] = [];
  for (const candidate of candidates) {
    const { husnummer: house } = await get("husnumre/" + candidate.id);
    if (house?.status !== "3" || house.virkningtil || String(house.postnummer?.postnr) !== input.postal || normalize(house.vejnavn + " " + house.husnummertekst) !== normalize(input.address)) continue;
    const geometry = house.adgangspunkt?.geometri;
    if (geometry?.crs?.properties?.name !== "EPSG:25832" || !Array.isArray(geometry.coordinates) || geometry.coordinates.length !== 2 || !geometry.coordinates.every((value: unknown) => typeof value === "number" && Number.isFinite(value))) throw new Error(invalid);
    const [longitude, latitude] = proj4("+proj=utm +zone=32 +ellps=GRS80 +units=m +no_defs", "EPSG:4326", geometry.coordinates);
    if (!(latitude >= 54.4 && latitude <= 57.9 && longitude >= 7.8 && longitude <= 15.3)) throw new Error(invalid);
    matches.push({ address: house.vejnavn + " " + house.husnummertekst, postal_code: input.postal, city: input.city, region_id: input.region, latitude, longitude, legacy_map_position: mapPosition(longitude, latitude) });
  }
  if (matches.length !== 1) throw new Error(invalid);
  return matches[0];
}
