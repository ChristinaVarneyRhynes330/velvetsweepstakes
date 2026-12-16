import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/account", label: "The record" },
  { to: "/account/support", label: "Support" },
  { to: "/account/controls", label: "Controls" },
];

export default function AccountTabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="flex flex-wrap gap-1 border-b border-border/60">
      {TABS.map((tab) => {
        const active = pathname === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={cn(
              "relative px-4 py-3 text-[0.62rem] uppercase tracking-[0.24em] transition-colors",
              active ? "text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            {active ? <span className="absolute inset-x-3 -bottom-px h-px bg-primary" /> : null}
          </Link>
        );
      })}
    </div>
  );
}