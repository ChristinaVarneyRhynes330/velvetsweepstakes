import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSlots,evaluateRoulette,normalizeBets,buildShoe,handValue,dealBlackjack,moveBlackjack,publicHand } from "./game-rules.mjs";
test("five-line known slot fixture",()=>{
  const reels=Array.from({length:5},()=>["crown","crown","crown"]);
  const r=evaluateSlots(reels,10);
  assert.equal(r.win,2000);assert.equal(r.lines.length,5);
});
test("nonmatching slots have no payout",()=>{
  const r=evaluateSlots(["crown","heart","diamond","club","spade"].map(s=>[s,s,s]),10);
  assert.equal(r.win,0);
});
test("roulette evaluates all 37 numbers with correct zero handling",()=>{
  for(const type of ["straight","red","black","odd","even","low","high","dozen1","dozen2","dozen3"]){
    const bet={type,amount:10,...(type==="straight"?{number:0}:{})};
    let returned=0;
    for(let n=0;n<37;n++)returned+=evaluateRoulette([bet],n).totalWin;
    assert.equal(returned,360,type);
  }
  assert.equal(evaluateRoulette([{type:"even",amount:10}],0).totalWin,0);
  assert.throws(()=>normalizeBets([{type:"straight",amount:10}]),/straight/);
});
test("shoe contains six copies of each card",()=>{
  const cards=buildShoe(n=>n-1);
  assert.equal(cards.length,312);
  assert.equal(new Set(cards).size,52);
  for(const c of new Set(cards))assert.equal(cards.filter(x=>x===c).length,6);
});
test("ace adjustment and initial naturals",()=>{
  assert.equal(handValue(["AS","AH","9C"]),21);
  assert.equal(handValue(["AS","KH","5C"]),16);
  assert.equal(dealBlackjack(25,["9C","8D","KH","AS"]).payout,63);
  assert.equal(dealBlackjack(25,["KC","AD","8H","9S"]).result,"lose");
  assert.equal(dealBlackjack(25,["KC","AD","KH","AS"]).result,"push");
});
test("soft seventeen stands and hidden cards stay private",()=>{
  const h=dealBlackjack(50,["2C","6D","AH","8H","9S"]);
  assert.equal(h.status,"active");
  const view=publicHand(h,"hand",1);
  assert.equal(view.dealerUpCard,"AH");
  assert.ok(!("deck" in view)&&!("dealerCards" in view));
  const result=moveBlackjack(h,"stand");
  assert.equal(result.result,"push");
  assert.equal(result.dealer.length,2);
});
test("double prohibited after a hit",()=>{
  const h=dealBlackjack(50,["2C","2D","6D","AH","4H","5S"]);
  const hit=moveBlackjack(h,"hit");
  assert.equal(hit.status,"active");
  assert.throws(()=>moveBlackjack(hit,"double"),/initial/);
});
