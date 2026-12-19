import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,realpath,rm,writeFile,symlink,truncate} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request} from 'node:http';
import {createLocalApi} from './http.mjs';
const webp=Buffer.from('UklGRjIAAABXRUJQVlA4ICYAAABQAQCdASoBAAEAAUAmJQBOgCgAAP75ni/oV6y++ka4ElaswgAAAA==','base64');
async function fixture(t,{staticRoot=true}={}){
 const temp=await mkdtemp(join(await realpath(tmpdir()),'aurum-emerald-'));
 const root=join(temp,'emerald');await mkdir(root);
 // Artwork is never dependent on a player session or data backend.
 const server=createLocalApi({auth:{session:()=>null},store:{},staticRoot:staticRoot?temp:null,roomArtRoot:root});
 t.after(async()=>{if(server.listening)await new Promise(resolve=>server.close(resolve));await rm(temp,{recursive:true,force:true});});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const port=server.address().port;return {root,temp,port,base:'http://127.0.0.1:'+port};
}
function raw(port,path,headers={}){
 return new Promise((resolve,reject)=>{const req=request({hostname:'127.0.0.1',port,path,headers},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end();});
}
test('only exact optional Emerald room art is served with local headers and original bytes',async t=>{
 const {root,base}=await fixture(t);
 assert.equal((await fetch(base+'/room-art/emerald/cover.webp')).status,404);
 for(const name of ['cover.webp','gallery.webp','treasury-v02.webp','cabinet-v02.webp','roller-v02.webp','control-v02.webp','treasury-v03.webp','cabinet-v03.webp','control-rail-v03.webp',...['wild','crown','seven','diamond','club','heart','spade'].map(symbol=>'symbol-'+symbol+'-v02.webp')]){
  await writeFile(join(root,name),webp);
  const response=await fetch(base+'/room-art/emerald/'+name);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-type'),'image/webp');
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),webp);
 }
});
test('room art denies unlisted, malformed, oversized, redirected and foreign-origin requests',async t=>{
 const {root,base,port,temp}=await fixture(t);
 await writeFile(join(root,'manifest.private.json'),'{}');
 await writeFile(join(root,'cover.webp'),'not an image');
 await writeFile(join(root,'gallery.webp'),webp);await truncate(join(root,'gallery.webp'),12*1024*1024+1);
 for(const path of ['/room-art/emerald/','/room-art/emerald/cover.webp','/room-art/emerald/gallery.webp','/room-art/emerald/manifest.private.json','/room-art/emerald/manifest-v02.private.json','/room-art/emerald/manifest-v03.private.json','/room-art/emerald/symbol-fake-v02.webp','/room-art/emerald/../package.json','/room-art/emerald/%2e%2e%2fpackage.json','/room-art/emerald/%63over.webp','/room-art/emerald/cover.webp?x=1']){
  assert.equal(await raw(port,path),404,path);
 }
 assert.equal(await raw(port,'/room-art/emerald/cover.webp',{Host:'example.com'}),403);
 assert.equal((await fetch(base+'/room-art/emerald/cover.webp',{headers:{Origin:'https://example.com'}})).status,403);
 assert.equal((await fetch(base+'/room-art/emerald/cover.webp',{method:'POST',headers:{Origin:base}})).status,405);
 const external=join(temp,'outside');await mkdir(external);await writeFile(join(external,'cover.webp'),webp);
 await rm(join(root,'cover.webp'));
 try{await symlink(join(external,'cover.webp'),join(root,'cover.webp'),'file');}catch(e){if(process.platform==='win32'&&e.code==='EPERM'){t.diagnostic('Windows file symlink privilege unavailable');return;}throw e;}
 assert.equal((await fetch(base+'/room-art/emerald/cover.webp')).status,404);
 await rm(root,{recursive:true});await symlink(external,root,process.platform==='win32'?'junction':'dir');
 assert.equal((await fetch(base+'/room-art/emerald/cover.webp')).status,404);
});
test('API-only mode cannot serve private room art',async t=>{
 const {root,base}=await fixture(t,{staticRoot:false});
 await writeFile(join(root,'cover.webp'),webp);
 assert.equal((await fetch(base+'/room-art/emerald/cover.webp')).status,401);
});
test('independent visual treatment preserves local fallback, real symbols and accessible state labels',async()=>{
 const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
 const [floor,main,css,reels,machine,paytable]=await Promise.all(['independent-web/Floor.jsx','independent-web/main.jsx','independent-web/emerald.css','src/components/games/SlotReels.jsx','src/components/games/SlotsMachine.jsx','src/components/games/SlotPaytable.jsx'].map(read));
 assert.match(floor,/privateImage&&!privateFailed/);
 assert.match(floor,/src=\{game\.image\}/);
 assert.match(main,/view==="slots"\?<section className="ah-emerald-vault"/);
 assert.match(main,/<Game key=\{view\+generation\} emerald\/>/);
 assert.doesNotMatch(css,/https?:\/\/|@import/i);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(reels,/grid-cols-5/);assert.match(reels,/const grid = reels \|\| IDLE/);
 assert.match(reels,/SLOT_DISPLAY\[symbol\]/);assert.match(reels,/data-winning=\{isWinner\}/);
 assert.match(machine,/aria-pressed=\{wager === amount\}/);assert.match(machine,/await playSlots\(/);assert.match(machine,/role="status"/);
 assert.match(paytable,/SLOT_PAYS\.map/);
});

test('V03 source cabinet geometry and control rail retain the single actual engine and state',async()=>{
 const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
 const [css,reels,machine,symbol,api,rules]=await Promise.all([
 'independent-web/emerald.css','src/components/games/SlotReels.jsx','src/components/games/SlotsMachine.jsx',
 'src/components/games/SlotSymbol.jsx','independent/http.mjs','independent/game-rules.mjs'].map(read));
 for(const file of ['treasury-v03','cabinet-v03','control-rail-v03','control-v02']){
  assert.ok(css.includes('/room-art/emerald/'+file+'.webp'));
  assert.ok(api.includes('"'+file+'"'));
 }
 assert.match(css,/aspect-ratio:2048 \/ 1170/);
 for(let i=1;i<=5;i++)assert.ok(css.includes(".ev-reel-column:nth-child("+i+")"));
 assert.doesNotMatch(css,/roller-v02|ev-symbol-name/);
 assert.doesNotMatch(reels,/ev-symbol-name/);
 assert.match(reels,/title=\{decorative \? undefined : display.label\}/);
 assert.match(css,/ev-cabinet-art\{[\s\S]*?z-index:1/);
 assert.match(css,/ev-reels\{[^}]*z-index:2/);
 assert.match(css,/grid-template-rows:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(reels,/const grid = reels \|\| IDLE/);
 assert.match(reels,/spinning && renderColumn\(column, reelIndex, true\)/);
 assert.match(reels,/aria-hidden=\{decorative \|\| undefined\}/);
 assert.match(reels,/!spinning && winners\.has/);
 assert.doesNotMatch(reels,/Math\.random|playSlots\(/);
 assert.equal(machine.match(/await playSlots\(/g).length,1);
 assert.match(machine,/const result = await playSlots\(\{ data: \{ wager \} \}\)/);
 assert.match(machine,/<details className="ev-rules">/);
 assert.match(symbol,/!loaded &&/);assert.match(symbol,/onError=\{\(\) => \{ setFailed\(true\); setLoaded\(false\); \}\}/);
 const engineIds=[...rules.matchAll(/\["(wild|crown|seven|diamond|club|heart|spade)",\d+,\[/g)].map(m=>m[1]);
 assert.equal(new Set(engineIds).size,7);
 for(const id of engineIds){
  assert.ok(symbol.includes('"'+id+'"'));assert.ok(api.includes('"symbol-'+id+'-v02"'));
 }
});
