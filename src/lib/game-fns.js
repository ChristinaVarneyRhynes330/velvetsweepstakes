import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePlay } from "./play-guard.server.js";

export const STARTING_COINS = 25000;

const SLOT_WAGERS = [10, 25, 50, 100, 250];

const SLOT_SYMBOLS = [
  { id: "wild", weight: 3, pays: { 3: 14, 4: 70, 5: 350 } },
  { id: "crown", weight: 5, pays: { 3: 11, 4: 40, 5: 200 } },
  { id: "seven", weight: 8, pays: { 3: 8, 4: 27, 5: 135 } },
  { id: "diamond", weight: 10, pays: { 3: 5, 4: 16, 5: 80 } },
  { id: "club", weight: 12, pays: { 3: 3, 4: 11, 5: 55 } },
  { id: "heart", weight: 14, pays: { 3: 2, 4: 7, 5: 34 } },
  { id: "spade", weight: 16, pays: { 3: 2, 4: 6, 5: 20 } },
];

const SLOT_POOL = SLOT_SYMBOLS.flatMap((symbol) =>
  Array.from({ length: symbol.weight }, () => symbol.id),
);
const SYMBOL_PAYS = Object.fromEntries(SLOT_SYMBOLS.map((symbol) => [symbol.id, symbol.pays]));

const PAYLINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
];

const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

function rand() {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / 4294967296;
}

function pick(pool) {
  return pool[Math.floor(rand() * pool.length)];
}

async function ensureProfile(db, user) {
  const rows = await db.entities.PlayerProfile.filter({ user_id: user.id });
  if (rows.length) return rows[0];
  return db.entities.PlayerProfile.create({
    user_id: user.id,
    display_name: user.full_name || user.email || "Player",
    gold_coins: STARTING_COINS,
    lifetime_wagered: 0,
    lifetime_won: 0,
    rounds_played: 0,
    bonus_streak: 0,
  });
}

/* ---------------------------------- slots --------------------------------- */

export const playSlots = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ wager: z.number().int() }))
  .handler(async ({ data, context }) => {
    if (!SLOT_WAGERS.includes(data.wager)) {
      throw Object.assign(new Error("Invalid wager"), { status: 400 });
    }

    const db = context.getBase44().asServiceRole;
    await requirePlay(db, context.user.id);
    const profile = await ensureProfile(db, context.user);
    if ((profile.gold_coins || 0) < data.wager) {
      return { ok: false, reason: "insufficient", balance: profile.gold_coins || 0 };
    }

    const reels = Array.from({ length: 5 }, () =>
      Array.from({ length: 3 }, () => pick(SLOT_POOL)),
    );
    const lineBet = data.wager / 5;
    const lines = [];
    let win = 0;

    PAYLINES.forEach((rows, index) => {
      const symbols = rows.map((row, reel) => reels[reel][row]);
      let base = symbols.find((symbol) => symbol !== "wild");
      if (!base) base = "wild";

      let count = 0;
      for (const symbol of symbols) {
        if (symbol === base || symbol === "wild") count += 1;
        else break;
      }

      const pays = SYMBOL_PAYS[base] || {};
      const amount = count >= 3 ? Math.round((pays[count] || 0) * lineBet) : 0;
      if (amount > 0) {
        win += amount;
        lines.push({ index, rows, symbol: base, count, amount });
      }
    });

    const afterStake = (profile.gold_coins || 0) - data.wager;
    const balance = afterStake + win;

    await db.entities.PlayerProfile.update(profile.id, {
      gold_coins: balance,
      lifetime_wagered: (profile.lifetime_wagered || 0) + data.wager,
      lifetime_won: (profile.lifetime_won || 0) + win,
      rounds_played: (profile.rounds_played || 0) + 1,
    });

    await db.entities.LedgerEntry.create({
      user_id: context.user.id,
      kind: "wager",
      game: "slots",
      amount: -data.wager,
      balance_after: afterStake,
      note: `Emerald Vault spin · ${data.wager} GC`,
    });

    if (win > 0) {
      await db.entities.LedgerEntry.create({
        user_id: context.user.id,
        kind: "win",
        game: "slots",
        amount: win,
        balance_after: balance,
        note: `Emerald Vault · ${lines.length} line${lines.length > 1 ? "s" : ""} paid`,
      });
    }

    return { ok: true, reels, lines, win, balance };
  });

/* -------------------------------- blackjack ------------------------------- */

function buildShoe(decks = 6) {
  const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const suits = ["S", "H", "D", "C"];
  const cards = [];
  for (let deck = 0; deck < decks; deck += 1) {
    for (const rank of ranks) {
      for (const suit of suits) cards.push(rank + suit);
    }
  }
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const swap = cards[i];
    cards[i] = cards[j];
    cards[j] = swap;
  }
  return cards;
}

