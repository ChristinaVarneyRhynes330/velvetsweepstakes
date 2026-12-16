import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const rowsOf = (result) => (Array.isArray(result) ? result : result?.items || []);

const sumOf = (result) => (result?.rows || []).reduce((total, row) => total + (row.sum_amount || 0), 0);


export const DEFAULT_CONTROLS = {
  session_reminder_minutes: 0,
  break_until: "",
  self_excluded_until: "",
  marketing_opt_out: false,
};

export async function ensureControls(db, user) {
  const rows = await db.entities.PlayerControls.filter({ user_id: user.id });
  if (!Array.isArray(rows) || rows.length > 1) throw new Error("Controls unavailable");
  if (rows.length === 1) return rows[0];
  return await db.entities.PlayerControls.create({ user_id: user.id, ...DEFAULT_CONTROLS });
}

const safe = async (promise, fallback) => {
  try {
    return await promise;
  } catch {
    return fallback;
  }
};

export const getTransparency = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const [staked, returned, bonuses, byGame, entries] = await Promise.all([
      safe(
        db.entities.LedgerEntry.aggregate({ query: { user_id: userId, kind: "wager" }, sum: ["amount"] }),
        { rows: [] },
      ),
      safe(
        db.entities.LedgerEntry.aggregate({ query: { user_id: userId, kind: "win" }, sum: ["amount"] }),
        { rows: [] },
      ),
      safe(
        db.entities.LedgerEntry.aggregate({ query: { user_id: userId, kind: "daily_bonus" }, sum: ["amount"] }),
        { rows: [] },
      ),
      safe(
        db.entities.LedgerEntry.aggregate({
          query: { user_id: userId, kind: "wager" },
          groupBy: "game",
          sum: ["amount"],
        }),
        { rows: [] },
      ),
      safe(
        db.entities.LedgerEntry.filter({ user_id: userId }, { sort: "-created_date", limit: 200 }),
        [],
      ),
    ]);

    const stakedTotal = Math.abs(sumOf(staked));
    const returnedTotal = sumOf(returned);

    return {
      totals: {
        staked: stakedTotal,
        returned: returnedTotal,
        bonuses: sumOf(bonuses),
        net: returnedTotal - stakedTotal,
        returnRate: stakedTotal > 0 ? returnedTotal / stakedTotal : null,
      },
      byGame: (byGame?.rows || []).map((row) => ({
        game: row.game || "unknown",
        wagered: Math.abs(row.sum_amount || 0),
        rounds: row.count || 0,
      })),
      entries: rowsOf(entries),
    };
  });

export const getSupportCases = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    const page = await db.entities.SupportCase.filter(
      { user_id: context.user.id },
      { sort: "-created_date", limit: 50 },
    );
    return { items: rowsOf(page) };
  });

const CaseInput = z.object({
  category: z.enum(["redemption", "verification", "account", "fairness", "other"]),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

export const createSupportCase = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(CaseInput)
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const reference = "AH-" + crypto.randomUUID();
    const owner = "Operator queue";

    return db.entities.SupportCase.create({
      user_id: context.user.id,
      reference,
      category: data.category,
      subject: data.subject,
      message: data.message,
      status: "open",
      owner_name: owner,
      response: "",
      resolved_at: "",
    });
  });

export const saveControls = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      session_reminder_minutes: z.number().min(0).max(240),
      marketing_opt_out: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const controls = await ensureControls(db, context.user);
    if (!controls.id) throw new Error("Controls unavailable");
    const updated = await db.entities.PlayerControls.update(controls.id, data);
    return updated;
  });

export const setBreak = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ hours: z.number().int().min(0).max(168) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const controls = await ensureControls(db, context.user);
    if (!controls.id) throw new Error("Controls unavailable");
    const breakUntil = data.hours > 0 ? new Date(Date.now() + data.hours * 3600000).toISOString() : "";
    const updated = await db.entities.PlayerControls.update(controls.id, { break_until: breakUntil });
    return updated;
  });

export const setSelfExclusion = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ days: z.number().int().min(7).max(90) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const controls = await ensureControls(db, context.user);
    if (!controls.id) throw new Error("Controls unavailable");
    const existing = controls.self_excluded_until ? Date.parse(controls.self_excluded_until) : 0;
    if (!Number.isFinite(existing)) throw new Error("Controls unavailable");
    const until = new Date(Math.max(existing, Date.now() + data.days * 86400000)).toISOString();
    const updated = await db.entities.PlayerControls.update(controls.id, {
      self_excluded_until: until,
      break_until: "",
    });
    return updated;
  });

export const getOperatorCases = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Admin access required"), { status: 403 });
    }
    const db = context.getBase44().asServiceRole;
    const page = await db.entities.SupportCase.list({ sort: "-created_date", limit: 50 });
    return { items: rowsOf(page) };
  });

export const respondToCase = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      status: z.enum(["open", "reviewing", "resolved"]),
      response: z.string().max(2000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Admin access required"), { status: 403 });
    }
    const db = context.getBase44().asServiceRole;
    const patch = { status: data.status };
    if (data.response !== undefined) patch.response = data.response;
    patch.resolved_at = data.status === "resolved" ? new Date().toISOString() : "";
    return db.entities.SupportCase.update(data.id, patch);
  });