/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { renderToStaticMarkup } = require("react-dom/server");

function loadComponent(file, mocks, extra = "") {
  const source = fs.readFileSync("src/components/" + file + ".tsx", "utf8");
  const { outputText } = ts.transpileModule(source + extra, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  });
  const result = {};
  new Function("require", "exports", outputText)(
    id => id === "react/jsx-runtime" ? require(id) : mocks[id] || {}, result
  );
  return result;
}

const { AdminOverview } = loadComponent("portal/AdminOverview", {
  react: require("react"), "next/link": { default: ({ children }) => children }, "./AdminOverview.module.css": { default: {} }
});
const row = (farm_id, views_30) => ({ farm_id, views_30 });
const props = {
  farms: [{ id: "farm", name: "Test", published: true }],
  visits: [row("farm", 4)], web: [row(null, 12), row("farm", 3)], pending: 0
};
const render = data => renderToStaticMarkup(require("react").createElement(AdminOverview, data));
const html = render(props);
assert.match(html, /Besøg på hjemmesiden<\/dt><dd>12/);
assert.match(html, /Profilvisninger i alt<\/dt><dd>7/);
assert.match(html, /App 4 · Web 3/);
assert.match(render({ ...props, web: null }), /Profilvisninger i alt<\/dt><dd>–/);

let path = "/";
let choice = "rejected";
let time = 0;
const ref = { current: null };
const calls = [];
global.localStorage = { getItem: () => JSON.stringify({ choice, at: Date.now() }) };
global.sessionStorage = { getItem: () => time, setItem: (_, value) => { time = Number(value); } };
global.fetch = async (_, options) => calls.push(JSON.parse(options.body));
const { WebStatistics } = loadComponent("PrivacyControls", {
  react: { useRef: () => ref, useEffect: effect => effect() },
  "next/navigation": { usePathname: () => path }
}, "\nexport { WebStatistics };");
const open = url => { path = url; WebStatistics(); };
open("/");
choice = "accepted";
open("/admin");
open("/min-gaard/test");
assert.equal(calls.length, 0);
open("/");
open("/om");
open("/gaardbutik/test");
open("/gaardbutik/test");
open("/");
time -= 31 * 60 * 1000;
open("/gaardbutik/test");
choice = "rejected";
open("/gaardbutik/other");
assert.deepEqual(calls, [
  { visit: true, farm: null },
  { visit: false, farm: "test" },
  { visit: true, farm: "test" }
]);
console.log("PASS: consent, private pages, sessions, profile counts and dashboard totals");
