import { coin, formatStamp, signedCoin } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND_LABEL = {
  daily_bonus: "Bonus",
  wager: "Stake",
  win: "Win",
  adjustment: "Adjustment",
};

export default function LedgerTable({ entries }) {
  return (
    <div className="rounded-sm border border-border/70 bg-card/40">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <p className="label-caps">The full ledger</p>
        <span className="text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground/70">
          {coin(entries.length)} most recent movements
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="px-5 py-10 text-center text-xs text-muted-foreground">
          Nothing recorded yet. Claim the daily bonus and take a spin.
        </p>
      ) : (
        <div className="max-h-[30rem] overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/60 text-[0.55rem] uppercase tracking-[0.18em] text-muted-foreground/70">
                <th className="px-5 py-3 font-normal">When</th>
                <th className="px-3 py-3 font-normal">Event</th>
                <th className="px-3 py-3 font-normal">Room</th>
                <th className="px-3 py-3 text-right font-normal">Change</th>
                <th className="px-5 py-3 text-right font-normal">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap px-5 py-2.5 text-[0.62rem] text-muted-foreground">
                    {formatStamp(entry.created_date)}
                  </td>
                  <td className="px-3 py-2.5 text-foreground/90">
                    {entry.note || KIND_LABEL[entry.kind] || entry.kind}
                  </td>
                  <td className="px-3 py-2.5 capitalize text-muted-foreground">{entry.game}</td>
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right tabular-nums",
                      entry.amount > 0 ? "text-emerald-400" : "text-muted-foreground",
                    )}
                  >
                    {signedCoin(entry.amount)}
                  </td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-foreground/60">
                    {coin(entry.balance_after)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}