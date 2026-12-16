import { formatStamp } from "@/lib/format";

const STATUS = {
  open: { label: "Open", className: "border-amber-500/40 text-amber-300" },
  reviewing: { label: "In review", className: "border-sky-500/40 text-sky-300" },
  resolved: { label: "Resolved", className: "border-emerald-500/40 text-emerald-300" },
};

const CATEGORY = {
  redemption: "Redemption",
  verification: "Verification",
  account: "Account access",
  fairness: "Game fairness",
  other: "General",
};

export default function SupportCaseCard({ item }) {
  const status = STATUS[item.status] || STATUS.open;

  return (
    <div className="rounded-sm border border-border/70 bg-card/40">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="min-w-0">
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-primary">
            {item.reference || "AH-PENDING"}
          </p>
          <p className="mt-1 text-sm text-foreground">{item.subject}</p>
          <p className="mt-1 text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground/70">
            {CATEGORY[item.category] || "General"} · Opened {formatStamp(item.created_date)}
          </p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-[0.55rem] uppercase tracking-[0.18em] ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      <div className="space-y-4 px-5 py-4">
        <div>
          <p className="text-[0.55rem] uppercase tracking-[0.18em] text-muted-foreground/70">You</p>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
            {item.message}
          </p>
        </div>

        <div className="rounded-sm border border-border/50 bg-background/40 px-4 py-3">
          <p className="text-[0.55rem] uppercase tracking-[0.18em] text-muted-foreground/70">
            Owned by {item.owner_name || "the support desk"}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-foreground/80">
            {item.response ||
              "No reply yet. This case is with its owner and you will see their answer here."}
          </p>
          {item.resolved_at ? (
            <p className="mt-2 text-[0.58rem] uppercase tracking-[0.16em] text-emerald-400/80">
              Resolved {formatStamp(item.resolved_at)}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}