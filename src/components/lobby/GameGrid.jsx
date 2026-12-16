import GameTile from "@/components/GameTile";
import { GAMES } from "@/lib/games";

export default function GameGrid() {
  return (
    <section id="games" className="mt-20 scroll-mt-24">
      <div className="flex items-end justify-between gap-6 border-b border-border/60 pb-5">
        <div>
          <p className="label-caps">The floor</p>
          <h2 className="mt-2 font-display text-3xl text-foreground">Three rooms, one house</h2>
        </div>
        <p className="hidden max-w-xs text-right text-xs leading-relaxed text-muted-foreground sm:block">
          Every game is original to Aurum House. Outcomes are drawn server-side and every coin
          movement is written to a ledger.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((game) => (
          <GameTile key={game.id} game={game} />
        ))}
      </div>
    </section>
  );
}