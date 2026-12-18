// Shared bounded reader for explicitly allowlisted private local derivatives.
import {lstat,open,realpath} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join} from 'node:path';
const maxArtBytes=12*1024*1024;
const maxFontBytes=2*1024*1024;
// Validate the boundary before reading. Exact routes and ordinary files only;
// reject symlinks (including parent redirects), oversized files and mismatched
// format headers. This is a local preview, not a hostile-file sandbox.
export async function readLocalAsset(root,[name,mime]){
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
