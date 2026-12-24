import { Minus, Plus } from "lucide-react";
import { DIE_STEPS } from "@/lib/heroRules";

export default function AttributeCard({ label, die, modifier, onDieChange, onModChange }) {
  return (
    <div className="rounded-lg border border-border/80 bg-secondary/40 p-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <select
        value={die}
        onChange={(event) => onDieChange(event.target.value)}
        className="mt-1.5 h-8 w-full rounded border border-input bg-card px-1.5 font-mono text-sm text-foreground"
      >
        {DIE_STEPS.map((step) => (
          <option key={step} value={step}>
            {step}
          </option>
        ))}
      </select>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Mod</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Decrease ${label} modifier`}
            onClick={() => onModChange(modifier - 1)}
            className="flex h-5 w-5 items-center justify-center rounded border border-border text-muted-foreground transition hover:border-primary/60 hover:text-primary"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-6 text-center font-mono text-sm text-primary">
            {modifier >= 0 ? `+${modifier}` : modifier}
          </span>
          <button
            type="button"
            aria-label={`Increase ${label} modifier`}
            onClick={() => onModChange(modifier + 1)}
            className="flex h-5 w-5 items-center justify-center rounded border border-border text-muted-foreground transition hover:border-primary/60 hover:text-primary"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}