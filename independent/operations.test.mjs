import test from "node:test";
import assert from "node:assert/strict";
import {openStore} from "./store.mjs";
import {openAuth} from "./auth.mjs";
test("support cases isolate players, preserve replies and permit operator review",t=>{
 const s=openStore();t.after(()=>s.close());for(const id of ["a","b","op"])s.createPlayer(id);
 const {id}=s.createCase("a",{category:"feedback",subject:"A question",message:"This is a test message"});
 assert.equal(s.listCases("b").length,0);
 assert.throws(()=>s.addCaseEvent("b",{caseId:id,message:"Not mine"}),/not found/);
 s.addCaseEvent("op",{caseId:id,message:"Reviewed",status:"resolved"},true);
 assert.equal(s.listCases("a")[0].status,"resolved");
 s.addCaseEvent("a",{caseId:id,message:"Follow up"});
 assert.equal(s.listCases("op",true)[0].events.length,3);
 assert.equal(s.operatorSummary().outstanding,1);
});
test("preferences persist independently and do not change eligibility",t=>{
 const s=openStore();t.after(()=>s.close());s.createPlayer("a");s.createPlayer("b");
 s.savePreferences("a",{minutes:15,optOut:false});
 assert.equal(s.playerControls("a").session_reminder_minutes,15);
 assert.equal(s.playerControls("a").adultApproved,false);
 assert.equal(s.playerControls("b").marketing_opt_out,true);
 assert.throws(()=>s.savePreferences("a",{minutes:1,optOut:true}),/Invalid/);
});
test("read-only receipt lookup does not create play or mutate ledger",t=>{
 const s=openStore();t.after(()=>s.close());s.createPlayer("a");
 assert.equal(s.gameReceipt("a","absent"),null);
 assert.equal(s.history("a").length,1);
 assert.equal(s.activity("a").returnRate,null);
});
test("host password reset revokes earlier sessions",t=>{
 const a=openAuth();t.after(()=>a.close());
 a.provision({username:"tester",password:"original-fixture-password"});
 const login=a.login("tester","original-fixture-password");
 a.resetPassword("tester","replacement-fixture-password");
 assert.equal(a.session(login.token),null);
 assert.equal(a.login("tester","original-fixture-password"),null);
 assert.ok(a.login("tester","replacement-fixture-password"));
});
