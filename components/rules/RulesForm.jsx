import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSystem } from "@/lib/systemStore";

export default function RulesForm({ initial, onSaved }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const save = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.title?.trim()) return setError("Give your system a title.");
    if (!form.system_id?.trim()) return setError("A package id is required (lowercase, no spaces).");

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        system_id: form.system_id.trim(),
        version: form.version?.trim() || "0.1.0",
        author: form.author?.trim() || "",
        description: form.description || "",
      };
      const saved = await saveSystem(initial.id, payload);
      toast.success("Rules saved");
      onSaved?.(saved || { ...payload, id: initial.id });
    } catch (saveError) {
      setError(saveError?.message || "Could not save your rules.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card/50 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="title">System title</Label>
          <Input
            id="title"
            value={form.title || ""}
            onChange={(event) => set({ title: event.target.value })}
            placeholder="Codeword: Hero"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="system_id">Package id</Label>
          <Input
            id="system_id"
            value={form.system_id || ""}
            onChange={(event) => set({ system_id: event.target.value })}
            placeholder="codeword-hero"
          />
          <p className="text-[11px] text-muted-foreground">
            Lowercase, used as the Foundry folder name.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="version">Version</Label>
          <Input
            id="version"
            value={form.version || ""}
            onChange={(event) => set({ version: event.target.value })}
            placeholder="0.1.0"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="author">Author</Label>
          <Input
            id="author"
            value={form.author || ""}
            onChange={(event) => set({ author: event.target.value })}
            placeholder="Your name"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={form.description || ""}
          onChange={(event) => set({ description: event.target.value })}
          rows={3}
          placeholder="What your system is about"
        />
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save rules"}
        </Button>
        <span className="text-xs text-muted-foreground">
          The package is regenerated from these details.
        </span>
      </div>
    </form>
  );
}