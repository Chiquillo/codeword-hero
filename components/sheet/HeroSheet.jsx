import AttributeCard from "./AttributeCard";
import DerivedStats from "./DerivedStats";
import ResourceTracker from "./ResourceTracker";
import StatusChips from "./StatusChips";
import { Input } from "@/components/ui/input";

const ATTRIBUTES = [
  { key: "strength", label: "Strength" },
  { key: "agility", label: "Agility" },
  { key: "intelligence", label: "Intelligence" },
];

export default function HeroSheet({ hero, stats, onChange, onDamage, onHeal, onToggleStatus }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card/50 p-4">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Hero</p>
        <Input
          value={hero.name || ""}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="Hero name"
          className="h-11 border-0 bg-transparent px-0 font-heading text-2xl focus-visible:ring-0"
        />
        <div className="flex items-center gap-2">
          <Input
            value={hero.concept || ""}
            onChange={(event) => onChange({ concept: event.target.value })}
            placeholder="Class & specialization"
            className="h-8 border-0 bg-transparent px-0 text-sm text-muted-foreground focus-visible:ring-0"
          />
          <label className="flex shrink-0 items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            Lv
            <input
              type="number"
              value={hero.level ?? 1}
              onChange={(event) => onChange({ level: Number(event.target.value) })}
              className="h-7 w-12 rounded border border-input bg-card px-1 text-center font-mono text-xs text-foreground"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ATTRIBUTES.map((attribute) => (
          <AttributeCard
            key={attribute.key}
            label={attribute.label}
            die={hero[`${attribute.key}_die`] || "1d4"}
            modifier={Number(hero[`${attribute.key}_mod`]) || 0}
            onDieChange={(die) => onChange({ [`${attribute.key}_die`]: die })}
            onModChange={(mod) => onChange({ [`${attribute.key}_mod`]: mod })}
          />
        ))}
      </div>

      <DerivedStats stats={stats} hero={hero} onChange={onChange} />

      <ResourceTracker
        hero={hero}
        stats={stats}
        onChange={onChange}
        onDamage={onDamage}
        onHeal={onHeal}
      />

      <StatusChips statuses={hero.statuses || []} onToggle={onToggleStatus} />
    </section>
  );
}