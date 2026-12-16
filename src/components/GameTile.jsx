import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function GameTile({ game }) {
  return (
    <Link
      to={game.path}
      className="group relative block overflow-hidden rounded-sm border border-border/70 bg-card transition-colors hover:border-primary/50"
    >
      <div className={`relative aspect-[4/5] bg-gradient-to-br ${game.gradient}`}>
        {game.image ? (
          <Image
            src={game.image}
            alt={game.name}
            fittingType="fill"
            className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-[1.04]"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="label-caps">{game.meta}</p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl leading-tight text-foreground">{game.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{game.tagline}</p>
            </div>
            <ArrowUpRight className="mb-1 h-4 w-4 shrink-0 text-primary opacity-70 transition-opacity group-hover:opacity-100" />
          </div>
        </div>
      </div>
    </Link>
  );
}