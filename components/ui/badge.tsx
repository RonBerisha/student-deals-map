import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

type Tone = "neutral" | "verified" | "warning" | "strong";

const tones: Record<Tone, string> = {
  neutral: "border-zinc-200 bg-zinc-50 text-zinc-700",
  verified: "border-verified-border bg-verified-surface text-verified",
  // amber-800 on amber-50 ≈ 7:1; used only for "expires soon".
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  strong: "border-zinc-900 bg-zinc-900 text-white",
};

type BadgeProps = {
  readonly tone?: Tone;
  readonly icon?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
};

export function Badge({ tone = "neutral", icon, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
