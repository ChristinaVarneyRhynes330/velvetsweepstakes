import { useEffect, useState } from "react";
import { getOperatorCases, respondToCase } from "@/lib/account-fns";
import { formatStamp } from "@/lib/format";

const STATUS_OPTIONS = ["open", "reviewing", "resolved"];

const FIELD =
  "w-full rounded-sm border border-border/70 bg-input px-3 py-2 text-xs text-foreground outline-none transition-colors focus:border-primary/60";

export default function OperatorSupportQueue() {
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getOperatorCases()
      .then(({ items: next }) => {
        setItems(next);
        setDrafts(
          Object.fromEntries(
            next.map((item) => [
              item.id,
              { status: item.status || "open", response: item.response || "" },
            ]),
          ),
        );
      })
      .catch(() => setError("Support cases could not be loaded."));
  }, []);

  function update(id, patch) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
  }

  async function save(id) {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    setError("");
    try {
      const updated = await respondToCase({
        data: { id, status: draft.status, response: draft.response },
      });
      setItems((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch {
      setError("That reply could not be saved.");
    }
    setSaving("");
  }

  return (
    <div className="mt-6 rounded-sm border border-border/70 bg-card/40">
      <div className="border-b border-border/60 px-5 py-4">
        <p className="label-caps">Support queue</p>
        <p className="mt-2 text-[0.68rem] leading-relaxed text-muted-foreground">
          Every case has an owner and a status the player can see. A reply here is what they read.
        </p>
      </div>

      {error ? <p className="px-5 py-4 text-xs text-destructive">{error}</p> : null}

      <div className="divide-y divide-border/50">
        {items.length === 0 ? (
          <p className="px-5 py-8 text-xs text-muted-foreground">
            No cases open. Players can raise one from the Account area.
          </p>
        ) : (
          items.map((item) => {
            const draft = drafts[item.id] || { status: item.status, response: item.response || "" };
            return (
              <div key={item.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-primary">
                      {item.reference || "AH-PENDING"}
                    </p>
                    <p className="mt-1 text-xs text-foreground">{item.subject}</p>
                    <p className="mt-1 text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground/70">
                      {item.category} · {item.owner_name || "unassigned"} · {formatStamp(item.created_date)}
                    </p>
                  </div>
                  <select
                    value={draft.status}
                    onChange={(event) => update(item.id, { status: event.target.value })}
                    className="rounded-sm border border-border/70 bg-input px-2 py-1.5 text-[0.58rem] uppercase tracking-[0.16em] text-foreground"
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="mt-2 whitespace-pre-wrap text-[0.68rem] leading-relaxed text-muted-foreground">
                  {item.message}
                </p>

                <textarea
                  value={draft.response}
                  onChange={(event) => update(item.id, { response: event.target.value })}
                  rows={2}
                  placeholder="Reply the player will read"
                  className={`${FIELD} mt-3`}
                />

                <button
                  type="button"
                  onClick={() => save(item.id)}
                  disabled={saving === item.id}
                  className="mt-2 rounded-sm border border-primary/50 px-3 py-1.5 text-[0.55rem] uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary/10 disabled:border-border/60 disabled:text-muted-foreground/60"
                >
                  {saving === item.id ? "Saving" : "Save reply"}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}