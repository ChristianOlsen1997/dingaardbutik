import { repairContentEncoding } from './repair-text-encoding';

export type ProductionClaim = { status: string; source_url?: string | null; note?: string | null; checked_at?: string; source_kind?: string; source_note?: string };
export type FarmContent = {
  farm_id: string;
  intro: string;
  paragraphs: string[];
  production: { organic: ProductionClaim | null; spray_free: ProductionClaim | null; grass_fed: ProductionClaim | null };
  source_url: string | null;
  updated_at?: string;
};
export type ContentFarm = { productSearchText?: string; productCategoryIds?: string[]; id: string; editorial?: FarmContent };

export function parseFarmContent(value: unknown): FarmContent {
  if (!value || typeof value !== 'object') throw new Error('Ugyldigt butiksindhold.');
  const row = value as Record<string, unknown>;
  if (typeof row.farm_id !== 'string' || typeof row.intro !== 'string' || !Array.isArray(row.paragraphs) || !row.paragraphs.every(p => typeof p === 'string') || !row.production || typeof row.production !== 'object') throw new Error('Ugyldigt butiksindhold.');
  const production = row.production as Record<string, unknown>;
  for (const key of ['organic', 'spray_free', 'grass_fed']) {
    const claim = production[key];
    if (claim !== null && (!claim || typeof claim !== 'object' || typeof (claim as ProductionClaim).status !== 'string' || ((claim as ProductionClaim).note != null && typeof (claim as ProductionClaim).note !== 'string'))) throw new Error('Ugyldige filteroplysninger.');
  }
  return repairContentEncoding(row) as unknown as FarmContent;
}
