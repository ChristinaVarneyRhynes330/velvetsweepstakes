import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import CoinAmount from "@/components/CoinAmount";
import { useWallet } from "@/lib/WalletContext";
import { claimDailyBonus } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/wallet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wallet — Aurum House" }] }),
  component: WalletPage,
});

const KIND_LABEL = {
  daily_bonus: "Bonus",
  wager: "Stake",
  win: "Win",
  adjustment: "Adjustment",
};

export function formatStamp(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function WalletPage() {
  const { profile, ledger, dailyBonus, refresh, applyBalance } = useWallet();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function claim() {
    setBusy(true);
    setNote("");
    try {
      const result = await claimDailyBonus();
      if (result.ok) {
        applyBalance(result.balance);
        await refresh().catch(() => {});
        setNote(`Daily bonus of ${result.amount.toLocaleString("en-US")} GC added.`);
      } else {
        setNote("Already claimed in the last 24 hours.");
      }
    } catch {
      setNote("Could not claim right now.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="border-b border-border/60 pb-5">
        <p className="label-caps">Account</p>
        <h1 className="mt-2 font-display text-3xl text-foreground">Wallet & activity</h1>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        <div className="rounded-sm border border-primary/25 bg-card/60 p-6">
          <p className="label-caps">Gold coins</p>
          <div className="mt-3 flex items-baseline gap-2">
            <CoinAmount value={profile?.gold_coins ?? 0} size="lg" />
            <span className="text-[0.55rem] uppercase tracking-[0.3em] text-muted-foreground">GC</span>
          </div>
          <button
            type="button"
            onClick={claim}
            disabled={busy || !(dailyBonus?.available ?? false)}
            className="mt-5 w-full rounded-sm border border-primary/50 py-2.5 text-[0.6rem] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:border-border/60 disabled:text-muted-foreground/60"
          >
            {busy
              ? "Claiming"
              : dailyBonus?.available
                ? `Claim ${(dailyBonus?.amount ?? 5000).toLocaleString("en-US")} GC`
                : "Bonus claimed"}
          </button>
          <p className="mt-3 text-[0.68rem] leading-relaxed text-muted-foreground">
            {note || "Simulated coins with no cash value. They cannot be bought or redeemed."}
          </p>
        </div>

        <div className="rounded-sm border border-border/70 bg-card/40 p-6">
          <p className="label-caps">Lifetime</p>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Rounds played</dt>
              <dd className="tabular-nums text-foreground">{(profile?.rounds_played ?? 0).toLocaleString("en-US")}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Coins staked</dt>
              <dd className="tabular-nums text-foreground">{(profile?.lifetime_wagered ?? 0).toLocaleString("en-US")}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Coins returned</dt>
              <dd className="tabular-nums text-foreground">{(profile?.lifetime_won ?? 0).toLocaleString("en-US")}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-3">
              <dt className="text-muted-foreground">Observed return</dt>
              <dd className="tabular-nums text-primary">
                {profile?.lifetime_wagered
                  ? `${(((profile.lifetime_won || 0) / profile.lifetime_wagered) * 100).toFixed(1)}%`
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-sm border border-border/70 bg-card/40 p-6">
          <p className="label-caps">Prize currency</p>
          <p className="mt-3 font-display text-2xl text-foreground/80">Locked</p>
          <p className="mt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
            A second, redeemable currency is the part of the industry model under enforcement in
            Florida and elsewhere. It stays off until counsel clears a jurisdiction and payment
            rails are approved, so this build cannot pay out anything.
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-sm border border-border/70 bg-card/40">
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <p className="label-caps">Ledger</p>
          <span className="text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground/70">
            Newest first
          </span>
        </div>

        {ledger.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-muted-foreground">
            Nothing yet. Claim the bonus and take a spin.
          </p>
        ) : (
          <div className="divide-y divide-border/50">
            {ledger.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-foreground/90">{entry.note || KIND_LABEL[entry.kind]}</p>
                  <p className="mt-0.5 text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground/70">
                    {KIND_LABEL[entry.kind] || entry.kind} · {entry.game} · {formatStamp(entry.created_date)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className={cn(
                      "tabular-nums",
                      entry.amount > 0 ? "text-emerald-400" : "text-muted-foreground",
                    )}
                  >
                    {entry.amount > 0 ? "+" : ""}
                    {entry.amount.toLocaleString("en-US")}
                  </span>
                  <span className="w-20 text-right tabular-nums text-foreground/60">
                    {(entry.balance_after ?? 0).toLocaleString("en-US")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}