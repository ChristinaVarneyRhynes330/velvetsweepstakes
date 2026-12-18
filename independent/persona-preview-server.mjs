// Isolated, dependency-free development preview. No account, wallet, game or database access.
import {createServer} from 'node:http';
import {lstat,open,readFile,realpath} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,join} from 'node:path';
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
const maxArtBytes=12*1024*1024;
const maxFontBytes=2*1024*1024;
const policy="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; img-src 'self'; font-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

// Validate the boundary before reading. Exact routes and ordinary files only;
// reject symlinks (including parent redirects), oversized files and mismatched
// format headers. This is a local preview, not a hostile-file sandbox.
async function readLocalAsset(root,[name,mime]){
 const path=join(root,name);
 const limit=mime==='image/webp'?maxArtBytes:maxFontBytes;
 if(await realpath(root)!==root||await realpath(path)!==path)return null;
 const info=await lstat(path);
 if(!info.isFile()||info.size<12||info.size>limit)return null;
 const file=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0));
 try{
  const stat=await file.stat();
  if(!stat.isFile()||stat.size!==info.size)return null;
  const bytes=Buffer.alloc(stat.size);let offset=0;
  while(offset<bytes.length){
   const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,offset);
   if(!bytesRead)return null;
   offset+=bytesRead;
  }
  if(mime==='image/webp'){
   if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||bytes.readUInt32LE(4)!==bytes.length-8)return null;
  }else if(bytes.length<48||bytes.toString('ascii',0,4)!=='wOF2'||bytes.readUInt32BE(8)!==bytes.length)return null;
  return bytes;
 }finally{await file.close();}
}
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
