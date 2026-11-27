const fs = require('node:fs/promises');
const { parseEnv } = require('node:util');
const sharp = require('sharp');
async function main() {
  const env = parseEnv(await fs.readFile('mobile/.env.local', 'utf8'));
  const response = await fetch(env.EXPO_PUBLIC_SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/farms?select=id,name,farm_images(*)&id=in.(krastrupsoegaard,rosenbeck)&published=eq.true', { headers: { apikey: env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw Error(`Database HTTP ${response.status}`);
  const farms = await response.json();
  if (farms.length !== 2 || farms.some(farm => !farm.farm_images?.length)) throw Error('Expected images for both farms');
  const media = {};
  const sources = {};
  for (const farm of farms) {
    const photos = [...farm.farm_images].sort((a, b) => a.sort_order - b.sort_order);
    const folder = `public/images/${farm.id}`;
    await fs.mkdir(folder, { recursive: true });
    media[farm.id] = [];
    sources[farm.id] = [];
    let bytes = 0;
    for (const [index, photo] of photos.entries()) {
      const url = new URL(photo.url);
      if (url.protocol !== 'https:') throw Error('Unexpected image URL');
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw Error(`Image HTTP ${r.status}`);
      const filename = `gaardbillede-${index + 1}.webp`;
      const output = await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${folder}/${filename}`);
      bytes += output.size;
      media[farm.id].push({ src: `/images/${farm.id}/${filename}`, alt: photo.alt_text || photo.caption || `Billede fra ${farm.name}`, width: output.width, height: output.height });
      sources[farm.id].push({ source_id: photo.id, source_url: photo.url, caption: photo.caption, bytes: output.size });
    }
    console.log(farm.name, photos.length, 'billeder;', bytes, 'bytes');
  }
  await fs.writeFile('shared/imported-location-images.json', JSON.stringify(media, null, 2) + '\n');
  await fs.writeFile('research/additions-2026-11-26/additional-image-sources.json', JSON.stringify(sources, null, 2) + '\n');
}
main().catch(() => { console.error('Import failed; no credentials printed.'); process.exitCode = 1; });
