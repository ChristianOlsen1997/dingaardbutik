import 'server-only';
import { loadFarmContent } from '../../shared/load-farm-content';
import type { FarmContent } from '../../shared/content-types';

export async function readFarmContent(farmId?: string): Promise<Record<string, FarmContent>> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Hjemmesidens Supabase-forbindelse er ikke konfigureret.');
  return loadFarmContent(url,key,farmId);
}
