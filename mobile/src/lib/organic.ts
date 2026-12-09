import { isOrganic } from "../../../shared/production";
import reviewed from "../../../shared/production/organic-status.json";
import type { ContentFarm } from "../../../shared/content-types";
const registry: Record<string, { note?: string | null }> = reviewed;
export const hasOrganicProducts = isOrganic;
export function organicNote(farm: ContentFarm): string | null {
  return isOrganic(farm) ? (farm.editorial ? farm.editorial.production.organic?.note : registry[farm.id]?.note) ?? null : null;
}
