import { slugify } from "./slug";

function sheetScript(id, title) {
  return `const SYSTEM_ID = ${JSON.stringify(id)};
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
    label: ${JSON.stringify(title)}
  });
});
`;
}

function sheetTemplate() {
  return `<form class="{{cssClass}}" autocomplete="off">
  <header class="sheet-header">
    <input class="sheet-title" name="name" type="text" value="{{actor.name}}" placeholder="Hero name" />
    <input class="sheet-concept" name="system.concept" type="text" value="{{system.concept}}" placeholder="Class & specialization" />
  </header>

  <section class="stats">
    <div class="stat"><span>{{stats.maxHp}}</span><label>Max HP</label></div>
    <div class="stat"><span>{{stats.maxMana}}</span><label>Max Mana</label></div>
    <div class="stat"><span>{{stats.da}}</span><label>DA</label></div>
    <div class="stat"><span>{{stats.movement}} ft</span><label>Movement</label></div>
  </section>

  <section class="attributes">
    {{#each attributeRows as |attribute|}}
      <div class="attribute">
        <label>{{attribute.label}}</label>
        <input type="text" name="system.attributes.{{attribute.key}}.die" value="{{attribute.die}}" />
        <input type="number" name="system.attributes.{{attribute.key}}.mod" value="{{attribute.mod}}" data-dtype="Number" />
        <button type="button" class="roll-attack" data-attribute="{{attribute.key}}">Attack</button>
      </div>
    {{/each}}
  </section>

  <section class="resources">
    <label>HP <input type="number" name="system.hp.value" value="{{system.hp.value}}" data-dtype="Number" /></label>
    <label>Temp HP <input type="number" name="system.hp.temp" value="{{system.hp.temp}}" data-dtype="Number" /></label>
    <label>Mana <input type="number" name="system.mana.value" value="{{system.mana.value}}" data-dtype="Number" /></label>
    <label>Reserve <input type="number" name="system.mana.reserve" value="{{system.mana.reserve}}" data-dtype="Number" /></label>
    <label>Armor <input type="number" name="system.armor" value="{{system.armor}}" data-dtype="Number" /></label>
    <label>Initiative <input type="number" name="system.initiative" value="{{system.initiative}}" data-dtype="Number" /></label>
    <label>Target DA <input type="number" name="system.target_da" value="{{system.target_da}}" data-dtype="Number" /></label>
  </section>

  <section class="toggles">
    <label><input type="checkbox" name="system.vulnerable" {{checked system.vulnerable}} /> Vulnerable</label>
    <label><input type="checkbox" name="system.statuses.stunned" {{checked system.statuses.stunned}} /> Stunned</label>
    <label><input type="checkbox" name="system.statuses.blinded" {{checked system.statuses.blinded}} /> Blinded</label>
    <label><input type="checkbox" name="system.statuses.snared" {{checked system.statuses.snared}} /> Snared</label>
  </section>
</form>
`;
}

function sheetStyles(id) {
  return `/* ${id} character sheet */
.${id}.sheet.actor {
  background: #1a1917;
  color: #e3e1db;
}

.${id}.sheet .sheet-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 8px;
  border-bottom: 1px solid #3d3b38;
}

.${id}.sheet .sheet-title {
  font-size: 22px;
  font-weight: 600;
  border: none;
  background: transparent;
  color: #e3e1db;
}

.${id}.sheet .sheet-concept {
  font-size: 13px;
  border: none;
  background: transparent;
  color: #a09a90;
}

.${id}.sheet .stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin: 10px 0;
}

.${id}.sheet .stat {
  padding: 6px;
  border: 1px solid #3d3b38;
  border-radius: 6px;
  text-align: center;
  background: #232120;
}

.${id}.sheet .stat span {
  display: block;
  font-size: 18px;
  color: #e6b450;
}

.${id}.sheet .stat label {
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #a09a90;
}

.${id}.sheet .attributes {
  display: grid;
  gap: 6px;
  margin-bottom: 10px;
}

.${id}.sheet .attribute {
  display: grid;
  grid-template-columns: 90px 70px 60px 1fr;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid #3d3b38;
  border-radius: 6px;
  background: #232120;
}

.${id}.sheet .attribute label {
  font-size: 12px;
  color: #a09a90;
}

.${id}.sheet .attribute input {
  background: transparent;
  border: 1px solid #3d3b38;
  border-radius: 4px;
  color: #e3e1db;
  text-align: center;
}

.${id}.sheet .roll-attack {
  padding: 5px 10px;
  border: 1px solid #e6b450;
  border-radius: 6px;
  background: transparent;
  color: #e6b450;
  cursor: pointer;
}

.${id}.sheet .roll-attack:hover {
  background: rgba(230, 180, 80, 0.15);
}

.${id}.sheet .resources {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  margin-bottom: 10px;
}

.${id}.sheet .resources label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border: 1px solid #3d3b38;
  border-radius: 6px;
  font-size: 12px;
  color: #a09a90;
  background: #232120;
}

.${id}.sheet .resources input {
  width: 60px;
  background: transparent;
  border: none;
  color: #e6b450;
  text-align: right;
}

.${id}.sheet .toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: #a09a90;
}
`;
}

