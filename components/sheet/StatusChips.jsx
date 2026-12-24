import { STATUSES } from "@/lib/heroRules";
import { cn } from "@/lib/utils";

export default function StatusChips({ statuses, onToggle }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Status effects</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {STATUSES.map((status) => {
          const active = statuses.includes(status.key);
          return (
            <button
              key={status.key}
              type="button"
              title={status.note}
              onClick={() => onToggle(status.key)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition",
                active
                  ? "border-primary/60 bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {status.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}