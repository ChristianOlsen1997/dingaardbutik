import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href);
const b=await chromium.launch({channel:"msedge",headless:true});const context=await b.newContext({viewport:{width:390,height:844},geolocation:{latitude:57.0488,longitude:9.9217},permissions:["geolocation"]});const p=await context.newPage();try{
await p.goto("http://localhost:8081");await p.locator('[data-farm-id="rosenbeck"]').waitFor();
const initial=await p.locator("[data-farm-id]").count();
await p.getByRole("button",{name:"Find gårdbutikker nær mig",exact:true}).click();
await p.getByRole("button",{name:"Vis hele Danmark",exact:true}).waitFor();
assert.equal(await p.locator("[data-farm-id]").count(),initial);
await p.mouse.move(210,550);await p.mouse.down();await p.mouse.move(210,300,{steps:15});await p.mouse.up();
assert.equal(await p.locator("[data-farm-id]").count(),initial);
const far=p.locator('[data-farm-id="baastrup-skovgaard"]');assert.equal(await far.count(),1);
await far.dispatchEvent("click");await p.getByRole("button",{name:/Båstrup Skovgård/}).waitFor();
await p.getByRole("textbox").fill("Båstrup");await p.getByText("1 gårdbutik på kortet",{exact:true}).waitFor();
await p.getByRole("textbox").fill("9000");await p.getByText("245 gårdbutikker på kortet",{exact:true}).waitFor();
await p.getByRole("tab",{name:/Liste/}).click();await p.getByRole("textbox").fill("9000");await p.getByText("22 steder",{exact:true}).waitFor();
console.log("PASS: near-me retains all markers while panning, distant farm opens, name search works, postcode map unrestricted, list stays within 50 km.");
}finally{await b.close();}

