const SYSTEM_ID = "codeword-hero";
const SKILL_SLOTS = ["Skill 1","Skill 2","Skill 3","Ultimate 1"];
const PASSIVE_LEVELS = [2,3,4,5,6,7,8,9,10,11,12,13,14,15];
const RACIAL_LEVELS = [1,5,9,13];
const SPECIALIZATIONS = ["Assassin","Astrologer","Blade","Bloodseeker","Brawler","Divine","Dragon","Herbalist","Heretic","Investigator","Magus","Musician","Painter","Phoenix","Protector","Psychic","Rain Dancer","Shadow","Shaman","Summoner","Tactician","Vanguard"];
const ATTRIBUTES = [
  { key: "strength", label: "STR" },
  { key: "agility", label: "AGI" },
  { key: "intelligence", label: "INT" }
];

function dieProfile(label) {
  const parts = String(label || "1d4").split("d");
  return {
    sides: Number(parts[1]) || 4,
    count: Math.min(Math.max(Number(parts[0]) || 1, 1), 2)
  };
}

async function rollOne(sides) {
  const roll = new Roll("1d" + sides + "x");
  await roll.evaluate();
  const die = roll.dice && roll.dice[0];
  const faces = die
    ? die.results.map(function (result) { return result.result; })
    : [roll.total];
  return {
    sides: sides,
    faces: faces,
    total: roll.total,
    surges: Math.max(0, faces.length - 1),
    roll: roll
  };
}

async function rollAttribute(die, modifier, halve) {
  const profile = dieProfile(die);
  const dice = [];
  let best = 0;
  for (let i = 0; i < profile.count; i += 1) {
    const rolled = await rollOne(profile.sides);
    dice.push(rolled);
    if (rolled.total > dice[best].total) best = i;
  }
  const kept = dice[best];
  const raw = kept.total + (Number(modifier) || 0);
  return {
    dice: dice,
    rolls: dice.map(function (entry) { return entry.roll; }),
    keptIndex: best,
    modifier: Number(modifier) || 0,
    raw: raw,
    total: halve ? Math.floor(raw / 2) : raw,
    halved: Boolean(halve),
    surges: dice.reduce(function (sum, entry) { return sum + entry.surges; }, 0)
  };
}

function rollBreakdown(roll) {
  const dice = roll.dice || [];
  if (!dice.length) return "";
  const pieces = dice.map(function (die, index) {
    const base = "d" + die.sides + " " + die.faces.join(" + ") + (die.faces.length > 1 ? " = " + die.total : "");
    return index === roll.keptIndex ? base : base + " (dropped)";
  });
  const modifier = Number(roll.modifier) || 0;
  const modText = modifier ? (modifier > 0 ? " + " + modifier : " - " + Math.abs(modifier)) : "";
  const halveText = roll.halved ? " → halved " + roll.total : "";
  const finalTotal = roll.halved ? roll.raw : roll.total;
  if (dice.length === 1) {
    if (!modifier && !roll.halved) return pieces[0];
    return pieces[0] + modText + " = " + finalTotal + halveText;
  }
  return pieces.join(" · ") + " · kept " + (dice[roll.keptIndex] || dice[0]).total + modText + " = " + finalTotal + halveText;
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
  const amuletMana = Number(mana.amulet) || 0;
  const statuses = system.statuses || {};

  const maxHp = 5 * dieProfile(strength.die).sides + 15 * (Number(strength.mod) || 0) + (Number(hp.amulet) || 0);
  const maxMana = Math.max(
    0,
    5 * dieProfile(intelligence.die).sides + 10 * (Number(intelligence.mod) || 0) - reserve + amuletMana
  );

  let da = dieProfile(agility.die).sides + (Number(agility.mod) || 0) + armor;
  if (statuses.stunned) da = Math.floor(da / 2);

  const initiative = Math.floor(dieProfile(agility.die).sides / 2) + (Number(agility.mod) || 0);

  let movement = 30 + 5 * (Number(agility.mod) || 0) - 5 * armor;
  if (statuses.snared) {
    movement = 0;
  } else {
    if (statuses.stunned) movement = Math.min(movement, 10);
    if (statuses.blinded) movement = Math.floor(movement / 2);
  }

  return {
    maxHp: maxHp,
    maxMana: maxMana,
    da: da,
    initiative: initiative,
    movement: Math.max(0, movement)
  };
}

const LIST_SELECTOR =
  '[name^="system.skills."], [name^="system.passives."], [name^="system.racial_bonuses."], [name^="system.items."]';

function readField(form, key, index, field) {
  const input = form.querySelector('[name="system.' + key + '.' + index + '.' + field + '"]');
  return input ? input.value : "";
}

