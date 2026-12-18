import {useState} from "react";
import {ArrowUpRight,Search,LayoutGrid,Spade,Diamond,Fish,ShieldCheck,Wallet,SlidersHorizontal,LifeBuoy} from "lucide-react";
import {GAMES} from "./local-games.mjs";
export const FLOOR_GAMES=[...GAMES.map(g=>({...g,category:g.id==="slots"?"Slots":"Table games"})),{id:"fish",name:"Sapphire Reef",tagline:"An underwater, points-only target arcade.",category:"Arcade",meta:"Free practice · no coin stake",glyph:"◉",gradient:"from-cyan-900 via-blue-950 to-background"}];
export const navLabels={lobby:"Casino floor",slots:"Emerald Vault",blackjack:"Champagne Blackjack",roulette:"Rouge Roulette",fish:"Sapphire Reef",wallet:"Wallet",controls:"Player controls",support:"Concierge",rules:"Rules",operator:"Operations"};
const cats=[["All games",LayoutGrid],["Slots",Diamond],["Table games",Spade],["Arcade",Fish]];
export function RoomArt({game,hero=false,room=false}){
 const [privateFailed,PF]=useState(false),[failed,F]=useState(false);
 const privateImage=game.id==="slots"?"/room-art/emerald/"+(room||hero?"gallery":"cover")+".webp":null;
 return <div className={"ah-art ah-art-"+game.id+(hero?" ah-art-hero":"")} aria-hidden="true">
   <div className="ah-orbit"/><div className="ah-orbit ah-orbit-inner"/>
   <span className="ah-art-symbol">{game.id==="slots"?"✦":game.id==="blackjack"?"♠":game.id==="roulette"?"◉":"✧"}</span>
   {game.id==="fish"&&<><Fish className="ah-reef-fish one"/><Fish className="ah-reef-fish two"/><Fish className="ah-reef-fish three"/></>}
   {privateImage&&!privateFailed?<img src={privateImage} alt="" onError={()=>PF(true)}/>:game.image&&!failed&&<img src={game.image} alt="" onError={()=>F(true)}/>}
   <div className="ah-art-shade"/>
 </div>;
}
export function Floor({onNavigate,balance,operator}){
 const [category,C]=useState("All games"),[query,Q]=useState("");
 const games=FLOOR_GAMES.filter(g=>(category==="All games"||g.category===category)&&(g.name+" "+g.tagline+" "+g.category).toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="ah-floor">
 <section className="ah-hero">
   <RoomArt game={FLOOR_GAMES[0]} hero/>
   <div className="ah-hero-copy"><p className="ah-eyebrow"><span/> THE PRIVATE FLOOR · AURUM HOUSE</p><h1>Enter a world<br/>of <em>golden possibility.</em></h1><p>Original casino rooms, distinctive atmospheres, and an underwater arcade. Explore at your own pace with simulated coins only.</p>{!operator&&<button className="ah-gold" onClick={()=>document.getElementById("floor-library")?.scrollIntoView({block:"start"})}>Explore the floor <ArrowUpRight size={18}/></button>}<div className="ah-hero-meta"><ShieldCheck size={15}/> Adults 21+ · No purchases · No prizes</div></div>
   {!operator&&<aside className="ah-balance"><p className="ah-eyebrow">YOUR GOLD COINS</p><strong>{balance==null?"—":balance.toLocaleString("en-US")}</strong><p>Entertainment only · no cash value</p><button onClick={()=>onNavigate("wallet")}>Wallet & activity <ArrowUpRight size={16}/></button></aside>}
 </section>
 {operator?<section className="ah-library"><h2>Operator lounge</h2><p>Manage local tester eligibility and support requests.</p><button className="ah-gold" onClick={()=>onNavigate("operator")}>Open operations</button></section>:<>
 <section id="floor-library" className="ah-library">
 <div className="ah-section-head"><div><p className="ah-eyebrow">EXPLORE THE COLLECTION</p><h2>The casino floor</h2></div><label className="ah-search"><Search size={17}/><input aria-label="Search games" placeholder="Find a game" value={query} onChange={e=>Q(e.target.value)}/></label></div>
 <div className="ah-filters" aria-label="Game categories">{cats.map(([name,Icon])=><button key={name} aria-pressed={category===name} className={category===name?"active":""} onClick={()=>C(name)}><Icon size={17}/>{name}</button>)}</div>
 <div className="ah-card-grid">{games.map(g=><button key={g.id} className="ah-game-card" onClick={()=>onNavigate(g.id)}><RoomArt game={g}/><div className="ah-card-body"><p className="ah-eyebrow">{g.category} · {g.id==="fish"?"Points only":"Simulated GC"}</p><h3>{g.name}</h3><p>{g.tagline}</p><span className="ah-card-open">Open room <ArrowUpRight size={18}/></span></div></button>)}</div>
 {!games.length&&<p className="ah-empty">No rooms match this search. Try another term or category.</p>}
 <p className="ah-note">The current collection contains one slot title, two table games and one free arcade prototype. Additional titles are not yet available.</p>
 </section><section className="ah-service-grid">{[["wallet","Wallet & transparency",Wallet],["controls","Your pace, your controls",SlidersHorizontal],["support","Concierge & feedback",LifeBuoy]].map(([id,label,Icon])=><button key={id} onClick={()=>onNavigate(id)}><Icon size={22}/><span>{label}</span><ArrowUpRight size={17}/></button>)}</section></>}
 </div>;
}
export function RoomHeader({game,onBack}){
 return <section className={"ah-room-header ah-room-"+game.id}><RoomArt key={game.id} game={game} room/><div className="ah-room-copy"><button className="ah-back" onClick={onBack}>← Casino floor</button><p className="ah-eyebrow">{game.category} · {game.meta}</p><h1>{game.name}</h1><p>{game.tagline}</p></div></section>;
}

