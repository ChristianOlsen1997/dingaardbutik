import organic from "./production/organic-status.json";
import grass from "./production/grass-fed-status.json";
import sprayFree from "./production/spray-free-status.json";
import descriptions from "./production/reviewed-descriptions.json";
import type { ContentFarm, FarmContent } from './content-types';
type RecordInfo = { status: string; source_url?: string | null; note?: string | null };
const organicRecords: Record<string, RecordInfo> = organic;
const grassRecords: Record<string, RecordInfo> = grass;
const sprayFreeRecords: Record<string, RecordInfo> = sprayFree;
const reviewedDescriptions: Record<string, string> = descriptions;
export const isOrganic = (farm: ContentFarm) => (farm.editorial ? farm.editorial.production.organic : organicRecords[farm.id])?.status === "source-confirmed";
export const isGrassFed = (farm: ContentFarm) => (farm.editorial ? farm.editorial.production.grass_fed : grassRecords[farm.id])?.status === "source-confirmed";
export const isSprayFree = (farm: ContentFarm) => (farm.editorial ? farm.editorial.production.spray_free : sprayFreeRecords[farm.id])?.status === "source-confirmed";
export type ProductionSelection = { organic: boolean; sprayFree: boolean; grassFed: boolean };
export const matchesProductionFilters = (farm: ContentFarm, filters: ProductionSelection) =>
  (!filters.organic || isOrganic(farm)) && (!filters.sprayFree || isSprayFree(farm)) && (!filters.grassFed || isGrassFed(farm));
export const sprayFreeInfo = (farm: ContentFarm) => isSprayFree(farm) ? (farm.editorial ? farm.editorial.production.spray_free : sprayFreeRecords[farm.id]) : null;
export const descriptionFor = (farm: ContentFarm & { description: string }) => farm.editorial?.intro ?? reviewedDescriptions[farm.id] ?? farm.description;
export const productionNotes = (farm: ContentFarm) => productionDetails(farm).filter(record => record.note);
export function productionDetails(farm: ContentFarm) {
  const records = farm.editorial?.production;
  return [
    { id: 'spray-free', label: 'Sprøjtefri', ...(records ? records.spray_free : sprayFreeRecords[farm.id]) },
    { id: 'grass-fed', label: 'Græsfodret', ...(records ? records.grass_fed : grassRecords[farm.id]) },
    { id: 'organic', label: 'Økologisk', ...(records ? records.organic : organicRecords[farm.id]) },
  ].filter(record => record.status === 'source-confirmed');
}

export function productionForEditor(farmId: string, content?: Pick<FarmContent, "production"> | null): FarmContent["production"] {
  return content?.production ?? { organic: organicRecords[farmId] ?? null, grass_fed: grassRecords[farmId] ?? null, spray_free: sprayFreeRecords[farmId] ?? null };
}
