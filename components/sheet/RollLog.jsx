export default function RollLog({ rolls }) {
  if (!rolls.length) return null;
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card/50">
      <div className="border-b border-border/70 px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        This session
      </div>
      <ul className="max-h-56 divide-y divide-border/60 overflow-y-auto">
        {rolls.map((roll) => (
          <li key={roll.id} className="flex items-center justify-between gap-3 px-4 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm text-foreground">{roll.label}</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                {roll.kind === "attack"
                  ? roll.hit
                    ? `hit · ${roll.damage} dmg`
                    : "miss"
                  : roll.kind === "contested"
                    ? roll.success
                      ? "success"
                      : "failed"
                    : "check"}
              </p>
            </div>
            <span className="font-mono text-base text-primary">{roll.total}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}