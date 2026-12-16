import { Link } from "@tanstack/react-router";
import { useWallet } from "@/lib/WalletContext";
import { formatStamp } from "@/lib/format";

export default function PlayGate({ children }) {
  const { controls } = useWallet();

  if (!controls || controls.adultApproved !== true) {
    return <div role="status" className="rounded-sm border border-border p-6">Play is unavailable until adult tester approval and player controls are confirmed. Contact support if you believe this is an error.</div>;
  }

  const now = Date.now();
  const excludedUntil = controls.self_excluded_until
    ? new Date(controls.self_excluded_until).getTime()
    : 0;
  const breakUntil = controls.break_until ? new Date(controls.break_until).getTime() : 0;

  if (excludedUntil > now) {
    return (
      <Gate
        title="Play is closed on this account"
        until={controls.self_excluded_until}
        body="You asked to be excluded. The request holds until it ends and support cannot lift it early."
      />
    );
  }

  if (breakUntil > now) {
    return (
      <Gate
        title="You are on a break"
        until={controls.break_until}
        body="The tables are closed for you until this ends. You can end a break yourself at any time from Controls."
        canEndBreak
      />
    );
  }

  return children;
}

function Gate({ title, body, until, canEndBreak }) {
  return (
    <div className="rounded-sm border border-primary/30 bg-card/50 px-6 py-10 text-center">
      <p className="label-caps">Paused by you</p>
      <h2 className="mt-3 font-display text-2xl text-foreground">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">{body}</p>
      <p className="mt-4 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-primary">
        Until {formatStamp(until)}
      </p>
      <Link
        to="/account/controls"
        className="mt-6 inline-block rounded-sm border border-border/70 px-5 py-2.5 text-[0.6rem] uppercase tracking-[0.22em] text-muted-foreground transition-colors hover:text-foreground"
      >
        {canEndBreak ? "Manage this break" : "See your controls"}
      </Link>
    </div>
  );
}