import { createFileRoute } from "@tanstack/react-router";
import SlotsMachine from "@/components/games/SlotsMachine";
import PlayGate from "@/components/controls/PlayGate";
import { useWallet } from "@/lib/WalletContext";
import CoinAmount from "@/components/CoinAmount";

export const Route = createFileRoute("/_authed/games/slots")({
  ssr: false,
  head: () => ({ meta: [{ title: "Emerald Vault — Aurum House" }] }),
  component: SlotsPage,
});

function SlotsPage() {
  const { profile } = useWallet();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <p className="label-caps">Slots · 5 reels · 5 lines</p>
          <h1 className="mt-2 font-display text-3xl text-foreground">Emerald Vault</h1>
        </div>
        <div className="rounded-sm border border-border/70 px-4 py-2">
          <p className="label-caps">Balance</p>
          <CoinAmount value={profile?.gold_coins ?? 0} className="mt-1" />
        </div>
      </div>

      <div className="mt-8">
        <PlayGate>
          <SlotsMachine />
        </PlayGate>
      </div>
    </div>
  );
}