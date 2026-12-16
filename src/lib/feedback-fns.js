import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

export const submitPlaytestFeedback = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      note: z.string().min(3).max(1200),
      game: z.enum(["slots", "blackjack", "roulette", "lobby"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    await db.entities.PlaytestFeedback.create({
      user_id: context.user.id,
      note: data.note.trim(),
      game: data.game || "lobby",
      resolved: false,
    });
    return { ok: true };
  });

export const listPlaytestFeedback = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Admin access required"), { status: 403 });
    }
    const db = context.getBase44().asServiceRole;
    const page = await db.entities.PlaytestFeedback.list({ sort: "-created_date", limit: 40 });
    return { items: page.items ?? page };
  });