// Run against the local site. Set PLAYWRIGHT_MODULE_PATH to use a bundled Playwright installation.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
require("../scripts/lib/load-ts.cjs");
const { locations } = require("../src/data/locations.ts");
const { regions } = require("../src/data/regions.ts");
const { mapPosition } = require("../src/lib/map-position.ts");
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : "playwright");

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  // Pin the fixture to the local catalogue, independent of edits by shop owners.
  await page.route("**/api/directory", route => route.fulfill({ json: { records: {}, profiles: {} } }));
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  const reject = page.getByRole("button", { name: "Afvis statistik" });
  if (await reject.isVisible()) await reject.click();

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const region of [{ id: "all", name: "Hele Danmark" }, ...regions]) {
      if (region.id === "all") {
        await page.locator("#directory-region").click();
        await page.getByRole("option", { name: region.name, exact: true }).click();
      } else {
        await page.locator('.denmark-map [data-region="' + region.id + '"]').press("Enter");
      }
      await page.locator('.map-layers[data-active-region="' + region.id + '"]').waitFor();
      const farms = locations.filter(f => region.id === "all" || f.region === region.id);
      for (const farm of farms) {
        const { longitude, latitude } = farm.coordinates;
        assert.deepEqual(farm.mapPosition, mapPosition(longitude, latitude), farm.id);
      }
      const result = await page.locator(".map-layers").evaluate(async (layers, farms) => {
        await Promise.allSettled(layers.getAnimations({ subtree: true }).map(animation => animation.finished));
        const overlay = layers.querySelector(".map-shop-markers");
        const errors = [], names = [];
        const map = layers.querySelector(".denmark-map");
        if (getComputedStyle(layers).transform !== "none") errors.push("entire map moved");
        for (const path of map.querySelectorAll("[data-region]")) {
          const id = path.dataset.region;
          const active = layers.dataset.activeRegion === "all" || layers.dataset.activeRegion === id;
          const offset = map.getScreenCTM().inverse().multiply(path.getScreenCTM());
          if (active ? offset.f >= 0 : Math.abs(offset.f) > 0.001) errors.push(id);
          for (const group of overlay.querySelectorAll('[data-region="' + id + '"]')) {
            const delta = path.getScreenCTM().inverse().multiply(group.getScreenCTM());
            if (Math.hypot(delta.e, delta.f, delta.a - 1, delta.d - 1) > 0.001) errors.push(id + " marker drift");
          }
        }
        for (const farm of farms) {
          const path = map.querySelector('[data-region="' + farm.region + '"]');
          const { x, y } = farm.mapPosition;
          // Include CSS transforms on the actual path, not just its SVG root.
          const markers = overlay.querySelector('.map-region-markers[data-region="' + farm.region + '"]');
          const point = new DOMPoint(x, y).matrixTransform(markers.getScreenCTM())
            .matrixTransform(path.getScreenCTM().inverse());
          if (Math.hypot(point.x - x, point.y - y) > 0.001 || !path.isPointInFill(point)) errors.push(farm.id);
        }
        for (const dot of overlay.querySelectorAll(".map-shop-dot")) {
          const members = dot.parentElement.querySelector("title").textContent.split(" · ");
          names.push(...members);
          if (!farms.some(f => members.includes(f.name) && f.mapPosition.x === +dot.getAttribute("cx")
            && f.mapPosition.y === +dot.getAttribute("cy"))) errors.push(members);
        }
        return { errors, names };
      }, farms);
      assert.deepEqual(result.errors, [], region.id);
      assert.deepEqual(result.names.sort(), farms.map(f => f.name).sort(), region.id);
    }
    console.log("PASS", width, "px,", locations.length, "shops across all areas and individual regions");
  }
} finally {
  await browser.close();
}
