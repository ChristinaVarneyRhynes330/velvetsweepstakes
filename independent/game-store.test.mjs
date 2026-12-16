import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "./store.mjs";
function setup(t,draw=n=>n-1){
  const s=openStore(":memory:",{draw});t.after(()=>s.close());
  s.createPlayer("a");s.createPlayer("b");s.setAdultApproval("a",true);return s;
}
test("game receipt is atomic, replay does not redraw or charge",t=>{
  let calls=0;const s=setup(t,n=>{calls++;return n-1;});
  const a=s.playSlots({id:"a",requestId:"x",wager:10});
  assert.equal(calls,15);assert.equal(a.balance,25190);
  const b=s.playSlots({id:"a",requestId:"x",wager:10});
  assert.equal(calls,15);assert.equal(b.replay,true);assert.equal(b.balance,a.balance);
  assert.throws(()=>s.playSlots({id:"a",requestId:"x",wager:25}),/conflict/);
  assert.equal(s.history("a").length,3);assert.ok(s.reconcile("a"));
});
test("insufficient stake fails before outcome generation",t=>{
  let calls=0;const s=setup(t,n=>{calls++;return n-1;});
  assert.throws(()=>s.playRoulette({id:"a",requestId:"x",bets:Array.from({length:11},()=>({type:"red",amount:2500}))}),/Insufficient/);
  assert.equal(calls,0);assert.equal(s.balance("a"),25000);assert.equal(s.history("a").length,1);
});
test("outcome failure rolls back stake and permits retry",t=>{
  let fail=true;const s=setup(t,n=>{if(fail)throw new Error("draw failed");return n-1;});
  const cmd={id:"a",requestId:"x",wager:10};
  assert.throws(()=>s.playSlots(cmd),/draw failed/);assert.equal(s.balance("a"),25000);
  fail=false;assert.equal(s.playSlots(cmd).replay,false);assert.ok(s.reconcile("a"));
});
test("approval and exclusions block gameplay at transactional boundary",t=>{
  const s=setup(t);
  assert.throws(()=>s.playSlots({id:"b",requestId:"x",wager:10}),/adult_approval_required/);
  s.setPause("a","self_excluded_until",60000);
  assert.throws(()=>s.playRoulette({id:"a",requestId:"r",bets:[{type:"red",amount:10}]}),/self_excluded/);
  assert.throws(()=>s.startBlackjack({id:"a",requestId:"j",wager:25}),/self_excluded/);
  assert.equal(s.balance("a"),25000);
});
test("blackjack version, ownership and active hand survive reopen",t=>{
  const dir=mkdtempSync(join(tmpdir(),"aurum-test-"));
  const file=join(dir,"test.sqlite");let s=openStore(file,{draw:n=>n-1});
  t.after(()=>{s.close();rmSync(dir,{recursive:true,force:true});});
  s.createPlayer("a");s.createPlayer("b");s.setAdultApproval("a",true);s.setAdultApproval("b",true);
  const deal=s.startBlackjack({id:"a",requestId:"deal",wager:50});
  assert.equal(deal.status,"active");assert.equal(deal.version,1);
  assert.ok(!("deck" in deal)&&!("dealerCards" in deal));
  s.close();s=openStore(file,{draw:n=>n-1});
  assert.equal(s.getBlackjackState("a").hand.handId,deal.handId);
  assert.equal(s.getBlackjackState("b").hand,null);
  assert.throws(()=>s.startBlackjack({id:"a",requestId:"another",wager:50}),/Active hand/);
  assert.throws(()=>s.blackjackAction({id:"b",requestId:"bad",handId:deal.handId,version:1,action:"stand"}),/unavailable/);
  const cmd={id:"a",requestId:"stand",handId:deal.handId,version:1,action:"stand"};
  const result=s.blackjackAction(cmd);
  assert.equal(result.status,"resolved");assert.equal(result.version,2);
  assert.equal(s.blackjackAction(cmd).replay,true);
  assert.throws(()=>s.blackjackAction({...cmd,requestId:"again"}),/unavailable/);
  assert.ok(s.reconcile("a"));assert.equal(s.balance("b"),25000);
});
