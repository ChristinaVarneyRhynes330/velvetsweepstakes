import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/rules")({
  ssr: false,
  head: () => ({ meta: [{ title: "Rules & disclosures — Aurum House" }] }),
  component: RulesPage,
});

const SECTIONS = [
  {
    title: "What this is",
    body: "Aurum House is a private, entertainment-only social casino prototype. It exists so we can test the experience, the game mathematics and the currency accounting before anything of value is at stake. It is not a gambling product.",
  },
  {
    title: "No purchase, no prize",
    body: "Gold coins are granted free. There is no way to buy them, no entry fee, no deposit and no purchase requirement of any kind. They cannot be redeemed, withdrawn, transferred or exchanged for cash, goods or services. Every coin in this build is simulated.",
  },
  {
    title: "One currency only",
    body: "The conventional sweepstakes model runs a second promotional currency that can be redeemed for prizes. That second currency is switched off here. Nothing in this build can pay out, which means nothing here can be described as a wager for a prize.",
  },
  {
    title: "How outcomes are produced",
    body: "Every outcome is drawn on the server with a cryptographic random source and recorded to a ledger with the balance that followed it. Direct record edits are restricted in the transitional prototype; transactional integrity and tamper resistance are still being validated. The client never decides a result. Slots run five fixed paylines on a weighted symbol set; blackjack deals from a shuffled six-deck shoe and the dealer stands on all seventeens; roulette uses a single-zero European wheel.",
  },
  {
    title: "Where the house edge comes from",
    body: "Roulette's edge is the zero, 2.7% on every bet type. Blackjack's edge comes from the dealer acting last and from players busting first. Slots use a published paytable with weighted symbols. The operator view shows observed hold from the ledger so the mathematics can be checked rather than trusted.",
  },
  {
    title: "Why prize functionality is gated",
    body: "Florida's game-promotion statute permits qualifying sweepstakes but states that compliance with it is not a defence against other gambling laws, and the state has filed enforcement actions against the dual-currency model. A redeemable version needs a jurisdiction-by-jurisdiction opinion, approved payment processing and funded prize reserves before a single line of that code should run.",
  },
  {
    title: "Playtesters",
    body: "This build is for adult playtesters. Notes you leave go to the operator dashboard and are used to fix friction, not to build a profile of you. There is no tracking beyond the ledger entries your own play creates.",
  },
];

function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="border-b border-border/60 pb-6">
        <p className="label-caps">Disclosures</p>
        <h1 className="mt-2 font-display text-3xl text-foreground">Rules & what this is not</h1>
      </div>

      <div className="mt-8 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-xl text-foreground">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-sm border border-border/70 bg-card/40 p-5">
        <p className="text-[0.65rem] uppercase leading-relaxed tracking-[0.18em] text-muted-foreground/80">
          Prototype build · 21+ · No purchase necessary · No prizes awarded · Coins have no cash
          value · Not available for real-money play
        </p>
      </div>
    </div>
  );
}