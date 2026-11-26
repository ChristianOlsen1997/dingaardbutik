import reviewed from "../../../shared/production/organic-status.json";
type OrganicRecord = { status: string; source_url?: string | null; note?: string | null };
const registry: Record<string, OrganicRecord> = reviewed;
/** Reviewed product availability, not a claim that the entire farm is certified. */
export function hasOrganicProducts(farm: { id: string }): boolean {
  const status = registry[farm.id]?.status;
  return status === "source-confirmed";
}
export function organicNote(farm: { id: string }): string | null {
  return hasOrganicProducts(farm) ? registry[farm.id]?.note ?? null : null;
}
