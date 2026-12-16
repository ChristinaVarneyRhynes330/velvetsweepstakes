import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { ensureControls } from "@/lib/account-fns";
import { approvedTester, requirePlay } from "./play-guard.server.js";

export const STARTING_COINS = 25000;
export const DAILY_BONUS = 5000;
export const BONUS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

async function ensureProfile(db, user) {
  const rows = await db.entities.PlayerProfile.filter({ user_id: user.id });
  if (rows.length) return rows[0];
  return db.entities.PlayerProfile.create({
    user_id: user.id,
    display_name: user.full_name || user.email || "Player",
    gold_coins: STARTING_COINS,
    lifetime_wagered: 0,
    lifetime_won: 0,
    rounds_played: 0,
    bonus_streak: 0,
  });
}

const rowsOf = (result) => (Array.isArray(result) ? result : result?.items || []);

export const getWallet = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    const profile = await ensureProfile(db, context.user);
    const controls = await ensureControls(db, context.user);
    const approved = await approvedTester(db, context.user.id);
    const page = await db.entities.LedgerEntry.filter(
      { user_id: context.user.id },
      { sort: "-created_date", limit: 25 },
    );
    const lastBonus = profile.last_bonus_at ? new Date(profile.last_bonus_at).getTime() : 0;
    const nextAt = lastBonus ? lastBonus + BONUS_COOLDOWN_MS : 0;

    return {
      profile,
      controls: { ...controls, adultApproved: approved },
      ledger: rowsOf(page),
      dailyBonus: {
        amount: DAILY_BONUS,
        available: !nextAt || Date.now() >= nextAt,
        nextAt: nextAt || null,
      },
    };
  });

export const claimDailyBonus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    await requirePlay(db, context.user.id);
    const profile = await ensureProfile(db, context.user);
    const last = profile.last_bonus_at ? new Date(profile.last_bonus_at).getTime() : 0;

    if (last && Date.now() - last < BONUS_COOLDOWN_MS) {
      return { ok: false, reason: "cooldown", balance: profile.gold_coins, nextAt: last + BONUS_COOLDOWN_MS };
    }

    const balance = (profile.gold_coins || 0) + DAILY_BONUS;
    await db.entities.PlayerProfile.update(profile.id, {
      gold_coins: balance,
      last_bonus_at: new Date().toISOString(),
      bonus_streak: (profile.bonus_streak || 0) + 1,
    });
    await db.entities.LedgerEntry.create({
      user_id: context.user.id,
      kind: "daily_bonus",
      game: "system",
      amount: DAILY_BONUS,
      balance_after: balance,
      note: "Daily bonus",
    });

    return { ok: true, balance, amount: DAILY_BONUS };
  });

const totalOf = (result) =>
  (result?.rows || []).reduce((sum, row) => sum + (row.sum_amount || 0), 0);

export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Admin access required"), { status: 403 });
    }

    const db = context.getBase44().asServiceRole;
    let degraded = false;
    const safe = async (promise, fallback) => {
      try {
        return await promise;
      } catch {
        degraded = true;
        return fallback;
      }
    };

    const [profiles, wagers, wins, bonuses, byGame, recent] = await Promise.all([
      safe(db.entities.PlayerProfile.list(), []),
      safe(db.entities.LedgerEntry.aggregate({ query: { kind: "wager" }, sum: ["amount"] }), { rows: [] }),
      safe(db.entities.LedgerEntry.aggregate({ query: { kind: "win" }, sum: ["amount"] }), { rows: [] }),
      safe(db.entities.LedgerEntry.aggregate({ query: { kind: "daily_bonus" }, sum: ["amount"] }), { rows: [] }),
      safe(
        db.entities.LedgerEntry.aggregate({ query: { kind: "wager" }, groupBy: "game", sum: ["amount"] }),
        { rows: [] },
      ),
      safe(db.entities.LedgerEntry.list({ sort: "-created_date", limit: 15 }), []),
    ]);

    const players = rowsOf(profiles);
    const totalWagered = Math.abs(totalOf(wagers));
    const totalWon = totalOf(wins);

    return {
      degraded,
      players: players.length,
      coinsInPlay: players.reduce((sum, p) => sum + (p.gold_coins || 0), 0),
      rounds: players.reduce((sum, p) => sum + (p.rounds_played || 0), 0),
      totalWagered,
      totalWon,
      bonusesIssued: totalOf(bonuses),
      houseEdge: totalWagered > 0 ? (totalWagered - totalWon) / totalWagered : 0,
      byGame: (byGame?.rows || []).map((row) => ({
        game: row.game || "unknown",
        wagered: Math.abs(row.sum_amount || 0),
        rounds: row.count || 0,
      })),
      recent: rowsOf(recent),
    };
  });