import { ArrowRight } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import BalanceCard from "@/components/lobby/BalanceCard";

export default function HeroPanel({ firstName, balance }) {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(120%_110%_at_50%_-10%,hsl(158_40%_17%)_0%,hsl(158_26%_7%)_52%,hsl(158_26%_4%)_100%)]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[repeating-linear-gradient(118deg,hsl(43_58%_62%)_0px,hsl(43_58%_62%)_1px,transparent_1px,transparent_20px)]" />
        <div className="absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-primary/10" />
        <div className="absolute -right-8 top-1/2 h-[280px] w-[280px] -translate-y-1/2 rounded-full border border-primary/10" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:pb-24 lg:pt-10">
        <BrandMark />

        <div className="mt-14 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="label-caps">Prototype · Entertainment only</p>
            <h1 className="mt-5 font-display text-4xl leading-[1.04] text-foreground sm:text-5xl lg:text-6xl">
              A social casino, built like a{" "}
              <span className="italic text-primary">private club</span>.
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {firstName ? `${firstName}, welcome to the floor.` : "Welcome to the floor."} Original
              games, simulated gold coins and an economy we can audit line by line. No purchases, no
              cash prizes, no redemption.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#games"
                className="inline-flex items-center gap-2 rounded-sm bg-primary px-6 py-3 text-[0.62rem] font-medium uppercase tracking-[0.26em] text-primary-foreground transition-opacity hover:opacity-90"
              >
                Enter the floor
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <span className="text-[0.62rem] uppercase tracking-[0.24em] text-muted-foreground">
                Three original rooms
              </span>
            </div>
          </div>

          <BalanceCard balance={balance} />
        </div>
      </div>
    </section>
  );
}