# Codeword: Hero

A tactical fantasy roleplaying system built on attribute dice, surges and overload.

- **Package id:** `codeword-hero`
- **Version:** 0.9.0
- **Author:** Unknown author

## Install

1. Download the package .zip from System Forge.
2. Unzip it so that `system.json` sits in `Data/systems/codeword-hero/` inside your Foundry user data folder.
3. Restart Foundry, open **Game Systems**, and enable **Codeword: Hero**.
4. Create a world with this system, then create a **Character** actor.

To install from a URL instead, host the folder (or the zip) anywhere static, then use
**Install System → Manifest URL** with the address of `system.json`.

## Character sheet

- **Identity** — player, hero, specialization, race, level and XP.
- **Attributes** — STR, AGI and INT, each a die (`1d4` → `1d12`) plus a modifier.
- **Grouped stats** — Temp HP / HP / Max HP under Strength (red), Movement / DA / Initiative under Agility (green), Reserve / Mana / Max Mana under Intelligence (blue); armor and amulet values in the adjustments row, with statuses on their own line beneath.
- **Target DA** — read from the token you have targeted (its Damage Avoidance); 0 when nothing is targeted.
- **Skills** — four slots (three skills and an Ultimate) with name, rank, type, Mana cost, range and description.
- **Passives** (levels 2–15), **racial bonuses** (1/5/9/13), **items** and **notes**.

## Combat engine

| Stat | Formula |
| --- | --- |
| Max HP | (5 × Strength die) + (15 × Strength modifier) + Amulet HP |
| Max Mana | (5 × Intelligence die) + (10 × Intelligence modifier) − Reserve |
| Damage Avoidance | Agility die + Agility modifier + Armor |
| Movement | 30 + (5 × Agility modifier) − (5 × Armor) |

- **Attack roll** — roll the attribute die, add its modifier, hit if the result meets or beats the target's DA.
- **Dice modules** — rolls use Foundry's native Roll API (surge is an exploding die, `1d8x`), so Dice So Nice and other chat-roll modules animate them.
- **Surge** — rolling the highest number on a die rolls it again and adds the result; unlimited.
- **2d12** — roll both dice and keep the higher result.
- **Damage** — the attack roll result plus any damage bonus, minus the target's DA.
- **Overload** — beating the DA by 10 doubles damage, 20 triples it, 30 quadruples it.
- **Stunned** — DA halved (rounded down), movement 10 ft.
- **Blinded** — attack rolls halved (rounded down), movement halved.
- **Snared** — movement 0.
- **Vulnerable** — at 0 HP a Hero recovers all HP (not Mana) and dies if reduced to 0 again while Vulnerable.

## Compendium

The first time a GM loads a world, the system builds a **Codeword: Hero** folder in
the Compendium sidebar with five packs inside it: **Skills**, **Ultimates**, **Specializations**,
**Passives** and **Racial Bonuses**.

Drag an entry onto a character sheet and it fills the matching section:

| Dropped item | Fills |
| --- | --- |
| Skill | the first empty skill slot, with its type, Mana, range and description |
| Passive | the first empty passive level row |
| Racial bonus | the first empty racial bonus level row |
| Specialization | the Specialization dropdown |
| Anything else | the character's Items list |

If your server does not allow the system to create compendium packs, the same entries are placed in an
Items sidebar folder instead — drag them from there.

## Licence

Add your own licence before publishing.
