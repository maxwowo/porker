import type { InputHTMLAttributes } from "react";
import { cn } from "../lib/cn";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-xl border border-line bg-canvas/60 px-4 text-base text-ink outline-none transition placeholder:text-ink-muted/60 hover:border-ink/25 focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent/15 aria-invalid:border-danger aria-invalid:ring-4 aria-invalid:ring-danger/15",
        className,
      )}
      {...props}
    />
  );
}
