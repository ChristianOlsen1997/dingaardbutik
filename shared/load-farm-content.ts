import { parseFarmContent, type FarmContent } from './content-types';

/** Public read key only. This module never writes to Supabase. */
export async function loadFarmContent(url: string, key: string, farmId?: string, fetcher: typeof fetch = fetch): Promise<Record<string, FarmContent>> {
  const records: Record<string, FarmContent> = {};
  for (let offset = 0; ; offset += 500) {
    const query = 'select=farm_id,intro,paragraphs,production,source_url,updated_at&published=eq.true&order=farm_id&limit=500&offset=' + offset + (farmId ? '&farm_id=eq.' + encodeURIComponent(farmId) : '');
    const response = await fetcher(url.replace(/\/$/, '') + '/rest/v1/farm_content?' + query, { headers: { apikey: key }, cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Fælles butiksindhold kunne ikke hentes (HTTP ' + response.status + ').');
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error('Ugyldigt butiksindhold.');
    for (const value of rows) { const row = parseFarmContent(value); records[row.farm_id] = row; }
    if (rows.length < 500) return records;
  }
}
