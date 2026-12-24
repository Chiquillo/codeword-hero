import { base44 } from "@/api/base44Client";
import { slugify } from "./slug";

export async function loadSystem() {
  const page = await base44.entities.GameSystem.list({ sort: "-updated_date", limit: 1 });
  return page.items?.[0] ?? null;
}

export async function saveSystem(id, payload) {
  const data = {
    title: payload.title,
    system_id: slugify(payload.system_id, "my-system"),
    version: payload.version,
    author: payload.author,
    description: payload.description,
  };
  if (id) return base44.entities.GameSystem.update(id, data);
  return base44.entities.GameSystem.create(data);
}