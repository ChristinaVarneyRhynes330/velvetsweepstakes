import { createFileRoute } from "@tanstack/react-router";
import BlackjackTable from "@/components/games/BlackjackTable";
import PlayGate from "@/components/controls/PlayGate";
import CoinAmount from "@/components/CoinAmount";
import { useWallet } from "@/lib/WalletContext";

export const Route = createFileRoute("/_authed/games/blackjack")({
  ssr: false,
  head: () => ({ meta: [{ title: "Champagne Blackjack — Aurum House" }] }),
  component: BlackjackPage,
});

function BlackjackPage() {
  const { profile } = useWallet();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <p className="label-caps">Table · Single hand · 3:2</p>
          <h1 className="mt-2 font-display text-3xl text-foreground">Champagne Blackjack</h1>
        </div>
        <div className="rounded-sm border border-border/70 px-4 py-2">
          <p className="label-caps">Balance</p>
          <CoinAmount value={profile?.gold_coins ?? 0} className="mt-1" />
        </div>
      </div>

      <div className="mt-8">
        <PlayGate>
          <BlackjackTable />
        </PlayGate>
      </div>
    </div>
  );
}