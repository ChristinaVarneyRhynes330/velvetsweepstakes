import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useWallet } from "@/lib/WalletContext";
import { saveControls, setBreak, setSelfExclusion } from "@/lib/account-fns";
import { formatStamp } from "@/lib/format";

export const Route = createFileRoute("/_authed/account/controls")({
  ssr: false,
  head: () => ({ meta: [{ title: "Controls — Aurum House" }] }),
  component: ControlsPage,
});

const REMINDERS = [
  { value: 0, label: "Off" },
  { value: 15, label: "Every 15 minutes" },
  { value: 30, label: "Every 30 minutes" },
  { value: 60, label: "Every hour" },
];

const FIELD =
  "rounded-sm border border-border/70 bg-input px-3 py-2 text-xs text-foreground outline-none transition-colors focus:border-primary/60";

const BUTTON =
  "rounded-sm border border-border/70 px-4 py-2 text-[0.58rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground disabled:border-border/50 disabled:text-muted-foreground/40";

export default function ControlsPage() {
  return <ControlsScreen />;
}

function ControlsScreen() {
  const { controls, refresh } = useWallet();
  const [reminder, setReminder] = useState(0);
  const [optOut, setOptOut] = useState(false);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!controls) return;
    setReminder(Number(controls.session_reminder_minutes || 0));
    setOptOut(Boolean(controls.marketing_opt_out));
  }, [controls]);

  const now = Date.now();
  const breakUntil = controls?.break_until ? new Date(controls.break_until).getTime() : 0;
  const excludedUntil = controls?.self_excluded_until
    ? new Date(controls.self_excluded_until).getTime()
    : 0;

  async function run(label, action, message) {
    setBusy(label);
    setNote("");
    try {
      await action();
      await refresh();
      setNote(message);
    } catch {
      setNote("That change could not be saved just now.");
    }
    setBusy("");
  }

  return (
    <div className="space-y-6">
      <section className="rounded-sm border border-border/70 bg-card/40 p-5">
        <p className="label-caps">Reminders and messages</p>
        <p className="mt-2 max-w-xl text-[0.7rem] leading-relaxed text-muted-foreground">
          A quiet note while you play, with the choice to stop. Nothing here is counted against you
          and none of it changes your balance.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={reminder}
            onChange={(event) => setReminder(Number(event.target.value))}
            className={FIELD}
          >
            {REMINDERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-[0.65rem] text-muted-foreground">
            <input
              type="checkbox"
              checked={optOut}
              onChange={(event) => setOptOut(event.target.checked)}
              className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
            />
            Do not send me promotional messages
          </label>

          <button
            type="button"
            onClick={() =>
              run(
                "save",
                () =>
                  saveControls({
                    data: { session_reminder_minutes: reminder, marketing_opt_out: optOut },
                  }),
                "Saved.",
              )
            }
            disabled={busy === "save"}
            className="rounded-sm border border-primary/50 px-4 py-2 text-[0.58rem] uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary/10 disabled:border-border/60 disabled:text-muted-foreground/60"
          >
            {busy === "save" ? "Saving" : "Save settings"}
          </button>
        </div>
      </section>

      <section className="rounded-sm border border-border/70 bg-card/40 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="label-caps">Take a break</p>
            <p className="mt-2 max-w-xl text-[0.7rem] leading-relaxed text-muted-foreground">
              The tables close for the length you choose. A break is yours to end whenever you want.
            </p>
          </div>
          {breakUntil > now ? (
            <span className="rounded-full border border-sky-500/40 px-3 py-1 text-[0.55rem] uppercase tracking-[0.18em] text-sky-300">
              Until {formatStamp(controls.break_until)}
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => run("24", () => setBreak({ data: { hours: 24 } }), "Break started.")}
            disabled={busy === "24"}
            className={BUTTON}
          >
            24 hours
          </button>
          <button
            type="button"
            onClick={() => run("168", () => setBreak({ data: { hours: 168 } }), "Break started.")}
            disabled={busy === "168"}
            className={BUTTON}
          >
            7 days
          </button>
          {breakUntil > now ? (
            <button
              type="button"
              onClick={() => run("end", () => setBreak({ data: { hours: 0 } }), "Break ended.")}
              disabled={busy === "end"}
              className={BUTTON}
            >
              End the break
            </button>
          ) : null}
        </div>
      </section>

      <section className="rounded-sm border border-primary/25 bg-card/50 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="label-caps">Self exclusion</p>
            <p className="mt-2 max-w-xl text-[0.7rem] leading-relaxed text-muted-foreground">
              Thirty days with no play and no way for support to reopen it early. Use this if a break
              is not enough.
            </p>
          </div>
          {excludedUntil > now ? (
            <span className="rounded-full border border-rose-500/40 px-3 py-1 text-[0.55rem] uppercase tracking-[0.18em] text-rose-300">
              Until {formatStamp(controls.self_excluded_until)}
            </span>
          ) : null}
        </div>

        {excludedUntil > now ? (
          <p className="mt-4 text-[0.7rem] leading-relaxed text-muted-foreground">
            Your exclusion is in place. It ends on its own and play stays closed until then.
          </p>
        ) : confirming ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                run(
                  "exclude",
                  () => setSelfExclusion({ data: { days: 30 } }),
                  "Exclusion started. Play is closed for thirty days.",
                )
              }
              disabled={busy === "exclude"}
              className="rounded-sm border border-destructive/60 px-4 py-2 text-[0.58rem] uppercase tracking-[0.2em] text-destructive transition-colors hover:bg-destructive/10"
            >
              {busy === "exclude" ? "Closing play" : "Confirm, close play for 30 days"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={BUTTON}>
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-4 rounded-sm border border-border/70 px-4 py-2 text-[0.58rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Start a 30 day exclusion
          </button>
        )}
      </section>

      {note ? <p className="text-[0.7rem] text-primary">{note}</p> : null}

      <p className="text-[0.65rem] leading-relaxed text-muted-foreground/80">
        These controls exist because the alternative, making them hard to find or easy to undo, is
        one of the most common complaints players make about this category. Nothing here is shared
        with anyone else.
      </p>
    </div>
  );
}