import { useState } from "react";
import { Loader2 } from "lucide-react";
import { playSlots } from "@/lib/game-fns";
import { useWallet } from "@/lib/WalletContext";
import SlotReels from "@/components/games/SlotReels";
import SlotPaytable from "@/components/games/SlotPaytable";
import { cn } from "@/lib/utils";

const WAGERS = [10, 25, 50, 100, 250];

export default function SlotsMachine({ emerald = false }) {
  const { profile, applyBalance } = useWallet();
  const [wager, setWager] = useState(25);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState(null);
  const [lines, setLines] = useState([]);
  const [win, setWin] = useState(null);
  const [error, setError] = useState("");

  const balance = profile?.gold_coins ?? 0;
  const canSpin = !spinning && balance >= wager;

  async function spin() {
    if (spinning) return;
    setSpinning(true);
    setError("");
    setWin(null);
    setLines([]);

    try {
      const result = await playSlots({ data: { wager } });
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (!result.ok) {
        setError(
          result.reason === "insufficient"
            ? "Not enough gold coins for that stake."
            : "That spin could not be placed.",
        );
      } else {
        setReels(result.reels);
        setLines(result.lines);
        setWin(result.win);
        applyBalance(result.balance);
      }
    } catch {
      setError("The vault did not answer. Try again.");
    }
    setSpinning(false);
  }

  return (
    <div className={emerald ? "ev-game-layout" : "grid gap-6 lg:grid-cols-[1.6fr_1fr]"}>
      <div>
        <div className="aurum-slot-console rounded-sm border border-border/70 bg-card/50 p-4 sm:p-6">
          <SlotReels reels={reels} spinning={spinning} lines={lines} emerald={emerald} />

          <div className={emerald ? "ev-controls" : undefined}>
          <div className={emerald ? "ev-stakes" : "mt-5 flex flex-wrap items-center gap-2"}>
            {emerald && <span className="ev-stake-label">Stake</span>}
            {WAGERS.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setWager(amount)}
                disabled={spinning}
                aria-pressed={wager === amount}
                className={cn(
                  "aurum-slot-stake rounded-sm border px-3 py-2 text-[0.62rem] uppercase tracking-[0.18em] transition-colors disabled:opacity-50",
                  wager === amount
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border/70 text-muted-foreground hover:text-foreground",
                )}
              >
                {amount} GC
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={spin}
            disabled={!canSpin}
            className="aurum-slot-spin mt-4 flex w-full items-center justify-center gap-2 rounded-sm bg-primary py-3.5 text-[0.65rem] font-medium uppercase tracking-[0.28em] text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            {spinning ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {spinning ? "Spinning" : `Spin · ${wager} GC`}
          </button>
          </div>

          <div role="status" aria-live="polite" className="aurum-slot-result mt-4 min-h-[1.5rem] text-center text-xs">
            {error ? <span className="text-destructive">{error}</span> : null}
            {!error && win !== null ? (
              win > 0 ? (
                <span className="text-primary">
                  {lines.length} line{lines.length > 1 ? "s" : ""} paid {win.toLocaleString("en-US")} GC
                </span>
              ) : (
                <span className="text-muted-foreground">No line this spin.</span>
              )
            ) : null}
            {!error && win === null && !spinning ? (
              <span className="text-muted-foreground">
                {canSpin ? "Five lines in play." : "No further play available with this balance."}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {emerald ? (
        <details className="ev-rules">
          <summary>Rules &amp; paytable</summary>
          <SlotPaytable emerald />
        </details>
      ) : <SlotPaytable />}
    </div>
  );
}