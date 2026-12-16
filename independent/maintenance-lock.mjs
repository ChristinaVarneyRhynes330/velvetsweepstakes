// Prevent concurrent use of the two local databases during offline maintenance.
import {mkdirSync,openSync,writeFileSync,closeSync,unlinkSync} from "node:fs";
import {join} from "node:path";
export function acquireLocalLock(directory){
 mkdirSync(directory,{recursive:true,mode:0o700});
 const path=join(directory,"maintenance.lock");
 let fd;
 try{fd=openSync(path,"wx",0o600);}
 catch(error){if(error.code==="EEXIST")throw new Error("Local data is in use. Stop Aurum House before maintenance. If a previous process crashed, verify no local process is using these databases before removing maintenance.lock.");throw error;}
 try{writeFileSync(fd,JSON.stringify({pid:process.pid,started:new Date().toISOString()}));}
 catch(error){closeSync(fd);unlinkSync(path);throw error;}
 closeSync(fd);
 let held=true;
 function release(){if(!held)return;held=false;unlinkSync(path);}
 process.once("exit",release);
 return ()=>{process.removeListener("exit",release);release();};
}
