import assert from "node:assert/strict";
import { buildSnapshot } from "./prepare-import.mjs";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key || !key.startsWith("sb_publishable_")) throw new Error("Provide the project URL and a publishable key, never a secret key.");
const base = new URL(url);
assert.equal(base.protocol, "https:");
const all = [];
for (let offset = 0; ; offset += 500) {
  const endpoint = new URL("/rest/v1/farms", base);
  endpoint.search = new URLSearchParams({ select: "*,farm_images(*),farm_opening_hours(*)", order: "id", limit: "500", offset: String(offset) }).toString();
  const response = await fetch(endpoint, { headers: { apikey: key }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("Public API verification failed: HTTP " + response.status);
  const rows = await response.json();
  assert.ok(Array.isArray(rows));
  all.push(...rows);
  if (rows.length < 500) break;
}
const expected = buildSnapshot();
assert.equal(all.length, expected.counts.total);
assert.equal(new Set(all.map(farm => farm.id)).size, expected.counts.total);
for (const farm of expected.farms) {
  const actual = all.find(row => row.id === farm.id);
  assert.ok(actual, "Missing farm: " + farm.id);
  for (const [field, value] of Object.entries(farm)) {
    // PostgREST may format float8 with fewer trailing digits; permit only sub-micrometre rounding.
    if ((field === "latitude" || field === "longitude") && typeof value === "number") {
      assert.ok(typeof actual[field] === "number" && Math.abs(actual[field] - value) <= 1e-12, farm.id + ": " + field);
    } else assert.deepEqual(actual[field], value, farm.id + ": " + field);
  }
  assert.equal(actual.published, true);
  assert.ok(Array.isArray(actual.farm_images));
  assert.ok(Array.isArray(actual.farm_opening_hours));
}
console.log("PASS: public API exposes all " + all.length + " imported farms with matching fields and related images/hours.");
