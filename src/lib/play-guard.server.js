import { playBlockReason } from "./play-policy.js";

// Approval is manually recorded by an operator after verifying an adult tester.
// Missing/ambiguous records or database outages must never authorize gameplay.
export async function approvedTester(db, userId) {
  const rows = await db.entities.AdultTester.filter({ user_id: userId });
  return Array.isArray(rows) && rows.length === 1 && rows[0].approved === true;
}
export async function requirePlay(db, userId) {
  const approved = await approvedTester(db, userId);
  const rows = await db.entities.PlayerControls.filter({ user_id: userId });
  const controls = Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
  const reason = playBlockReason({ approved, controls });
  if (reason) throw Object.assign(new Error("Play unavailable: " + reason), { status: 403, code: reason });
}
