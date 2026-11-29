import type { CategoryIcon } from "@/types/domain";

/**
 * Muted, desaturated marker tints per category (§9): distinguishable, never competing with the
 * verified green. Constant strings only — no user data is ever interpolated into marker HTML.
 */
const tints: Record<CategoryIcon, string> = {
  utensils: "#b45309",
  coffee: "#78716c",
  book: "#4338ca",
  dumbbell: "#0f766e",
  scissors: "#be185d",
  shirt: "#7c3aed",
  laptop: "#0369a1",
  film: "#475569",
  printer: "#57534e",
};

/** Clickable area (WCAG 2.5.8 target size ≥ 24px; bigger is kinder to thumbs). */
export function markerSize(selected: boolean): number {
  return selected ? 40 : 32;
}

/** The visible dot is smaller than the clickable area and centred in it. */
export function markerHtml(icon: CategoryIcon, selected: boolean): string {
  const dot = selected ? 28 : 20;
  return (
    `<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center">` +
    `<span style="display:block;width:${dot}px;height:${dot}px;border-radius:9999px;` +
    `background:${tints[icon]};border:3px solid #fff;box-shadow:0 1px 4px rgba(24,24,27,.45)` +
    `${selected ? ";outline:2px solid #18181b" : ""}"></span></span>`
  );
}
