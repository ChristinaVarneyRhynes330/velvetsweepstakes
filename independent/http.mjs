// Loopback-only development API. No payment, prize, account registration or production deployment.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readLocalAsset } from "./private-art.mjs";
const emeraldArt=new Map([
  ["/room-art/emerald/cover.webp",["cover.webp","image/webp"]],
  ["/room-art/emerald/gallery.webp",["gallery.webp","image/webp"]],
  ...["treasury-v02","cabinet-v02","roller-v02","control-v02",
      "treasury-v03","cabinet-v03","control-rail-v03",
      "symbol-wild-v02","symbol-crown-v02","symbol-seven-v02","symbol-diamond-v02",
      "symbol-club-v02","symbol-heart-v02","symbol-spade-v02"].map(name=>[
      "/room-art/emerald/"+name+".webp",[name+".webp","image/webp"]])
]);
const defaultRoomArtRoot=fileURLToPath(new URL("../.aurum-private-art/emerald/",import.meta.url));

const COOKIE="aurum_local_session";
const MAX_BODY=8192;
const REQUEST_ID=/^[a-zA-Z0-9_-]{16,100}$/;
function fail(status,message){throw Object.assign(new Error(message),{status});}
function strict(body,fields){
  if(!body || typeof body!=="object" || Array.isArray(body) || Object.keys(body).some(k=>!fields.includes(k)))fail(400,"Invalid request fields");
  return body;
}
function requestId(value){if(typeof value!=="string"||!REQUEST_ID.test(value))fail(400,"Invalid request identifier");return value;}
function tokenFrom(req){
  const cookies=(req.headers.cookie||"").split(";").map(v=>v.trim());
  const matches=cookies.filter(v=>v.startsWith(COOKIE+"="));
  return matches.length===1?matches[0].slice(COOKIE.length+1):null;
}
async function readJson(req){
  if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]||""))fail(415,"JSON required");
  let total=0;const chunks=[];
  for await(const chunk of req){
    total+=chunk.length;if(total>MAX_BODY)fail(413,"Request too large");chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{fail(400,"Invalid JSON");}
}
const knownErrors=/^(adult_approval_required|controls_unavailable|self_excluded|on_break|Invalid |Insufficient |Active hand |Hand unavailable|Request identifier conflict)/;
function send(res,status,data,headers={}){
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'","X-Frame-Options":"DENY",...headers});
  res.end(JSON.stringify(data));
}
const staticTypes={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".woff2":"font/woff2"};
async function serveBrowser(res,path,root){
 const name=path==="/"?"index.html":/^\/assets\/[A-Za-z0-9_.-]+$/.test(path)?path.slice(1):null;
 if(!name)fail(404,"Not found");
 const type=staticTypes[extname(name)];if(!type)fail(404,"Not found");
 let bytes;try{bytes=await readFile(join(root,name));}catch(e){if(e.code==="ENOENT")fail(404,"Browser build missing; run npm run build:independent");throw e;}
 res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});
 res.end(bytes);
}
export function createLocalApi({auth,store,staticRoot=null,roomArtRoot=defaultRoomArtRoot}){
  const artRoot=resolve(roomArtRoot);
  // Bounded, per-process login throttling; not suitable for public or distributed hosting.
  let loginWindow=0,loginCount=0;
  const server=createServer(async(req,res)=>{
    try{
      const address=server.address();
      const host="127.0.0.1:"+address.port;
      const origin="http://"+host;
      if(req.headers.host!==host)fail(403,"Loopback host required");
      if(req.headers.origin && req.headers.origin!==origin)fail(403,"Cross-origin request rejected");
      if(req.method==="POST" && req.headers.origin!==origin)fail(403,"Same-origin request required");
      const path=req.url;
      // Local-only optional room art. No original masters, directory listings, or arbitrary filenames.
      if(staticRoot && path.startsWith("/room-art/")){
        if(req.method!=="GET")return send(res,405,{error:"GET only"},{"Allow":"GET"});
        const entry=emeraldArt.get(path);
        if(!entry)fail(404,"Not found");
        let bytes;try{bytes=await readLocalAsset(artRoot,entry);}catch{fail(404,"Not found");}
        if(!bytes)fail(404,"Not found");
        res.writeHead(200,{"Content-Type":entry[1],"Content-Length":bytes.length,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'","X-Frame-Options":"DENY"});
        return res.end(bytes);
      }
      if(staticRoot && req.method==="GET" && (path==="/" || path.startsWith("/assets/")))return await serveBrowser(res,path,staticRoot);
      if(req.method==="GET" && path==="/api/health")return send(res,200,{ok:true,mode:"local-simulation",purchases:false,prizes:false});
      if(req.method==="POST" && path==="/api/login"){
        const now=Date.now();if(now-loginWindow>=60000){loginWindow=now;loginCount=0;}
        if(++loginCount>12)fail(429,"Too many sign-in attempts");
        const body=strict(await readJson(req),["username","password","code"]);
        const result=auth.login(body.username,body.password,Date.now(),body.code);
        if(!result)fail(401,"Invalid credentials or authenticator code");
        try{store.createPlayer(result.account.id);}catch(error){auth.logout(result.token);throw error;}
        return send(res,200,{user:result.account},{"Set-Cookie":COOKIE+"="+result.token+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800"});
      }
      const token=tokenFrom(req);
      const user=auth.session(token);
      if(!user)fail(401,"Sign-in required");
      // Account identifier always comes from the authenticated session, never from request JSON.
      const id=user.id;
      if(req.headers["x-aurum-account"] && req.headers["x-aurum-account"]!==id)fail(409,"Account changed; reload before continuing");
      store.createPlayer(id);
      if(req.method==="GET" && path==="/api/session")return send(res,200,{user});
      if(req.method==="GET" && path==="/api/wallet")return send(res,200,{balance:store.balance(id),controls:store.playerControls(id),ledger:store.history(id),reconciled:store.reconcile(id),activity:store.activity(id)});
      if(req.method==="GET" && path==="/api/support")return send(res,200,{items:store.listCases(id,user.role==="operator")});
      if(req.method==="GET" && path==="/api/operator/summary"){
        if(user.role!=="operator")fail(403,"Operator access required");
        return send(res,200,store.operatorSummary());
      }
      if(req.method==="GET" && path==="/api/blackjack")return send(res,200,store.getBlackjackState(id));
      if(req.method!=="POST")fail(404,"Not found");
      const body=await readJson(req);
      // A session may have been revoked while an asynchronous body was arriving.
      if(auth.session(token)?.id!==id)fail(401,"Sign-in required");
      if(path==="/api/logout"){
        strict(body,[]);auth.logout(token);
        return send(res,200,{ok:true},{"Set-Cookie":COOKIE+"=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"});
      }
      if(path==="/api/controls/preferences"){
        strict(body,["minutes","optOut"]);
        return send(res,200,store.savePreferences(id,body));
      }
      if(path==="/api/support/create"){
        if(user.role!=="player")fail(403,"Player account required");
        strict(body,["category","subject","message"]);
        return send(res,201,store.createCase(id,body));
      }
      if(path==="/api/support/reply"){
        strict(body,user.role==="operator"?["caseId","message","status"]:["caseId","message"]);
        return send(res,200,store.addCaseEvent(id,body,user.role==="operator"));
      }
      if(path==="/api/receipt"){
        strict(body,["requestId"]);
        return send(res,200,{receipt:store.gameReceipt(id,requestId(body.requestId))});
      }
      if(path==="/api/controls/pause"){
        strict(body,["kind","durationMs"]);
        const field=body.kind==="break"?"break_until":body.kind==="exclusion"?"self_excluded_until":null;
        if(!field)fail(400,"Invalid pause type");
        return send(res,200,{until:store.setPause(id,field,body.durationMs)});
      }
      if(path==="/api/operator/approval"){
        if(user.role!=="operator")fail(403,"Operator access required");
        strict(body,["username","approved"]);
        if(typeof body.approved!=="boolean")fail(400,"Invalid approval");
        const account=auth.find(body.username);
        if(!account||account.role!=="player")fail(404,"Player not found");
        store.createPlayer(account.id);
        store.setAdultApproval(account.id,body.approved,id);
        return send(res,200,{ok:true});
      }
      if(user.role!=="player")fail(403,"Player account required");
      let result;
      if(path==="/api/games/slots"){
        strict(body,["requestId","wager"]);
        result=store.playSlots({id,requestId:requestId(body.requestId),wager:body.wager});
      }else if(path==="/api/games/roulette"){
        strict(body,["requestId","bets"]);
        result=store.playRoulette({id,requestId:requestId(body.requestId),bets:body.bets});
      }else if(path==="/api/games/blackjack/start"){
        strict(body,["requestId","wager"]);
        result=store.startBlackjack({id,requestId:requestId(body.requestId),wager:body.wager});
      }else if(path==="/api/games/blackjack/action"){
        strict(body,["requestId","handId","version","action"]);
        result=store.blackjackAction({id,requestId:requestId(body.requestId),handId:body.handId,version:body.version,action:body.action});
      }else fail(404,"Not found");
      return send(res,200,result);
    }catch(error){
      const message=String(error?.message||"");
      const status=error.status||(/^(adult_approval_required|controls_unavailable|self_excluded|on_break)/.test(message)?403:knownErrors.test(message)?400:500);
      if(!res.headersSent&&!res.destroyed)send(res,status,{error:status===500?"Local service error":message});
    }
  });
  server.requestTimeout=15000;
  server.headersTimeout=10000;
  return server;
}

