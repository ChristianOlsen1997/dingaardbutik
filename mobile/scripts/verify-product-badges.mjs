import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { pathToFileURL } from "node:url";
const source=fs.readFileSync("src/lib/farm-products.ts","utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {farmProductBadges, primaryFarmProduct}=await import("data:text/javascript;base64,"+Buffer.from(compiled).toString("base64"));
assert.deepEqual(farmProductBadges("Kød, æg, frugt, grøntsager og lokal honning.").map(p=>p.emoji),["🥕","🥚","🥩","🍎"]);
assert.deepEqual(farmProductBadges("Frilandskød, pølser og pålæg.").map(p=>p.emoji),["🥩"]);
assert.deepEqual(farmProductBadges("Kvæg og ægte håndværk."),[]);
assert.deepEqual(farmProductBadges("Ingen æg. Tidligere grøntsager. Kød er udsolgt."),[]);
assert.deepEqual(farmProductBadges(""),[]);
assert.deepEqual(farmProductBadges("Æbler, pærer og jordbær.").map(p=>p.emoji),["🍎"]);
assert.deepEqual(farmProductBadges("Æblemost og frugttræer."),[]);
assert.equal(primaryFarmProduct("Frilandskød, æg og grøntsager."), "Kød");
assert.equal(primaryFarmProduct("Æg, kød og frugt."), "Æg");
assert.equal(primaryFarmProduct("Frugt og grønt."), "Frugt");
assert.equal(primaryFarmProduct("Grøntsager og æg."), "Grøntsager");
assert.equal(primaryFarmProduct("Honning og ost."), "Ukendt");
assert.equal(primaryFarmProduct("Tidligere æg. Frugt."), "Frugt");
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href);
const b=await chromium.launch({channel:"msedge",headless:true});
const p=await b.newPage({viewport:{width:390,height:844}});
try {
 await p.goto("http://localhost:8081");
 const pin=p.locator('[data-farm-id="rosenbeck"]'); await pin.waitFor(); assert.equal(await pin.evaluate(el => el.tagName), "IMG"); await p.waitForFunction(() => document.querySelector("[data-farm-id=rosenbeck]")?.naturalWidth > 0); await pin.dispatchEvent("click");
 const popup=p.locator(".leaflet-popup");
 await popup.getByLabel("Kød",{exact:true}).waitFor();
 assert.ok(!(await popup.innerText()).includes("🥚"));
 await pin.dispatchEvent("click"); await popup.waitFor({state:"hidden"}); await pin.dispatchEvent("click"); await popup.waitFor();
 await popup.getByRole("button", { name: /^Rosenbeck Frilandskød/ }).click(); await p.waitForURL("**/farm/rosenbeck");
 await p.goBack(); const all=p.locator('[data-farm-id="dalsgaard"]');await all.waitFor();await all.dispatchEvent("click");
 await p.locator(".leaflet-popup").getByLabel("Grøntsager, Æg, Kød, Frugt",{exact:true}).waitFor();
 await p.screenshot({path:".expo/farm-marker-preview.png"});
 console.log("PASS: product detection, negative statements, Rosenbeck meat only, Dalsgaard all three, navigation.");
} finally {await b.close();}


