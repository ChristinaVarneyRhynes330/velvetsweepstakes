import test from "node:test";
import assert from "node:assert/strict";
import { openStore } from "./store.mjs";
import { playBlockReason } from "../src/lib/play-policy.js";
const now=Date.parse("2026-12-16T12:00:00Z");
function setup(t) {const s=openStore();t.after(()=>s.close());s.createPlayer("test");return s;}
const simulate=(s,delta,requestId="request")=>s.applySimulation({id:"test",delta,requestId,now});
test("adult approval is required",t=>{const s=setup(t);assert.throws(()=>simulate(s,-10),/adult_approval_required/);assert.equal(s.balance("test"),25000);});
test("transaction replay and conflicting requests",t=>{const s=setup(t);s.setAdultApproval("test",true);assert.equal(simulate(s,-100).balance,24900);assert.equal(simulate(s,-100).replay,true);assert.throws(()=>simulate(s,-99),/conflict/);assert.equal(s.history("test").length,2);assert.ok(s.reconcile("test"));});
test("insufficient balance rolls back",t=>{const s=setup(t);s.setAdultApproval("test",true);assert.throws(()=>simulate(s,-25001),/Insufficient/);assert.equal(s.history("test").length,1);assert.equal(s.balance("test"),25000);});
test("exclusion cannot be shortened and blocks new entries",t=>{const s=setup(t);s.setAdultApproval("test",true);const until=s.setPause("test","self_excluded_until",86400000,now);assert.equal(s.setPause("test","self_excluded_until",1000,now),until);assert.throws(()=>simulate(s,-1),/self_excluded/);});
test("break is enforced",t=>{const s=setup(t);s.setAdultApproval("test",true);s.setPause("test","break_until",1000,now);assert.throws(()=>simulate(s,-1),/on_break/);});
test("initial grant is idempotent and account data is separate",t=>{const s=setup(t);s.createPlayer("test");s.createPlayer("other");s.setAdultApproval("test",true);simulate(s,-50);assert.equal(s.balance("other"),25000);assert.equal(s.history("test").length,2);});
test("missing or malformed controls fail closed",()=>{assert.equal(playBlockReason({approved:true,controls:null,now}),"controls_unavailable");assert.equal(playBlockReason({approved:true,controls:{id:"x",break_until:"bad"},now}),"controls_unavailable");});
