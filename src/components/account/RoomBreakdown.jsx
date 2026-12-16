import { coin } from "@/lib/format";

const LABELS = {
  slots: "Emerald Vault",
  blackjack: "Champagne Blackjack",
  roulette: "Rouge Roulette",
  system: "System",
};

export default function RoomBreakdown({ rows }) {
  const max = Math.max(1, ...rows.map((row) => row.wagered));

  return (
    <div className="rounded-sm border border-border/70 bg-card/40">
      <div className="border-b border-border/60 px-5 py-4">
        <p className="label-caps">Where the coins went</p>
      </div>

      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-xs text-muted-foreground">
          No stakes recorded yet.
        </p>
      ) : (
        <div className="space-y-4 px-5 py-5">
          {rows.map((row) => (
            <div key={row.game}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs text-foreground/90">{LABELS[row.game] || row.game}</p>
                <p className="text-[0.62rem] tabular-nums text-muted-foreground">
                  {coin(row.wagered)} GC · {coin(row.rounds)} rounds
                </p>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary/70"
                  style={{ width: `${Math.max(3, (row.wagered / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}