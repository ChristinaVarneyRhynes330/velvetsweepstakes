// Local-only simulated-coin development store. No payment or redemption features.
// Node >=22.13. Trusted server/domain code only; never expose this module to browsers.
import { DatabaseSync } from "node:sqlite";
import { playBlockReason } from "../src/lib/play-policy.js";
import { randomInt, randomUUID } from "node:crypto";
import { validateSlotStake, spinSlots, normalizeBets, evaluateRoulette, validateBlackjackStake, buildShoe, dealBlackjack, moveBlackjack, publicHand } from "./game-rules.mjs";

const INITIAL = 25000;
const MAX_DELTA = 10000000;
const integer = (n) => Number.isSafeInteger(n);
function requireId(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 128) throw new Error("Invalid identifier");
}
export function openStore(filename = ":memory:", { draw = randomInt } = {}) {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA recursive_triggers=ON;
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY,
      approved INTEGER NOT NULL DEFAULT 0 CHECK(approved IN (0,1)),
      break_until TEXT NOT NULL DEFAULT '',
      self_excluded_until TEXT NOT NULL DEFAULT ''
    ) STRICT;
    CREATE TABLE IF NOT EXISTS ledger (
      seq INTEGER PRIMARY KEY,
      player_id TEXT NOT NULL REFERENCES players(id),
      request_id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('initial','simulation')),
      delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL CHECK(balance_after >= 0),
      created_at TEXT NOT NULL,
      UNIQUE(player_id, request_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS player_preferences (
      player_id TEXT PRIMARY KEY REFERENCES players(id),
      reminder_minutes INTEGER NOT NULL DEFAULT 0 CHECK(reminder_minutes IN (0,15,30,60)),
      marketing_opt_out INTEGER NOT NULL DEFAULT 1 CHECK(marketing_opt_out IN (0,1))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS support_cases (
      id TEXT PRIMARY KEY,
      player_id TEXT NOT NULL REFERENCES players(id),
      category TEXT NOT NULL CHECK(category IN ('account','verification','fairness','accessibility','feedback','other')),
      subject TEXT NOT NULL,
      created_at TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS support_events (
      seq INTEGER PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES support_cases(id),
      actor_id TEXT NOT NULL REFERENCES players(id),
      actor_role TEXT NOT NULL CHECK(actor_role IN ('player','operator')),
      status TEXT NOT NULL CHECK(status IN ('open','reviewing','resolved')),
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS support_events_case ON support_events(case_id,seq);
    CREATE TRIGGER IF NOT EXISTS support_events_no_update BEFORE UPDATE ON support_events
      BEGIN SELECT RAISE(ABORT,'support history is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS support_events_no_delete BEFORE DELETE ON support_events
      BEGIN SELECT RAISE(ABORT,'support history is append-only'); END;
    CREATE TABLE IF NOT EXISTS approval_events (
      seq INTEGER PRIMARY KEY,
      player_id TEXT NOT NULL REFERENCES players(id),
      actor_id TEXT NOT NULL REFERENCES players(id),
      approved INTEGER NOT NULL CHECK(approved IN (0,1)),
      created_at TEXT NOT NULL
    ) STRICT;
    CREATE TRIGGER IF NOT EXISTS approval_events_no_update BEFORE UPDATE ON approval_events
      BEGIN SELECT RAISE(ABORT,'approval history is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS approval_events_no_delete BEFORE DELETE ON approval_events
      BEGIN SELECT RAISE(ABORT,'approval history is append-only'); END;
    CREATE TABLE IF NOT EXISTS game_commands (
      player_id TEXT NOT NULL REFERENCES players(id),
      request_id TEXT NOT NULL,
      fingerprint TEXT NOT NULL,
      response TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY(player_id,request_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS blackjack_hands (
      id TEXT PRIMARY KEY,
      player_id TEXT NOT NULL REFERENCES players(id),
      version INTEGER NOT NULL CHECK(version>=1),
      status TEXT NOT NULL CHECK(status IN ('active','resolved')),
      state TEXT NOT NULL
    ) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS one_active_hand ON blackjack_hands(player_id) WHERE status='active';
    CREATE TRIGGER IF NOT EXISTS game_commands_no_update BEFORE UPDATE ON game_commands
      BEGIN SELECT RAISE(ABORT,'command receipts are append-only'); END;
    CREATE TRIGGER IF NOT EXISTS game_commands_no_delete BEFORE DELETE ON game_commands
      BEGIN SELECT RAISE(ABORT,'command receipts are append-only'); END;
    CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger
      BEGIN SELECT RAISE(ABORT,'ledger is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger
      BEGIN SELECT RAISE(ABORT,'ledger is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS ledger_chain BEFORE INSERT ON ledger
      WHEN NEW.balance_after != COALESCE(
        (SELECT balance_after FROM ledger WHERE player_id=NEW.player_id ORDER BY seq DESC LIMIT 1),0
      ) + NEW.delta
      BEGIN SELECT RAISE(ABORT,'ledger balance mismatch'); END;
  `);
  function tx(fn) {
    db.exec("BEGIN IMMEDIATE");
    try { const result = fn(); db.exec("COMMIT"); return result; }
    catch (error) { db.exec("ROLLBACK"); throw error; }
  }
  const get = (id) => db.prepare("SELECT * FROM players WHERE id=?").get(id);
  const balance = (id) => db.prepare("SELECT balance_after AS balance FROM ledger WHERE player_id=? ORDER BY seq DESC LIMIT 1").get(id)?.balance ?? 0;
  function entry(id, requestId, kind, delta, now) {
    const next = balance(id) + delta;
    if (!integer(next) || next < 0) throw new Error("Insufficient or invalid balance");
    db.prepare("INSERT INTO ledger(player_id,request_id,kind,delta,balance_after,created_at) VALUES(?,?,?,?,?,?)")
      .run(id, requestId, kind, delta, next, new Date(now).toISOString());
    return next;
  }
  function createPlayer(id) {
    requireId(id);
    return tx(() => {
      if (!get(id)) {
        db.prepare("INSERT INTO players(id) VALUES(?)").run(id);
        entry(id, "initial", "initial", INITIAL, Date.now());
      }
      return { id, balance: balance(id) };
    });
  }
  // Operator-only development boundary. Caller must have independently confirmed age.
  // No automated age verification or authentication is provided by this local module.
  function setAdultApproval(id, approved, actorId = null) {
    requireId(id);
    if (typeof approved !== "boolean") throw new Error("Invalid approval");
    return tx(() => {
      if (!get(id)) throw new Error("Unknown player");
      db.prepare("UPDATE players SET approved=? WHERE id=?").run(Number(approved), id);
      if(actorId!==null){
        requireId(actorId);
        db.prepare("INSERT INTO approval_events(player_id,actor_id,approved,created_at) VALUES(?,?,?,?)").run(id,actorId,Number(approved),new Date().toISOString());
      }
    });
  }
  function setPause(id, field, durationMs, now = Date.now()) {
    requireId(id);
    if (!["break_until","self_excluded_until"].includes(field) || !integer(durationMs) || durationMs <= 0 || durationMs > 365*86400000) throw new Error("Invalid pause");
    return tx(() => {
      const p = get(id);
      if (!p) throw new Error("Unknown player");
      const previous = p[field] ? Date.parse(p[field]) : 0;
      if (!Number.isFinite(previous)) throw new Error("Invalid stored pause");
      const end = new Date(Math.max(previous, now + durationMs)).toISOString();
      db.prepare("UPDATE players SET "+field+"=? WHERE id=?").run(end,id);
      return end;
    });
  }
  // Internal accounting fixture for testing only. No game engine or external endpoint.
  // The trusted caller supplies the simulated net delta; never accept it from a client.
  function applySimulation({ id, requestId, delta, now = Date.now() }) {
    requireId(id); requireId(requestId);
    if (requestId === "initial" || requestId.startsWith("game:") || !integer(delta) || Math.abs(delta)>MAX_DELTA || !integer(now)) throw new Error("Invalid simulation");
    return tx(() => {
      const p = get(id);
      if (!p) throw new Error("Unknown player");
      const old = db.prepare("SELECT delta,balance_after FROM ledger WHERE player_id=? AND request_id=?").get(id,requestId);
      if (old) {
        if (old.delta !== delta) throw new Error("Request identifier conflict");
        return { balance: old.balance_after, replay: true };
      }
      const reason = playBlockReason({approved:p.approved===1, controls:{...p,id:p.id},now});
      if (reason) throw new Error(reason);
      return {balance:entry(id,requestId,"simulation",delta,now),replay:false};
    });
  }
  // Trusted domain methods only. An eventual API must derive id from its authenticated
  // session, generate trusted time, and never expose injected draw or fixture methods.
  function command(id, requestId, payload, run) {
    requireId(id);requireId(requestId);
    const fingerprint=JSON.stringify(payload);
    return tx(()=>{
      const p=get(id);
      if(!p)throw new Error("Unknown player");
      const old=db.prepare("SELECT fingerprint,response FROM game_commands WHERE player_id=? AND request_id=?").get(id,requestId);
      if(old){
        if(old.fingerprint!==fingerprint)throw new Error("Request identifier conflict");
        return {...JSON.parse(old.response),replay:true,currentBalance:balance(id)};
      }
      const now=Date.now();
      const reason=playBlockReason({approved:p.approved===1,controls:{...p,id:p.id},now});
      if(reason)throw new Error(reason);
      const post=(suffix,delta)=>{
        if(!integer(delta)||Math.abs(delta)>MAX_DELTA)throw new Error("Invalid game accounting delta");
        return entry(id,"game:"+requestId+":"+suffix,"simulation",delta,now);
      };
      const result=run(post);
      const response={...result,ok:true,balance:balance(id)};
      db.prepare("INSERT INTO game_commands(player_id,request_id,fingerprint,response,created_at) VALUES(?,?,?,?,?)").run(id,requestId,fingerprint,JSON.stringify(response),new Date(now).toISOString());
      return {...response,replay:false,currentBalance:response.balance};
    });
  }
  function playSlots({id,requestId,wager}){
    validateSlotStake(wager);
    return command(id,requestId,["slots",wager],post=>{
      post("stake",-wager);
      const result=spinSlots(wager,draw);
      if(result.win>0)post("return",result.win);
      return result;
    });
  }
  function playRoulette({id,requestId,bets}){
    bets=normalizeBets(bets);
    const wager=bets.reduce((sum,b)=>sum+b.amount,0);
    return command(id,requestId,["roulette",bets],post=>{
      post("stake",-wager);
      const result=evaluateRoulette(bets,draw(37));
      if(result.totalWin>0)post("return",result.totalWin);
      return result;
    });
  }
  function startBlackjack({id,requestId,wager}){
    validateBlackjackStake(wager);
    return command(id,requestId,["blackjack-start",wager],post=>{
      if(db.prepare("SELECT id FROM blackjack_hands WHERE player_id=? AND status='active'").get(id))throw new Error("Active hand exists");
      post("stake",-wager);
      const h=dealBlackjack(wager,buildShoe(draw));
      const handId=randomUUID();
      db.prepare("INSERT INTO blackjack_hands(id,player_id,version,status,state) VALUES(?,?,?,?,?)").run(handId,id,1,h.status,JSON.stringify(h));
      if(h.payout>0)post("return",h.payout);
      return publicHand(h,handId,1);
    });
  }
  function blackjackAction({id,requestId,handId,version,action}){
    requireId(handId);
    if(!integer(version)||version<1||!["hit","stand","double"].includes(action))throw new Error("Invalid action");
    return command(id,requestId,["blackjack-action",handId,version,action],post=>{
      const row=db.prepare("SELECT * FROM blackjack_hands WHERE id=? AND player_id=? AND status='active'").get(handId,id);
      if(!row||row.version!==version)throw new Error("Hand unavailable or stale");
      const old=JSON.parse(row.state);
      const h=moveBlackjack(old,action);
      if(action==="double")post("stake",-old.wager);
      if(h.status==="resolved"&&h.payout>0)post("return",h.payout);
      db.prepare("UPDATE blackjack_hands SET version=?,status=?,state=? WHERE id=? AND player_id=?").run(version+1,h.status,JSON.stringify(h),handId,id);
      return publicHand(h,handId,version+1);
    });
  }
  function getBlackjackState(id){
    requireId(id);
    if(!get(id))throw new Error("Unknown player");
    const row=db.prepare("SELECT * FROM blackjack_hands WHERE player_id=? AND status='active'").get(id);
    return {balance:balance(id),hand:row?publicHand(JSON.parse(row.state),row.id,row.version):null};
  }
  function playerControls(id) {
    requireId(id);
    const p=get(id);
    if(!p)throw new Error("Unknown player");
    const pref=db.prepare("SELECT * FROM player_preferences WHERE player_id=?").get(id);
    return {id:p.id,adultApproved:p.approved===1,break_until:p.break_until,self_excluded_until:p.self_excluded_until,session_reminder_minutes:pref?.reminder_minutes??0,marketing_opt_out:pref?Boolean(pref.marketing_opt_out):true};
  }
  function savePreferences(id,{minutes,optOut}){
    requireId(id);
    if(![0,15,30,60].includes(minutes)||typeof optOut!=="boolean")throw new Error("Invalid preferences");
    return tx(()=>{
      if(!get(id))throw new Error("Unknown player");
      db.prepare("INSERT INTO player_preferences(player_id,reminder_minutes,marketing_opt_out) VALUES(?,?,?) ON CONFLICT(player_id) DO UPDATE SET reminder_minutes=excluded.reminder_minutes,marketing_opt_out=excluded.marketing_opt_out").run(id,minutes,Number(optOut));
      return playerControls(id);
    });
  }
  function cleanText(value,min,max){
    if(typeof value!=="string"||value.trim().length<min||value.trim().length>max)throw new Error("Invalid support text");
    return value.trim();
  }
  const stamp=()=>new Date().toISOString();
  function createCase(id,{category,subject,message}){
    requireId(id);subject=cleanText(subject,3,120);message=cleanText(message,10,2000);
    if(!["account","verification","fairness","accessibility","feedback","other"].includes(category))throw new Error("Invalid support category");
    return tx(()=>{
      if(!get(id))throw new Error("Unknown player");
      const count=db.prepare("SELECT count(*) AS n FROM support_cases WHERE player_id=? AND created_at>?").get(id,new Date(Date.now()-3600000).toISOString()).n;
      if(count>=10)throw Object.assign(new Error("Too many support cases"),{status:429});
      const caseId=randomUUID();
      db.prepare("INSERT INTO support_cases(id,player_id,category,subject,created_at) VALUES(?,?,?,?,?)").run(caseId,id,category,subject,stamp());
      db.prepare("INSERT INTO support_events(case_id,actor_id,actor_role,status,message,created_at) VALUES(?,?,?,?,?,?)").run(caseId,id,"player","open",message,stamp());
      return {id:caseId};
    });
  }
  function caseView(row){
    const events=db.prepare("SELECT seq,actor_role,status,message,created_at FROM support_events WHERE case_id=? ORDER BY seq").all(row.id);
    return {id:row.id,category:row.category,subject:row.subject,created_at:row.created_at,status:events.at(-1)?.status??"open",events};
  }
  function listCases(id,operator=false){
    requireId(id);
    const rows=operator?db.prepare("SELECT * FROM support_cases ORDER BY created_at DESC LIMIT 100").all():db.prepare("SELECT * FROM support_cases WHERE player_id=? ORDER BY created_at DESC LIMIT 100").all(id);
    return rows.map(caseView);
  }
  function addCaseEvent(id,{caseId,message,status},operator=false){
    requireId(id);requireId(caseId);message=cleanText(message,1,2000);
    if(operator&&!["open","reviewing","resolved"].includes(status))throw new Error("Invalid case status");
    return tx(()=>{
      const row=db.prepare("SELECT * FROM support_cases WHERE id=?").get(caseId);
      if(!row||(!operator&&row.player_id!==id))throw Object.assign(new Error("Case not found"),{status:404});
      const prior=db.prepare("SELECT count(*) AS n FROM support_events WHERE case_id=?").get(caseId);
      if(prior.n>=200)throw Object.assign(new Error("Case message limit reached"),{status:409});
      db.prepare("INSERT INTO support_events(case_id,actor_id,actor_role,status,message,created_at) VALUES(?,?,?,?,?,?)").run(caseId,id,operator?"operator":"player",operator?status:"open",message,stamp());
      return caseView(row);
    });
  }
  function activity(id){
    requireId(id);
    if(!get(id))throw new Error("Unknown player");
    const r=db.prepare("SELECT COALESCE(SUM(CASE WHEN request_id LIKE 'game:%:stake' THEN -delta ELSE 0 END),0) AS staked, COALESCE(SUM(CASE WHEN request_id LIKE 'game:%:return' THEN delta ELSE 0 END),0) AS returned FROM ledger WHERE player_id=?").get(id);
    return {...r,net:r.returned-r.staked,returnRate:r.staked?r.returned/r.staked:null};
  }
  function operatorSummary(){
    const players=db.prepare("SELECT count(*) AS count,COALESCE(sum(approved),0) AS approved FROM players").get();
    const receipts=db.prepare("SELECT count(*) AS count FROM game_commands").get().count;
    const cases=db.prepare("SELECT count(*) AS count FROM support_cases").get().count;
    const outstanding=db.prepare("SELECT count(*) AS count FROM support_cases c WHERE (SELECT status FROM support_events e WHERE e.case_id=c.id ORDER BY seq DESC LIMIT 1)!='resolved'").get().count;
    return {localAccounts:players.count,approved:players.approved,receipts,cases,outstanding};
  }
  function gameReceipt(id,requestId){
    requireId(id);requireId(requestId);
    const row=db.prepare("SELECT response FROM game_commands WHERE player_id=? AND request_id=?").get(id,requestId);
    return row?{...JSON.parse(row.response),replay:true,currentBalance:balance(id)}:null;
  }
  function history(id) {
    requireId(id);
    return db.prepare("SELECT seq,kind,delta,balance_after,created_at FROM ledger WHERE player_id=? ORDER BY seq").all(id);
  }
  function reconcile(id) {
    let running=0;
    const entries=history(id);
    for (const e of entries) {
      running+=e.delta;
      if (!integer(running) || running!==e.balance_after || running<0) return false;
    }
    return Boolean(get(id)) && entries.length>0 && running===balance(id);
  }
  return { createPlayer,setAdultApproval,setPause,applySimulation,playSlots,playRoulette,startBlackjack,blackjackAction,getBlackjackState,playerControls,savePreferences,createCase,listCases,addCaseEvent,activity,operatorSummary,gameReceipt,history,reconcile,balance,close:()=>db.close() };
}
