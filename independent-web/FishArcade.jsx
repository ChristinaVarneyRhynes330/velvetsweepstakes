import {useEffect,useState} from "react";
import {Fish,Target,RotateCcw} from "lucide-react";
// A free, non-wagering target practice arcade. No wallet, rewards, API or payout.
const species=[["Coral", "#fb9177"],["Sapphire","#75dbe9"],["Gold","#eac774"],["Jade","#92e0b4"]];
const positions=[[14,22],[38,34],[73,18],[83,54],[48,76],[19,67]];
function roundTargets(){
 const array=positions.map(([x,y],i)=>({id:i,x,y,type:i%species.length}));
 for(let i=array.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[array[i].type,array[j].type]=[array[j].type,array[i].type];}
 return array;
}
export default function FishArcade(){
 const [targets,T]=useState([]),[score,S]=useState(0),[started,B]=useState(false),[done,D]=useState(false);
 function start(){T(roundTargets());S(0);D(false);B(true);}
 function hit(id){if(!started||done)return;T(list=>list.filter(f=>f.id!==id));}
 useEffect(()=>{if(started){S(positions.length-targets.length);if(!targets.length)D(true);}},[targets,started]);
 return <section className="ah-fish-room"><div className="ah-fish-info"><div><p className="ah-eyebrow">SAPPHIRE REEF · FREE ARCADE</p><h2>Underwater target practice</h2><p>Select each fish to clear the reef. No timer, no stake, no coin rewards.</p></div><div className="ah-fish-score"><Target size={20}/><strong>{score} / {positions.length}</strong><span>Targets found</span></div></div><div className="ah-aquarium"><div className="ah-water-rays"/><div className="ah-bubble b1"/><div className="ah-bubble b2"/><div className="ah-bubble b3"/>{started&&targets.map(t=><button className="ah-fish-target" key={t.id} aria-label={"Select "+species[t.type][0]+" fish "+(t.id+1)} style={{left:t.x+"%",top:t.y+"%",color:species[t.type][1]}} onClick={()=>hit(t.id)}><Fish size={58} strokeWidth={1.35}/></button>)}{(!started||done)&&<div className="ah-fish-message"><Fish size={54}/><h3>{done?"Reef cleared":"Explore the reef"}</h3><p>{done?"All targets found. You can leave whenever you like.":"Free practice with six targets. Keyboard and touch supported."}</p></div>}</div><div className="ah-fish-actions"><button className="ah-gold" onClick={start}><RotateCcw size={16}/>{started?"Reset practice":"Start practice"}</button>{started&&!done&&<button className="ah-back" onClick={()=>{B(false);T([]);S(0);D(false);}}>End practice</button>}<p>Points are local to this screen and have no value. Not a casino fish-table implementation.</p></div></section>;
}
