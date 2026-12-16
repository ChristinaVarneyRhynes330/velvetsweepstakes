// RFC 6238, SHA-1, six digits, 30-second steps. Local development only.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
const ALPHABET="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(bytes){
 let bits=0,value=0,out="";
 for(const byte of bytes){
  value=(value<<8)|byte;bits+=8;
  while(bits>=5){out+=ALPHABET[(value>>>(bits-5))&31];bits-=5;}
 }
 if(bits)out+=ALPHABET[(value<<(5-bits))&31];
 return out;
}
export function newSecret(){return randomBytes(20);}
export function totp(secret,step){
 if(!Buffer.isBuffer(secret)||secret.length<20||!Number.isSafeInteger(step)||step<0)throw new Error("Invalid TOTP inputs");
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
 const digest=createHmac("sha1",secret).update(counter).digest();
 const offset=digest.at(-1)&15;
 return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,"0");
}
export function matchStep(secret,code,now,last=-1){
 if(typeof code!=="string"||!/^\d{6}$/.test(code)||!Number.isSafeInteger(now)||now<0)return null;
 const current=Math.floor(now/30000);
 for(const step of [current,current-1,current+1]){
  if(step<0||step<=last)continue;
  if(timingSafeEqual(Buffer.from(totp(secret,step)),Buffer.from(code)))return step;
 }
 return null;
}
