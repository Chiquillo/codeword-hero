import { Dices } from "lucide-react";
import { cn } from "@/lib/utils";

export default function RollResult({ roll }) {
  if (!roll) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center">
        <Dices className="h-6 w-6 text-muted-foreground" />
        <p className="mt-3 font-heading text-base text-foreground">Nothing rolled yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Attack rolls compare to the target's DA — beat it by 10 and you overload.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-base text-foreground">{roll.label}</p>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            {roll.halved ? "halved (blinded)" : `d${roll.dice?.[roll.keptIndex]?.sides || ""}`}
            {roll.surges ? ` · ${roll.surges} surge${roll.surges > 1 ? "s" : ""}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold leading-none text-primary">{roll.total}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">total</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {(roll.dice || []).map((die, index) => (
          <span
            key={index}
            className={cn(
              "flex h-8 items-center rounded-md border bg-card px-2 font-mono text-sm",
              index === roll.keptIndex
                ? "border-primary/60 text-foreground"
                : "border-border text-muted-foreground opacity-60"
            )}
          >
            {die.faces.join(" + ")}
          </span>
        ))}
        {roll.modifier ? (
          <span className="flex h-8 items-center rounded-md border border-border bg-card px-2 font-mono text-sm text-muted-foreground">
            {roll.modifier >= 0 ? `+${roll.modifier}` : roll.modifier}
          </span>
        ) : null}
      </div>

      {roll.kind === "attack" ? (
        <div
          className={cn(
            "mt-3 rounded-lg border px-3 py-2 text-sm",
            roll.hit
              ? "border-primary/40 bg-primary/10 text-foreground"
              : "border-border bg-secondary/50 text-muted-foreground"
          )}
        >
          {roll.hit ? (
            <p>
              <span className="font-semibold text-primary">Hit</span> vs DA {roll.da} ·{" "}
              <span className="font-mono text-foreground">{roll.damage}</span> damage
              {roll.multiplier > 1 ? ` · overload ×${roll.multiplier}` : ""}
            </p>
          ) : (
            <p>
              <span className="font-semibold text-foreground">Miss</span> vs DA {roll.da} — short by{" "}
              {Math.abs(roll.excess)}
            </p>
          )}
          {roll.manaCost ? (
            <p className="mt-1 text-xs text-muted-foreground">{roll.manaCost} Mana spent</p>
          ) : null}
        </div>
      ) : null}

      {roll.kind === "contested" ? (
        <div
          className={cn(
            "mt-3 rounded-lg border px-3 py-2 text-sm",
            roll.success
              ? "border-primary/40 bg-primary/10 text-foreground"
              : "border-border bg-secondary/50 text-muted-foreground"
          )}
        >
          {roll.success ? "Success" : "Failed"} against a roll of {roll.opponent}
        </div>
      ) : null}

      {roll.kind === "check" ? (
        <div className="mt-3 rounded-lg border border-border bg-secondary/50 px-3 py-2 text-sm text-muted-foreground">
          Two dice, highest kept — compare to the GM's DR.
        </div>
      ) : null}
    </div>
  );
}