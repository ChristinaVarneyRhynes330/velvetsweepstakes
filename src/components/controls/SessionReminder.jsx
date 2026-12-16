import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useWallet } from "@/lib/WalletContext";

export default function SessionReminder() {
  const { controls } = useWallet();
  const minutes = Number(controls?.session_reminder_minutes || 0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!minutes) {
      setOpen(false);
      return undefined;
    }
    const timer = setTimeout(() => setOpen(true), minutes * 60000);
    return () => clearTimeout(timer);
  }, [minutes]);

  if (!open) return null;

  return (
    <div className="fixed inset-x-0 bottom-6 z-50 px-4">
      <div className="mx-auto max-w-md rounded-sm border border-primary/40 bg-card p-5 shadow-2xl">
        <p className="label-caps">Session reminder</p>
        <p className="mt-2 font-display text-xl text-foreground">
          That is {minutes} minutes at the tables.
        </p>
        <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
          You asked to be told. Your balance is in the wallet whenever you want the exact figure.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-sm border border-border/70 px-4 py-2 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Keep playing
          </button>
          <Link
            to="/account/controls"
            className="rounded-sm border border-primary/50 px-4 py-2 text-[0.6rem] uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary/10"
          >
            Take a break
          </Link>
        </div>
      </div>
    </div>
  );
}