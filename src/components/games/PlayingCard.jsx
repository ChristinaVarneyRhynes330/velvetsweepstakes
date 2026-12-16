import { cn } from "@/lib/utils";

const SUITS = { S: "♠", H: "♥", D: "♦", C: "♣" };
const RED = new Set(["H", "D"]);

export default function PlayingCard({ card, hidden, className }) {
  if (hidden || !card) {
    return (
      <div
        className={cn(
          "grid h-24 w-16 place-items-center overflow-hidden rounded-sm border border-primary/40 bg-[repeating-linear-gradient(45deg,hsl(158_40%_14%)_0px,hsl(158_40%_14%)_4px,hsl(158_35%_9%)_4px,hsl(158_35%_9%)_8px)]",
          className,
        )}
      >
        <span className="font-display text-lg text-primary/50">A</span>
      </div>
    );
  }

  const rank = card.slice(0, -1);
  const suit = card.slice(-1);
  const red = RED.has(suit);

  return (
    <div
      className={cn(
        "flex h-24 w-16 flex-col justify-between rounded-sm border border-black/10 bg-[hsl(42_32%_95%)] p-1.5",
        className,
      )}
    >
      <span
        className={cn(
          "font-display text-base leading-none",
          red ? "text-rose-700" : "text-slate-900",
        )}
      >
        {rank}
      </span>
      <span
        className={cn(
          "self-center font-display text-2xl leading-none",
          red ? "text-rose-700" : "text-slate-900",
        )}
      >
        {SUITS[suit]}
      </span>
      <span
        className={cn(
          "rotate-180 self-end font-display text-base leading-none",
          red ? "text-rose-700" : "text-slate-900",
        )}
      >
        {rank}
      </span>
    </div>
  );
}