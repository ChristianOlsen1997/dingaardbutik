import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
 const api = page.waitForResponse(response => response.url().includes(".supabase.co/rest/v1/farms"));
 await page.goto("http://localhost:8081");
 const response = await api;
 assert.equal(response.status(), 200);
 assert.equal((await response.json()).length, 246);
 await page.getByText("245 gårdbutikker på kortet", { exact: true }).waitFor();
 await page.getByRole("textbox").fill("9000");
 await page.getByText("245 gårdbutikker på kortet", { exact: true }).waitFor();
 await page.getByRole("tab", { name: /Liste/ }).click();
 await page.getByText("246 steder", { exact: true }).waitFor();
 // An unavailable backend must show an error, never silently switch to local sample data.
 await page.route("**/rest/v1/farms?**", route => route.fulfill({ status: 503, body: "{}" }));
 await page.reload();
 await page.getByRole("heading", { name: "Vi kunne ikke hente butikkerne" }).waitFor();
 await page.unroute("**/rest/v1/farms?**");
 await page.getByRole("button", { name: "Prøv igen", exact: true }).click();
 await page.getByText("246 steder", { exact: true }).waitFor();
 console.log("PASS: app loads 246 live Supabase farms, searches Aalborg, reports backend failure without fallback, and recovers on retry.");
} finally { await browser.close(); }
