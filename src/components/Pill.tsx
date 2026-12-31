import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

type PillTone = "surface" | "table" | "table-strong" | "accent" | "success";
type PillSize = "sm" | "md";

const tones: Record<PillTone, string> = {
  surface: "border-line bg-surface text-ink-muted",
  table: "border-on-table/15 bg-table-deep/60 text-on-table/80",
  "table-strong": "border-on-table/20 bg-on-table/10 text-on-table",
  accent: "border-accent/25 bg-accent-soft text-accent",
  success: "border-good/40 bg-good/15 text-on-table",
};

const sizes: Record<PillSize, string> = {
  sm: "h-6 gap-1 px-2.5 text-2xs",
  md: "h-8 gap-1.5 px-3 text-xs",
};

interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: PillTone;
  size?: PillSize;
}

export function Pill({ tone = "surface", size = "md", className, ...props }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border font-semibold",
        tones[tone],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