function readme(system, id) {
  return `# ${system.title || "Codeword: Hero"}

${system.description || "A tactical fantasy roleplaying system."}

- **Package id:** \`${id}\`
- **Version:** ${system.version || "0.1.0"}
- **Author:** ${system.author || "Unknown author"}

## Install

1. Download the package .zip from System Forge.
2. Unzip it so that \`system.json\` sits in \`Data/systems/${id}/\` inside your Foundry user data folder.
3. Restart Foundry, open **Game Systems**, and enable **${system.title || "Codeword: Hero"}**.
4. Create a world with this system, then create a **Character** actor.

To install from a URL instead, host the folder (or the zip) anywhere static, then use
**Install System → Manifest URL** with the address of \`system.json\`. Update the
\`url\`, \`manifest\` and \`download\` fields in \`system.json\` to match where you host it.

## Combat engine

| Stat | Formula |
| --- | --- |
| Max HP | (5 × Strength die) + (15 × Strength modifier) |
| Max Mana | (5 × Intelligence die) + (10 × Intelligence modifier) − Reserve |
| Damage Avoidance | Agility die + Agility modifier + Armor |
| Movement | 30 + (5 × Agility modifier) − (5 × Armor) |

- **Attack roll** — roll the attribute die, add its modifier, hit if the result meets or beats the target's DA.
- **Surge** — rolling the highest number on a die rolls it again and adds the result; unlimited.
- **2d12** — roll both dice and keep the higher result.
- **Damage** — the attack roll result plus the skill's damage bonus.
- **Overload** — beating the DA by 10 doubles damage, 20 triples it, 30 quadruples it.
- **Stunned** — DA halved (rounded down), movement 10 ft.
- **Blinded** — attack rolls halved (rounded down), movement halved.
- **Snared** — movement 0.
- **Vulnerable** — at 0 HP a Hero recovers all HP (not Mana) and dies if reduced to 0 again while Vulnerable.

## Licence

Add your own licence before publishing.
`;
}

export function buildFoundryPackage(system) {
  const id = slugify(system.system_id || system.title, "codeword-hero");
  const title = system.title || "Codeword: Hero";

  const manifest = {
    id,
    title,
    description: system.description || "",
    version: system.version || "0.1.0",
    compatibility: { minimum: "12", verified: "12" },
    authors: [{ name: system.author || "Unknown author" }],
    esmodules: ["module/character-sheet.js"],
    styles: ["styles/character-sheet.css"],
    languages: [{ lang: "en", name: "English", path: "lang/en.json" }],
    url: `https://example.com/${id}`,
    manifest: `https://example.com/${id}/system.json`,
    download: `https://example.com/${id}/${id}.zip`,
    readme: "README.md",
  };

  const templateJson = {
    Actor: {
      types: ["character"],
      templates: {
        character: {
          concept: "",
          level: 1,
          attributes: {
            strength: { die: "1d4", mod: 0 },
            agility: { die: "1d4", mod: 0 },
            intelligence: { die: "1d4", mod: 0 },
          },
          armor: 0,
          initiative: 2,
          hp: { value: 20, temp: 0 },
          mana: { value: 20, reserve: 0 },
          vulnerable: false,
          statuses: { stunned: false, blinded: false, snared: false },
          target_da: 4,
        },
      },
    },
    Item: { types: ["item"], templates: {} },
  };

  return [
    { path: "system.json", content: `${JSON.stringify(manifest, null, 2)}\n` },
    { path: "template.json", content: `${JSON.stringify(templateJson, null, 2)}\n` },
    { path: "module/character-sheet.js", content: sheetScript(id, title) },
    { path: "templates/actor/character-sheet.html", content: sheetTemplate() },
    { path: "styles/character-sheet.css", content: sheetStyles(id) },
    { path: "lang/en.json", content: `${JSON.stringify({ "TYPES.Actor.character": "Character" }, null, 2)}\n` },
    { path: "README.md", content: readme(system, id) },
  ];
}