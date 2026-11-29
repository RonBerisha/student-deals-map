/** Joins class names, skipping falsy values. No conflict resolution: keep variants non-overlapping. */
export function cn(...classes: ReadonlyArray<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
