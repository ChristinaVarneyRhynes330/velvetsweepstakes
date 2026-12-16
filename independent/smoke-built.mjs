// Validate the actual compiled static bundle against the loopback service using
// disposable synthetic credentials and in-memory databases. No user data or public hosting.
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {openAuth} from "./auth.mjs";
import {openStore} from "./store.mjs";
import {createLocalApi} from "./http.mjs";
const root=fileURLToPath(new URL("../dist/independent/",import.meta.url));
assert.ok(existsSync(root+"index.html"),"Run the independent build first");
const auth=openAuth(),store=openStore();
const password="synthetic-smoke-password";
const user=auth.provision({username:"smoketest",password});
const server=createLocalApi({auth,store,staticRoot:root});
try{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const base="http://127.0.0.1:"+server.address().port;
 const page=await fetch(base+"/");assert.equal(page.status,200);
 assert.match(page.headers.get("content-security-policy"),/connect-src 'self'/);
 const html=await page.text();assert.match(html,/id="root"/);
 const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1]);
 assert.ok(assets.some(x=>x.endsWith(".js")),"Missing compiled JS");
 for(const path of assets){const r=await fetch(base+path);assert.equal(r.status,200,path);assert.ok((await r.arrayBuffer()).byteLength>0,path);}
 assert.equal((await fetch(base+"/api/wallet")).status,401);
 const login=await fetch(base+"/api/login",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:JSON.stringify({username:"smoketest",password})});
 assert.equal(login.status,200);const cookie=login.headers.get("set-cookie").split(";")[0];
 const wallet=await fetch(base+"/api/wallet",{headers:{Cookie:cookie,"X-Aurum-Account":user.id}});
 assert.equal(wallet.status,200);const data=await wallet.json();assert.equal(data.reconciled,true);assert.equal(data.controls.adultApproved,false);
 const health=await (await fetch(base+"/api/health")).json();assert.equal(health.purchases,false);assert.equal(health.prizes,false);
 assert.equal((await fetch(base+"/api/logout",{method:"POST",headers:{Cookie:cookie,Origin:base,"Content-Type":"application/json"},body:"{}"})).status,200);
 assert.equal((await fetch(base+"/api/wallet",{headers:{Cookie:cookie}})).status,401);
 console.log("Built application static assets, authentication, wallet, safety flags, and logout smoke checks passed.");
}finally{await new Promise(resolve=>server.close(resolve));auth.close();store.close();}