function targetDa() {
  const targeted = Array.from(game.user.targets || []);
  const token = targeted[0];
  const actor = token && token.actor;
  if (!actor || !actor.system) return 0;
  return deriveStats(actor.system).da;
}

function targetName() {
  const targeted = Array.from(game.user.targets || []);
  const token = targeted[0];
  const actor = token && token.actor;
  return actor ? actor.name : "";
}

function normalizeSystem(system) {
  const source = system || {};
  const skills = Array.isArray(source.skills) ? source.skills : [];
  const passives = Array.isArray(source.passives) ? source.passives : [];
  const bonuses = Array.isArray(source.racial_bonuses) ? source.racial_bonuses : [];

  source.skills = SKILL_SLOTS.map(function (slot, index) {
    const entry = skills[index] || {};
    return {
      slot: slot,
      name: entry.name || "",
      rank: Number(entry.rank) || 0,
      type: entry.type || "Activation",
      mana: Number(entry.mana) || 0,
      range: entry.range || "",
      description: entry.description || ""
    };
  });

  source.passives = PASSIVE_LEVELS.map(function (level) {
    const entry = passives.find(function (item) { return Number(item && item.level) === level; }) || {};
    return { level: level, name: entry.name || "", description: entry.description || "" };
  });

  source.racial_bonuses = RACIAL_LEVELS.map(function (level) {
    const entry = bonuses.find(function (item) { return Number(item && item.level) === level; }) || {};
    return { level: level, name: entry.name || "", description: entry.description || "" };
  });

  if (!Array.isArray(source.items)) source.items = [];
  if (!source.currency) source.currency = { type: "Ether", amount: "" };
  if (!source.currency.type) source.currency.type = "Ether";
  if (source.currency.amount === undefined || source.currency.amount === null) source.currency.amount = "";
  if (!source.hp) source.hp = { value: 0, temp: 0, amulet: 0 };
  if (!source.mana) source.mana = { value: 0, reserve: 0, amulet: 0 };
  if (source.mana.amulet === undefined) source.mana.amulet = 0;
  if (!source.statuses) source.statuses = { stunned: false, blinded: false, snared: false };
  if (source.notes === undefined || source.notes === null) source.notes = "";

  return source;
}

