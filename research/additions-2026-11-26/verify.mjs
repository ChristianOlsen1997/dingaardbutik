import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const base='http://localhost:3014';
const entries=JSON.parse(await fs.readFile('research/additions-2026-11-26/entries.json','utf8'));
for(const entry of entries) {
  const r=await fetch(`${base}/gaardbutik/${entry.id}`);
  assert.equal(r.status,200,entry.id);
  const html=await r.text();
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert.equal(schema.name,entry.name);
  assert.equal(schema.address.streetAddress,entry.address);
  assert.equal(schema.geo.latitude,entry.coordinates.latitude);
  assert(html.includes(`rel="canonical" href="https://www.dingaardbutik.dk/gaardbutik/${entry.id}"`));
  if(entry.id==='vestermark-skovlandbrug') {
    assert.equal(schema.image.length,6);
    assert(html.includes('ikke alle varer er økologisk certificerede'));
    assert.equal((html.match(/class="production-badge"/g)??[]).length,0);
    for(const url of schema.image)assert.equal((await fetch(base+new URL(url).pathname)).status,200);
  }
  console.log('Profile, canonical, address and geo OK:',entry.id);
}
for(const [id,reel] of [['copenhagen-goat-milk','2141817236694818'],['krastrupsoegaard','1474408214656370']]) {
  const html=await (await fetch(`${base}/gaardbutik/${id}`)).text();
  assert(html.includes(`https://www.facebook.com/reel/${reel}`));
  assert(html.includes('Se vores besøg på Facebook'));
  console.log('Video OK:',id);
}
assert.equal((await fetch(`${base}/gaardbutik/not-a-real-farm`)).status,404);
const sitemap=await(await fetch(`${base}/sitemap.xml`)).text();
for(const e of entries)assert(sitemap.includes(`/gaardbutik/${e.id}`));
console.log('Sitemap and unknown-profile 404 OK');
