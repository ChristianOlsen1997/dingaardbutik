import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({viewport:{width:390,height:844}});
try {
 await page.goto("http://localhost:8081");
 await page.getByText("245 gårdbutikker på kortet",{exact:true}).waitFor();
 const input=page.getByRole("textbox");
 for(const query of ["9","90","900"]) {
  await input.fill(query);
  await page.getByText("Skriv alle 4 cifre i postnummeret.",{exact:true}).waitFor();
  assert.equal(await page.locator(".leaflet-interactive").count(),245);
 }
 await input.fill("9000");
 await page.getByText("22 gårdbutikker på kortet",{exact:true}).waitFor();
 await input.fill("90");
 assert.equal(await page.locator(".leaflet-interactive").count(),22);
 await input.fill("Aal");
 await page.getByRole("button",{name:"9000 Aalborg",exact:true}).click();
 await page.getByText("22 gårdbutikker på kortet",{exact:true}).waitFor();
 await input.fill("9999");
 await page.getByText(/Postnummeret blev ikke fundet/).waitFor();
 assert.equal(await page.locator(".leaflet-interactive").count(),22);
 await input.fill("Koeben");
 await page.getByRole("button",{name:/København K/}).waitFor();
 await page.screenshot({path:".expo/suggestions.png"});
 await page.getByRole("tab",{name:/Liste/}).click();
 await page.getByRole("textbox").fill("900");
 await page.getByText("Skriv alle 4 cifre i postnummeret.",{exact:true}).waitFor();
 await page.getByRole("button",{name:"9000 Aalborg",exact:true}).click();
 await page.getByText("22 steder",{exact:true}).waitFor();
 console.log("PASS: partial postcodes, previous markers preserved, town suggestions, selection, unknown postcode and list.");
} finally {await browser.close();}
