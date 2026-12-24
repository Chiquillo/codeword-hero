// Codeword: Hero rules engine — attribute dice, derived stats, surges, overload.

export const DIE_STEPS = ["1d4", "1d6", "1d8", "1d10", "1d12", "2d12"];

export const STATUSES = [
  { key: "distracted", label: "Distracted", note: "No allies within 5 ft, or sitting out a distraction round." },
  { key: "stunned", label: "Stunned", note: "Movement 10 ft, DA halved (rounded down)." },
  { key: "snared", label: "Snared", note: "Movement 0. Strength or Agility check to break free." },
  { key: "blinded", label: "Blinded", note: "Movement halved, attack rolls halved (rounded down)." },
];

export function dieProfile(label) {
  const match = String(label || "1d4").match(/^(\d*)d(\d+)$/i);
  if (!match) return { label: "1d4", sides: 4, count: 1 };
  return {
    label: String(label),
    sides: Number(match[2]) || 4,
    count: Math.min(Math.max(Number(match[1]) || 1, 1), 2),
  };
}

export function attributeScore(label) {
  return dieProfile(label).sides;
}

export function createHeroDefaults(name = "New hero") {
  return {
    name,
    concept: "",
    level: 1,
    strength_die: "1d4",
    strength_mod: 0,
    agility_die: "1d4",
    agility_mod: 0,
    intelligence_die: "1d4",
    intelligence_mod: 0,
    armor: 0,
    initiative: 2,
    hp_current: 20,
    hp_temp: 0,
    mana_current: 20,
    mana_reserve: 0,
    vulnerable: false,
    statuses: [],
    skills: [],
    notes: "",
  };
}

export function deriveStats(hero) {
  const str = attributeScore(hero.strength_die);
  const agi = attributeScore(hero.agility_die);
  const int = attributeScore(hero.intelligence_die);
  const strMod = Number(hero.strength_mod) || 0;
  const agiMod = Number(hero.agility_mod) || 0;
  const intMod = Number(hero.intelligence_mod) || 0;
  const armor = Number(hero.armor) || 0;
  const reserve = Number(hero.mana_reserve) || 0;
  const statuses = hero.statuses || [];

  const maxHp = 5 * str + 15 * strMod;
  const maxMana = Math.max(0, 5 * int + 10 * intMod - reserve);

  let da = agi + agiMod + armor;
  if (statuses.includes("stunned")) da = Math.floor(da / 2);

  let movement = 30 + 5 * agiMod - 5 * armor;
  if (statuses.includes("snared")) {
    movement = 0;
  } else {
    if (statuses.includes("stunned")) movement = Math.min(movement, 10);
    if (statuses.includes("blinded")) movement = Math.floor(movement / 2);
  }

  return { maxHp, maxMana, da, movement: Math.max(0, movement) };
}

function rollDie(sides) {
  const faces = [1 + Math.floor(Math.random() * sides)];
  while (faces[faces.length - 1] === sides && faces.length < 40) {
    faces.push(1 + Math.floor(Math.random() * sides));
  }
  return {
    sides,
    faces,
    total: faces.reduce((sum, face) => sum + face, 0),
    surges: faces.length - 1,
  };
}

// Rolls the attribute's die (surges explode), keeps the highest die for 2d12.
export function rollAttribute(die, modifier = 0, { halve = false, count = 0 } = {}) {
  const profile = dieProfile(die);
  const dice = Array.from({ length: count || profile.count }, () => rollDie(profile.sides));
  let best = 0;
  dice.forEach((rolled, index) => {
    if (rolled.total > dice[best].total) best = index;
  });
  const kept = dice[best];
  const raw = kept.total + (Number(modifier) || 0);
  return {
    dice,
    keptIndex: best,
    modifier: Number(modifier) || 0,
    raw,
    total: halve ? Math.floor(raw / 2) : raw,
    halved: halve,
    surges: dice.reduce((sum, rolled) => sum + rolled.surges, 0),
  };
}

export function rollCheck(die, modifier = 0) {
  return rollAttribute(die, modifier, { count: 2 });
}

export function resolveAttack({ total, da, damageBonus = 0 }) {
  const target = Number(da) || 0;
  const hit = total >= target;
  const excess = total - target;
  const multiplier = hit ? 1 + Math.floor(Math.max(excess, 0) / 10) : 0;
  const damage = hit ? (total + (Number(damageBonus) || 0)) * multiplier : 0;
  return { hit, excess, multiplier, damage };
}

export function attackFrom(hero, attributeKey, { damageBonus = 0, da = 0 } = {}) {
  const die = hero[`${attributeKey}_die`];
  const modifier = hero[`${attributeKey}_mod`];
  const halved = (hero.statuses || []).includes("blinded");
  const roll = rollAttribute(die, modifier, { halve: halved });
  return { ...roll, ...resolveAttack({ total: roll.total, da, damageBonus }) };
}