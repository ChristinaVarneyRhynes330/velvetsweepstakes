// Explicit, one-time import of the owner's original public game artwork.
// Never runs at build time or during play. Only fixed repository-listed URLs.
import {GAMES} from "../src/lib/games.js";
import {mkdir,writeFile,rename,unlink} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {randomUUID} from "node:crypto";
const dest=fileURLToPath(new URL("../independent-web/public/assets/",import.meta.url));
const limit=12*1024*1024;
await mkdir(dest,{recursive:true});
let failures=0;
for(const game of GAMES){
 try{
  const url=new URL(game.image);
  if(url.protocol!=="https:"||url.hostname!=="media.base44.com"||!["slots","blackjack","roulette"].includes(game.id))throw new Error("Unexpected source");
  const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(30000)});
  if(!response.ok||!response.body)throw new Error("Source unavailable ("+response.status+")");
  const chunks=[];let length=0;
  for await(const chunk of response.body){length+=chunk.length;if(length>limit)throw new Error("Image too large");chunks.push(chunk);}
  const data=Buffer.concat(chunks);
  if(data.length<24||!data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw new Error("Expected PNG");
  const width=data.readUInt32BE(16),height=data.readUInt32BE(20);
  if(!width||!height||width*height>25000000)throw new Error("Invalid image dimensions");
  const final=dest+"aurum-"+game.id+".png",temp=final+"."+randomUUID()+".tmp";
  try{await writeFile(temp,data,{flag:"wx"});await rename(temp,final);}
  finally{await unlink(temp).catch(()=>{});}
  console.log("Imported original artwork:",game.id);
 }catch(error){failures++;console.error(game.id+": "+error.message);}
}
if(failures)process.exitCode=1;
