import type { CSSProperties } from "react";
import { cn } from "../lib/cn";
import { PigMark } from "./Logo";

type CardSize = "sm" | "md" | "lg";
type CardFace = "front" | "back" | "empty";

interface CardStyle {
  dimensions: string;
  corner: string | null;
  backMark: string;
}

interface PlayingCardProps {
  label?: string;
  face?: CardFace;
  size?: CardSize;
  className?: string;
  style?: CSSProperties;
}

const sizes: Record<CardSize, CardStyle> = {
  sm: {
    dimensions: "h-[78px] w-[56px] rounded-[10px] text-[1.65rem]",
    corner: null,
    backMark: "size-6",
  },
  md: {
    dimensions: "h-[100px] w-[70px] rounded-[12px] text-[2.1rem]",
    corner: "text-[0.62rem]",
    backMark: "size-7",
  },
  lg: {
    dimensions: "h-[148px] w-[104px] rounded-[16px] text-[3.2rem]",
    corner: "text-[0.85rem]",
    backMark: "size-10",
  },
};

const faces: Record<CardFace, string> = {
  front: "border-card-ink/10 bg-card text-card-ink shadow-card",
  back: "card-back border-on-table/30 text-on-accent shadow-card",
  empty: "border-dashed border-on-table/25 bg-on-table/[0.03] text-on-table/30",
};

export function PlayingCard({
  label = "",
  face = "front",
  size = "md",
  className,
  style,
}: PlayingCardProps) {
  const { dimensions, corner, backMark } = sizes[size];
  const compactLabel = label.length <= 2;

  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border",
        dimensions,
        faces[face],
        className,
      )}
    >
      {face === "front" && (
        <>
          {corner && label && (
            <>
              <span
                className={cn(
                  "absolute left-1.5 top-1 font-display font-bold leading-none text-accent",
                  corner,
                )}
              >
                {label}
              </span>
              <span
                className={cn(
                  "absolute bottom-1 right-1.5 rotate-180 font-display font-bold leading-none text-accent",
                  corner,
                )}
              >
                {label}
              </span>
            </>
          )}
          <span
            className={cn(
              "font-display font-extrabold leading-none tracking-[-0.06em]",
              !compactLabel && "text-[0.66em] tracking-[-0.04em]",
            )}
          >
            {label}
          </span>
        </>
      )}

      {face === "back" && (
        <>
          <span className="absolute inset-1 rounded-[inherit] border border-on-accent/40" />
          <span className="relative grid place-items-center rounded-full bg-card p-1 text-accent">
            <PigMark className={backMark} />
          </span>
        </>
      )}

      {face === "empty" && <span className="text-lg font-semibold">?</span>}
    </div>
  );
}
