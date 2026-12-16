import { cn } from "@/lib/utils";

export default function CoinAmount({ value, size = "md", className }) {
  const amount = Number(value ?? 0);

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full border border-primary/60 bg-primary/15 font-display leading-none text-primary",
          size === "lg" ? "h-7 w-7 text-xs" : "h-5 w-5 text-[0.6rem]",
        )}
      >
        A
      </span>
      <span
        className={cn(
          "font-body tabular-nums leading-none text-foreground",
          size === "lg" ? "text-2xl" : "text-sm",
        )}
      >
        {value === null || value === undefined ? "—" : amount.toLocaleString("en-US")}
      </span>
    </span>
  );
}