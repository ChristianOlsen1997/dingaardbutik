import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
try {
 await page.goto("http://localhost:8081", {waitUntil:"domcontentloaded",timeout:120000});
 const rosenbeck=page.locator('[data-farm-id="rosenbeck"]');
 await rosenbeck.waitFor();
 await rosenbeck.dispatchEvent("click");
 const popup=page.getByRole("button",{name:"Rosenbeck Frilandskød →",exact:true});
 await popup.waitFor();
 await page.getByRole("button",{name:"Omfaun Landbrug →",exact:true}).waitFor({state:"hidden"});
 await rosenbeck.dispatchEvent("click");
 await popup.waitFor({state:"hidden"});
 await rosenbeck.dispatchEvent("click");
 await popup.waitFor();
 await popup.click();
 await page.waitForURL("**/farm/rosenbeck");
 await page.goBack();
 await rosenbeck.waitFor();
 await page.locator('[data-farm-id="omfaun"]').dispatchEvent("click");
 await page.getByRole("button",{name:"Omfaun Landbrug →",exact:true}).waitFor();
 await rosenbeck.dispatchEvent("click");
 await popup.waitFor();
 await page.getByRole("button",{name:"Omfaun Landbrug →",exact:true}).waitFor({state:"hidden"});
 assert.deepEqual(errors,[]);
 console.log("PASS: Rosenbeck stays selected, repeat pin click deselects, correct detail opens, neighbouring farm switches correctly.");
} finally { await browser.close(); }

