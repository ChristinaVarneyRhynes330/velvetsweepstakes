// Isolated, dependency-free development preview. No account, wallet, game or database access.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {readLocalAsset} from './private-art.mjs';
import {fileURLToPath,pathToFileURL} from 'node:url';
const files=new Map([
 ['/',['../independent-web/persona-preview/index.html','text/html; charset=utf-8']],
 ['/independent-web/persona-preview/',['../independent-web/persona-preview/index.html','text/html; charset=utf-8']],
 ...['studio.mjs','preview.mjs','studio.css'].map(name=>['/independent-web/persona-preview/'+name,['../independent-web/persona-preview/'+name,name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8']]),
 ...['persona-draft.mjs','persona-studio-state.mjs'].map(name=>['/independent/'+name,['./'+name,'text/javascript; charset=utf-8']])
]);
// Only these optional, owner-approved derivatives may be served. Never serve a
// directory, arbitrary filenames, public source folders, or original masters.
const assetFiles=new Map([
 ...['logo','arrival','gateway','atelier','salon','ocean-gallery','editorial-gown'].map(name=>['/persona-art/'+name+'.webp',[name+'.webp','image/webp']]),
 ...['display','body'].map(name=>['/persona-art/'+name+'.woff2',[name+'.woff2','font/woff2']])
]);
const defaultAssetRoot=fileURLToPath(new URL('../.aurum-private-art/persona/',import.meta.url));
const policy="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; img-src 'self'; font-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

export function createPersonaPreviewServer({assetRoot=defaultAssetRoot}={}){
 const root=resolve(assetRoot);
 return createServer(async(req,res)=>{
  const host='127.0.0.1:'+req.socket.localPort;
  const headers={'Cache-Control':'no-store','Content-Security-Policy':policy,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
  function reply(status,text,extra={}){res.writeHead(status,{...headers,'Content-Type':'text/plain; charset=utf-8',...extra});res.end(text);}
  if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=='http://'+host))return reply(403,'Loopback only');
  if(req.method!=='GET')return reply(405,'GET only',{Allow:'GET'});
  if(req.url==='/')return reply(302,'Open preview',{Location:'/independent-web/persona-preview/'});
  const asset=assetFiles.get(req.url);
  if(asset){
   try{
    const bytes=await readLocalAsset(root,asset);
    if(!bytes)return reply(404,'Not found');
    res.writeHead(200,{...headers,'Content-Type':asset[1],'Content-Length':bytes.length});return res.end(bytes);
   }catch{return reply(404,'Not found');}
  }
  const file=files.get(req.url);if(!file)return reply(404,'Not found');
  try{const bytes=await readFile(new URL(file[0],import.meta.url));res.writeHead(200,{...headers,'Content-Type':file[1]});res.end(bytes);}catch{return reply(500,'Preview file unavailable');}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const server=createPersonaPreviewServer();server.listen(4318,'127.0.0.1',()=>console.log('Private persona preview: http://127.0.0.1:4318/'));
 server.on('error',error=>{console.error('Preview could not start:',error.message);process.exitCode=1;});
}
