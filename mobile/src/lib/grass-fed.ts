import reviewed from "../../../shared/production/grass-fed-status.json";
const registry: Record<string, { status: string }> = reviewed;
/** Explicit feed claim from the producer; grazing alone does not qualify. */
export function hasGrassFedProducts(farm: { id: string }): boolean {
  return registry[farm.id]?.status === "source-confirmed";
}

export function grassFedInfo(farm: { id: string }): { source_url: string; note: string | null } | null {
  const record = reviewed[farm.id as keyof typeof reviewed];
  return record?.status === "source-confirmed" && record.source_url ? { source_url: record.source_url, note: record.note } : null;
}
