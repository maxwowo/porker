import { Link } from "react-router-dom";
import { cn } from "../lib/cn";

export function PigMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path d="M17.2 24.2C12.6 16.4 12.9 12 15.8 11.6c2.9-.4 7 2.8 9.8 6.6" fill="currentColor" />
      <path d="M46.8 24.2C51.4 16.4 51.1 12 48.2 11.6c-2.9-.4-7 2.8-9.8 6.6" fill="currentColor" />
      <ellipse cx="32" cy="35" rx="21" ry="18.5" fill="currentColor" />
      <ellipse cx="32" cy="42" rx="9.2" ry="6.8" fill="#FFFFFF" opacity="0.4" />
      <circle cx="28.7" cy="41.5" r="1.4" fill="#111831" opacity="0.8" />
      <circle cx="35.3" cy="41.5" r="1.4" fill="#111831" opacity="0.8" />
      <circle cx="25.4" cy="31.3" r="1.9" fill="#111831" />
      <circle cx="38.6" cy="31.3" r="1.9" fill="#111831" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-offset-4",
        className,
      )}
      aria-label="Porker home"
    >
      <span className="lattice grid h-9 w-7 -rotate-6 place-items-center rounded-md text-accent shadow-card ring-1 ring-table-deep transition-transform duration-300 group-hover:rotate-0">
        <PigMark className="size-5" />
      </span>
      <span className="font-display text-[1.4rem] font-extrabold tracking-[-0.04em] text-ink">
        porker
      </span>
    </Link>
  );
}
