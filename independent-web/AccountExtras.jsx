import {useEffect,useState} from "react";
import {api} from "./api.mjs";
import {useWallet} from "./Wallet";
const button="rounded-sm border border-primary/40 px-4 py-2 text-sm text-primary disabled:opacity-40";
export function Preferences(){
 const {controls,refresh}=useWallet();
 const [minutes,M]=useState(0),[optOut,O]=useState(true),[notice,N]=useState(""),[busy,B]=useState(false);
 useEffect(()=>{if(controls){M(controls.session_reminder_minutes??0);O(controls.marketing_opt_out??true);}},[controls?.session_reminder_minutes,controls?.marketing_opt_out]);
 return <form className="space-y-4 border-t border-border pt-4" onSubmit={async e=>{e.preventDefault();B(true);N("");try{await api("controls/preferences",{minutes,optOut});await refresh();N("Preferences saved.");}catch(e){N(e.message);}finally{B(false);}}}><h2 className="font-display text-2xl">Preferences</h2><label>Session reminder <select className="rounded-sm border border-border bg-input p-2" value={minutes} onChange={e=>M(Number(e.target.value))}>{[0,15,30,60].map(n=><option key={n} value={n}>{n?n+" minutes":"Off"}</option>)}</select></label><label className="flex gap-2"><input type="checkbox" checked={optOut} onChange={e=>O(e.target.checked)}/>Opt out of promotional messages (none are sent by this build)</label><button className={button} disabled={busy||!controls}>Save preferences</button><p role="status">{notice}</p></form>;
}
export function Reminder({onBreak,playing}){
 const {controls}=useWallet();const minutes=controls?.session_reminder_minutes??0;const [open,S]=useState(false);
 useEffect(()=>{S(false);if(!playing||!minutes)return;const timer=setInterval(()=>S(true),minutes*60000);return()=>clearInterval(timer);},[minutes,playing]);
 if(!open||!playing)return null;
 return <aside role="status" className="fixed bottom-5 right-5 z-50 max-w-sm space-y-3 rounded-sm border border-primary bg-card p-5 shadow-xl"><h2 className="font-display text-xl">Session reminder</h2><p className="text-sm">You requested a reminder every {minutes} minutes. You can stop whenever you choose.</p><div className="flex gap-2"><button className={button} onClick={()=>{S(false);onBreak();}}>Player controls</button><button className={button} onClick={()=>S(false)}>Dismiss</button></div></aside>;
}
export function OperatorSummary(){
 const [data,D]=useState(null),[error,E]=useState("");
 async function load(){try{D(await api("operator/summary"));E("");}catch(e){E(e.message);}}
 useEffect(()=>{load();},[]);
 return <section className="mb-6 space-y-3"><h2 className="font-display text-3xl">Local operations</h2><button className={button} onClick={load}>Refresh</button>{error&&<p role="alert">{error}</p>}{data&&<div className="grid gap-3 sm:grid-cols-3">{[["Local records",data.localAccounts],["Adult approvals",data.approved],["Recorded game commands",data.receipts],["Support cases",data.cases],["Unresolved cases",data.outstanding]].map(([name,value])=><div key={name} className="rounded-sm border border-border p-4"><p className="label-caps">{name}</p><p className="font-display text-3xl">{value}</p></div>)}</div>}</section>;
}
