import { useState } from "react";
import { createSupportCase } from "@/lib/account-fns";

const CATEGORIES = [
  { value: "redemption", label: "Redemption" },
  { value: "verification", label: "Verification" },
  { value: "account", label: "Account access" },
  { value: "fairness", label: "Game fairness" },
  { value: "other", label: "Something else" },
];

const FIELD =
  "mt-2 w-full rounded-sm border border-border/70 bg-input px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary/60";

export default function SupportCaseForm({ onCreated }) {
  const [category, setCategory] = useState("other");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [opened, setOpened] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setOpened("");

    if (subject.trim().length < 3) {
      setError("Give the case a short subject so we know what it is about.");
      return;
    }
    if (message.trim().length < 10) {
      setError("Add a little more detail, at least a sentence.");
      return;
    }

    setBusy(true);
    try {
      const created = await createSupportCase({
        data: { category, subject: subject.trim(), message: message.trim() },
      });
      setSubject("");
      setMessage("");
      setCategory("other");
      setOpened(`Case ${created.reference} is open. ${created.owner_name} owns it from here.`);
      onCreated?.();
    } catch {
      setError("The case could not be opened just now. Try again in a moment.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="rounded-sm border border-border/70 bg-card/40 p-5">
      <p className="label-caps">Open a case</p>
      <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        You get a reference number and a named owner, not a ticket that disappears. Every case stays
        visible with its status until it is resolved.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
            What is it about
          </span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={FIELD}
          >
            {CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
            Subject
          </span>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={120}
            placeholder="Redemption has been pending"
            className={FIELD}
          />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
          What happened
        </span>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Describe what you expected and what happened instead."
          className={FIELD}
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy}
          className="rounded-sm border border-primary/50 px-5 py-2.5 text-[0.6rem] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:border-border/60 disabled:text-muted-foreground/60"
        >
          {busy ? "Opening" : "Open the case"}
        </button>
        {opened ? <p className="text-[0.7rem] text-emerald-400">{opened}</p> : null}
        {error ? <p className="text-[0.7rem] text-destructive">{error}</p> : null}
      </div>
    </form>
  );
}