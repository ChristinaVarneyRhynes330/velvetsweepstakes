import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { getAdminStats } from "@/lib/server-fns";
import { listPlaytestFeedback } from "@/lib/feedback-fns";
import OperatorSupportQueue from "@/components/admin/OperatorSupportQueue";

const formatStamp = (value) =>
  value
    ? new Date(value).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      })
    : "—";

export const Route = createFileRoute("/_authed/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Operator — Aurum House" }] }),
  component: AdminPage,
});

const coin = (value) => Number(value || 0).toLocaleString("en-US");

function AdminPage() {
  const [stats, setStats] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [error, setError] = useState("");

  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    Promise.all([getAdminStats(), listPlaytestFeedback().catch(() => ({ items: [] }))])
      .then(([nextStats, notes]) => {
        setStats(nextStats);
        setFeedback(notes.items || []);
      })
      .catch(() => setError("Operator metrics could not be loaded."));
  }, []);

  if (error) {
    return <p className="mx-auto max-w-6xl px-4 py-16 text-sm text-destructive">{error}</p>;
  }

  if (!stats) {
    return (
      <p className="mx-auto max-w-6xl px-4 py-16 text-xs uppercase tracking-[0.24em] text-muted-foreground">
        Loading the books…
      </p>
    );
  }

  const cards = [
    { label: "Players", value: coin(stats.players) },
    { label: "Rounds played", value: coin(stats.rounds) },
    { label: "Coins staked", value: coin(stats.totalWagered) },
    { label: "Coins returned", value: coin(stats.totalWon) },
    { label: "Bonuses issued", value: coin(stats.bonusesIssued) },
    { label: "Coins in play", value: coin(stats.coinsInPlay) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="border-b border-border/60 pb-5">
        <p className="label-caps">Operator</p>
        <h1 className="mt-2 font-display text-3xl text-foreground">The books</h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Observed hold is derived from ledger entries; player and round totals also use profile counters. Figures are provisional until reconciled.
          Observed hold is the share of staked coins the house kept.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-sm border border-border/70 bg-card/40 px-5 py-4">
            <p className="label-caps">{card.label}</p>
            <p className="mt-2 font-display text-2xl tabular-nums text-foreground">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-sm border border-primary/25 bg-card/50 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="label-caps">Observed hold</p>
          <p className="font-display text-2xl text-primary">
            {(stats.houseEdge * 100).toFixed(2)}%
          </p>
        </div>
        <p className="mt-2 text-[0.68rem] leading-relaxed text-muted-foreground">
          Small samples swing hard. With this little volume the figure is a snapshot, not an RTP
          measurement.
        </p>
        {stats.degraded ? (
          <p className="mt-2 text-[0.68rem] text-destructive">
            Some figures could not be read just now. Reload to refresh them.
          </p>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-sm border border-border/70 bg-card/40">
          <div className="border-b border-border/60 px-5 py-4">
            <p className="label-caps">By room</p>
          </div>
          <div className="divide-y divide-border/50">
            {stats.byGame.length === 0 ? (
              <p className="px-5 py-6 text-xs text-muted-foreground">No wagers recorded yet.</p>
            ) : (
              stats.byGame.map((row) => (
                <div key={row.game} className="flex items-center justify-between px-5 py-3 text-xs">
                  <span className="capitalize text-foreground/90">{row.game}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {coin(row.wagered)} GC · {coin(row.rounds)} rounds
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-sm border border-border/70 bg-card/40">
          <div className="border-b border-border/60 px-5 py-4">
            <p className="label-caps">Playtest notes</p>
          </div>
          <div className="max-h-80 divide-y divide-border/50 overflow-y-auto">
            {feedback.length === 0 ? (
              <p className="px-5 py-6 text-xs text-muted-foreground">
                No notes yet. Playtesters can leave one from the lobby or the header.
              </p>
            ) : (
              feedback.map((item) => (
                <div key={item.id} className="px-5 py-3">
                  <p className="text-xs leading-relaxed text-foreground/90">{item.note}</p>
                  <p className="mt-1 text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground/70">
                    {item.game} · {formatStamp(item.created_date)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <OperatorSupportQueue />

      <div className="mt-6 rounded-sm border border-border/70 bg-card/40">
        <div className="border-b border-border/60 px-5 py-4">
          <p className="label-caps">Recent ledger</p>
        </div>
        <div className="divide-y divide-border/50">
          {stats.recent.length === 0 ? (
            <p className="px-5 py-6 text-xs text-muted-foreground">Nothing recorded yet.</p>
          ) : (
            stats.recent.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate text-foreground/90">{entry.note || entry.kind}</p>
                  <p className="mt-0.5 text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground/70">
                    {entry.game} · {formatStamp(entry.created_date)}
                  </p>
                </div>
                <span
                  className={
                    entry.amount > 0 ? "tabular-nums text-emerald-400" : "tabular-nums text-muted-foreground"
                  }
                >
                  {entry.amount > 0 ? "+" : ""}
                  {coin(entry.amount)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}