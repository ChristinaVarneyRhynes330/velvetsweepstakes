// Local-only account/session service. No public registration or production security claim.
import { DatabaseSync } from "node:sqlite";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from "node:crypto";

const SESSION_MS = 8 * 60 * 60 * 1000;
const hashToken = token => createHash("sha256").update(token).digest("hex");
const usernamePattern = /^[a-z0-9][a-z0-9_.-]{2,39}$/;
const dummySalt = Buffer.alloc(16);
function normalizeUsername(input) {
  if (typeof input !== "string") throw new Error("Invalid username");
  const value = input.trim().toLowerCase();
  if (!usernamePattern.test(value)) throw new Error("Invalid username");
  return value;
}
function validatePassword(password) {
  if (typeof password !== "string" || password.length < 14 || password.length > 256) throw new Error("Password must contain 14–256 characters");
}
function derive(password, salt) {
  return scryptSync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
}
export function openAuth(filename = ":memory:") {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('player','operator')),
      disabled INTEGER NOT NULL DEFAULT 0 CHECK(disabled IN (0,1))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id),
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account_id);
  `);
  const publicAccount = row => ({ id: row.id, username: row.username, role: row.role });
  function provision({ username, password, role = "player" }) {
    username = normalizeUsername(username);
    validatePassword(password);
    if (!["player","operator"].includes(role)) throw new Error("Invalid role");
    const salt = randomBytes(16);
    const id = randomUUID();
    db.prepare("INSERT INTO accounts(id,username,salt,password_hash,role) VALUES(?,?,?,?,?)")
      .run(id,username,salt.toString("hex"),derive(password,salt).toString("hex"),role);
    return {id,username,role};
  }
  function login(username, password, now = Date.now()) {
    if (typeof password !== "string" || password.length > 256) return null;
    let normalized;
    try { normalized = normalizeUsername(username); } catch { return null; }
    const row = db.prepare("SELECT * FROM accounts WHERE username=?").get(normalized);
    const candidate = derive(password,row ? Buffer.from(row.salt,"hex") : dummySalt);
    const expected = row ? Buffer.from(row.password_hash,"hex") : Buffer.alloc(64);
    if (!timingSafeEqual(candidate,expected) || !row || row.disabled) return null;
    const token = randomBytes(32).toString("base64url");
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("DELETE FROM sessions WHERE expires_at<=?").run(now);
      db.prepare("INSERT INTO sessions(token_hash,account_id,expires_at) VALUES(?,?,?)").run(hashToken(token),row.id,now+SESSION_MS);
      db.exec("COMMIT");
    } catch(error) { db.exec("ROLLBACK"); throw error; }
    return {token,account:publicAccount(row)};
  }
  function session(token, now = Date.now()) {
    if(typeof token!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(token))return null;
    const row=db.prepare("SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.disabled=0").get(hashToken(token),now);
    return row?publicAccount(row):null;
  }
  function logout(token) {
    if(typeof token==="string" && /^[A-Za-z0-9_-]{43}$/.test(token)) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(hashToken(token));
  }
  function find(username) {
    const row=db.prepare("SELECT * FROM accounts WHERE username=?").get(normalizeUsername(username));
    return row?publicAccount(row):null;
  }
  // Host-only account recovery. All sessions are revoked in the same transaction.
  function resetPassword(username,password){
    username=normalizeUsername(username);validatePassword(password);
    const row=db.prepare("SELECT id FROM accounts WHERE username=?").get(username);
    if(!row)throw new Error("Unknown local account");
    const salt=randomBytes(16);
    const hash=derive(password,salt).toString("hex");
    db.exec("BEGIN IMMEDIATE");
    try{
      db.prepare("UPDATE accounts SET salt=?,password_hash=? WHERE id=?").run(salt.toString("hex"),hash,row.id);
      db.prepare("DELETE FROM sessions WHERE account_id=?").run(row.id);
      db.exec("COMMIT");
    }catch(error){db.exec("ROLLBACK");throw error;}
  }
  function revoke(id) {
    db.prepare("DELETE FROM sessions WHERE account_id=?").run(id);
  }
  return {provision,login,session,logout,find,revoke,resetPassword,close:()=>db.close()};
}
