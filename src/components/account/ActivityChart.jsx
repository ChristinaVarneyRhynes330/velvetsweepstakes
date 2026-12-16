import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { coin, dayKey, formatDay } from "@/lib/format";

export default function ActivityChart({ entries }) {
  const buckets = new Map();

  entries.forEach((entry) => {
    const key = dayKey(entry.created_date);
    if (!key) return;
    const bucket = buckets.get(key) || { key, day: formatDay(entry.created_date), staked: 0, returned: 0 };
    if (entry.kind === "wager") bucket.staked += Math.abs(entry.amount || 0);
    if (entry.kind === "win") bucket.returned += entry.amount || 0;
    buckets.set(key, bucket);
  });

  const data = Array.from(buckets.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-8);

  return (
    <div className="rounded-sm border border-border/70 bg-card/40">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <p className="label-caps">Staked against returned</p>
        <div className="flex items-center gap-4 text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-chart-5" /> Staked
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-chart-1" /> Returned
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="px-5 py-10 text-center text-xs text-muted-foreground">
          Play a round and the day-by-day picture appears here.
        </p>
      ) : (
        <div className="h-64 w-full px-2 py-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--foreground) / 0.05)" }}
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "2px",
                  fontSize: "11px",
                  color: "hsl(var(--popover-foreground))",
                }}
                formatter={(value, name) => [coin(value), name === "staked" ? "Staked" : "Returned"]}
              />
              <Bar dataKey="staked" fill="hsl(var(--chart-5))" radius={[2, 2, 0, 0]} />
              <Bar dataKey="returned" fill="hsl(var(--chart-1))" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}