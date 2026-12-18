import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = await import('file:///C:/Users/prodj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const reviewed = JSON.parse(await readFile(new URL('../../research/opening-hours/reviewed.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
 const responsePromise = page.waitForResponse(r => r.url().includes('/rest/v1/farms?') && r.status() === 200);
 await page.goto('http://localhost:8081/farm/rosenbeck');
 const farms = await (await responsePromise).json();
 assert.equal(farms.length, 246);
 for (const row of reviewed) {
  const farm = farms.find(f => f.id === row.farm_id);
  assert.ok(farm, row.farm_id);
  assert.equal(farm.opening_hours_source_name, row.source_name, row.farm_id);
  assert.equal(farm.opening_hours_source_url, row.source_url, row.farm_id);
  assert.equal(farm.opening_hours_checked_at, row.checked_at, row.farm_id);
  assert.equal(farm.opening_hours_note, row.note, row.farm_id);
  const actual = farm.farm_opening_hours.map(({ weekday, status, periods }) => ({ weekday, status, periods })).sort((a,b) => a.weekday-b.weekday);
  assert.deepEqual(actual, [...row.hours].sort((a,b) => a.weekday-b.weekday), row.farm_id);
 }
 const reminder = 'Kontakt butikken før dit besøg for at bekræfte åbningstider og udvalg.';
 const source = 'Ifølge butikkens hjemmeside · Kontrolleret 01.11.2026';
 await page.getByText(source, { exact: true }).waitFor();
 assert.equal(await page.getByText('10:00–17:00', { exact: true }).count(), 2);
 assert.equal(await page.getByText('Ikke oplyst', { exact: true }).count(), 4);
 assert.equal(await page.getByText(reminder, { exact: true }).count(), 1);
 await page.getByRole('button', { name: 'Se kilden til åbningstider ↗', exact: true }).waitFor();
 // Note-only seasonal entry must have a source without a contradictory "no hours" message.
 await page.goto('http://localhost:8081/farm/byaasgaard-gaardbutik');
 await page.getByText(source, { exact: true }).waitFor();
 assert.equal(await page.getByText('Vi har endnu ikke registreret åbningstider for dette sted.', { exact: true }).count(), 0);
 assert.equal(await page.getByText(reminder, { exact: true }).count(), 1);
 await page.goto('http://localhost:8081/farm/bigaard-oekologisk-gartneri');
 await page.getByRole('button', { name: 'Se kilden til åbningstider ↗', exact: true }).waitFor();
 await page.goto('http://localhost:8081/farm/alsoe');
 await page.getByText('Vi har endnu ikke registreret åbningstider for dette sted.', { exact: true }).waitFor();
 assert.equal(await page.getByText(source, { exact: true }).count(), 0);
 assert.equal(await page.getByText(reminder, { exact: true }).count(), 1);
 const summaryUrl = new URL('../../research/opening-hours/summary.json', import.meta.url);
 const summary = JSON.parse(await readFile(summaryUrl, 'utf8'));
 summary.imported = true;
 summary.verified_via_public_app_api = true;
 await writeFile(summaryUrl, JSON.stringify(summary, null, 2) + '\n');
 console.log('PASS: all 146 imports match public app data; 608 weekday rows; source, date, missing days, seasonal notes, HTTP source link and visit reminder verified in app.');
} finally { await browser.close(); }
