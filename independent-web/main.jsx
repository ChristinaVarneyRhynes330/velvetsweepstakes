import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import "./theme.css";
import "./floor.css";
import "./emerald.css";
import {Floor,RoomHeader,FLOOR_GAMES,navLabels} from "./Floor";
import FishArcade from "./FishArcade";
import BrandMark from "@/components/BrandMark";
import CoinAmount from "@/components/CoinAmount";
import SlotsMachine from "@/components/games/SlotsMachine";
import BlackjackTable from "@/components/games/BlackjackTable";
import RouletteTable from "@/components/games/RouletteTable";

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
 const [username,U]=useState(""),[password,P]=useState(""),[code,C]=useState(""),[error,E]=useState(""),[busy,B]=useState(false);
 async function submit(e){e.preventDefault();B(true);E("");try{const {user}=await api("login",{username,password,...(code?{code}:{})});P("");C("");onLogin(user);}catch(e){E(e.message);}finally{B(false);}}
 return <main className="mx-auto max-w-md px-5 py-20"><BrandMark/><h1 className="my-6 font-display text-4xl">Private development</h1><p className="mb-6 text-sm text-muted-foreground">Use a locally provisioned adult tester or operator account. Simulated coins only.</p><form onSubmit={submit} className={panel+" space-y-4"}><label className="block">Username<input className={field} autoComplete="username" value={username} onChange={e=>U(e.target.value)} required/></label><label className="block">Password<input className={field} type="password" autoComplete="current-password" value={password} onChange={e=>P(e.target.value)} required/></label><label className="block">Authenticator code (if enrolled)<input className={field} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>C(e.target.value)}/></label><button className={button} disabled={busy}>{busy?"Signing in…":"Sign in"}</button><p role="alert" className="text-sm text-destructive">{error}</p></form></main>;
}
function Account({user,onLogout}){
 const {profile,controls,ledger,reconciled,activity,refresh,error,loading}=useWallet();
 const [view,V]=useState("lobby"),[notice,N]=useState(""),[busy,B]=useState(false),[target,T]=useState(""),[verified,Q]=useState(false),[generation,G]=useState(0);
 async function run(fn,message){B(true);N("");try{await fn();await refresh();N(message);}catch(e){N(e.message);}finally{B(false);}}
 const reason=playBlockReason({approved:controls?.adultApproved,controls});
 const permitted=user.role==="player"&&!reason&&!loading&&!error;
 const Game={slots:SlotsMachine,blackjack:BlackjackTable,roulette:RouletteTable,fish:FishArcade}[view];
 const room=FLOOR_GAMES.find(g=>g.id===view);
 function navigate(next){V(next);N("");window.scrollTo(0,0);}
 const navigation=user.role==="operator"?["lobby","operator","support","rules"]:["lobby","slots","blackjack","roulette","fish","wallet","controls","support","rules"];
 return <div className={"ah-shell"+(view==="slots"&&permitted?" ah-shell-emerald":"")}><header className="ah-top"><div className="ah-top-inner"><button onClick={()=>navigate("lobby")} aria-label="Aurum House lobby"><BrandMark/></button><nav className="ah-navigation" aria-label="Main navigation">{navigation.map(n=><button key={n} className="ah-nav" aria-current={n===view?"page":undefined} onClick={()=>navigate(n)}>{navLabels[n]}</button>)}</nav><CoinAmount value={profile?.gold_coins}/><button className={button} onClick={async()=>{try{await api("logout",{});onLogout();}catch(e){N(e.message);}}}>Sign out</button></div></header><main className="ah-main">
 {!(view==="slots"&&permitted)&&<p className="label-caps mb-4">Independent local build · 21+ · No purchases or prizes</p>}
 {error&&<p role="alert" className="mb-4 text-destructive">{error} <button className={button} onClick={()=>refresh().catch(()=>{})}>Retry</button></p>}
 {notice&&<p role="status" className="mb-4 text-sm">{notice}</p>}
 {view==="lobby"&&<Floor onNavigate={navigate} balance={profile?.gold_coins} operator={user.role==="operator"}/>}
 {Game&&<>{!(view==="slots"&&permitted)&&<RoomHeader game={room} onBack={()=>navigate("lobby")}/>}
 {permitted?(view==="slots"?<section className="ah-emerald-vault" aria-labelledby="emerald-title">
 <header className="ev-room-heading"><button type="button" className="ev-back" onClick={()=>navigate("lobby")}>← Casino floor</button><div><h1 id="emerald-title">Emerald Vault</h1><p>21+ · Simulated gold coins · No purchases or prizes</p></div></header>
 <Game key={view+generation} emerald/>
 </section>:<Game key={view+generation}/>):<section className={panel}><h2 className="font-display text-2xl">Play unavailable</h2><p className="my-3 text-sm text-muted-foreground">{reason==="adult_approval_required"?"An operator must confirm adult tester eligibility.":reason==="self_excluded"?"Your self-exclusion is active.":reason==="on_break"?"Your requested break is active.":"Player controls must be available."}</p><button className={button} onClick={()=>refresh().catch(()=>{})}>Refresh eligibility</button></section>}{view!=="fish"&&<button className={button+" mt-5"} disabled={busy} onClick={()=>run(async()=>{const r=await recoverPending();G(x=>x+1);if(r)N("Previous request recovered.");},"Previous request checked; wallet refreshed.")}>Recover interrupted request / refresh</button>}</>}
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

