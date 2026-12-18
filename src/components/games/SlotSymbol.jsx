import { useState } from "react";
import { SLOT_DISPLAY } from "@/lib/slotSymbols";

const EMERALD_SYMBOLS = new Set(["wild", "crown", "seven", "diamond", "club", "heart", "spade"]);

// Optional same-origin derivatives only. The live glyph remains available until
// the image has decoded, and if local art is missing or damaged.
export default function SlotSymbol({ symbol, emerald = false }) {
  const display = SLOT_DISPLAY[symbol] || SLOT_DISPLAY.spade;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!emerald || !EMERALD_SYMBOLS.has(symbol)) {
    return <span aria-hidden="true" className={display.className}>{display.glyph}</span>;
  }
  return (
    <span className="ev-symbol" aria-hidden="true">
      {!loaded && <span className="ev-symbol-fallback">{display.glyph}</span>}
      {!failed && <img
        src={`/room-art/emerald/symbol-${symbol}-v02.webp`}
        alt=""
        className={loaded ? "ev-symbol-image is-loaded" : "ev-symbol-image"}
        onLoad={() => setLoaded(true)}
        onError={() => { setFailed(true); setLoaded(false); }}
        draggable={false}
      />}
    </span>
  );
}
