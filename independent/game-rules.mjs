// Existing Aurum House rules ported to local simulated-coin development.
// No network, money, prize, or player-specific probability inputs.
import { randomInt } from "node:crypto";
export const SLOT_WAGERS = [10,25,50,100,250];
const SYMBOLS = [
  ["wild",3,[14,70,350]],["crown",5,[11,40,200]],["seven",8,[8,27,135]],
  ["diamond",10,[5,16,80]],["club",12,[3,11,55]],["heart",14,[2,7,34]],["spade",16,[2,6,20]]
];
const pool=SYMBOLS.flatMap(([id,weight])=>Array(weight).fill(id));
const pay=Object.fromEntries(SYMBOLS.map(([id,,p])=>[id,p]));
const paylines=[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2]];
export function validateSlotStake(wager){
  if(!SLOT_WAGERS.includes(wager)) throw new Error("Invalid slot stake");
  return wager;
}
export function evaluateSlots(reels,wager){
  validateSlotStake(wager);
  if(!Array.isArray(reels)||reels.length!==5||reels.some(r=>!Array.isArray(r)||r.length!==3||r.some(s=>!Object.hasOwn(pay,s)))) throw new Error("Invalid reels");
  let win=0;const lines=[];
  for(const [index,rows] of paylines.entries()){
    const symbols=rows.map((row,reel)=>reels[reel][row]);
    // Preserve the source version's first-nonwild convention pending a rules review.
    const base=symbols.find(s=>s!=="wild")||"wild";
    let count=0;
    for(const s of symbols){if(s!==base&&s!=="wild")break;count++;}
    const amount=count>=3?Math.round(pay[base][count-3]*wager/5):0;
    if(amount>0){win+=amount;lines.push({index,rows:[...rows],symbol:base,count,amount});}
  }
  return {reels,lines,win};
}
export function spinSlots(wager,draw=randomInt){
  validateSlotStake(wager);
  return evaluateSlots(Array.from({length:5},()=>Array.from({length:3},()=>pool[draw(pool.length)])),wager);
}
const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const types=new Set(["straight","red","black","odd","even","low","high","dozen1","dozen2","dozen3"]);
export function normalizeBets(bets){
  if(!Array.isArray(bets)||bets.length<1||bets.length>24)throw new Error("Invalid bets");
  return bets.map(b=>{
    if(!b||!types.has(b.type)||!Number.isInteger(b.amount)||b.amount<5||b.amount>2500)throw new Error("Invalid bet");
    if(b.type==="straight"&&(!Number.isInteger(b.number)||b.number<0||b.number>36))throw new Error("Invalid straight number");
    return {type:b.type,number:b.type==="straight"?b.number:null,amount:b.amount};
  });
}
export function evaluateRoulette(bets,number){
  bets=normalizeBets(bets);
  if(!Number.isInteger(number)||number<0||number>36)throw new Error("Invalid wheel outcome");
  const color=number===0?"green":red.has(number)?"red":"black";
  const results=bets.map(b=>{
    let won=false,m=2;
    switch(b.type){
      case "straight": won=b.number===number;m=36;break;
      case "red":case "black":won=b.type===color;break;
      case "odd":won=number!==0&&number%2===1;break;
      case "even":won=number!==0&&number%2===0;break;
      case "low":won=number>=1&&number<=18;break;
      case "high":won=number>=19&&number<=36;break;
      default: {const d=Number(b.type.at(-1));won=number>12*(d-1)&&number<=12*d;m=3;}
    }
    return {...b,won,win:won?b.amount*m:0};
  });
  return {number,color,results,totalWin:results.reduce((sum,b)=>sum+b.win,0)};
}
export function validateBlackjackStake(wager){
  if(!Number.isInteger(wager)||wager<25||wager>1000)throw new Error("Invalid blackjack stake");
  return wager;
}
export function buildShoe(draw=randomInt){
  const cards=[];
  for(let i=0;i<6;i++)for(const rank of ["A","2","3","4","5","6","7","8","9","10","J","Q","K"])for(const suit of ["S","H","D","C"])cards.push(rank+suit);
  for(let i=cards.length-1;i>0;i--){const j=draw(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
  return cards;
}
export function handValue(cards){
  let value=0,aces=0;
  for(const card of cards){
    if(typeof card!=="string"||!/^(A|[2-9]|10|J|Q|K)[SHDC]$/.test(card))throw new Error("Invalid card");
    const rank=card.slice(0,-1);
    if(rank==="A"){value+=11;aces++;}
    else value+=["J","Q","K"].includes(rank)?10:Number(rank);
  }
  while(value>21&&aces>0){value-=10;aces--;}
  return value;
}
function nextCard(deck){if(!deck.length)throw new Error("Shoe exhausted");return deck.pop();}
function settle(hand,naturals=false){
  const playerTotal=handValue(hand.player), initialDealer=handValue(hand.dealer);
  let result;
  if(naturals) result=playerTotal===21?(initialDealer===21?"push":"blackjack"):"lose";
  else if(playerTotal>21)result="bust";
  else{
    while(handValue(hand.dealer)<17)hand.dealer.push(nextCard(hand.deck));
    const dealerTotal=handValue(hand.dealer);
    result=dealerTotal>21||playerTotal>dealerTotal?"win":playerTotal===dealerTotal?"push":"lose";
  }
  // Retain the source prototype's whole-coin rounding for odd stakes.
  const payout=result==="blackjack"?Math.round(hand.wager*2.5):result==="win"?hand.wager*2:result==="push"?hand.wager:0;
  return {...hand,status:"resolved",result,payout};
}
export function dealBlackjack(wager,deck){
  validateBlackjackStake(wager);
  deck=[...deck];
  const hand={wager,deck,player:[nextCard(deck),nextCard(deck)],dealer:[nextCard(deck),nextCard(deck)],status:"active",doubled:false,payout:0};
  return handValue(hand.player)===21||handValue(hand.dealer)===21?settle(hand,true):hand;
}
export function moveBlackjack(source,action){
  if(source.status!=="active"||!["hit","stand","double"].includes(action))throw new Error("Invalid action");
  const h={...source,player:[...source.player],dealer:[...source.dealer],deck:[...source.deck]};
  if(action==="double"){
    if(h.player.length!==2||h.doubled)throw new Error("Double only on initial hand");
    h.wager*=2;h.doubled=true;h.player.push(nextCard(h.deck));return settle(h);
  }
  if(action==="stand")return settle(h);
  h.player.push(nextCard(h.deck));
  return handValue(h.player)>=21?settle(h):h;
}
// Never expose hidden dealer cards or deck before settlement.
export function publicHand(hand,id,version){
  const common={handId:id,version,status:hand.status,playerCards:hand.player,playerTotal:handValue(hand.player),wager:hand.wager};
  return hand.status==="active"?{...common,dealerUpCard:hand.dealer[0]}:
    {...common,dealerCards:hand.dealer,dealerTotal:handValue(hand.dealer),result:hand.result,payout:hand.payout};
}
