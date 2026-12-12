export function suggestHandle(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 50)
    .replace(/-$/, "");
  return slug.length >= 3 ? slug : "";
}
export const previewKey = "freshpick:business-preview:v1";
export function readPreview(raw: string | null, now: number) {
  try {
    const p = JSON.parse(raw || "null");
    if (
      !p ||
      !Number.isFinite(p.created) ||
      p.created > now ||
      now - p.created > 30 * 60 * 1000
    )
      return null;
    if (
      typeof p.name !== "string" ||
      typeof p.town !== "string" ||
      p.name.length > 150 ||
      p.town.length > 100 ||
      !p.name.trim()
    )
      return null;
    return { name: p.name.trim(), town: p.town.trim() };
  } catch {
    return null;
  }
}
