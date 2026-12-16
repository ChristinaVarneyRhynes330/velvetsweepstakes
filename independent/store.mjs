// Local-only simulated-coin development store. No payment or redemption features.
// Node >=22.13. Trusted server/domain code only; never expose this module to browsers.
import { DatabaseSync } from "node:sqlite";
import { playBlockReason } from "../src/lib/play-policy.js";

const INITIAL = 25000;
const MAX_DELTA = 10000000;
const integer = (n) => Number.isSafeInteger(n);
function requireId(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 128) throw new Error("Invalid identifier");
}
export function openStore(filename = ":memory:") {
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
  function setAdultApproval(id, approved) {
    requireId(id);
    if (typeof approved !== "boolean") throw new Error("Invalid approval");
    return tx(() => {
      if (!get(id)) throw new Error("Unknown player");
      db.prepare("UPDATE players SET approved=? WHERE id=?").run(Number(approved), id);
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
    if (requestId === "initial" || !integer(delta) || Math.abs(delta)>MAX_DELTA || !integer(now)) throw new Error("Invalid simulation");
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
  return { createPlayer,setAdultApproval,setPause,applySimulation,history,reconcile,balance,close:()=>db.close() };
}
