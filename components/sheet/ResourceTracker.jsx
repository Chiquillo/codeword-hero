import { useState } from "react";
import { Heart, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ResourceTracker({ hero, stats, onChange, onDamage, onHeal }) {
  const [amount, setAmount] = useState(5);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 bg-card/60 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
            <Heart className="h-3 w-3" /> HP
          </p>
          <div className="mt-0.5 flex items-baseline gap-1 font-mono">
            <input
              type="number"
              value={hero.hp_current ?? 0}
              onChange={(event) => onChange({ hp_current: Number(event.target.value) })}
              className="w-12 bg-transparent text-xl text-primary focus:outline-none"
            />
            <span className="text-sm text-muted-foreground">/ {stats.maxHp}</span>
          </div>
          <label className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            Temp
            <input
              type="number"
              value={hero.hp_temp ?? 0}
              onChange={(event) => onChange({ hp_temp: Number(event.target.value) })}
              className="w-10 bg-transparent font-mono text-xs text-foreground focus:outline-none"
            />
          </label>
        </div>

        <div className="rounded-lg border border-border/70 bg-card/60 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
            <Sparkles className="h-3 w-3" /> Mana
          </p>
          <div className="mt-0.5 flex items-baseline gap-1 font-mono">
            <input
              type="number"
              value={hero.mana_current ?? 0}
              onChange={(event) => onChange({ mana_current: Number(event.target.value) })}
              className="w-12 bg-transparent text-xl text-primary focus:outline-none"
            />
            <span className="text-sm text-muted-foreground">/ {stats.maxMana}</span>
          </div>
          <label className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            Reserve
            <input
              type="number"
              value={hero.mana_reserve ?? 0}
              onChange={(event) => onChange({ mana_reserve: Number(event.target.value) })}
              className="w-10 bg-transparent font-mono text-xs text-foreground focus:outline-none"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          value={amount}
          onChange={(event) => setAmount(Number(event.target.value))}
          className="h-8 w-16 rounded border border-input bg-card px-2 font-mono text-sm text-foreground"
          aria-label="Amount"
        />
        <Button size="sm" variant="outline" onClick={() => onDamage(amount)}>
          Apply damage
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onHeal(amount)}>
          Heal
        </Button>
        <Button
          size="sm"
          variant={hero.vulnerable ? "default" : "outline"}
          className="ml-auto"
          onClick={() => onChange({ vulnerable: !hero.vulnerable })}
        >
          <ShieldAlert className="mr-1 h-3.5 w-3.5" />
          Vulnerable
        </Button>
      </div>
    </div>
  );
}