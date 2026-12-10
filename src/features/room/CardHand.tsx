import { useEffect, useRef } from "react";
import type { Deck, DeckCard } from "../../../shared/decks";
import { PlayingCard } from "../../components/PlayingCard";
import { cn } from "../../lib/cn";

interface CardHandProps {
  deck: Deck;
  selected: string | null;
  disabled: boolean;
  onSelect: (card: string | null) => void;
}

export function CardHand({ deck, selected, disabled, onSelect }: CardHandProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedCardRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const card = selectedCardRef.current;
    if (!container || !card) return;

    const containerRect = container.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const left =
      container.scrollLeft +
      (cardRect.left - containerRect.left) -
      (containerRect.width - cardRect.width) / 2;

    container.scrollTo({
      left: Math.max(0, left),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [selected]);

  return (
    <div
      ref={containerRef}
      className="card-scroll -mx-2 overflow-x-auto px-2 pb-1.5 pt-4"
      role="group"
      aria-label="Your vote"
    >
      <div className="flex w-max gap-2 sm:gap-2.5">
        {deck.cards.map((card) => {
          const isSelected = selected === card.value;

          return (
            <button
              key={card.value}
              ref={isSelected ? selectedCardRef : undefined}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              aria-label={cardAriaLabel(card)}
              onClick={() => onSelect(isSelected ? null : card.value)}
              className={cn(
                "relative rounded-[1.05rem] transition duration-200 ease-out focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-55",
                isSelected ? "-translate-y-1.5 shadow-card-raised" : "hover:-translate-y-0.5",
              )}
            >
              <PlayingCard
                label={card.label}
                face="front"
                size="md"
                className={
                  isSelected
                    ? "border-pink-strong ring-2 ring-inset ring-pink-strong/80"
                    : undefined
                }
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function cardAriaLabel(card: DeckCard): string {
  if (card.value === "?") return "Vote: no idea";
  if (card.value === "coffee") return "Vote: need a break";
  return `Vote ${card.label}`;
}
