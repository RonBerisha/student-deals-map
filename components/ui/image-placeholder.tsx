import type { CategoryIcon as CategoryIconKey } from "@/types/domain";
import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/utils/cn";

type ImagePlaceholderProps = {
  readonly icon: CategoryIconKey;
  /** §9: 16:9 for covers, 4:3 for cards. */
  readonly ratio: "16:9" | "4:3";
  readonly className?: string;
};

const ratios = { "16:9": "aspect-video", "4:3": "aspect-[4/3]" } as const;

/**
 * Stand-in for a business photo until real images exist (Milestone 6 swaps in `next/image`
 * with the same aspect ratios, so the layout does not shift). Decorative: hidden from
 * assistive technology, the business name and category are always present as text.
 */
export function ImagePlaceholder({ icon, ratio, className }: ImagePlaceholderProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="image-placeholder"
      className={cn(
        "flex w-full items-center justify-center rounded-card border border-zinc-200 bg-zinc-100",
        ratios[ratio],
        className,
      )}
    >
      <CategoryIcon icon={icon} className="size-10 text-zinc-400" />
    </div>
  );
}
