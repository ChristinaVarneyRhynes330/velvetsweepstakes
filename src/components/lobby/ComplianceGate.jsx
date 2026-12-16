import { Lock } from "lucide-react";

const STATES = [
  ["Purchases", "Off"],
  ["Redemption", "Off"],
  ["Real prizes", "Off"],
  ["Prize currency", "Locked"],
];

export default function ComplianceGate() {
  return (
    <section className="mt-16 rounded-sm border border-border/70 bg-card/40 p-6 sm:p-8">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="label-caps flex items-center gap-2">
            <Lock className="h-3 w-3 text-primary" />
            Compliance gate
          </p>
          <h2 className="mt-3 font-display text-2xl leading-snug text-foreground">
            Promotional prize currency is switched off
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Aurum House runs on a single entertainment currency. There is no second currency, no
            entry purchase and no redemption of any kind in this build, so nothing here can be
            mistaken for a wager or a prize. Redeemable functionality stays locked until a
            jurisdiction-by-jurisdiction opinion and approved payment rails exist.
          </p>
        </div>

        <dl className="grid shrink-0 grid-cols-2 gap-x-8 gap-y-4">
          {STATES.map(([label, value]) => (
            <div key={label}>
              <dt className="label-caps">{label}</dt>
              <dd className="mt-1 font-display text-lg text-primary/80">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}