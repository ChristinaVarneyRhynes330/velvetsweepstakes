import { cn } from "@/lib/utils";

export default function BrandMark({ className }) {
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className="font-display text-xl font-medium leading-none tracking-[0.32em] text-primary">
        AURUM
      </span>
      <span className="font-body text-[0.55rem] uppercase leading-none tracking-[0.42em] text-muted-foreground">
        House
      </span>
    </span>
  );
}