import type { ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "ink";
type Size = "sm" | "md" | "lg" | "icon";
type Shape = "rounded" | "pill";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  shape?: Shape;
}

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent shadow-action hover:brightness-110",
  ink: "bg-ink text-canvas hover:opacity-90",
  secondary: "border border-line bg-surface text-ink hover:border-ink/30 hover:bg-muted/60",
  ghost: "text-ink-muted hover:bg-muted hover:text-ink",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-13 px-6 text-base",
  icon: "size-10",
};

const shapes: Record<Shape, string> = {
  rounded: "rounded-xl",
  pill: "rounded-full",
};

export function Button({
  variant = "primary",
  size = "md",
  shape = "rounded",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 font-semibold transition duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        shapes[shape],
        className,
      )}
      {...props}
    />
  );
}
