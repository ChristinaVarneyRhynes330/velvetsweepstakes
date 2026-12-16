import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import CoinAmount from "@/components/CoinAmount";
import PlaytestFeedbackButton from "@/components/PlaytestFeedbackButton";
import SessionReminder from "@/components/controls/SessionReminder";
import { useAuth } from "@/lib/AuthContext";
import { useWallet } from "@/lib/WalletContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Lobby" },
  { to: "/games/slots", label: "Emerald Vault" },
  { to: "/games/blackjack", label: "Blackjack" },
  { to: "/games/roulette", label: "Roulette" },
  { to: "/wallet", label: "Wallet" },
  { to: "/account", label: "Account" },
  { to: "/rules", label: "Rules" },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { profile } = useWallet();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);

  const nav = user?.role === "admin" ? [...NAV, { to: "/admin", label: "Operator" }] : NAV;

  const isActive = (to) => pathname === to || (to !== "/" && pathname.startsWith(`${to}/`));

  const itemClass = (active) =>
    cn(
      "block rounded-sm px-3 py-2 text-[0.62rem] uppercase tracking-[0.2em] transition-colors",
      active ? "text-primary" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-0.5 xl:flex">
            {nav.map((item) => (
              <Link key={item.to} to={item.to} className={itemClass(isActive(item.to))}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-sm border border-border/70 px-3 py-1.5 sm:inline-flex">
              <CoinAmount value={profile?.gold_coins} />
            </span>
            <span className="hidden md:inline-flex">
              <PlaytestFeedbackButton />
            </span>
            <button
              type="button"
              onClick={() => logout()}
              className="hidden text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary sm:block"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => setOpen((current) => !current)}
              className="rounded-sm border border-border/70 p-2 text-muted-foreground xl:hidden"
              aria-label="Menu"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {open ? (
          <div className="border-t border-border/60 px-4 pb-4 pt-2 xl:hidden">
            <div className="mb-3 flex items-center justify-between">
              <CoinAmount value={profile?.gold_coins} />
              <button
                type="button"
                onClick={() => logout()}
                className="text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground"
              >
                Sign out
              </button>
            </div>
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={itemClass(isActive(item.to))}
              >
                {item.label}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <SessionReminder />

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <BrandMark />
            <p className="mt-2 text-[0.62rem] uppercase tracking-[0.24em] text-muted-foreground/70">
              Prototype build · 21+ · No purchase necessary · No prizes awarded
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">
            <Link to="/rules" className="transition-colors hover:text-primary">
              Rules
            </Link>
            <Link to="/wallet" className="transition-colors hover:text-primary">
              Wallet
            </Link>
            <PlaytestFeedbackButton />
          </div>
        </div>
      </footer>
    </div>
  );
}