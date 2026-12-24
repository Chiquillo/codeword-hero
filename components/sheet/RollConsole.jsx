import { useState } from "react";
import { Dices, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { attackFrom, rollAttribute, rollCheck } from "@/lib/heroRules";

const ATTRIBUTES = [
  { key: "strength", label: "Strength" },
  { key: "agility", label: "Agility" },
  { key: "intelligence", label: "Intelligence" },
];

const labelFor = (key) => ATTRIBUTES.find((attribute) => attribute.key === key)?.label || key;

export default function RollConsole({ hero, targetDa, onTargetDaChange, onRoll }) {
  const [attribute, setAttribute] = useState("strength");
  const [damageBonus, setDamageBonus] = useState(0);
  const [opponent, setOpponent] = useState(0);

  const attack = () => {
    const result = attackFrom(hero, attribute, { damageBonus, da: targetDa });
    onRoll({
      kind: "attack",
      label: `${labelFor(attribute)} attack`,
      attribute,
      damageBonus,
      da: Number(targetDa) || 0,
      ...result,
    });
  };

  const contested = () => {
    const halved = (hero.statuses || []).includes("blinded");
    const roll = rollAttribute(hero[`${attribute}_die`], hero[`${attribute}_mod`], { halve: halved });
    const target = Number(opponent) || 0;
    onRoll({
      kind: "contested",
      label: `Contested ${labelFor(attribute)}`,
      attribute,
      opponent: target,
      success: roll.total >= target,
      ...roll,
    });
  };

  const check = () => {
    const roll = rollCheck(hero[`${attribute}_die`], hero[`${attribute}_mod`]);
    onRoll({ kind: "check", label: `${labelFor(attribute)} check`, attribute, ...roll });
  };

  return (
    <section className="rounded-xl border border-border bg-card/50 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-base text-foreground">Roll</h2>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          surge on max
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Attribute</span>
          <select
            value={attribute}
            onChange={(event) => setAttribute(event.target.value)}
            className="h-8 w-full rounded border border-input bg-card px-1.5 text-sm text-foreground"
          >
            {ATTRIBUTES.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Target DA</span>
          <input
            type="number"
            value={targetDa}
            onChange={(event) => onTargetDaChange(Number(event.target.value))}
            className="h-8 w-full rounded border border-input bg-card px-2 font-mono text-sm text-foreground"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Damage bonus</span>
          <input
            type="number"
            value={damageBonus}
            onChange={(event) => setDamageBonus(Number(event.target.value))}
            className="h-8 w-full rounded border border-input bg-card px-2 font-mono text-sm text-foreground"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Opponent roll</span>
          <input
            type="number"
            value={opponent}
            onChange={(event) => setOpponent(Number(event.target.value))}
            className="h-8 w-full rounded border border-input bg-card px-2 font-mono text-sm text-foreground"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={attack}>
          <Swords className="mr-1 h-3.5 w-3.5" /> Attack roll
        </Button>
        <Button size="sm" variant="outline" onClick={contested}>
          Contested
        </Button>
        <Button size="sm" variant="ghost" onClick={check}>
          <Dices className="mr-1 h-3.5 w-3.5" /> Check
        </Button>
      </div>
    </section>
  );
}