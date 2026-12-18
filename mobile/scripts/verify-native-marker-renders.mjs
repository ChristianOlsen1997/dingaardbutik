import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(import.meta.dirname, '..');
const sources = new Map();
const mocks = {
 'react-native': `const R=require('react'); exports.Platform={OS:'ios'};exports.View=({children,onPress,...props})=>R.createElement('div',{onClick:onPress?()=>onPress({nativeEvent:{action:'press'}}):undefined},children); exports.Pressable=({children,onPress,accessibilityLabel})=>R.createElement('button',{'aria-label':accessibilityLabel,onClick:onPress},children);`,
 'react-native-maps': `const R=require('react'); exports.__esModule=true; exports.default=R.forwardRef(({children,onPress,onRegionChangeComplete,cameraZoomRange,minZoomLevel},ref)=>{
 window.moveMap=onRegionChangeComplete;
 window.zoomRange=cameraZoomRange;
 window.minZoomLevel=minZoomLevel;
 R.useImperativeHandle(ref,()=>({animateToRegion(){},animateCamera(camera){window.cameraCenter=camera.center}}));return R.createElement('section',{'data-map':true,onClick:()=>onPress({nativeEvent:{action:'press'}})},children)}); exports.Marker=R.forwardRef(({identifier,children,onPress},ref)=>{window.markerRenders.push(identifier);R.useImperativeHandle(ref,()=>({redraw(){}}));return R.createElement('button',{'data-pin':identifier,onClick:e=>{e.stopPropagation();onPress();}},children)});`,
 'react-native-svg': `const R=require('react');exports.__esModule=true;exports.default=({children})=>R.createElement('span',null,children);exports.Path=()=>null;`,
 'expo-router': `exports.router={push(){}};`,
 './ui': `const R=require('react');exports.Copy=({children})=>R.createElement('span',null,children);`,
};
function load(file) {
 if (sources.has(file)) return file;
 sources.set(file, null);
 let source=file.startsWith('mock:')?mocks[file.slice(5)]:fs.readFileSync(file,'utf8');
 if (file.endsWith('.json')) source='module.exports='+JSON.stringify(JSON.parse(source))+';';
 if (/\.tsx?$/.test(file)) source=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
 const deps={};
 for (const match of source.matchAll(/require\(['"]([^'"]+)['"]\)/g)) {
  const spec=match[1];
  const resolved=Object.hasOwn(mocks,spec)?'mock:'+spec:createRequire(file.startsWith('mock:')?path.join(root,'package.json'):file).resolve(spec);
  deps[spec]=load(resolved);
 }
 sources.set(file,{source,deps});return file;
}
// Node resolution needs explicit TS extensions for the app's local imports.
require.extensions['.ts']=()=>{};require.extensions['.tsx']=()=>{};
const react=load(require.resolve('react'));
const dom=load(require.resolve('react-dom'));
const client=load(require.resolve('react-dom/client'));
const component=load(path.join(root,'src/components/FarmMap.tsx'));
const modules=[...sources].map(([id,{source,deps}])=>`${JSON.stringify(id)}:[function(require,module,exports){\n${source}\n},${JSON.stringify(deps)}]`).join(',');
const farms=JSON.parse(fs.readFileSync(path.join(root,'../supabase/generated/snapshot.json'),'utf8').replace(/^\uFEFF/,'' )).farms;
const bundle=`window.process={env:{NODE_ENV:'development'}};const modules={${modules}},cache={};function req(id){if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;const [fn,deps]=modules[id];fn(n=>req(deps[n]),m,m.exports);return m.exports;}const R=req(${JSON.stringify(react)}),D=req(${JSON.stringify(dom)}),C=req(${JSON.stringify(client)}),FarmMap=req(${JSON.stringify(component)}).default;window.markerRenders=[];let farms=${JSON.stringify(farms)};const root=C.createRoot(document.getElementById('root'));window.renderMap=()=>D.flushSync(()=>root.render(R.createElement(FarmMap,{farms})));window.tap=id=>D.flushSync(()=>document.querySelector('[data-pin="'+id+'"]').click());window.renderMap();`;
const {chromium}=await import('file:///C:/Users/prodj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage();page.on('pageerror',e=>console.error(e.message));page.on('console',m=>{if(m.type()==='error')console.error(m.text())});await page.setContent('<div id="root"></div>');await page.addScriptTag({content:bundle});
 assert.ok(await page.locator('[data-pin]').count()>200);
 const bounds=await page.evaluate(()=>{
   const results=[];
   for (const [latitude,longitude] of [[55.1,14.7],[57.72,10.59],[54.56,11.93],[55.49,8.1],[5,18],[70,-30]]) {
     window.cameraCenter=null;
     window.moveMap({latitude,longitude});
     results.push(window.cameraCenter);
   }
   return {results,range:window.zoomRange?.maxCenterCoordinateDistance};
 });
 assert.ok(bounds.range>0 && bounds.range<2000000);
 assert.deepEqual(bounds.results.slice(0,4),[null,null,null,null]);
 for (const center of bounds.results.slice(4)) {
   assert.ok(center.latitude>=54 && center.latitude<=58);
   assert.ok(center.longitude>=7 && center.longitude<=16);
 }
 console.log('PASS: iOS camera range, Bornholm, northern and southern coasts, out-of-bounds recentering.');
 const tap=async id=>page.evaluate(id=>{window.markerRenders=[];window.tap(id);return window.markerRenders;},id);
 assert.deepEqual(await tap('rosenbeck'),['rosenbeck']);
 assert.equal(await page.getByRole('button',{name:/^Se Rosenbeck/}).count(),1);
 assert.deepEqual((await tap('omfaun')).sort(),['omfaun','rosenbeck']);
 assert.equal(await page.getByRole('button',{name:/^Se Omfaun/}).count(),1);
 assert.deepEqual(await tap('omfaun'),['omfaun']);
 assert.equal(await page.getByRole('button',{name:'Luk valgt gårdbutik'}).count(),0);
 console.log('PASS: native map React code with mocked native views: first selection renders 1 marker, changing selection 2, deselection 1; correct farm card and toggle preserved. This does not measure device latency.');
}finally{await browser.close();}
