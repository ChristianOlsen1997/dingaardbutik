import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { buildSnapshot, buildImportSql, convertFarm, isFacebook } from "./prepare-import.mjs";

test("Facebook classification uses host boundaries and preserves the exact URL", () => {
  for (const url of ["https://www.facebook.com/profile.php?id=123", "https://m.facebook.com/shop", "https://fb.me/shop"]) {
    assert.equal(isFacebook(url), true);
    const mapped = convertFarm({ id: "shop", website: url });
    assert.equal(mapped.facebook_url, url);
    assert.equal(mapped.website_url, null);
  }
  assert.equal(isFacebook("https://facebook.com.example.org"), false);
  assert.equal(isFacebook("https://example.org/facebook.com"), false);
});
test("All published records survive mapping, with no invented hours, images or positions", () => {
  const s = buildSnapshot();
  assert.deepEqual(s.counts, { physical: 245, online: 1, total: 246 });
  assert.equal(new Set(s.farms.map(f => f.id)).size, 246);
  for (const source of s.sources) {
    const f = s.farms.find(x => x.id === source.farm_id);
    assert.equal(f.name, source.original.name);
    assert.equal(f.description, source.original.description);
    assert.equal(f.phone, source.original.phone ?? null);
    assert.equal(f.source_url, source.original.source ?? null);
    assert.equal(f.website_url ?? f.facebook_url, source.original.website ?? null);
    assert.deepEqual(f.legacy_map_position, source.original.mapPosition ?? null);
    assert.equal(f.latitude, source.original.coordinates?.latitude ?? null);
    assert.equal(f.longitude, source.original.coordinates?.longitude ?? null);
    assert.equal(f.opening_hours_note, null);
  }
  const online = s.farms.find(f => f.kind === "webshop");
  assert.equal(online.id, "lille-jord");
  assert.equal(online.latitude, null);
  assert.equal(online.address, null);
});

test("Postgres import, repeatability, rollback, hours validation and public access", async t => {
  if (!process.env.PGLITE_MODULE_PATH) return t.skip("Set PGLITE_MODULE_PATH to run the isolated PostgreSQL integration check.");
  const { PGlite } = await import(pathToFileURL(process.env.PGLITE_MODULE_PATH).href);
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; grant usage on schema public to anon, authenticated;");
    await db.exec(fs.readFileSync(new URL("../migrations/202610270001_discovery.sql", import.meta.url), "utf8"));
    const snapshot = buildSnapshot();
    const sql = buildImportSql(snapshot);
    await db.exec(sql);
    await db.exec(sql);
    assert.equal((await db.query("select count(*)::int as n from farms")).rows[0].n, 246);
    assert.equal((await db.query("select count(*)::int as n from private.farm_import_sources")).rows[0].n, 246);
    const archived = (await db.query("select original from private.farm_import_sources order by farm_id")).rows.map(r => r.original);
    assert.deepEqual(archived, snapshot.sources.map(s => s.original).sort((a, b) => a.id < b.id ? -1 : 1));

    const id = snapshot.farms[0].id;
    await db.query("insert into farm_opening_hours(farm_id, weekday, status, periods) values ($1, 1, 'open', $2)", [id, JSON.stringify([{ opens: "09:00", closes: "12:00" }, { opens: "13:00", closes: "17:00" }])]);
    for (const periods of [
      [{ opens: "17:00", closes: "09:00" }],
      [{ opens: "09:00", closes: "12:00" }, { opens: "11:00", closes: "17:00" }],
      [{ opens: "25:00", closes: "26:00" }], [{}], [], {}
    ]) {
      await assert.rejects(db.query("insert into farm_opening_hours(farm_id, weekday, status, periods) values ($1, 2, 'open', $2)", [id, JSON.stringify(periods)]));
    }
    await db.query("insert into farm_opening_hours(farm_id, weekday, status) values ($1, 2, 'closed')", [id]);
    await db.query("insert into farm_images(farm_id, url, alt_text) values ($1, 'https://example.org/farm.jpg', 'Gårdbutik')", [id]);
    await db.query("update farms set published = false where id = $1", [id]);
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      assert.equal((await db.query("select count(*)::int as n from farms")).rows[0].n, 245);
      assert.equal((await db.query("select count(*)::int as n from farm_images")).rows[0].n, 0);
      assert.equal((await db.query("select count(*)::int as n from farm_opening_hours")).rows[0].n, 0);
      await assert.rejects(db.query("update farms set name = 'tampered'"));
      await assert.rejects(db.query("delete from farms"));
      await assert.rejects(db.query("insert into categories values ('injected', 'Injected')"));
      await assert.rejects(db.query("select * from private.farm_import_sources"));
      await db.exec("reset role");
    }
    // Changed records must cause an atomic failure, not be overwritten by a replay.
    await db.query("update farms set name = 'Later correction' where id = $1", [id]);
    await assert.rejects(db.exec(sql), /mismatch/);
    await db.exec("rollback");
    assert.equal((await db.query("select name from farms where id = $1", [id])).rows[0].name, "Later correction");

    // Extra records also fail verification rather than being removed.
    await db.query("update farms set name = $2, published = true where id = $1", [id, snapshot.farms[0].name]);
    await db.exec("insert into farms(id, kind, name, description) values ('extra-shop', 'webshop', 'Extra', 'Extra')");
    await assert.rejects(db.exec(sql), /count mismatch/);
    await db.exec("rollback");
    assert.equal((await db.query("select count(*)::int as n from farms")).rows[0].n, 247);
  } finally {
    await db.close();
  }
});
