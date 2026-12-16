import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { submitPlaytestFeedback } from "@/lib/feedback-fns";
import { cn } from "@/lib/utils";

export default function PlaytestFeedbackButton({ className, label = "Playtest note" }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    if (note.trim().length < 3) {
      setError("Add a sentence or two.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await submitPlaytestFeedback({ data: { note: note.trim() } });
      setSent(true);
      setNote("");
    } catch {
      setError("That did not send. Try again.");
    }
    setBusy(false);
  }

  function onChange(next) {
    setOpen(next);
    if (!next) {
      setSent(false);
      setError("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary",
            className,
          )}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          {label}
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-sm border-border/70 bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">What felt off?</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            Slow, confusing, unfair, hard to find something. One line is enough, and it lands on the
            operator dashboard.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <p className="py-6 text-sm text-primary">
            Noted. Thank you — that goes straight into the build queue.
          </p>
        ) : (
          <div className="space-y-3">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="The spin button is too far from the reels on my phone…"
              rows={4}
              className="resize-none rounded-sm border-border/70 bg-background/60 text-sm"
            />
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <Button
              type="button"
              onClick={send}
              disabled={busy}
              className="w-full rounded-sm text-[0.62rem] uppercase tracking-[0.24em]"
            >
              {busy ? "Sending…" : "Send note"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}