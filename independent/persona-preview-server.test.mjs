import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersonaPreviewServer} from './persona-preview-server.mjs';

test('preview serves only explicitly allowed files with no network or form destinations',async t=>{
 const server=createPersonaPreviewServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));const base='http://127.0.0.1:'+server.address().port;
 const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/persona-root/);
 const csp=page.headers.get('content-security-policy');assert.match(csp,/connect-src 'none'/);assert.match(csp,/form-action 'none'/);
 for(const path of ['/independent-web/persona-preview/studio.mjs','/independent-web/persona-preview/preview.mjs','/independent-web/persona-preview/studio.css','/independent/persona-draft.mjs','/independent/persona-studio-state.mjs'])assert.equal((await fetch(base+path)).status,200,path);
 for(const path of ['/.independent-data/accounts.sqlite','/package.json','/independent/http.mjs','/api/wallet','/independent-web/main.jsx','/README.md'])assert.equal((await fetch(base+path)).status,404,path);
 assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
 assert.equal((await fetch(base+'/',{headers:{Origin:'https://example.com'}})).status,403);
});
