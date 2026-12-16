import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import "@/index.css";
import BrandMark from "@/components/BrandMark";
import CoinAmount from "@/components/CoinAmount";
import SlotsMachine from "@/components/games/SlotsMachine";
import BlackjackTable from "@/components/games/BlackjackTable";
import RouletteTable from "@/components/games/RouletteTable";
import ComplianceGate from "@/components/lobby/ComplianceGate";
import {GAMES} from "@/lib/games";
import {playBlockReason} from "@/lib/play-policy";
import {WalletProvider,useWallet} from "./Wallet";
import {api,setAccount,recoverPending} from "./api.mjs";
import Support from "./Support";
import {Preferences,Reminder,OperatorSummary} from "./AccountExtras";
import TransparencyPanel from "@/components/account/TransparencyPanel";
const button="rounded-sm border border-primary/40 px-4 py-2 text-sm text-primary disabled:opacity-40 focus-visible:outline focus-visible:outline-2";
const field="w-full rounded-sm border border-border bg-input p-3 text-sm";
const panel="rounded-sm border border-border bg-card/60 p-5";
function Login({onLogin}){
 const [username,U]=useState(""),[password,P]=useState(""),[error,E]=useState(""),[busy,B]=useState(false);
 async function submit(e){e.preventDefault();B(true);E("");try{const {user}=await api("login",{username,password});P("");onLogin(user);}catch(e){E(e.message);}finally{B(false);}}
 return <main className="mx-auto max-w-md px-5 py-20"><BrandMark/><h1 className="my-6 font-display text-4xl">Private development</h1><p className="mb-6 text-sm text-muted-foreground">Use a locally provisioned adult tester or operator account. Simulated coins only.</p><form onSubmit={submit} className={panel+" space-y-4"}><label className="block">Username<input className={field} autoComplete="username" value={username} onChange={e=>U(e.target.value)} required/></label><label className="block">Password<input className={field} type="password" autoComplete="current-password" value={password} onChange={e=>P(e.target.value)} required/></label><button className={button} disabled={busy}>{busy?"Signing in…":"Sign in"}</button><p role="alert" className="text-sm text-destructive">{error}</p></form></main>;
}
function Account({user,onLogout}){
 const {profile,controls,ledger,reconciled,activity,refresh,error,loading}=useWallet();
 const [view,V]=useState("lobby"),[notice,N]=useState(""),[busy,B]=useState(false),[target,T]=useState(""),[verified,Q]=useState(false),[generation,G]=useState(0);
 async function run(fn,message){B(true);N("");try{await fn();await refresh();N(message);}catch(e){N(e.message);}finally{B(false);}}
 const reason=playBlockReason({approved:controls?.adultApproved,controls});
 const permitted=user.role==="player"&&!reason&&!loading&&!error;
 const Game={slots:SlotsMachine,blackjack:BlackjackTable,roulette:RouletteTable}[view];
 const navigation=user.role==="operator"?["lobby","operator","support","rules"]:["lobby","slots","blackjack","roulette","wallet","controls","support","rules"];
 return <div className="min-h-screen"><header className="sticky top-0 z-40 border-b border-border bg-background/95"><div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 p-4"><BrandMark/><nav className="flex flex-1 flex-wrap gap-2" aria-label="Main navigation">{navigation.map(n=><button key={n} className={button+(n===view?" bg-primary/15":"")} onClick={()=>{V(n);N("");}}>{n==="lobby"?"Lobby":GAMES.find(g=>g.id===n)?.name||n}</button>)}</nav><CoinAmount value={profile?.gold_coins}/><button className={button} onClick={async()=>{try{await api("logout",{});onLogout();}catch(e){N(e.message);}}}>Sign out</button></div></header><main className="mx-auto max-w-6xl px-4 py-8">
 <p className="label-caps mb-4">Independent local build · 21+ · No purchases or prizes</p>
 {error&&<p role="alert" className="mb-4 text-destructive">{error} <button className={button} onClick={()=>refresh().catch(()=>{})}>Retry</button></p>}
 {notice&&<p role="status" className="mb-4 text-sm">{notice}</p>}
 {view==="lobby"&&<><h1 className="mb-3 font-display text-5xl">Aurum House</h1><p className="mb-8 text-muted-foreground">Private entertainment-only prototype. All coins are simulated and have no value.</p>{user.role==="player"&&<div className="grid gap-5 sm:grid-cols-3">{GAMES.map(g=><button key={g.id} className={"min-h-52 text-left bg-gradient-to-br "+g.gradient+" "+panel} onClick={()=>V(g.id)}><span className="text-4xl text-primary">{g.glyph}</span><h2 className="mt-5 font-display text-3xl">{g.name}</h2><p className="text-sm text-muted-foreground">{g.tagline}</p></button>)}</div>}<ComplianceGate/></>}
 {Game&&<><h1 className="mb-6 font-display text-4xl">{GAMES.find(g=>g.id===view).name}</h1>{permitted?<Game key={view+generation}/>:<section className={panel}><h2 className="font-display text-2xl">Play unavailable</h2><p className="my-3 text-sm text-muted-foreground">{reason==="adult_approval_required"?"An operator must confirm adult tester eligibility.":reason==="self_excluded"?"Your self-exclusion is active.":reason==="on_break"?"Your requested break is active.":"Player controls must be available."}</p><button className={button} onClick={()=>refresh().catch(()=>{})}>Refresh eligibility</button></section>}<button className={button+" mt-5"} disabled={busy} onClick={()=>run(async()=>{const r=await recoverPending();G(x=>x+1);if(r)N("Previous request recovered.");},"Previous request checked; wallet refreshed.")}>Recover interrupted request / refresh</button></>}
 {view==="wallet"&&<section className={panel}><h1 className="font-display text-3xl">Wallet & activity</h1>{activity&&<div className="mt-4"><TransparencyPanel totals={activity}/></div>}<p className="my-4">Balance: {profile?.gold_coins??"—"} GC · {reconciled?"Reconciled":"Not confirmed"}</p><button className={button} disabled={busy} onClick={()=>run(()=>refresh(),"Wallet refreshed.")}>Refresh</button> <button className={button} onClick={()=>{const blob=new Blob([JSON.stringify({currency:"simulated GC",entries:ledger},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="aurum-activity.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export activity</button><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Time</th><th>Entry</th><th>Change</th><th>Balance</th></tr></thead><tbody>{[...ledger].reverse().map(r=><tr key={r.seq} className="border-t border-border"><td className="py-2">{new Date(r.created_at).toLocaleString()}</td><td>{r.kind}</td><td>{r.delta>0?"+":""}{r.delta}</td><td>{r.balance_after}</td></tr>)}</tbody></table></div></section>}
 {view==="controls"&&<section className={panel+" space-y-4"}><h1 className="font-display text-3xl">Player controls</h1><p>Break until: {controls?.break_until||"None"}</p><p>Self-exclusion until: {controls?.self_excluded_until||"None"}</p><p className="text-sm text-muted-foreground">A selected pause cannot be shortened in this local build.</p><div className="flex flex-wrap gap-3"><button disabled={busy} className={button} onClick={()=>run(()=>api("controls/pause",{kind:"break",durationMs:86400000}),"24-hour break started.")}>24-hour break</button><button disabled={busy} className={button} onClick={()=>run(()=>api("controls/pause",{kind:"break",durationMs:604800000}),"7-day break started.")}>7-day break</button><button disabled={busy} className={button} onClick={()=>{if(confirm("Close play for at least 30 days? This cannot be shortened."))run(()=>api("controls/pause",{kind:"exclusion",durationMs:2592000000}),"30-day self-exclusion started.");}}>Self-exclude for 30 days</button></div><Preferences/></section>}
 {view==="support"&&<Support operator={user.role==="operator"}/>}
 {view==="rules"&&<section className={panel+" space-y-4"}><h1 className="font-display text-3xl">Rules & disclosures</h1><p>Private adult development prototype. Gold coins are fictional and cannot be bought, transferred or redeemed. No prizes or payments exist in this build.</p><p>Game outcomes are calculated on the server; records and command receipts are stored locally. No independent game certification is claimed. Observed returns are historical, not promises.</p><p>Pauses and self-exclusion block new play. Support is available without playing. The local operator is responsible for verifying adult eligibility.</p><p>Local records include account details, activity, controls and support messages. Never submit sensitive identity or financial information through support.</p></section>}
 {view==="operator"&&user.role==="operator"&&<OperatorSummary/>}
 {view==="operator"&&user.role==="operator"&&<section className={panel+" space-y-4"}><h1 className="font-display text-3xl">Adult tester approval</h1><label className="block">Player username<input className={field} value={target} onChange={e=>{T(e.target.value);Q(false);}}/></label><label className="flex gap-2"><input type="checkbox" checked={verified} onChange={e=>Q(e.target.checked)}/>I independently verified this tester is at least 21 years old.</label><div className="flex gap-3"><button disabled={busy||!verified||!target.trim()} className={button} onClick={()=>run(()=>api("operator/approval",{username:target,approved:true}),"Approval recorded.")}>Approve tester</button><button disabled={busy||!target.trim()} className={button} onClick={()=>run(()=>api("operator/approval",{username:target,approved:false}),"Approval revoked.")}>Revoke approval</button></div></section>}
 <Reminder playing={Boolean(Game&&permitted)} onBreak={()=>V("controls")}/></main><footer className="mx-auto max-w-6xl border-t border-border p-5 text-xs text-muted-foreground">Local development only. No payments, redemption, or prize currency. Not for public deployment.</footer></div>;
}
function App(){
 const [user,U]=useState(null),[ready,R]=useState(false),[error,E]=useState("");
 function login(u){setAccount(u?.id??null);U(u);}
 useEffect(()=>{api("session").then(({user})=>login(user)).catch(e=>{if(e.status!==401)E(e.message);}).finally(()=>R(true));},[]);
 if(!ready)return <main className="p-8">Checking local session…</main>;
 if(error)return <main className="p-8" role="alert">{error}<button className={button} onClick={()=>location.reload()}>Retry</button></main>;
 return user?<WalletProvider key={user.id}><Account user={user} onLogout={()=>login(null)}/></WalletProvider>:<Login onLogin={login}/>;
}
createRoot(document.getElementById("root")).render(<App/>);
