/* eslint-disable @typescript-eslint/no-require-imports */
require("./lib/load-ts.cjs");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const ts=require("typescript");
const source=fs.readFileSync("src/app/(portal)/actions.ts","utf8");
const {createClient}=require("@supabase/supabase-js");
const z=require("zod").z;
const text=source.slice(source.indexOf("export async function requestPasswordReset"),source.indexOf("export async function setPassword"));
const js=ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const actions={};
const origin="https://test.invalid";
new Function("exports","z","createClient","portalOrigin","authConfigured","passwordSchema","process",js)(actions,z,createClient,()=>origin,()=>true,z.string().min(10),{env:{SUPABASE_URL:origin,SUPABASE_PUBLISHABLE_KEY:"fixture"}});
const calls=[];
const token="e30."+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".YQ";
global.fetch=async (url,options)=>{
  const path=new URL(url).pathname;
  const body=JSON.parse(options.body||"{}");
  calls.push(path);
  if(path.endsWith("/recover")){
    assert.ok(!body.code_challenge);
    assert.equal(new URL(url).searchParams.get("redirect_to"),origin+"/auth/password");
  }else if(options.method==="PUT"){
    assert.equal(body.password,"fixture-password");
  }
  return Response.json({id:"test",email:"test@example.invalid"});
};
(async()=>{
 const form=new FormData();
 form.set("email","test@example.invalid");
 assert.ok((await actions.requestPasswordReset({},form)).success);
 form.set("password","fixture-password");
 form.set("confirmPassword","fixture-password");
 assert.ok((await actions.confirmRecovery({},form)).error);
 assert.equal(calls.length,1);
 form.set("access_token",token);
 form.set("refresh_token","test");
 assert.ok((await actions.confirmRecovery({},form)).success);
 assert.deepEqual(calls,["/auth/v1/recover","/auth/v1/user","/auth/v1/user","/auth/v1/logout"]);
 console.log("PASS recovery without original browser, missing link, password update and logout");
})().catch(err=>{console.error(err);process.exitCode=1});
