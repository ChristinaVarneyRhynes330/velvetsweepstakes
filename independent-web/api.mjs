let accountId=null;
export function setAccount(id){accountId=id;}
export async function api(path,body){
 const headers={};
 if(accountId)headers["X-Aurum-Account"]=accountId;
 if(body!==undefined)headers["Content-Type"]="application/json";
 const response=await fetch("/api/"+path,{method:body===undefined?"GET":"POST",headers,credentials:"same-origin",cache:"no-store",...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await response.json();
 if(!response.ok)throw Object.assign(new Error(data.error||"Request failed"),{status:response.status});
 return data;
}
// Persist unresolved requests so retrying the same operation cannot debit twice.
// Reject changing the inputs until the previous ambiguous operation is recovered.
export async function command(path,payload){
 if(!accountId)throw new Error("Sign in again");
 const key="aurum.pending."+accountId;
 const fingerprint=JSON.stringify({path,payload});
 const prior=JSON.parse(sessionStorage.getItem(key)||"null");
 if(prior&&prior.fingerprint!==fingerprint)throw new Error("Resolve the previous request before changing the selection");
 const requestId=prior?.requestId||crypto.randomUUID();
 sessionStorage.setItem(key,JSON.stringify({fingerprint,requestId}));
 try{
   const result=await api(path,{...payload,requestId});
   sessionStorage.removeItem(key);
   return {...result,balance:result.currentBalance??result.balance};
 }catch(error){
   if(error.status>=400&&error.status<500&&error.status!==401&&error.status!==409)sessionStorage.removeItem(key);
   throw error;
 }
}
export async function recoverPending(){
 if(!accountId)return null;
 const key="aurum.pending."+accountId;
 const prior=JSON.parse(sessionStorage.getItem(key)||"null");
 if(!prior)return null;
 // Read-only recovery: never initiate an uncommitted round by checking its receipt.
 const result=await api("receipt",{requestId:prior.requestId});
 if(result.receipt){sessionStorage.removeItem(key);return result.receipt;}
 throw new Error("No committed receipt found. The original selection can be retried explicitly, or stop here.");
}
