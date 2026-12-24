import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import HeroSheet from "@/components/sheet/HeroSheet";
import SkillList from "@/components/sheet/SkillList";
import RollConsole from "@/components/sheet/RollConsole";
import RollResult from "@/components/sheet/RollResult";
import RollLog from "@/components/sheet/RollLog";
import { Button } from "@/components/ui/button";
import { attackFrom, createHeroDefaults, deriveStats } from "@/lib/heroRules";

export const Route = createFileRoute("/_authed/")({
  ssr: false,
  validateSearch: (search) => ({
    character: typeof search.character === "string" ? search.character : undefined,
  }),
  component: SheetPage,
  head: () => ({ meta: [{ title: "Character sheet — System Forge" }] }),
});

const payloadFrom = (hero) => ({
  name: hero.name || "Unnamed hero",
  concept: hero.concept || "",
  level: Number(hero.level) || 1,
  strength_die: hero.strength_die || "1d4",
  strength_mod: Number(hero.strength_mod) || 0,
  agility_die: hero.agility_die || "1d4",
  agility_mod: Number(hero.agility_mod) || 0,
  intelligence_die: hero.intelligence_die || "1d4",
  intelligence_mod: Number(hero.intelligence_mod) || 0,
  armor: Number(hero.armor) || 0,
  initiative: Number(hero.initiative) || 0,
  hp_current: Number(hero.hp_current) || 0,
  hp_temp: Number(hero.hp_temp) || 0,
  mana_current: Number(hero.mana_current) || 0,
  mana_reserve: Number(hero.mana_reserve) || 0,
  vulnerable: Boolean(hero.vulnerable),
  statuses: hero.statuses || [],
  skills: (hero.skills || []).map((skill) => ({
    name: skill.name || "",
    attribute: skill.attribute || "strength",
    damage_bonus: Number(skill.damage_bonus) || 0,
    mana_cost: Number(skill.mana_cost) || 0,
  })),
  notes: hero.notes || "",
});

