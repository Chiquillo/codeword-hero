import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildFoundryPackage } from "@/lib/foundryExport";
import { downloadZip } from "@/lib/zip";
import { loadSystem } from "@/lib/systemStore";
import { SYSTEM_DEFAULTS } from "@/lib/systemDefaults";
import { slugify } from "@/lib/slug";

export const Route = createFileRoute("/_authed/export")({
  ssr: false,
  component: ExportPage,
  head: () => ({ meta: [{ title: "Foundry package — System Forge" }] }),
});

function ExportPage() {
  const [system, setSystem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPath, setSelectedPath] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadSystem()
      .then(setSystem)
      .finally(() => setLoading(false));
  }, []);

  const identity = useMemo(() => ({ ...SYSTEM_DEFAULTS, ...(system || {}) }), [system]);
  const files = useMemo(() => buildFoundryPackage(identity), [identity]);
  const current = files.find((file) => file.path === selectedPath) || files[0];

  const download = () => {
    downloadZip(files, `${slugify(identity.system_id || identity.title, "system")}.zip`);
    toast.success("Package downloaded");
  };

  const copy = async () => {
    if (!current) return;
    await navigator.clipboard.writeText(current.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (loading) {
    return <p className="py-24 text-center text-sm text-muted-foreground">Preparing your package…</p>;
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl text-foreground">Foundry package</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {files.length} files generated from your rules, with the combat engine built in.
          </p>
        </div>
        <Button onClick={download} size="sm">
          <Download className="mr-1 h-4 w-4" /> Download .zip
        </Button>
      </header>

      {!system ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3">
          <p className="text-sm text-foreground">
            Using the default package identity ({SYSTEM_DEFAULTS.title}). Set your own title and
            package id to make the manifest yours.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link to="/rules">Edit rules</Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="overflow-hidden rounded-xl border border-border bg-card/50">
          <div className="border-b border-border/70 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Files
          </div>
          <ul className="p-1.5">
            {files.map((file) => (
              <li key={file.path}>
                <button
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full truncate rounded-md px-2 py-1.5 text-left font-mono text-[11px] transition ${
                    current?.path === file.path
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {file.path}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card/50">
          <div className="flex items-center justify-between border-b border-border/70 px-3 py-2">
            <span className="truncate font-mono text-[11px] text-muted-foreground">{current?.path}</span>
            <Button variant="ghost" size="sm" onClick={copy}>
              {copied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <pre className="max-h-[520px] overflow-auto p-4 font-mono text-[11px] leading-relaxed text-foreground/90">
            {current?.content}
          </pre>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card/50 p-4">
        <h2 className="font-heading text-base text-foreground">Installing it in Foundry</h2>
        <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground">
          <li>
            1. Unzip the download so <span className="font-mono text-foreground">system.json</span> sits
            inside <span className="font-mono text-foreground">Data/systems/{identity.system_id}/</span>.
          </li>
          <li>2. Restart Foundry, open Game Systems, and enable {identity.title}.</li>
          <li>
            3. Create a world with it, then a Character — the sheet computes HP, Mana, DA and movement,
            and its attack buttons roll surges and overload for you.
          </li>
          <li>
            4. To install by URL instead, host the folder anywhere static and paste the address of{" "}
            <span className="font-mono text-foreground">system.json</span> into Install System → Manifest URL.
          </li>
        </ol>
      </section>
    </div>
  );
}