import { SLOT_DISPLAY, SLOT_PAYS } from "@/lib/slotSymbols";
import SlotSymbol from "@/components/games/SlotSymbol";

export default function SlotPaytable({ emerald = false }) {
  return (
    <div className="aurum-slot-paytable rounded-sm border border-border/70 bg-card/40 p-5">
      <p className="label-caps">Paytable</p>
      <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        Multipliers are paid per line on your line bet, which is one fifth of the stake. Three, four
        or five from the left. Wild substitutes for every symbol.
      </p>
      <div className="mt-4 space-y-1.5">
        {SLOT_PAYS.map((row) => {
          const display = SLOT_DISPLAY[row.id];
          return (
            <div key={row.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2">
                <span aria-hidden="true" data-symbol={row.id} className={`aurum-slot-pay-symbol font-display text-base ${display.className}`}>{emerald ? <SlotSymbol key={row.id} symbol={row.id} emerald /> : display.glyph}</span>
                <span className="text-muted-foreground">{display.label}</span>
              </span>
              <span className="font-body tabular-nums text-foreground/80">{row.pays}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-4 border-t border-border/60 pt-3 text-[0.65rem] leading-relaxed text-muted-foreground/80">
        Five lines: three straight across the middle, top and bottom, plus two diagonals. Every
        outcome is drawn on the server and written to the ledger.
      </p>
    </div>
  );
}