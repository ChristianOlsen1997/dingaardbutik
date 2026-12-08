import records from './raw-milk-records.json';

type RawMilkInfo = { note: string; price: string | null; source_url: string | null; source_name?: string; checked_at: string };
const information: Record<string, RawMilkInfo> = records;
export const rawMilkInfo = (farm: { id: string }): RawMilkInfo | null => information[farm.id] ?? null;
export const hasRawMilk = (farm: { id: string }) => rawMilkInfo(farm) !== null;
