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
      "https://media.base44.com/images/public/6b22a1c9364b956ec4632c08/59f2b593ca4ffdc704e2564fd1e99fe7_generated_image.png",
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
      "https://media.base44.com/images/public/6b22a1c9364b956ec4632c08/b36ba57cfbec4af453e3ea1c56c53a01_generated_image.png",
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
      "https://media.base44.com/images/public/6b22a1c9364b956ec4632c08/dcb78fc5962a009d74889cf89a14af6d_generated_image.png",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((game) => [game.id, game]));