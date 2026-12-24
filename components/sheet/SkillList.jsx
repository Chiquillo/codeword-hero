import { Plus, Swords, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ATTRIBUTES = [
  { key: "strength", label: "Strength" },
  { key: "agility", label: "Agility" },
  { key: "intelligence", label: "Intelligence" },
];

export default function SkillList({ skills, onChange, onUse }) {
  const update = (index, patch) =>
    onChange(skills.map((skill, i) => (i === index ? { ...skill, ...patch } : skill)));
  const remove = (index) => onChange(skills.filter((_, i) => i !== index));
  const add = () =>
    onChange([
      ...skills,
      { name: "", attribute: "strength", damage_bonus: 0, mana_cost: 0 },
    ]);

  return (
    <section className="rounded-xl border border-border bg-card/50 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-base text-foreground">Skills</h2>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          mana is spent on use
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {skills.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
            Add your class skills — each rolls its attribute die and deals its damage bonus.
          </p>
        ) : null}

        {skills.map((skill, index) => (
          <div key={index} className="space-y-1.5 rounded-lg border border-border/70 bg-card/60 p-2">
            <div className="flex items-center gap-1.5">
              <Input
                value={skill.name || ""}
                onChange={(event) => update(index, { name: event.target.value })}
                placeholder="Skill name"
                className="h-8 flex-1"
              />
              <select
                value={skill.attribute}
                onChange={(event) => update(index, { attribute: event.target.value })}
                className="h-8 rounded border border-input bg-card px-1.5 text-xs text-foreground"
              >
                {ATTRIBUTES.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <label className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                Dmg
                <input
                  type="number"
                  value={skill.damage_bonus ?? 0}
                  onChange={(event) => update(index, { damage_bonus: Number(event.target.value) })}
                  className="h-7 w-12 rounded border border-input bg-card px-1 font-mono text-xs text-foreground"
                />
              </label>
              <label className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                Mana
                <input
                  type="number"
                  value={skill.mana_cost ?? 0}
                  onChange={(event) => update(index, { mana_cost: Number(event.target.value) })}
                  className="h-7 w-12 rounded border border-input bg-card px-1 font-mono text-xs text-foreground"
                />
              </label>
              <Button size="sm" variant="outline" className="ml-auto h-7" onClick={() => onUse(skill)}>
                <Swords className="mr-1 h-3 w-3" /> Roll
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                aria-label="Remove skill"
                onClick={() => remove(index)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={add}>
        <Plus className="mr-1 h-3.5 w-3.5" /> Add skill
      </Button>
    </section>
  );
}