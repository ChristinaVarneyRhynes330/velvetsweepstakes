// Private local backup; contains sensitive account/MFA data. Never upload it.
import {DatabaseSync} from "node:sqlite";
import {mkdirSync,mkdtempSync,existsSync,readFileSync,writeFileSync,rmSync,chmodSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import {acquireLocalLock} from "./maintenance-lock.mjs";
const names=["accounts.sqlite","aurum-local.sqlite"];
function check(db){
 const result=db.prepare("PRAGMA integrity_check").all();
 if(result.length!==1||Object.values(result[0])[0]!=="ok")throw new Error("SQLite integrity check failed");
 if(db.prepare("PRAGMA foreign_key_check").all().length)throw new Error("SQLite foreign key check failed");
}
export function backupLocal(directory){
 const release=acquireLocalLock(directory);
 let dest;
 try{
  for(const name of names)if(!existsSync(join(directory,name)))throw new Error("Missing local database: "+name);
  const parent=join(directory,"backups");
  mkdirSync(parent,{recursive:true,mode:0o700});
  dest=mkdtempSync(join(parent,"aurum-"));
  const files=[];
  for(const name of names){
   const source=new DatabaseSync(join(directory,name),{readOnly:true});
   const target=join(dest,name);
   try{check(source);source.prepare("VACUUM INTO ?").run(target);}finally{source.close();}
   const copy=new DatabaseSync(target);
   try{
    if(name==="accounts.sqlite")copy.exec("DELETE FROM sessions; VACUUM;");
    check(copy);
   }finally{copy.close();}
   chmodSync(target,0o600);
   const bytes=readFileSync(target);
   files.push({name,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")});
  }
  const manifest={format:1,createdAt:new Date().toISOString(),mode:"local-simulation",sessionsRemoved:true,files};
  writeFileSync(join(dest,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600,flag:"wx"});
  return dest;
 }catch(error){if(dest)rmSync(dest,{recursive:true,force:true});throw error;}
 finally{release();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const directory=fileURLToPath(new URL("../.independent-data/",import.meta.url));
 console.log("Private backup written:",backupLocal(directory));
 console.log("Contains sensitive account and authenticator records. Keep local or encrypted; never commit or upload.");
}
