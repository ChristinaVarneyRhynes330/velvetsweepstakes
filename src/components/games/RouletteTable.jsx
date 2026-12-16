import { useState } from "react";
import { Loader2 } from "lucide-react";
import { playRoulette } from "@/lib/game-fns";
import { useWallet } from "@/lib/WalletContext";
import { cn } from "@/lib/utils";

const CHIPS = [5, 25, 100, 500];
const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const NUMBERS = Array.from({ length: 36 }, (_, index) => index + 1);

const OUTSIDE = [
  { type: "red", label: "Red" },
  { type: "black", label: "Black" },
  { type: "odd", label: "Odd" },
  { type: "even", label: "Even" },
  { type: "low", label: "1–18" },
  { type: "high", label: "19–36" },
  { type: "dozen1", label: "1st 12" },
  { type: "dozen2", label: "2nd 12" },
  { type: "dozen3", label: "3rd 12" },
];

const colorOf = (number) =>
  number === 0 ? "green" : RED_NUMBERS.includes(number) ? "red" : "black";

export default function RouletteTable() {
  const { profile, applyBalance, refresh } = useWallet();
  const [chip, setChip] = useState(25);
  const [bets, setBets] = useState([]);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const balance = profile?.gold_coins ?? 0;
  const total = bets.reduce((sum, bet) => sum + bet.amount, 0);

  function placeBet(type, number) {
    if (spinning) return;
    const key = type === "straight" ? `s-${number}` : type;
    setBets((current) => {
      const existing = current.find((bet) => bet.key === key);
      if (existing) {
        return current.map((bet) =>
          bet.key === key ? { ...bet, amount: bet.amount + chip } : bet,
        );
      }
      return [...current, { key, type, number, amount: chip }];
    });
  }

  function clearBets() {
    if (!spinning) setBets([]);
  }

  async function spin() {
    if (spinning || bets.length === 0) return;
    setSpinning(true);
    setError("");
    setResult(null);
    try {
      const payload = bets.map((bet) => ({
        type: bet.type,
        number: bet.number,
        amount: bet.amount,
      }));
      const outcome = await playRoulette({ data: { bets: payload } });
      await new Promise((resolve) => setTimeout(resolve, 550));
      if (!outcome.ok) {
        setError("Not enough gold coins for that spread.");
      } else {
        setResult(outcome);
        setBets([]);
        applyBalance(outcome.balance);
        refresh().catch(() => {});
      }
    } catch {
      setError("The wheel did not answer. Try again.");
    }
    setSpinning(false);
  }

  const amountOn = (type, number) => {
    const key = type === "straight" ? `s-${number}` : type;
    return bets.find((bet) => bet.key === key)?.amount || 0;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
      <div className="rounded-sm border border-border/70 bg-card/50 p-4 sm:p-6">
        <div className="overflow-x-auto">
          <div
            className="grid min-w-[520px] gap-1"
            style={{
              gridTemplateColumns: "1.6rem repeat(12, minmax(0, 1fr))",
              gridTemplateRows: "repeat(3, minmax(0, 1fr))",
            }}
          >
            <button
              type="button"
              onClick={() => placeBet("straight", 0)}
              style={{ gridColumn: 1, gridRow: "1 / span 3" }}
              className={cn(
                "relative grid place-items-center rounded-sm border text-xs font-medium transition-colors",
                colorOf(0) === "green"
                  ? "border-emerald-500/60 bg-emerald-700/70 text-foreground hover:bg-emerald-600/70"
                  : "",
              )}
            >
              0
              {amountOn("straight", 0) ? <ChipBadge value={amountOn("straight", 0)} /> : null}
            </button>

            {NUMBERS.map((number) => {
              const color = colorOf(number);
              const isResult = result?.number === number;
              return (
                <button
                  key={number}
                  type="button"
                  onClick={() => placeBet("straight", number)}
                  style={{ gridColumn: Math.ceil(number / 3) + 1, gridRow: 3 - ((number - 1) % 3) }}
                  className={cn(
                    "relative grid aspect-square place-items-center rounded-sm border text-[0.65rem] font-medium transition-colors",
                    color === "red"
                      ? "border-rose-500/50 bg-rose-900/60 text-foreground hover:bg-rose-800/60"
                      : "border-border/60 bg-background/70 text-foreground hover:bg-muted",
                    isResult ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : "",
                  )}
                >
                  {number}
                  {amountOn("straight", number) ? (
                    <ChipBadge value={amountOn("straight", number)} />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-6">
          {OUTSIDE.map((bet) => (
            <button
              key={bet.type}
              type="button"
              onClick={() => placeBet(bet.type)}
              className={cn(
                "relative rounded-sm border px-2 py-2 text-[0.6rem] uppercase tracking-[0.14em] transition-colors",
                bet.type === "red"
                  ? "border-rose-500/50 bg-rose-900/40 text-rose-100 hover:bg-rose-900/60"
                  : bet.type === "black"
                    ? "border-border/60 bg-background/70 text-foreground hover:bg-muted"
                    : "border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {bet.label}
              {amountOn(bet.type) ? <ChipBadge value={amountOn(bet.type)} /> : null}
            </button>
          ))}
        </div>

        <div className="mt-4 min-h-[1.5rem] text-center text-xs">
          {error ? <span className="text-destructive">{error}</span> : null}
          {!error && result ? (
            <span className={result.totalWin > 0 ? "text-primary" : "text-muted-foreground"}>
              {result.number} {result.color} ·{" "}
              {result.totalWin > 0
                ? `${result.totalWin.toLocaleString("en-US")} GC returned`
                : "no bet landed"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="rounded-sm border border-border/70 bg-card/50 p-5">
        <div className="flex items-center justify-between">
          <p className="label-caps">Chip</p>
          <span className="font-display text-lg text-foreground">{total.toLocaleString("en-US")} GC</span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {CHIPS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setChip(value)}
              disabled={spinning}
              className={cn(
                "rounded-sm border py-2 text-[0.6rem] uppercase tracking-[0.12em] transition-colors",
                chip === value
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {value}
            </button>
          ))}
        </div>

        <div className="mt-5 border-t border-border/60 pt-4">
          <div className="flex items-center justify-between">
            <p className="label-caps">Your bets</p>
            {bets.length ? (
              <button
                type="button"
                onClick={clearBets}
                className="text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground hover:text-destructive"
              >
                Clear
              </button>
            ) : null}
          </div>
          <div className="mt-2 space-y-1.5">
            {bets.length === 0 ? (
              <p className="text-[0.7rem] text-muted-foreground">
                Tap the table to lay chips. Straight numbers pay 35:1, dozens 2:1, even chances 1:1.
              </p>
            ) : (
              bets.map((bet) => (
                <div key={bet.key} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {bet.type === "straight" ? `Number ${bet.number}` : bet.type}
                  </span>
                  <span className="tabular-nums text-foreground/80">{bet.amount}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={spin}
          disabled={spinning || bets.length === 0 || total > balance}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm bg-primary py-3.5 text-[0.62rem] font-medium uppercase tracking-[0.26em] text-primary-foreground transition-opacity hover:opacity-90 disabled:bg-muted disabled:text-muted-foreground"
        >
          {spinning ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {spinning ? "Spinning" : `Spin · ${total} GC`}
        </button>

        <p className="mt-5 border-t border-border/60 pt-4 text-[0.65rem] leading-relaxed text-muted-foreground/80">
          European wheel, single zero. The house edge comes from that zero alone — 2.7% on every
          bet type.
        </p>
      </div>
    </div>
  );
}

function ChipBadge({ value }) {
  return (
    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border border-primary bg-background px-1 text-[0.55rem] font-medium tabular-nums text-primary">
      {value}
    </span>
  );
}