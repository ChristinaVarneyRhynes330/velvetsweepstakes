import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { blackjackAction, getBlackjackState, startBlackjack } from "@/lib/game-fns";
import { useWallet } from "@/lib/WalletContext";
import PlayingCard from "@/components/games/PlayingCard";
import { cn } from "@/lib/utils";

const WAGERS = [25, 50, 100, 250, 500];

const RESULT_LABEL = {
  blackjack: "Blackjack — pays 3:2",
  win: "Hand won",
  push: "Push — stake returned",
  bust: "Bust",
  lose: "Dealer takes it",
};

export default function BlackjackTable() {
  const { profile, applyBalance, refresh } = useWallet();
  const [wager, setWager] = useState(100);
  const [hand, setHand] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getBlackjackState()
      .then((state) => {
        applyBalance(state.balance);
        if (state.hand) setHand(state.hand);
      })
      .catch(() => {});
  }, [applyBalance]);

  const balance = profile?.gold_coins ?? 0;

  async function deal() {
    setBusy(true);
    setError("");
    setOutcome(null);
    try {
      const result = await startBlackjack({ data: { wager } });
      if (!result.ok) {
        setError(
          result.reason === "active_hand"
            ? "Finish the hand in play first."
            : "Not enough gold coins for that stake.",
        );
      } else if (result.status === "resolved") {
        setOutcome(result);
        setHand(null);
        applyBalance(result.balance);
      } else {
        setHand({
          id: result.handId,
          playerCards: result.playerCards,
          dealerUpCard: result.dealerUpCard,
          playerTotal: result.playerTotal,
          wager: result.wager,
        });
        applyBalance(result.balance);
      }
    } catch {
      setError("The table did not answer. Try again.");
    }
    setBusy(false);
  }

  async function act(action) {
    if (!hand || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await blackjackAction({ data: { handId: hand.id, action } });
      if (!result.ok) {
        setError("That move was not accepted.");
      } else if (result.status === "resolved") {
        setOutcome(result);
        setHand(null);
        applyBalance(result.balance);
        refresh().catch(() => {});
      } else {
        setHand({
          id: result.handId,
          playerCards: result.playerCards,
          dealerUpCard: result.dealerUpCard,
          playerTotal: result.playerTotal,
          wager: result.wager,
        });
      }
    } catch {
      setError("The table did not answer. Try again.");
    }
    setBusy(false);
  }

  const playerCards = outcome ? outcome.playerCards : hand?.playerCards || [];
  const dealerCards = outcome ? outcome.dealerCards : hand ? [hand.dealerUpCard] : [];
  const playerTotal = outcome ? outcome.playerTotal : hand?.playerTotal ?? null;
  const active = Boolean(hand);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="rounded-sm border border-primary/25 bg-[radial-gradient(120%_100%_at_50%_0%,hsl(158_40%_16%)_0%,hsl(158_30%_7%)_60%,hsl(158_28%_5%)_100%)] p-5 sm:p-7">
        <div className="flex items-center justify-between">
          <p className="label-caps">Dealer</p>
          {outcome ? (
            <span className="font-display text-lg text-foreground/80">{outcome.dealerTotal}</span>
          ) : null}
        </div>
        <div className="mt-3 flex min-h-[6rem] flex-wrap items-center gap-2">
          {dealerCards.length ? (
            dealerCards.map((card, index) => <PlayingCard key={`${card}-${index}`} card={card} />)
          ) : (
            <PlayingCard hidden />
          )}
          {!outcome && hand ? <PlayingCard hidden /> : null}
        </div>

        <div className="my-6 rule-gold" />

        <div className="flex items-center justify-between">
          <p className="label-caps">You</p>
          {playerTotal !== null ? (
            <span className="font-display text-lg text-primary">{playerTotal}</span>
          ) : null}
        </div>
        <div className="mt-3 flex min-h-[6rem] flex-wrap items-center gap-2">
          {playerCards.length ? (
            playerCards.map((card, index) => <PlayingCard key={`${card}-${index}`} card={card} />)
          ) : (
            <p className="text-xs text-muted-foreground">Place a stake to be dealt in.</p>
          )}
        </div>

        <div className="mt-6 min-h-[1.5rem] text-center text-xs">
          {error ? <span className="text-destructive">{error}</span> : null}
          {!error && outcome ? (
            <span
              className={cn(
                outcome.payout > 0 ? "text-primary" : "text-muted-foreground",
              )}
            >
              {RESULT_LABEL[outcome.result] || outcome.result}
              {outcome.payout > 0
                ? ` · ${outcome.payout.toLocaleString("en-US")} GC returned`
                : " · stake lost"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="rounded-sm border border-border/70 bg-card/50 p-5">
        <p className="label-caps">Stake</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {WAGERS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => setWager(amount)}
              disabled={active || busy}
              className={cn(
                "rounded-sm border px-2 py-2 text-[0.6rem] uppercase tracking-[0.14em] transition-colors disabled:opacity-40",
                wager === amount
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {amount}
            </button>
          ))}
        </div>

        {active ? (
          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => act("hit")}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-sm bg-primary py-3 text-[0.62rem] font-medium uppercase tracking-[0.24em] text-primary-foreground disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Hit
            </button>
            <button
              type="button"
              onClick={() => act("stand")}
              disabled={busy}
              className="rounded-sm border border-primary/50 py-3 text-[0.62rem] uppercase tracking-[0.24em] text-primary disabled:opacity-60"
            >
              Stand
            </button>
            <button
              type="button"
              onClick={() => act("double")}
              disabled={busy || hand?.playerCards?.length !== 2 || balance < (hand?.wager ?? 0)}
              className="rounded-sm border border-border/70 py-3 text-[0.62rem] uppercase tracking-[0.24em] text-muted-foreground disabled:opacity-40"
            >
              Double
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={deal}
            disabled={busy || balance < wager}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm bg-primary py-3.5 text-[0.62rem] font-medium uppercase tracking-[0.26em] text-primary-foreground transition-opacity hover:opacity-90 disabled:bg-muted disabled:text-muted-foreground"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Deal · {wager} GC
          </button>
        )}

        <p className="mt-5 border-t border-border/60 pt-4 text-[0.65rem] leading-relaxed text-muted-foreground/80">
          Six-deck shoe, dealer stands on all seventeens, blackjack pays 3:2, double on any first
          two cards. Split and insurance are not in this build.
        </p>
      </div>
    </div>
  );
}