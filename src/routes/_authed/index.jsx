import { createFileRoute } from "@tanstack/react-router";
import HeroPanel from "@/components/lobby/HeroPanel";
import GameGrid from "@/components/lobby/GameGrid";
import ComplianceGate from "@/components/lobby/ComplianceGate";
import PlaytestFeedbackButton from "@/components/PlaytestFeedbackButton";
import { useAuth } from "@/lib/AuthContext";
import { useWallet } from "@/lib/WalletContext";

export const Route = createFileRoute("/_authed/")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Lobby — Aurum House" }],
  }),
  component: LobbyPage,
});

function LobbyPage() {
  const { user } = useAuth();
  const { profile } = useWallet();
  const firstName = user?.full_name ? String(user.full_name).split(" ")[0] : null;

  return (
    <div className="bg-background">
      <HeroPanel firstName={firstName} balance={profile?.gold_coins ?? 0} />

      <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <GameGrid />

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-sm border border-border/70 bg-card/40 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="text-foreground">Playtest build.</span> If something felt slow,
            confusing or unfair, say so — notes land on the operator dashboard.
          </p>
          <PlaytestFeedbackButton label="Leave a note" />
        </div>

        <ComplianceGate />

        <p className="mt-10 text-center text-[0.62rem] uppercase tracking-[0.28em] text-muted-foreground/70">
          Aurum House · Prototype build · 21+ · No purchase necessary · No prizes awarded
        </p>
      </div>
    </div>
  );
}