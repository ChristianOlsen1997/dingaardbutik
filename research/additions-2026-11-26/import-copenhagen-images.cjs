// Read existing public app images; only write local preview assets.
const fs = require('node:fs/promises');
const { parseEnv } = require('node:util');
const sharp = require('sharp');
async function main() {
  const env = parseEnv(await fs.readFile('mobile/.env.local', 'utf8'));
  const endpoint = env.EXPO_PUBLIC_SUPABASE_URL.replace(/\/$/, '');
  const response = await fetch(endpoint + '/rest/v1/farms?select=id,farm_images(*)&id=eq.copenhagen-goat-milk&published=eq.true', {
    headers: { apikey: env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error(`Database HTTP ${response.status}`);
  const farms = await response.json();
  if (farms.length !== 1 || !farms[0].farm_images?.length) throw Error('No published Copenhagen Goat Milk images found');
  const images = [...farms[0].farm_images].sort((a, b) => a.sort_order - b.sort_order);
  const folder = 'public/images/copenhagen-goat-milk';
  await fs.mkdir(folder, { recursive: true });
  const records = [];
  for (const [index, photo] of images.entries()) {
    const url = new URL(photo.url);
    if (url.protocol !== 'https:') throw Error('Unexpected image URL');
    const result = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!result.ok) throw Error(`Image ${index + 1} HTTP ${result.status}`);
    const input = Buffer.from(await result.arrayBuffer());
    const filename = `gaardbesoeg-${index + 1}.webp`;
    const output = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${folder}/${filename}`);
    records.push({ src: `/images/copenhagen-goat-milk/${filename}`, alt: photo.alt_text || photo.caption || 'Billede fra Copenhagen Goat Milk', width: output.width, height: output.height, source_url: photo.url, source_id: photo.id, caption: photo.caption, bytes: output.size });
  }
  await fs.writeFile('research/additions-2026-11-26/copenhagen-images.json', JSON.stringify(records, null, 2) + '\n');
  const manifestPath = 'shared/location-media.ts';
  const manifest = await fs.readFile(manifestPath, 'utf8');
  const replacement = `  'copenhagen-goat-milk': {\n    videoUrl: 'https://www.facebook.com/reel/2141817236694818',\n    images: ${JSON.stringify(records.map(({src,alt,width,height}) => ({src,alt,width,height})), null, 2).replace(/\n/g, '\n    ')},\n  },`;
  const updated = manifest.replace(/  'copenhagen-goat-milk': \{[\s\S]*?\n?  ?\},(?=\r?\n  'krastrupsoegaard')/, replacement);
  if (updated === manifest) throw Error('Copenhagen media entry did not match; downloaded files retained for review');
  await fs.writeFile(manifestPath, updated);
  console.log(JSON.stringify({ count: records.length, totalBytes: records.reduce((sum, r) => sum + r.bytes, 0), images: records.map(({src,alt,width,height}) => ({src,alt,width,height})) }, null, 2));
}
main().catch(() => { console.error('Image import failed. No credentials printed. Check network access and existing media entry.'); process.exitCode = 1; });
