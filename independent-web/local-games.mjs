// Local-only room metadata. Artwork is optional and never fetched from the legacy host.
export const GAMES = [
  {
    id: "slots",
    name: "Emerald Vault",
    tagline: "Five reels, five lines, one vault.",
    meta: "Slots · 5 reels",
    path: "/games/slots",
    glyph: "◆",
    gradient: "from-emerald-900 via-emerald-950 to-background",
    image:
      "/assets/aurum-slots.png",
  },
  {
    id: "blackjack",
    name: "Champagne Blackjack",
    tagline: "Dealer stands on seventeen.",
    meta: "Table · Single hand",
    path: "/games/blackjack",
    glyph: "♠",
    gradient: "from-amber-900 via-stone-900 to-background",
    image:
      "/assets/aurum-blackjack.png",
  },
  {
    id: "roulette",
    name: "Rouge Roulette",
    tagline: "Single zero. Thirty-seven numbers.",
    meta: "Table · European",
    path: "/games/roulette",
    glyph: "◉",
    gradient: "from-rose-900 via-emerald-950 to-background",
    image:
      "/assets/aurum-roulette.png",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((game) => [game.id, game]));
