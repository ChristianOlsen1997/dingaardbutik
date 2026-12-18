import {chromium} from 'file:///C:/Users/prodj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'msedge',headless:true});try{
 const p=await b.newPage({viewport:{width:1440,height:1000}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});
 const reject=p.getByRole('button',{name:'Afvis statistik',exact:true});if(await reject.isVisible())await reject.click();
 const trigger=p.locator('#directory-product');await trigger.click();await p.getByRole('option',{name:'Oksekød',exact:true}).waitFor();
 assert.equal(await p.locator('#directory-product-list [role="option"]').nth(1).innerText(),'Oksekød');
 await p.getByRole('option',{name:'Rå mælk',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('.search-status').textContent.startsWith('Søg blandt 7'));
 assert.equal(await p.locator('.location-item').count(),7);
 await p.locator('#directory-region').click();await p.getByRole('option',{name:'Hele Danmark',exact:true}).click();
 assert.equal((await p.locator('.map-shop-marker title').allTextContents()).flatMap(x=>x.split(' · ')).length,7);
 await p.waitForFunction(()=>document.activeElement?.id==='directory-region');await trigger.focus();await p.keyboard.press('ArrowDown');await p.getByRole('option',{name:'Alle varer',exact:true}).waitFor();await p.waitForFunction(()=>document.activeElement?.id==='directory-product-list');await p.keyboard.press('Home');await p.keyboard.press('Enter');
 await p.waitForFunction(()=>document.querySelector('#directory-product').innerText==='Alle varer');
 await trigger.click();await p.getByRole('option',{name:'Alle varer',exact:true}).waitFor();await p.waitForFunction(()=>document.activeElement?.id==='directory-product-list');await p.keyboard.press('Escape');await p.waitForFunction(()=>document.querySelector('#directory-product').getAttribute('aria-expanded')==='false');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert(await trigger.evaluate(el=>el===document.activeElement));
 await trigger.click();await p.getByRole('option',{name:'Alle varer',exact:true}).waitFor();await p.getByRole('heading',{name:'Hele Danmark',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#directory-product').getAttribute('aria-expanded')==='false');assert.equal(await trigger.getAttribute('aria-expanded'),'false');
 await p.goto('http://localhost:3000/',{waitUntil:'networkidle'});await trigger.click();await p.getByRole('option',{name:'Oksekød',exact:true}).waitFor();await p.locator('#directory-product-list').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));await p.screenshot({path:'research/product-picker-desktop.png'});
 await p.setViewportSize({width:390,height:900});await trigger.scrollIntoViewIfNeeded();assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:'research/product-picker-mobile.png'});
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: category picker filters list and map, meat first, keyboard/clear/outside dismissal, mobile width.');
}finally{await b.close();}
