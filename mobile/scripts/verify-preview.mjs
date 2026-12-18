import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : "playwright");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
try {
  await page.goto("http://localhost:8081", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.getByText("245 gårdbutikker på kortet", { exact: true }).waitFor();
  await page.locator(".leaflet-container").waitFor();
  assert.equal(await page.locator(".leaflet-interactive").count(), 245);
  await page.getByRole("textbox", { name: "Søg på kortet" }).fill("Båstrup");
  await page.getByText("1 gårdbutik på kortet", { exact: true }).waitFor();
  await page.locator(".leaflet-interactive").click({ force: true });
  await page.getByRole("button", { name: "Båstrup Skovgård →", exact: true }).click();
  await page.getByRole("heading", { name: "Båstrup Skovgård", exact: true }).waitFor();
  await page.screenshot({ path: ".expo/detail-preview.png", fullPage: false });
  assert.deepEqual(errors, []);
  console.log("PASS: map starts at home, 245 map markers and marker-to-detail navigation; no browser runtime errors.");
} catch (error) {
  fs.mkdirSync(".expo", { recursive: true });
  await page.screenshot({ path: ".expo/preview-failure.png" });
  console.log("BROWSER ERRORS:", JSON.stringify(errors));
  console.log((await page.locator("body").innerText()).slice(0,5000));
  throw error;
} finally { await browser.close(); }

