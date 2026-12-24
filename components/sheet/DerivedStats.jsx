export default function DerivedStats({ stats, hero, onChange }) {
  const cards = [
    { label: "Max HP", value: stats.maxHp },
    { label: "Max Mana", value: stats.maxMana },
    { label: "DA", value: stats.da },
    { label: "Movement", value: `${stats.movement} ft` },
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-border/70 bg-card/60 px-2 py-2 text-center"
          >
            <p className="font-mono text-lg leading-tight text-primary">{card.value}</p>
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
              {card.label}
            </p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex items-center justify-between rounded-lg border border-border/70 bg-card/60 px-3 py-2">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Initiative</span>
          <input
            type="number"
            value={hero.initiative ?? 0}
            onChange={(event) => onChange({ initiative: Number(event.target.value) })}
            className="w-12 bg-transparent text-right font-mono text-sm text-foreground focus:outline-none"
          />
        </label>
        <label className="flex items-center justify-between rounded-lg border border-border/70 bg-card/60 px-3 py-2">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Armor score</span>
          <input
            type="number"
            value={hero.armor ?? 0}
            onChange={(event) => onChange({ armor: Number(event.target.value) })}
            className="w-12 bg-transparent text-right font-mono text-sm text-foreground focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}