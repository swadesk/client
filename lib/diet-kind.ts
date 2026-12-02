export type DietKind = "veg" | "nonveg" | "choice" | null;

export type DietFilter = "veg" | "nonveg" | null;

/** Best-effort mark from the dish name. Hotels do not store a separate diet flag. */
export function dietKind(name: string): DietKind {
  const n = name.toLowerCase();
  const withoutNonVeg = n.replace(/non[-\s]?veg/g, " ");
  const meat = /\b(chicken|mutton|fish|prawn|egg|pork|beef|lamb|meat|keema)\b/.test(n);
  const explicitNon = /non[-\s]?veg/.test(n) || meat;
  const explicitVeg = /\bveg\b|\bvegetable\b|\bpaneer\b/.test(withoutNonVeg);
  if (explicitVeg && explicitNon) return "choice";
  if (explicitNon) return "nonveg";
  if (explicitVeg) return "veg";
  return null;
}

/** Dishes that can be ordered either way stay visible in both filters. */
export function matchesDietFilter(name: string, filter: DietFilter): boolean {
  if (!filter) return true;
  const kind = dietKind(name);
  if (kind === "choice") return true;
  return kind === filter;
}
