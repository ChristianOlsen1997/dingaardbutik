import assert from "node:assert/strict";
const {chromium}=await import("file:///C:/Users/prodj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs");
const b=await chromium.launch({channel:"msedge",headless:true});const p=await b.newPage();try{
 for(const width of [390,320]){
 await p.setViewportSize({width,height:844});await p.goto("http://localhost:8081");await p.locator('[data-farm-id="rosenbeck"]').waitFor();
 const result=await p.evaluate(async()=>{
  const pins=[...document.querySelectorAll("[data-farm-id]")];let checked=0;const failures=[];const counts={};
  for(const pin of pins){
   pin.dispatchEvent(new MouseEvent("click",{bubbles:true}));
   await new Promise(requestAnimationFrame);
   const buttons=[...document.querySelectorAll(".leaflet-popup-content button")];const button=buttons.at(-1);
   const badge=button?.querySelector("span[aria-label]");
   if(badge){const rect=badge.getBoundingClientRect();const text=button.firstElementChild.getBoundingClientRect(); const labels=badge.getAttribute("aria-label").split(", "); counts[labels.length]=(counts[labels.length]||0)+1;
    if(rect.height>26 || rect.left<text.right-1 || Math.abs((rect.top+rect.height/2)-(text.top+text.height/2))>2)failures.push(pin.getAttribute("data-farm-id"));
    checked++;
   }
   pin.dispatchEvent(new MouseEvent("click",{bubbles:true}));
  }
  return {pins:pins.length,checked,counts,failures};
 });
 assert.ok(result.pins>=245);assert.deepEqual(result.failures,[]);console.log(width+"px: "+JSON.stringify(result));
 }
}finally{await b.close();}

