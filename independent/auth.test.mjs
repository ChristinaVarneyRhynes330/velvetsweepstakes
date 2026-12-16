import test from "node:test";
import assert from "node:assert/strict";
import {openAuth} from "./auth.mjs";
const password="a-long-local-fixture-password";
test("credentials, session expiry, revocation and account separation",t=>{
 const a=openAuth();t.after(()=>a.close());
 const player=a.provision({username:"tester",password});
 const operator=a.provision({username:"operator",password,role:"operator"});
 assert.notEqual(player.id,operator.id);
 assert.equal(a.login("tester","incorrect"),null);
 assert.equal(a.login("missing",password),null);
 const login=a.login("TESTER",password,1000);
 assert.deepEqual(a.session(login.token,1001),player);
 assert.equal(a.session(login.token,1000+8*3600000),null);
 const other=a.login("operator",password);
 assert.equal(a.session(other.token).role,"operator");
 a.logout(other.token);assert.equal(a.session(other.token),null);
 assert.throws(()=>a.provision({username:"tester",password}));
});