function handValue(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    const rank = card.slice(0, -1);
    if (rank === "A") {
      aces += 1;
      total += 11;
    } else if (rank === "10" || rank === "J" || rank === "Q" || rank === "K") {
      total += 10;
    } else {
      total += Number(rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

async function settleHand(db, userId, profile, hand, player, dealer, deck, natural) {
  const playerTotal = handValue(player);
  let dealerTotal = handValue(dealer);
  let result;

  if (natural) {
    result = dealerTotal === 21 ? "push" : "blackjack";
  } else {
    while (dealerTotal < 17) {
      dealer.push(deck.pop());
      dealerTotal = handValue(dealer);
    }
    if (playerTotal > 21) result = "bust";
    else if (dealerTotal > 21) result = "win";
    else if (playerTotal > dealerTotal) result = "win";
    else if (playerTotal === dealerTotal) result = "push";
    else result = "lose";
  }

  const wager = hand.wager;
  let payout = 0;
  if (result === "blackjack") payout = Math.round(wager * 2.5);
  else if (result === "win") payout = wager * 2;
  else if (result === "push") payout = wager;

  const balance = (profile.gold_coins || 0) + payout;

  await db.entities.PlayerProfile.update(profile.id, {
    gold_coins: balance,
    lifetime_won: (profile.lifetime_won || 0) + payout,
  });

  await db.entities.BlackjackHand.update(hand.id, {
    player_cards: player,
    dealer_cards: dealer,
    deck,
    status: "resolved",
    wager: hand.wager,
    doubled: Boolean(hand.doubled),
    result,
  });

  if (payout > 0) {
    await db.entities.LedgerEntry.create({
      user_id: userId,
      kind: "win",
      game: "blackjack",
      amount: payout,
      balance_after: balance,
      note: `Champagne Blackjack · ${result}`,
    });
  }

  return {
    ok: true,
    status: "resolved",
    playerCards: player,
    dealerCards: dealer,
    playerTotal,
    dealerTotal,
    result,
    payout,
    wager,
    balance,
  };
}

export const getBlackjackState = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    const profile = await ensureProfile(db, context.user);
    const active = await db.entities.BlackjackHand.filter({
      user_id: context.user.id,
      status: "active",
    });
    const hand = active[0];

    return {
      balance: profile.gold_coins || 0,
      hand: hand
        ? {
            id: hand.id,
            playerCards: hand.player_cards || [],
            dealerUpCard: (hand.dealer_cards || [])[0],
            playerTotal: handValue(hand.player_cards || []),
            wager: hand.wager,
          }
        : null,
    };
  });

export const startBlackjack = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ wager: z.number().int().min(25).max(1000) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    await requirePlay(db, context.user.id);
    const profile = await ensureProfile(db, context.user);

    const existing = await db.entities.BlackjackHand.filter({
      user_id: context.user.id,
      status: "active",
    });
    if (existing.length) {
      return { ok: false, reason: "active_hand", handId: existing[0].id };
    }
    if ((profile.gold_coins || 0) < data.wager) {
      return { ok: false, reason: "insufficient", balance: profile.gold_coins || 0 };
    }

    const shoe = buildShoe();
    const player = [shoe.pop(), shoe.pop()];
    const dealer = [shoe.pop(), shoe.pop()];

    const hand = await db.entities.BlackjackHand.create({
      user_id: context.user.id,
      deck: shoe,
      player_cards: player,
      dealer_cards: dealer,
      wager: data.wager,
      doubled: false,
      status: "active",
      result: "",
    });

    const afterStake = (profile.gold_coins || 0) - data.wager;
    const updated = {
      ...profile,
      gold_coins: afterStake,
      lifetime_wagered: (profile.lifetime_wagered || 0) + data.wager,
      rounds_played: (profile.rounds_played || 0) + 1,
    };

    await db.entities.PlayerProfile.update(profile.id, {
      gold_coins: afterStake,
      lifetime_wagered: updated.lifetime_wagered,
      rounds_played: updated.rounds_played,
    });

    await db.entities.LedgerEntry.create({
      user_id: context.user.id,
      kind: "wager",
      game: "blackjack",
      amount: -data.wager,
      balance_after: afterStake,
      note: `Champagne Blackjack ante · ${data.wager} GC`,
    });

    if (handValue(player) === 21 || handValue(dealer) === 21) {
      return settleHand(db, context.user.id, updated, hand, player, dealer, shoe, handValue(player) === 21);
    }

    return {
      ok: true,
      status: "active",
      handId: hand.id,
      playerCards: player,
      dealerUpCard: dealer[0],
      playerTotal: handValue(player),
      wager: data.wager,
      balance: afterStake,
    };
  });

