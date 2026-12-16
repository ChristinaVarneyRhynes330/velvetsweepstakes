import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const rootPath=path=>fileURLToPath(new URL("../"+path,import.meta.url));
import { randomBytes } from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import { openAuth } from "./auth.mjs";
import { openStore } from "./store.mjs";
import { createLocalApi } from "./http.mjs";
import {acquireLocalLock} from "./maintenance-lock.mjs";
mkdirSync(rootPath(".independent-data"),{recursive:true,mode:0o700});
acquireLocalLock(rootPath(".independent-data"));
const auth=openAuth(rootPath(".independent-data/accounts.sqlite"));
const store=openStore(rootPath(".independent-data/aurum-local.sqlite"));
const [command,username,role]=process.argv.slice(2);
if(command==="provision"){
  try{
    if(!username||!["player","operator"].includes(role))throw new Error("Usage: node independent/local.mjs provision USER player|operator");
    const password=randomBytes(24).toString("base64url");
    const account=auth.provision({username,password,role});
    store.createPlayer(account.id);
    console.log("Local development account created. Save this generated password privately; it is shown only here.");
    console.log({username:account.username,role:account.role,password});
  }finally{auth.close();store.close();}
}else if(command==="reset"){
  try{
    if(!username)throw new Error("Usage: node independent/local.mjs reset USER");
    const password=randomBytes(24).toString("base64url");
    auth.resetPassword(username,password);
    console.log("Local password reset; all previous sessions revoked. Save the new password privately.");
    console.log({username,password});
  }finally{auth.close();store.close();}
}else if(command==="mfa-enroll"){
  try{
    if(!username)throw new Error("Usage: npm run mfa-enroll -- USER");
    const secret=auth.beginMfa(username);
    console.log("Private authenticator setup. Do not share this secret or commit it.");
    console.log({account:username,issuer:"Aurum House Local",secret,algorithm:"SHA1",digits:6,period:30});
    console.log("Previous sessions revoked; sign-in is blocked until confirmation. Run npm run mfa-confirm -- USER.");
  }finally{auth.close();store.close();}
}else if(command==="mfa-confirm"){
  const rl=createInterface({input:stdin,output:stdout});
  try{
    if(!username)throw new Error("Usage: npm run mfa-confirm -- USER");
    const code=(await rl.question("Current authenticator code: ")).trim();
    if(!auth.confirmMfa(username,code))throw new Error("Invalid code or no pending enrollment");
    console.log("Authenticator enabled. Wait for the next code before signing in.");
  }finally{rl.close();auth.close();store.close();}
}else if(command==="serve"){
  const server=createLocalApi({auth,store,staticRoot:rootPath("dist/independent")});
  server.listen(4317,"127.0.0.1",()=>console.log("Local simulation API: http://127.0.0.1:4317/"));
  const shutdown=()=>server.close(()=>{auth.close();store.close();});
  process.once("SIGINT",shutdown);process.once("SIGTERM",shutdown);
}else{
  auth.close();store.close();
  throw new Error("Use provision USER player|operator, reset USER, mfa-enroll USER, mfa-confirm USER, or serve.");
}
