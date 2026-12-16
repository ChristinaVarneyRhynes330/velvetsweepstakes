import {api,command} from "./api.mjs";
let activeVersion=null;
function remember(result){activeVersion=result.status==="active"?result.version:null;return result;}
export const playSlots=({data})=>command("games/slots",{wager:data.wager});
export const playRoulette=({data})=>command("games/roulette",{bets:data.bets});
export async function getBlackjackState(){
 const state=await api("blackjack");
 activeVersion=state.hand?.version??null;
 return {...state,hand:state.hand?{...state.hand,id:state.hand.handId}:null};
}
export async function startBlackjack({data}){return remember(await command("games/blackjack/start",{wager:data.wager}));}
export async function blackjackAction({data}){
 if(!Number.isInteger(activeVersion))throw new Error("Reload the current hand");
 return remember(await command("games/blackjack/action",{handId:data.handId,action:data.action,version:activeVersion}));
}
