import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { openAuth } from "./auth.mjs";
import { openStore } from "./store.mjs";
import { createLocalApi } from "./http.mjs";
mkdirSync(".independent-data",{recursive:true});
const auth=openAuth(".independent-data/accounts.sqlite");
const store=openStore(".independent-data/aurum-local.sqlite");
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
}else if(command==="serve"){
  const server=createLocalApi({auth,store,staticRoot:resolve("dist/independent")});
  server.listen(4317,"127.0.0.1",()=>console.log("Local simulation API: http://127.0.0.1:4317/"));
  const shutdown=()=>server.close(()=>{auth.close();store.close();});
  process.once("SIGINT",shutdown);process.once("SIGTERM",shutdown);
}else{
  auth.close();store.close();
  throw new Error("Use provision USER player|operator or serve.");
}
