import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { createHeroDefaults, deriveStats } from "@/lib/heroRules";

export const Route = createFileRoute("/_authed/characters")({
  ssr: false,
  component: CharactersPage,
  head: () => ({ meta: [{ title: "Heroes — System Forge" }] }),
});

function CharactersPage() {
  const navigate = useNavigate();
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => {
    base44.entities.Character.list({ sort: "-updated_date" })
      .then((page) => setCharacters(page.items || []))
      .finally(() => setLoading(false));
  }, []);

  const create = async () => {
    setBusy(true);
    try {
      const created = await base44.entities.Character.create(createHeroDefaults());
      navigate({ to: "/", search: { character: created.id } });
    } catch (error) {
      toast.error(error?.message || "Could not create a hero");
      setBusy(false);
    }
  };

  const remove = async (id) => {
    try {
      await base44.entities.Character.delete(id);
      setCharacters((prev) => prev.filter((item) => item.id !== id));
      setConfirmId(null);
      toast.success("Hero deleted");
    } catch (error) {
      toast.error(error?.message || "Could not delete this hero");
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl text-foreground">Heroes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everyone you roll for at your table.
          </p>
        </div>
        <Button onClick={create} disabled={busy} size="sm">
          <Plus className="mr-1 h-4 w-4" /> New hero
        </Button>
      </header>

      {loading ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading heroes…</p>
      ) : characters.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
          <UserRound className="h-6 w-6 text-muted-foreground" />
          <p className="mt-3 font-heading text-base text-foreground">No heroes yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create one and the sheet handles its HP, Mana, DA and rolls.
          </p>
          <Button onClick={create} disabled={busy} size="sm" className="mt-4">
            <Plus className="mr-1 h-4 w-4" /> New hero
          </Button>
        </div>
      ) : (
        <ul className="space-y-2">
          {characters.map((character) => {
            const stats = deriveStats(character);
            return (
              <li
                key={character.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/50 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to="/"
                    search={{ character: character.id }}
                    className="font-heading text-base text-foreground hover:text-primary"
                  >
                    {character.name || "Untitled"}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {character.concept || "No class yet"} · Level {character.level || 1}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      `HP ${character.hp_current ?? 0}/${stats.maxHp}`,
                      `Mana ${character.mana_current ?? 0}/${stats.maxMana}`,
                      `DA ${stats.da}`,
                      `${stats.movement} ft`,
                    ].map((chip) => (
                      <span
                        key={chip}
                        className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        {chip}
                      </span>
                    ))}
                    {character.vulnerable ? (
                      <span className="rounded border border-destructive/50 px-1.5 py-0.5 font-mono text-[10px] text-destructive">
                        Vulnerable
                      </span>
                    ) : null}
                  </div>
                </div>

                {confirmId === character.id ? (
                  <div className="flex items-center gap-2">
                    <Button variant="destructive" size="sm" onClick={() => remove(character.id)}>
                      Delete
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/" search={{ character: character.id }}>
                        Open sheet
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete hero"
                      onClick={() => setConfirmId(character.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}