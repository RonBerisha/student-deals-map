import {
  BookOpen,
  Coffee,
  Dumbbell,
  Film,
  Laptop,
  Printer,
  Scissors,
  Shirt,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import type { CategoryIcon as CategoryIconKey } from "@/types/domain";

/** Category icon keys (stored in `categories.icon`) → icon components. */
export const categoryIcons: Record<CategoryIconKey, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  book: BookOpen,
  dumbbell: Dumbbell,
  scissors: Scissors,
  shirt: Shirt,
  laptop: Laptop,
  film: Film,
  printer: Printer,
};

type CategoryIconProps = { readonly icon: CategoryIconKey; readonly className?: string };

/** Decorative: the category name is always rendered as text next to it. */
export function CategoryIcon({ icon, className }: CategoryIconProps) {
  const Icon = categoryIcons[icon];
  return <Icon aria-hidden="true" className={className ?? "size-4"} strokeWidth={1.75} />;
}
