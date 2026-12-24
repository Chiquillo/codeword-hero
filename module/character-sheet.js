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
  const hp = system.hp || {};
  const mana = system.mana || {};
  const reserve = Number(mana.reserve) || 0;
  const statuses = system.statuses || {};

  const maxHp = 5 * dieProfile(strength.die).sides + 15 * (Number(strength.mod) || 0) + (Number(hp.amulet) || 0);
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
      width: 720,
      height: 780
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
    context.skillRows = (this.actor.system.skills || []).map(function (skill, index) {
      const match = ATTRIBUTES.find(function (attribute) { return attribute.key === skill.attribute; });
      return {
        index: index,
        slot: skill.slot || "Skill " + (index + 1),
        name: skill.name || "",
        rank: Number(skill.rank) || 0,
        type: skill.type || "Activation",
        mana: Number(skill.mana) || 0,
        damage_bonus: Number(skill.damage_bonus) || 0,
        attribute: skill.attribute || "strength",
        attributeLabel: match ? match.label : skill.attribute,
        description: skill.description || ""
      };
    });
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);
    html.find(".roll-attack, .roll-skill").on("click", this._onRoll.bind(this));
  }

  async _onRoll(event) {
    event.preventDefault();
    const data = event.currentTarget.dataset;
    const system = this.actor.system;
    const values = system.attributes || {};
    const statuses = system.statuses || {};

    let attributeKey = data.attribute;
    let damageBonus = 0;
    let manaCost = 0;
    let label = "";

    if (data.skill !== undefined) {
      const skill = (system.skills || [])[Number(data.skill)];
      if (!skill) return;
      attributeKey = skill.attribute || "strength";
      damageBonus = Number(skill.damage_bonus) || 0;
      manaCost = Number(skill.mana) || 0;
      label = skill.name || skill.slot || "Skill";
      if (manaCost > Number((system.mana || {}).value || 0)) {
        ui.notifications.warn("Not enough Mana for " + label);
        return;
      }
    } else {
      const attribute = ATTRIBUTES.find(function (item) { return item.key === attributeKey; });
      label = (attribute ? attribute.label : attributeKey) + " attack";
    }

    const entry = values[attributeKey] || {};
    const total = rollAttribute(entry.die || "1d4", entry.mod, Boolean(statuses.blinded));
    const da = Number(system.target_da) || 0;
    const hit = total >= da;
    const excess = total - da;
    const multiplier = hit ? 1 + Math.floor(Math.max(excess, 0) / 10) : 0;
    const damage = hit ? (total + damageBonus) * multiplier : 0;

    const lines = [];
    lines.push("<h3>" + label + "</h3>");
    lines.push("<p>Roll: <strong>" + total + "</strong>" + (statuses.blinded ? " (halved — blinded)" : "") + "</p>");
    if (hit) {
      lines.push(
        "<p><strong>Hit</strong> vs DA " + da + " · " + damage + " damage" +
        (multiplier > 1 ? " (overload x" + multiplier + ")" : "") + "</p>"
      );
    } else {
      lines.push("<p><strong>Miss</strong> vs DA " + da + "</p>");
    }
    if (manaCost > 0) lines.push("<p>" + manaCost + " Mana spent</p>");

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      content: "<div class='codeword-hero roll'>" + lines.join("") + "</div>"
    });

    if (manaCost > 0) {
      const remaining = Math.max(0, Number((system.mana || {}).value || 0) - manaCost);
      await this.actor.update({ "system.mana.value": remaining });
    }
  }
}

Hooks.once("init", () => {
  Actors.unregisterSheet("core", ActorSheet);
  Actors.registerSheet(SYSTEM_ID, CodewordHeroSheet, {
    makeDefault: true,
    label: "Codeword: Hero"
  });
});
