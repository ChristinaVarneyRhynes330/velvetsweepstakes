import test from "node:test";
import assert from "node:assert/strict";
import {base32,totp,matchStep} from "./totp.mjs";
import {openAuth} from "./auth.mjs";
test("RFC 6238 SHA1 reference vectors truncated to six digits",()=>{
 const secret=Buffer.from("12345678901234567890");
 for(const [seconds,code] of [[59,"287082"],[1111111109,"081804"],[1111111111,"050471"],[1234567890,"005924"],[2000000000,"279037"],[20000000000,"353130"]]){
  assert.equal(totp(secret,Math.floor(seconds/30)),code);
 }
 assert.equal(base32(Buffer.from("foobar")),"MZXW6YTBOI");
});
test("codes cannot be reused and malformed codes are rejected",()=>{
 const secret=Buffer.from("12345678901234567890"),now=60000;
 const code=totp(secret,2);
 assert.equal(matchStep(secret,code,now),2);
 assert.equal(matchStep(secret,code,now,2),null);
 assert.equal(matchStep(secret,"abcdef",now),null);
});
test("pending MFA revokes sessions and confirmation enforces one-time sign-in",t=>{
 const auth=openAuth();t.after(()=>auth.close());
 const username="tester",password="local-test-password-123";
 auth.provision({username,password});
 const old=auth.login(username,password);
 const encoded=auth.beginMfa(username);
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
 let bits=0,value=0;const bytes=[];
 for(const c of encoded){value=(value<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;bytes.push((value>>>bits)&255);}}
 const secret=Buffer.from(bytes),now=Date.now(),step=Math.floor(now/30000);
 assert.equal(auth.session(old.token),null);
 assert.equal(auth.login(username,password,now),null);
 assert.equal(auth.confirmMfa(username,totp(secret,step),now),true);
 assert.equal(auth.login(username,password,now,totp(secret,step)),null);
 const next=now+30000,code=totp(secret,step+1);
 const signed=auth.login(username,password,next,code);
 assert.ok(signed);
 assert.equal(auth.login(username,password,next,code),null);
 assert.equal(auth.session(signed.token,next)?.username,username);
});
