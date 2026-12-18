import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,realpath,rm,writeFile,symlink,truncate} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request} from 'node:http';
import {createPersonaPreviewServer} from './persona-preview-server.mjs';

test('preview serves only explicitly allowed files with no network or form destinations',async t=>{
 const server=createPersonaPreviewServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));const base='http://127.0.0.1:'+server.address().port;
 const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/persona-root/);
 const csp=page.headers.get('content-security-policy');assert.match(csp,/connect-src 'none'/);assert.match(csp,/form-action 'none'/);
 const directives=Object.fromEntries(csp.split(';').map(s=>{const [key,...values]=s.trim().split(/\s+/);return [key,values]}));
 for(const key of ['img-src','font-src','script-src','style-src'])assert.deepEqual(directives[key],["'self'"]);
 for(const key of ['default-src','connect-src','form-action','base-uri','frame-ancestors'])assert.deepEqual(directives[key],["'none'"]);
 for(const path of ['/independent-web/persona-preview/studio.mjs','/independent-web/persona-preview/preview.mjs','/independent-web/persona-preview/studio.css','/independent/persona-draft.mjs','/independent/persona-studio-state.mjs'])assert.equal((await fetch(base+path)).status,200,path);
 for(const path of ['/.independent-data/accounts.sqlite','/package.json','/independent/http.mjs','/api/wallet','/independent-web/main.jsx','/README.md'])assert.equal((await fetch(base+path)).status,404,path);
 assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
 assert.equal((await fetch(base+'/',{headers:{Origin:'https://example.com'}})).status,403);
});

// Tiny synthetic WebP image and WOFF2 header fixture, not private artwork or a
// renderable font. These exercise the server boundary; final visual/font QA is separate.
const webp=Buffer.from('UklGRjIAAABXRUJQVlA4ICYAAABQAQCdASoBAAEAAUAmJQBOgCgAAP75ni/oV6y++ka4ElaswgAAAA==','base64');
const font=Buffer.alloc(48);font.write('wOF2');font.writeUInt32BE(font.length,8);
async function fixture(t){
 const temp=await mkdtemp(join(await realpath(tmpdir()),'aurum-preview-'));
 const root=join(temp,'persona');await mkdir(root);
 const server=createPersonaPreviewServer({assetRoot:root});
 t.after(async()=>{if(server.listening)await new Promise(resolve=>server.close(resolve));await rm(temp,{recursive:true,force:true});});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const port=server.address().port;
 return {temp,root,port,base:'http://127.0.0.1:'+port};
}
function rawStatus(port,path,headers={}){
 return new Promise((resolve,reject)=>{
  const req=request({hostname:'127.0.0.1',port,path,headers},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});
  req.on('error',reject);req.end();
 });
}
test('preview serves exact optional image and font routes, with missing files returning 404',async t=>{
 const {root,base}=await fixture(t);
 assert.equal((await fetch(base+'/persona-art/arrival.webp')).status,404);
 assert.equal((await fetch(base+'/')).status,200);
 await writeFile(join(root,'arrival.webp'),webp);
 await writeFile(join(root,'display.woff2'),font);
 for(const [name,mime,bytes] of [['arrival.webp','image/webp',webp],['display.woff2','font/woff2',font]]){
  const response=await fetch(base+'/persona-art/'+name);
  assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),mime);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
 }
 assert.equal((await fetch(base+'/persona-art/body.woff2')).status,404);
});
test('preview denies unlisted, malformed, oversized, traversal and foreign-origin asset requests',async t=>{
 const {root,base,port}=await fixture(t);
 await writeFile(join(root,'unapproved.webp'),webp);
 await writeFile(join(root,'logo.webp'),'<svg xmlns="http://www.w3.org/2000/svg"/>');
 await writeFile(join(root,'salon.webp'),webp);await truncate(join(root,'salon.webp'),12*1024*1024+1);
 await writeFile(join(root,'body.woff2'),webp);
 await writeFile(join(root,'arrival.webp'),webp);
 for(const path of ['/persona-art/','/persona-art/unapproved.webp','/persona-art/logo.webp','/persona-art/salon.webp','/persona-art/body.woff2','/persona-art/arrival.webp?x=1','/persona-art/%61rrival.webp','/persona-art/../package.json','/persona-art/%2e%2e%2fpackage.json','/.aurum-private-art/persona/arrival.webp','/persona-art/..%5cpackage.json']){
  assert.equal(await rawStatus(port,path),404,path);
 }
 assert.equal(await rawStatus(port,'/persona-art/arrival.webp',{Host:'example.com'}),403);
 assert.equal((await fetch(base+'/persona-art/arrival.webp',{headers:{Origin:'https://example.com'}})).status,403);
 assert.equal((await fetch(base+'/persona-art/arrival.webp',{method:'POST'})).status,405);
});
test('preview refuses symlinked assets and redirected private asset directories',async t=>{
 const {temp,root,base}=await fixture(t);const outside=join(temp,'outside');await mkdir(outside);
 await writeFile(join(outside,'logo.webp'),webp);
 try{await symlink(join(outside,'logo.webp'),join(root,'logo.webp'),'file');}
 catch(error){if(process.platform==='win32'&&error.code==='EPERM'){t.skip('Windows account does not permit file symlinks');return;}throw error;}
 assert.equal((await fetch(base+'/persona-art/logo.webp')).status,404);
 await rm(root,{recursive:true});await symlink(outside,root,process.platform==='win32'?'junction':'dir');
 assert.equal((await fetch(base+'/persona-art/logo.webp')).status,404);
});
