import { cn } from "../lib/cn";
import { PlayingCard } from "./PlayingCard";

interface CardFanProps {
  cards?: string[];
  hiddenIndex?: number;
  className?: string;
}

const SPREAD_DEGREES = 11;

export function CardFan({
  cards = ["2", "3", "5", "8", "13"],
  hiddenIndex = 2,
  className,
}: CardFanProps) {
  const middle = (cards.length - 1) / 2;

  return (
    <div aria-hidden="true" className={cn("relative h-48 w-80 max-w-full", className)}>
      {cards.map((label, index) => {
        const offset = index - middle;
        return (
          <div
            key={`${label}-${index}`}
            className="deal-in absolute bottom-0 left-1/2 origin-[50%_140%]"
            style={{
              transform: `translateX(-50%) rotate(${offset * SPREAD_DEGREES}deg)`,
              animationDelay: `${120 + index * 70}ms`,
              zIndex: index,
            }}
          >
            <PlayingCard
              label={label}
              face={index === hiddenIndex ? "back" : "front"}
              size="lg"
              className={index === hiddenIndex ? "-translate-y-3" : undefined}
            />
          </div>
        );
      })}
    </div>
  );
}