function escapeHtml(value) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
    context.system = normalizeSystem(foundry.utils.deepClone(this.actor.system));
    context.stats = deriveStats(context.system);
    context.system.hp.value = Math.max(0, Math.min(Number(context.system.hp.value) || 0, context.stats.maxHp));
    context.system.mana.value = Math.max(
      0,
      Math.min(Number(context.system.mana.value) || 0, context.stats.maxMana)
    );
    const attributes = context.system.attributes || {};
    context.attributeRows = ATTRIBUTES.map(function (attribute) {
      const entry = attributes[attribute.key] || {};
      return {
        key: attribute.key,
        label: attribute.label,
        die: entry.die || "1d4",
        mod: Number(entry.mod) || 0
      };
    });
    context.specializations = SPECIALIZATIONS;
    context.skillRows = (context.system.skills || []).map(function (skill, index) {
      return {
        index: index,
        slot: skill.slot || "Skill " + (index + 1),
        name: skill.name || "",
        rank: Number(skill.rank) || 0,
        type: skill.type || "Activation",
        mana: Number(skill.mana) || 0,
        range: skill.range || "",
        description: skill.description || ""
      };
    });
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);
    html.find(".roll-attack").on("click", this._onRoll.bind(this));
    html.find(".item-delete").on("click", this._onDeleteItem.bind(this));
    html.find(".use-skill").on("click", this._onUseSkill.bind(this));
    html.on(
      "change",
      'input[name="system.hp.value"], input[name="system.mana.value"]',
      this._onClampResource.bind(this)
    );
    html.on("change", LIST_SELECTOR, this._onListChange.bind(this));
  }

  _collectLists(form) {
    if (!form || !form.querySelector) return null;

    const skills = SKILL_SLOTS.map(function (slot, index) {
      return {
        slot: slot,
        name: readField(form, "skills", index, "name"),
        rank: Number(readField(form, "skills", index, "rank")) || 0,
        type: readField(form, "skills", index, "type"),
        mana: Number(readField(form, "skills", index, "mana")) || 0,
        range: readField(form, "skills", index, "range"),
        description: readField(form, "skills", index, "description")
      };
    });

    const passives = PASSIVE_LEVELS.map(function (level, index) {
      return {
        level: level,
        name: readField(form, "passives", index, "name"),
        description: readField(form, "passives", index, "description")
      };
    });

    const racial_bonuses = RACIAL_LEVELS.map(function (level, index) {
      return {
        level: level,
        name: readField(form, "racial_bonuses", index, "name"),
        description: readField(form, "racial_bonuses", index, "description")
      };
    });

    const itemIndexes = [];
    form.querySelectorAll('[name^="system.items."]').forEach(function (node) {
      const match = String(node.name).match(/^system[.]items[.]([0-9]+)[.]/);
      if (match) {
        const index = Number(match[1]);
        if (itemIndexes.indexOf(index) === -1) itemIndexes.push(index);
      }
    });
    const items = itemIndexes
      .sort(function (a, b) { return a - b; })
      .map(function (index) {
        return {
          name: readField(form, "items", index, "name"),
          description: readField(form, "items", index, "description")
        };
      });

    return {
      skills: skills,
      passives: passives,
      racial_bonuses: racial_bonuses,
      items: items
    };
  }

  async _onListChange(event) {
    const form = (event.currentTarget && event.currentTarget.form) || this.form;
    const payload = this._collectLists(form);
    if (!payload) return;
    try {
      await this.actor.update({ system: payload }, { render: false });
    } catch (error) {
      console.error("Codeword: Hero — could not save the list fields", error);
      ui.notifications.error("Codeword: Hero — could not save that field. See the console for details.");
    }
  }

  async _onClampResource(event) {
    const input = event.currentTarget;
    const isHp = input.name === "system.hp.value";
    const stats = deriveStats(normalizeSystem(foundry.utils.deepClone(this.actor.system)));
    const max = isHp ? stats.maxHp : stats.maxMana;
    const value = Number(input.value) || 0;
    const clamped = Math.max(0, Math.min(value, max));
    input.value = clamped;
    if (clamped !== value) {
      await this.actor.update(isHp ? { "system.hp.value": clamped } : { "system.mana.value": clamped });
    }
  }

  async _onDeleteItem(event) {
    event.preventDefault();
    const index = Number(event.currentTarget.dataset.index);
    const items = (this.actor.system.items || []).filter(function (entry, position) {
      return position !== index;
    });
    const removed = (this.actor.system.items || [])[index];
    await this.actor.update({ "system.items": items });
    ui.notifications.info((removed && removed.name ? removed.name : "Item") + " removed from " + this.actor.name + ".");
  }

  async _onUseSkill(event) {
    event.preventDefault();
    const index = Number(event.currentTarget.dataset.index);
    const form = (event.currentTarget && event.currentTarget.form) || this.form;
    const name = readField(form, "skills", index, "name") || "Skill " + (index + 1);
    const type = readField(form, "skills", index, "type");
    const rank = readField(form, "skills", index, "rank");
    const mana = Number(readField(form, "skills", index, "mana")) || 0;
    const range = readField(form, "skills", index, "range");
    const description = readField(form, "skills", index, "description");

    const details = [];
    if (type) details.push(escapeHtml(type));
    if (rank) details.push("Rank " + escapeHtml(rank));
    if (mana > 0) details.push(escapeHtml(mana) + " Mana");
    if (range) details.push(escapeHtml(range));

    const content = [
      "<div class='codeword-hero skill-use'>",
      "<h3>" + escapeHtml(name) + "</h3>",
      details.length ? "<p><strong>" + details.join(" · ") + "</strong></p>" : "",
      description ? "<p>" + escapeHtml(description) + "</p>" : "",
      "</div>"
    ].join("");

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      content: content
    });
  }

  async _onSubmit(event, options = {}) {
    const form = this.form || (event && event.target);
    const payload = this._collectLists(form);
    const listNodes = form && form.querySelectorAll ? form.querySelectorAll(LIST_SELECTOR) : [];
    listNodes.forEach(function (node) { node.disabled = true; });

    let result;
    try {
      result = await super._onSubmit(event, options);
    } finally {
      listNodes.forEach(function (node) { node.disabled = false; });
    }

    if (payload) await this.actor.update({ system: payload });
    return result;
  }

  _skillType(type) {
    const mapped = { Intelligence: "INT", Strength: "STR", Agility: "AGI" };
    return mapped[type] || type || "Activation";
  }

  async _droppedItem(item) {
    if (!item) return null;
    if (item.name || item.system) return item;
    try {
      return await Item.implementation.fromDropData(item);
    } catch (error) {
      return null;
    }
  }

  _droppedKind(source) {
    if (!source) return "";
    if (
      source.type === "skill" ||
      source.type === "passive" ||
      source.type === "racial_bonus" ||
      source.type === "specialization"
    ) {
      return source.type;
    }
    const flag = source.flags && source.flags[SYSTEM_ID];
    if (flag && flag.kind) return flag.kind;
    return source.type === "item" ? "item" : "";
  }

  _dropIndex(event, kind) {
    const selector =
      kind === "skill" ? ".skill[data-index]" : '.list-row[data-kind="' + kind + '"]';
    const element = event && event.target && event.target.closest
      ? event.target.closest(selector)
      : null;
    if (!element) return -1;
    const index = Number(element.dataset.index);
    return Number.isInteger(index) && index >= 0 ? index : -1;
  }

  async _onDropItem(event, item) {
    const source = await this._droppedItem(item);
    const kind = this._droppedKind(source);
    if (!kind || !this.actor.isOwner) return super._onDropItem(event, item);

    const system = normalizeSystem(foundry.utils.deepClone(this.actor.system));
    const flag = (source.flags && source.flags[SYSTEM_ID]) || {};
    const data = flag.data || source.system || {};
    const target = this._dropIndex(event, kind);
    let placed = "";

    if (kind === "skill") {
      const slot = target >= 0 ? system.skills[target] : system.skills.find(function (entry) { return !entry.name; });
      if (!slot) {
        ui.notifications.warn("All four skill slots are full — drop onto a slot to replace it, or clear one first.");
        return false;
      }
      slot.name = source.name || "";
      slot.type = this._skillType(data.type);
      slot.mana = Number(data.mana) || 0;
      slot.range = data.range || "";
      slot.description = data.description || "";
      placed = slot.slot;
    } else if (kind === "passive" || kind === "racial_bonus") {
      const rows = kind === "passive" ? system.passives : system.racial_bonuses;
      const row = target >= 0 ? rows[target] : rows.find(function (entry) { return !entry.name; });
      if (!row) {
        ui.notifications.warn(
          (kind === "passive" ? "Every passive level is filled" : "Every racial bonus slot is filled") +
          " — drop onto a row to replace it, or clear one first."
        );
        return false;
      }
      row.name = source.name || "";
      row.description = data.description || "";
      placed = "the Level " + row.level + (kind === "passive" ? " passive row" : " racial bonus row");
    } else if (kind === "specialization") {
      system.specialization = source.name || "";
      placed = "the Specialization field";
    } else {
      system.items.push({ name: source.name || "", description: data.description || "" });
      placed = "the Items list";
    }

    await this.actor.update({ system: system });
    ui.notifications.info((source.name || "Item") + " → " + placed + " on " + this.actor.name + ".");
    return true;
  }

  async _onRoll(event) {
    event.preventDefault();
    const data = event.currentTarget.dataset;
    const system = this.actor.system;
    const values = system.attributes || {};
    const statuses = system.statuses || {};

    const attributeKey = data.attribute;
    const damageBonus = 0;
    const manaCost = 0;
    const attribute = ATTRIBUTES.find(function (item) { return item.key === attributeKey; });
    const label = (attribute ? attribute.label : attributeKey) + " attack";

    const entry = values[attributeKey] || {};
    const roll = await rollAttribute(entry.die || "1d4", entry.mod, Boolean(statuses.blinded));
    const total = roll.total;
    const da = targetDa();
    const hit = total >= da;
    const excess = total - da;
    const multiplier = hit ? 1 + Math.floor(Math.max(excess, 0) / 10) : 0;
    const base = Math.max(0, total + damageBonus - da);
    const damage = hit ? base * multiplier : 0;

    const lines = [];
    lines.push("<h3>" + label + "</h3>");
    lines.push("<p>Dice: <strong>" + rollBreakdown(roll) + "</strong></p>");
    lines.push("<p>Total: <strong>" + total + "</strong>" + (statuses.blinded ? " (halved — blinded)" : "") + "</p>");
    lines.push("<p>Target: " + (targetName() || "none targeted") + " · DA " + da + "</p>");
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
      content: "<div class='codeword-hero roll'>" + lines.join("") + "</div>",
      rolls: roll.rolls,
      sound: CONFIG.sounds && CONFIG.sounds.dice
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

Hooks.once("ready", async () => {
  if (!game.user.isGM) return;
  const updates = [];
  for (const actor of game.actors) {
    if (actor.type !== "character") continue;
    const normalized = normalizeSystem(foundry.utils.deepClone(actor.system));
    if (JSON.stringify(normalized) !== JSON.stringify(actor.system)) {
      updates.push({ _id: actor.id, system: normalized });
    }
  }
  if (updates.length) {
    await Actor.updateDocuments(updates);
    ui.notifications.info("Codeword: Hero — updated " + updates.length + " character sheet(s) to the current fields.");
  }
});
