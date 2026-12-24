import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import RulesForm from "@/components/rules/RulesForm";
import { loadSystem } from "@/lib/systemStore";
import { SYSTEM_DEFAULTS } from "@/lib/systemDefaults";

export const Route = createFileRoute("/_authed/rules")({
  ssr: false,
  component: RulesPage,
  head: () => ({ meta: [{ title: "Rules — System Forge" }] }),
});

const ENGINE = [
  ["Max HP", "(5 × Strength die) + (15 × Strength modifier)"],
  ["Max Mana", "(5 × Intelligence die) + (10 × Intelligence modifier) − Reserve"],
  ["Damage Avoidance", "Agility die + Agility modifier + Armor"],
  ["Movement", "30 + (5 × Agility modifier) − (5 × Armor)"],
  ["Attack roll", "Attribute die + modifier, hit if ≥ target's DA"],
  ["Damage", "(roll + skill bonus) × overload multiplier"],
  ["Overload", "Beating the DA by 10 doubles damage, 20 triples it, and so on"],
  ["Surge", "Rolling the highest number on a die rolls it again and adds the result"],
  ["Check", "Roll two attribute dice, keep the highest, add the modifier"],
];

function RulesPage() {
  const [system, setSystem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSystem()
      .then(setSystem)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="py-24 text-center text-sm text-muted-foreground">Loading your rules…</p>;
  }

  const initial = system
    ? {
        id: system.id,
        title: system.title || "",
        system_id: system.system_id || "",
        version: system.version || "0.1.0",
        author: system.author || "",
        description: system.description || "",
      }
    : { ...SYSTEM_DEFAULTS };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="font-heading text-2xl text-foreground">Rules</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your package identity, plus the Codeword: Hero math the sheet runs on.
        </p>
      </header>

      <RulesForm
        key={system?.id || "new"}
        initial={initial}
        onSaved={(saved) => setSystem({ ...saved, id: saved.id || system?.id })}
      />

      <section className="rounded-xl border border-border bg-card/50 p-4">
        <h2 className="font-heading text-base text-foreground">Combat engine</h2>
        <p className="text-xs text-muted-foreground">
          Read straight from your manifest — the sheet and the Foundry package both use it.
        </p>
        <dl className="mt-3 space-y-2">
          {ENGINE.map(([label, formula]) => (
            <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/50 pb-1.5 last:border-0">
              <dt className="text-sm text-foreground">{label}</dt>
              <dd className="font-mono text-[11px] text-muted-foreground">{formula}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}