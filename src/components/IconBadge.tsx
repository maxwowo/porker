import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

type IconBadgeSize = "sm" | "md" | "lg" | "xl";

const sizes: Record<IconBadgeSize, string> = {
  sm: "size-9 rounded-lg",
  md: "size-10 rounded-xl",
  lg: "size-14 rounded-2xl",
  xl: "size-16 rounded-2xl",
};

interface IconBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  size?: IconBadgeSize;
}

export function IconBadge({ size = "md", className, ...props }: IconBadgeProps) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-accent-soft text-accent",
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
