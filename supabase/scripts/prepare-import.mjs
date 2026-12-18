import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../../", import.meta.url));
// Parse literal data only; never execute application/source code.
function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNumericLiteral(node)) {
    return ts.isNumericLiteral(node) ? Number(node.text) : node.text;
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map(p => {
    if (!ts.isPropertyAssignment(p) || !("text" in p.name)) throw new Error("Unsupported data property");
    return [p.name.text, literal(p.initializer)];
  }));
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) return -literal(node.operand);
  throw new Error("Non-literal source data: migration stopped");
}
export function readDataset(file, name) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), "utf8"), ts.ScriptTarget.Latest, true);
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const d of statement.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.name.text === name && d.initializer) return literal(d.initializer);
    }
  }
  throw new Error("Dataset not found: " + name);
}
export function isFacebook(url) {
  const host = new URL(url).hostname.toLowerCase();
  return ["facebook.com", "fb.com", "fb.me"].some(domain => host === domain || host.endsWith("." + domain));
}
export function convertFarm(entry) {
  const online = entry.kind === "webshop";
  const facebook = entry.website ? isFacebook(entry.website) : false;
  return {
    id: entry.id, kind: online ? "webshop" : "farm", name: entry.name,
    description: entry.description, region_id: entry.region ?? null,
    address: entry.address ?? null, postal_code: entry.postalCode ?? null,
    city: entry.city ?? null, latitude: entry.coordinates?.latitude ?? null,
    longitude: entry.coordinates?.longitude ?? null, phone: entry.phone ?? null,
    website_url: facebook ? null : entry.website ?? null,
    facebook_url: facebook ? entry.website : null, source_url: entry.source ?? null,
    legacy_map_position: entry.mapPosition ?? null, opening_hours_note: null,
    timezone: "Europe/Copenhagen", published: true,
  };
}
export function buildSnapshot() {
  const physical = readDataset("src/data/locations.ts", "locations");
  const online = readDataset("src/data/online-shops.ts", "onlineShops");
  const originals = [...physical, ...online];
  const ids = originals.map(x => x.id);
  if (new Set(ids).size !== ids.length) throw new Error("Duplicate source IDs");
  const regions = readDataset("src/data/regions.ts", "regions");
  const geocodes = JSON.parse(fs.readFileSync(path.join(root, "research/geocoded-locations.json"), "utf8"));
  const farms = originals.map(convertFarm);
  for (const f of farms) {
    if (!f.id || !f.name || !f.description) throw new Error("Missing required data: " + f.id);
    if (f.kind === "farm" && (!regions.some(r => r.id === f.region_id)
      || !f.address || !/^\d{4}$/.test(f.postal_code) || !f.city
      || !Number.isFinite(f.latitude) || !Number.isFinite(f.longitude)
      || f.latitude < -90 || f.latitude > 90 || f.longitude < -180 || f.longitude > 180)) {
      throw new Error("Invalid address/coordinates: " + f.id);
    }
  }
  return {
    format: 1,
    counts: { physical: physical.length, online: online.length, total: farms.length },
    source_sha256: crypto.createHash("sha256").update(JSON.stringify({ originals, regions, geocodes })).digest("hex"),
    regions, farms,
    sources: originals.map(original => ({
      farm_id: original.id, original,
      geocoding: geocodes.find(g => g.id === original.id) ?? null,
    })),
  };
}
const sqlJson = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
export function buildImportSql(snapshot) {
  // A replay does not overwrite corrections. Any drift aborts the complete transaction.
  const payload = sqlJson(snapshot);
  const columns = Object.keys(snapshot.farms[0]).join(", ");
  return `-- Generated from source SHA256: ${snapshot.source_sha256}
-- Run only after the schema migration, using the database owner.
begin;
set local extra_float_digits = 3;
create temporary table import_payload(data jsonb) on commit drop;
insert into import_payload values (${payload});
insert into public.regions(id, name, introduction)
select r.id, r.name, r.introduction from import_payload,
jsonb_populate_recordset(null::public.regions, data->'regions') r
on conflict (id) do nothing;
insert into public.farms(${columns})
select ${Object.keys(snapshot.farms[0]).map(k => "f." + k).join(", ")}
from import_payload, jsonb_populate_recordset(null::public.farms, data->'farms') f
on conflict (id) do nothing;
insert into private.farm_import_sources(farm_id, original, geocoding)
select s.farm_id, s.original, s.geocoding from import_payload,
jsonb_populate_recordset(null::private.farm_import_sources, data->'sources') s
on conflict (farm_id) do nothing;
do $verify$
declare expected jsonb; actual jsonb;
begin
  if (select count(*) from public.farms) <> ${snapshot.counts.total} then
    raise exception 'Farm count mismatch; import rolled back';
  end if;
  if (select count(*) from private.farm_import_sources) <> ${snapshot.counts.total} then
    raise exception 'Source count mismatch; import rolled back';
  end if;
  for expected in select value from import_payload, jsonb_array_elements(data->'farms') loop
    select to_jsonb(f) into actual from public.farms f where id = expected->>'id';
    if actual is null or not actual @> expected then
      raise exception 'Farm field mismatch: %; import rolled back', expected->>'id';
    end if;
  end loop;
  for expected in select value from import_payload, jsonb_array_elements(data->'sources') loop
    select to_jsonb(s) into actual from private.farm_import_sources s where farm_id = expected->>'farm_id';
    if actual is null or not actual @> expected then
      raise exception 'Original source mismatch: %; import rolled back', expected->>'farm_id';
    end if;
  end loop;
  for expected in select value from import_payload, jsonb_array_elements(data->'regions') loop
    select to_jsonb(r) into actual from public.regions r where id = expected->>'id';
    if actual is null or not actual @> expected then raise exception 'Region mismatch'; end if;
  end loop;
end $verify$;
select ${snapshot.counts.total} as original_entries, count(*) as migrated_entries,
count(*) filter (where kind = 'farm') as physical,
count(*) filter (where kind = 'webshop') as online,
0 as missing, 0 as unexpected_duplicates, 0 as field_mismatches
from public.farms;
commit;
`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const snapshot = buildSnapshot();
  const output = path.join(root, "supabase/generated");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "snapshot.json"), JSON.stringify(snapshot, null, 2) + "\n");
  fs.writeFileSync(path.join(output, "import.sql"), buildImportSql(snapshot));
  console.log(JSON.stringify({ ...snapshot.counts, facebook: snapshot.farms.filter(f => f.facebook_url).length,
    source_sha256: snapshot.source_sha256, output }, null, 2));
}
