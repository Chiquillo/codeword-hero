const SYSTEM_ID = "codeword-hero";
const ATTRIBUTES = [
  { key: "strength", label: "Strength" },
  { key: "agility", label: "Agility" },
  { key: "intelligence", label: "Intelligence" }
];

function dieProfile(label) {
  const parts = String(label || "1d4").split("d");
  return {
    sides: Number(parts[1]) || 4,
    count: Math.min(Math.max(Number(parts[0]) || 1, 1), 2)
  };
}

function rollDie(sides) {
  const faces = [1 + Math.floor(Math.random() * sides)];
  while (faces[faces.length - 1] === sides && faces.length < 40) {
    faces.push(1 + Math.floor(Math.random() * sides));
  }
  return faces.reduce(function (sum, face) { return sum + face; }, 0);
}

function rollAttribute(die, modifier, halve) {
  const profile = dieProfile(die);
  let best = 0;
  for (let i = 0; i < profile.count; i += 1) {
    const rolled = rollDie(profile.sides);
    if (rolled > best) best = rolled;
  }
  const raw = best + (Number(modifier) || 0);
  return halve ? Math.floor(raw / 2) : raw;
}

function deriveStats(system) {
  const attributes = system.attributes || {};
  const strength = attributes.strength || {};
  const agility = attributes.agility || {};
  const intelligence = attributes.intelligence || {};
  const armor = Number(system.armor) || 0;
  const reserve = Number((system.mana || {}).reserve) || 0;
  const statuses = system.statuses || {};

  const maxHp = 5 * dieProfile(strength.die).sides + 15 * (Number(strength.mod) || 0);
  const maxMana = Math.max(
    0,
    5 * dieProfile(intelligence.die).sides + 10 * (Number(intelligence.mod) || 0) - reserve
  );

  let da = dieProfile(agility.die).sides + (Number(agility.mod) || 0) + armor;
  if (statuses.stunned) da = Math.floor(da / 2);

  let movement = 30 + 5 * (Number(agility.mod) || 0) - 5 * armor;
  if (statuses.snared) {
    movement = 0;
  } else {
    if (statuses.stunned) movement = Math.min(movement, 10);
    if (statuses.blinded) movement = Math.floor(movement / 2);
  }

  return { maxHp: maxHp, maxMana: maxMana, da: da, movement: Math.max(0, movement) };
}

class CodewordHeroSheet extends ActorSheet {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: [SYSTEM_ID, "sheet", "actor", "character"],
      template: "systems/" + SYSTEM_ID + "/templates/actor/character-sheet.html",
      width: 640,
      height: 720
    });
  }

  getData() {
    const context = super.getData();
    context.system = this.actor.system;
    context.stats = deriveStats(this.actor.system);
    const attributes = this.actor.system.attributes || {};
    context.attributeRows = ATTRIBUTES.map(function (attribute) {
      const entry = attributes[attribute.key] || {};
      return {
        key: attribute.key,
        label: attribute.label,
        die: entry.die || "1d4",
        mod: Number(entry.mod) || 0
      };
    });
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);
    html.find(".roll-attack").on("click", this._onAttack.bind(this));
  }

  async _onAttack(event) {
    event.preventDefault();
    const key = event.currentTarget.dataset.attribute;
    const system = this.actor.system;
    const entry = (system.attributes || {})[key] || {};
    const halved = Boolean(system.statuses && system.statuses.blinded);
    const total = rollAttribute(entry.die || "1d4", entry.mod, halved);
    const da = Number(system.target_da) || 0;
    const hit = total >= da;
    const excess = total - da;
    const multiplier = hit ? 1 + Math.floor(Math.max(excess, 0) / 10) : 0;
    const damage = hit ? total * multiplier : 0;
    const attribute = ATTRIBUTES.find(function (item) { return item.key === key; });

    const lines = [];
    lines.push("<h3>" + (attribute ? attribute.label : key) + " attack</h3>");
    lines.push("<p>Roll: <strong>" + total + "</strong>" + (halved ? " (halved — blinded)" : "") + "</p>");
    if (hit) {
      lines.push(
        "<p><strong>Hit</strong> vs DA " + da + " · " + damage + " damage" +
        (multiplier > 1 ? " (overload x" + multiplier + ")" : "") + "</p>"
      );
    } else {
      lines.push("<p><strong>Miss</strong> vs DA " + da + "</p>");
    }

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      content: "<div class='codeword-hero roll'>" + lines.join("") + "</div>"
    });
  }
}

Hooks.once("init", () => {
  Actors.unregisterSheet("core", ActorSheet);
  Actors.registerSheet(SYSTEM_ID, CodewordHeroSheet, {
    makeDefault: true,
    label: "Codeword: Hero"
  });
});
