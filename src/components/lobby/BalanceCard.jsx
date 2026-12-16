import CoinAmount from "@/components/CoinAmount";
import { useWallet } from "@/lib/WalletContext";
import { claimDailyBonus } from "@/lib/server-fns";
import { useState } from "react";

export default function BalanceCard() {
  const { profile, dailyBonus, refresh, applyBalance } = useWallet();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const ready = Boolean(profile);
  const available = ready && Boolean(dailyBonus?.available);

  async function claim() {
    setBusy(true);
    setMessage("");
    try {
      const result = await claimDailyBonus();
      if (result.ok) {
        applyBalance(result.balance);
        await refresh().catch(() => {});
        setMessage(`+${result.amount.toLocaleString("en-US")} GC added`);
      } else {
        setMessage("Already claimed in the last 24 hours.");
      }
    } catch {
      setMessage("Could not claim right now.");
    }
    setBusy(false);
  }

  return (
    <div className="rounded-sm border border-primary/25 bg-card/70 p-6 backdrop-blur-sm">
      <p className="label-caps">Gold coin balance</p>
      <div className="mt-3 flex items-baseline gap-2">
        <CoinAmount value={profile?.gold_coins} size="lg" />
        <span className="font-body text-[0.55rem] uppercase tracking-[0.3em] text-muted-foreground">
          GC
        </span>
      </div>

      <div className="my-6 rule-gold" />

      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="label-caps">Daily bonus</p>
          <p className="mt-1 font-display text-lg text-foreground">
            {(dailyBonus?.amount ?? 5000).toLocaleString("en-US")} GC
          </p>
        </div>
        <button
          type="button"
          onClick={claim}
          disabled={busy || !available}
          className="rounded-sm border border-primary/50 px-4 py-2 text-[0.6rem] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:border-border/60 disabled:text-muted-foreground/60"
        >
          {busy ? "Claiming" : !ready ? "—" : available ? "Claim" : "Claimed"}
        </button>
      </div>

      <p className="mt-4 text-[0.68rem] leading-relaxed text-muted-foreground">
        {message || "Resets 24 hours after each claim. Coins are simulated and carry no cash value."}
      </p>
    </div>
  );
}