function SheetPage() {
  const { character: characterParam } = Route.useSearch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [characters, setCharacters] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [rolls, setRolls] = useState([]);
  const [targetDa, setTargetDa] = useState(4);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.entities.Character.list({ sort: "-updated_date" })
      .then((page) => {
        if (!alive) return;
        const list = page.items || [];
        setCharacters(list);
        const wanted =
          characterParam && list.some((item) => item.id === characterParam)
            ? characterParam
            : list[0]?.id ?? null;
        setActiveId(wanted);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [characterParam]);

  const active = characters.find((item) => item.id === activeId) || null;

  useEffect(() => {
    setDraft(active ? { ...createHeroDefaults(), ...active } : null);
    setRolls([]);
  }, [active]);

  const patch = (updates) => setDraft((prev) => ({ ...prev, ...updates }));

  const toggleStatus = (key) =>
    setDraft((prev) => {
      const statuses = prev.statuses || [];
      return {
        ...prev,
        statuses: statuses.includes(key)
          ? statuses.filter((entry) => entry !== key)
          : [...statuses, key],
      };
    });

  const applyDamage = (amount) =>
    setDraft((prev) => {
      let remaining = Math.max(0, Number(amount) || 0);
      let temp = Number(prev.hp_temp) || 0;
      const absorbed = Math.min(temp, remaining);
      temp -= absorbed;
      remaining -= absorbed;
      const hp = Math.max(0, (Number(prev.hp_current) || 0) - remaining);
      return { ...prev, hp_temp: temp, hp_current: hp };
    });

  const heal = (amount) =>
    setDraft((prev) => {
      const max = deriveStats(prev).maxHp;
      const healed = (Number(prev.hp_current) || 0) + Math.max(0, Number(amount) || 0);
      return { ...prev, hp_current: Math.min(max, healed) };
    });

  const powerThrough = () =>
    setDraft((prev) => ({ ...prev, hp_current: deriveStats(prev).maxHp, vulnerable: true }));

  const pushRoll = (roll) =>
    setRolls((prev) =>
      [{ ...roll, id: `${Date.now()}-${Math.random().toString(16).slice(2)}` }, ...prev].slice(0, 20)
    );

  const useSkill = (skill) => {
    const cost = Number(skill.mana_cost) || 0;
    if (cost > (Number(draft.mana_current) || 0)) {
      toast.error("Not enough Mana for that skill");
      return;
    }
    const result = attackFrom(draft, skill.attribute, {
      damageBonus: Number(skill.damage_bonus) || 0,
      da: targetDa,
    });
    pushRoll({
      kind: "attack",
      label: skill.name || "Skill",
      attribute: skill.attribute,
      damageBonus: Number(skill.damage_bonus) || 0,
      da: Number(targetDa) || 0,
      manaCost: cost,
      ...result,
    });
    if (cost) {
      setDraft((prev) => ({
        ...prev,
        mana_current: Math.max(0, (Number(prev.mana_current) || 0) - cost),
      }));
    }
  };

  const createHero = async () => {
    setBusy(true);
    try {
      const created = await base44.entities.Character.create(createHeroDefaults());
      navigate({ to: "/", search: { character: created.id } });
      setCharacters((prev) => [created, ...prev]);
      setActiveId(created.id);
    } catch (error) {
      toast.error(error?.message || "Could not create a hero");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const payload = payloadFrom(draft);
      const updated = await base44.entities.Character.update(active.id, payload);
      setCharacters((prev) =>
        prev.map((item) => (item.id === active.id ? { ...item, ...payload, ...(updated || {}) } : item))
      );
      toast.success("Hero saved");
    } catch (error) {
      toast.error(error?.message || "Could not save this hero");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="py-24 text-center text-sm text-muted-foreground">Loading your sheet…</p>;
  }

  if (!characters.length) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
        <p className="font-heading text-lg text-foreground">Start your first Hero</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Level 1, 20 HP, 20 Mana, DA 4 and 30 ft of movement — all from the Codeword: Hero rules.
        </p>
        <Button className="mt-4" onClick={createHero} disabled={busy}>
          Create a hero
        </Button>
      </div>
    );
  }

  if (!draft || !active) {
    return <p className="py-24 text-center text-sm text-muted-foreground">Loading your sheet…</p>;
  }

  const stats = deriveStats(draft);
  const collapsed = (Number(draft.hp_current) || 0) <= 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="character-picker" className="text-xs uppercase tracking-wider text-muted-foreground">
            Hero
          </label>
          <select
            id="character-picker"
            value={activeId || ""}
            onChange={(event) => {
              setActiveId(event.target.value);
              navigate({ to: "/", search: { character: event.target.value } });
            }}
            className="h-9 rounded-md border border-input bg-card px-2 text-sm text-foreground"
          >
            {characters.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name || "Untitled"}
              </option>
            ))}
          </select>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/characters">Manage heroes</Link>
        </Button>
        <Button size="sm" className="ml-auto" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save hero"}
        </Button>
      </div>

      {collapsed ? (
        draft.vulnerable ? (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            At 0 HP while Vulnerable — this Hero dies unless they surrender.
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3">
            <p className="text-sm text-foreground">
              You collapse at 0 HP. Power through to recover all HP and become Vulnerable — Mana is
              not recovered.
            </p>
            <Button size="sm" onClick={powerThrough}>
              Power through
            </Button>
          </div>
        )
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <HeroSheet
            hero={draft}
            stats={stats}
            onChange={patch}
            onDamage={applyDamage}
            onHeal={heal}
            onToggleStatus={toggleStatus}
          />
          <SkillList
            skills={draft.skills || []}
            onChange={(skills) => patch({ skills })}
            onUse={useSkill}
          />
        </div>

        <div className="space-y-4">
          <RollConsole
            hero={draft}
            targetDa={targetDa}
            onTargetDaChange={setTargetDa}
            onRoll={pushRoll}
          />
          <RollResult roll={rolls[0]} />
          <RollLog rolls={rolls} />
        </div>
      </div>
    </div>
  );
}