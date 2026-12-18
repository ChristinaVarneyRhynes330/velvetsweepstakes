import { SLOT_DISPLAY } from "@/lib/slotSymbols";
import { cn } from "@/lib/utils";

const IDLE = [
  ["crown", "diamond", "club"],
  ["seven", "wild", "heart"],
  ["diamond", "club", "spade"],
  ["heart", "crown", "seven"],
  ["spade", "diamond", "wild"],
];

export default function SlotReels({ reels, spinning, lines }) {
  const grid = reels || IDLE;
  const winners = new Set();

  (lines || []).forEach((line) => {
    line.rows.slice(0, line.count).forEach((row, reel) => winners.add(`${reel}-${row}`));
  });

  return (
    <div aria-label="Five reels, three rows" role="group" aria-busy={spinning} className="aurum-slot-frame rounded-sm border border-primary/30 bg-[linear-gradient(180deg,hsl(158_32%_11%),hsl(158_32%_6%))] p-3 shadow-[inset_0_0_60px_rgba(0,0,0,0.55)]">
      <div className="grid grid-cols-5 gap-2">
        {grid.map((column, reelIndex) => (
          <div key={reelIndex} className="grid gap-2">
            {column.map((symbol, rowIndex) => {
              const display = SLOT_DISPLAY[symbol] || SLOT_DISPLAY.spade;
              const isWinner = winners.has(`${reelIndex}-${rowIndex}`);
              return (
                <div
                  key={rowIndex}
                  data-symbol={symbol}
                  data-winning={isWinner}
                  role="img"
                  aria-label={`Reel ${reelIndex + 1}, row ${rowIndex + 1}: ${display.label}${isWinner ? ", winning line" : ""}`}
                  className={cn(
                    "aurum-slot-cell grid aspect-square place-items-center rounded-sm border bg-background/60 font-display text-2xl leading-none transition-all sm:text-4xl",
                    isWinner
                      ? "border-primary/70 bg-primary/10 shadow-[0_0_24px_-6px_hsl(43_58%_62%)]"
                      : "border-border/60",
                    spinning ? "animate-pulse opacity-50" : "",
                  )}
                >
                  <span aria-hidden="true" className={display.className}>{display.glyph}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}