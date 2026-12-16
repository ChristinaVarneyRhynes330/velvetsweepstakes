import { coin } from "@/lib/format";

export default function TransparencyPanel({ totals }) {
  const netPositive = totals.net >= 0;

  const cards = [
    { label: "Coins staked", value: coin(totals.staked) },
    { label: "Coins returned", value: coin(totals.returned) },
    {
      label: "Net position",
      value: `${netPositive ? "+" : ""}${coin(totals.net)}`,
      tone: netPositive ? "text-emerald-400" : "text-rose-300",
    },
    {
      label: "Observed return",
      value: totals.returnRate === null ? "—" : `${(totals.returnRate * 100).toFixed(1)}%`,
    },
  ];

  const lines = [
    {
      label: "Coins staked",
      rule: "every stake in your ledger, added together",
      working: `${coin(totals.staked)} GC`,
    },
    {
      label: "Coins returned",
      rule: "every win in your ledger, added together",
      working: `${coin(totals.returned)} GC`,
    },
    {
      label: "Net position",
      rule: "returned minus staked. What the session actually cost or paid",
      working: `${coin(totals.returned)} − ${coin(totals.staked)} = ${coin(totals.net)}`,
    },
    {
      label: "Observed return",
      rule: "returned divided by staked, over this sample only, not a promise",
      working:
        totals.returnRate === null
          ? "no stakes recorded yet"
          : `${coin(totals.returned)} ÷ ${coin(totals.staked)} = ${(totals.returnRate * 100).toFixed(1)}%`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-sm border border-border/70 bg-card/40 px-5 py-4">
            <p className="label-caps">{card.label}</p>
            <p
              className={`mt-2 font-display text-2xl tabular-nums ${card.tone || "text-foreground"}`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-sm border border-primary/25 bg-card/50">
        <div className="border-b border-primary/15 px-5 py-4">
          <p className="label-caps">How each number is made</p>
          <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
            No figure here is estimated or cached. Each one is computed from the same ledger rows
            listed below, so you can check the arithmetic yourself.
          </p>
        </div>
        <div className="divide-y divide-border/50">
          {lines.map((line) => (
            <div
              key={line.label}
              className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3"
            >
              <div className="min-w-0">
                <p className="text-xs text-foreground/90">{line.label}</p>
                <p className="mt-0.5 text-[0.62rem] leading-relaxed text-muted-foreground/80">
                  {line.rule}
                </p>
              </div>
              <p className="font-mono text-[0.68rem] tabular-nums text-primary">{line.working}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}