export const blackjackAction = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({ handId: z.string().min(1), action: z.enum(["hit", "stand", "double"]) }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    await requirePlay(db, context.user.id);
    const hand = await db.entities.BlackjackHand.get(data.handId).catch(() => null);

    if (!hand || hand.user_id !== context.user.id || hand.status !== "active") {
      return { ok: false, reason: "no_hand" };
    }

    let profile = await ensureProfile(db, context.user);
    const deck = [...(hand.deck || [])];
    const player = [...(hand.player_cards || [])];
    const dealer = [...(hand.dealer_cards || [])];

    if (data.action === "double") {
      if (player.length !== 2 || hand.doubled) return { ok: false, reason: "invalid_action" };
      if ((profile.gold_coins || 0) < hand.wager) {
        return { ok: false, reason: "insufficient", balance: profile.gold_coins || 0 };
      }
      const afterStake = (profile.gold_coins || 0) - hand.wager;
      await db.entities.PlayerProfile.update(profile.id, {
        gold_coins: afterStake,
        lifetime_wagered: (profile.lifetime_wagered || 0) + hand.wager,
      });
      await db.entities.LedgerEntry.create({
        user_id: context.user.id,
        kind: "wager",
        game: "blackjack",
        amount: -hand.wager,
        balance_after: afterStake,
        note: "Champagne Blackjack double",
      });
      profile = { ...profile, gold_coins: afterStake, lifetime_wagered: (profile.lifetime_wagered || 0) + hand.wager };

      const doubled = { ...hand, wager: hand.wager * 2, doubled: true };
      player.push(deck.pop());
      return settleHand(db, context.user.id, profile, doubled, player, dealer, deck, false);
    }

    if (data.action === "hit") {
      player.push(deck.pop());
      const total = handValue(player);
      if (total > 21) {
        return settleHand(db, context.user.id, profile, hand, player, dealer, deck, false);
      }
      if (total === 21) {
        return settleHand(db, context.user.id, profile, hand, player, dealer, deck, false);
      }
      await db.entities.BlackjackHand.update(hand.id, { deck, player_cards: player });
      return {
        ok: true,
        status: "active",
        handId: hand.id,
        playerCards: player,
        dealerUpCard: dealer[0],
        playerTotal: total,
        wager: hand.wager,
        balance: profile.gold_coins || 0,
      };
    }

    return settleHand(db, context.user.id, profile, hand, player, dealer, deck, false);
  });

/* --------------------------------- roulette -------------------------------- */

const BET_TYPES = [
  "straight",
  "red",
  "black",
  "odd",
  "even",
  "low",
  "high",
  "dozen1",
  "dozen2",
  "dozen3",
];

export const playRoulette = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      bets: z
        .array(
          z.object({
            type: z.enum(BET_TYPES),
            number: z.number().int().min(0).max(36).optional(),
            amount: z.number().int().min(5).max(2500),
          }),
        )
        .min(1)
        .max(24),
    }),
  )
  .handler(async ({ data, context }) => {
    if (data.bets.some((bet) => bet.type === "straight" && bet.number === undefined)) {
      throw Object.assign(new Error("Straight bet requires a number"), { status: 400 });
    }
    const totalWager = data.bets.reduce((sum, bet) => sum + bet.amount, 0);
    const db = context.getBase44().asServiceRole;
    await requirePlay(db, context.user.id);
    const profile = await ensureProfile(db, context.user);

    if ((profile.gold_coins || 0) < totalWager) {
      return { ok: false, reason: "insufficient", balance: profile.gold_coins || 0 };
    }

    const number = Math.floor(rand() * 37);
    const color =
      number === 0 ? "green" : RED_NUMBERS.includes(number) ? "red" : "black";

    const results = data.bets.map((bet) => {
      let won = false;
      let multiplier = 2;

      if (bet.type === "straight") {
        won = bet.number === number;
        multiplier = 36;
      } else if (bet.type === "red") {
        won = color === "red";
      } else if (bet.type === "black") {
        won = color === "black";
      } else if (bet.type === "odd") {
        won = number !== 0 && number % 2 === 1;
      } else if (bet.type === "even") {
        won = number !== 0 && number % 2 === 0;
      } else if (bet.type === "low") {
        won = number >= 1 && number <= 18;
      } else if (bet.type === "high") {
        won = number >= 19 && number <= 36;
      } else if (bet.type === "dozen1") {
        won = number >= 1 && number <= 12;
        multiplier = 3;
      } else if (bet.type === "dozen2") {
        won = number >= 13 && number <= 24;
        multiplier = 3;
      } else if (bet.type === "dozen3") {
        won = number >= 25 && number <= 36;
        multiplier = 3;
      }

      return {
        type: bet.type,
        number: bet.number ?? null,
        amount: bet.amount,
        won,
        win: won ? bet.amount * multiplier : 0,
      };
    });

    const totalWin = results.reduce((sum, result) => sum + result.win, 0);
    const afterStake = (profile.gold_coins || 0) - totalWager;
    const balance = afterStake + totalWin;

    await db.entities.PlayerProfile.update(profile.id, {
      gold_coins: balance,
      lifetime_wagered: (profile.lifetime_wagered || 0) + totalWager,
      lifetime_won: (profile.lifetime_won || 0) + totalWin,
      rounds_played: (profile.rounds_played || 0) + 1,
    });

    await db.entities.LedgerEntry.create({
      user_id: context.user.id,
      kind: "wager",
      game: "roulette",
      amount: -totalWager,
      balance_after: afterStake,
      note: `Rouge Roulette spin · ${totalWager} GC`,
    });

    if (totalWin > 0) {
      await db.entities.LedgerEntry.create({
        user_id: context.user.id,
        kind: "win",
        game: "roulette",
        amount: totalWin,
        balance_after: balance,
        note: `Rouge Roulette · ${number} ${color}`,
      });
    }

    return { ok: true, number, color, results, totalWin, balance };
  });