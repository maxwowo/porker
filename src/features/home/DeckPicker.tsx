import { DECK_LIST } from "../../../shared/decks";
import type { Deck, DeckId } from "../../../shared/decks";
import { cn } from "../../lib/cn";

const deckGlyphs: Record<DeckId, string> = {
  fibonacci: "5",
  tshirt: "M",
  "powers-of-two": "2",
};

interface DeckPickerProps {
  value: DeckId;
  onChange: (deckId: DeckId) => void;
}

export function DeckPicker({ value, onChange }: DeckPickerProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">Deck</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {DECK_LIST.map((deck) => (
          <DeckOption
            key={deck.id}
            deck={deck}
            selected={deck.id === value}
            onSelect={() => onChange(deck.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}

interface DeckOptionProps {
  deck: Deck;
  selected: boolean;
  onSelect: () => void;
}

function DeckOption({ deck, selected, onSelect }: DeckOptionProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/25 sm:flex-col sm:items-start",
        selected ? "border-accent bg-accent-soft/60" : "border-line bg-surface hover:border-ink/25",
      )}
    >
      <input
        type="radio"
        name="deck"
        value={deck.id}
        checked={selected}
        onChange={onSelect}
        className="sr-only"
      />
      <span
        className={cn(
          "grid h-10 w-8 shrink-0 place-items-center rounded-md border font-display text-base font-extrabold transition",
          selected
            ? "-rotate-6 border-card-ink/10 bg-card text-accent shadow-card"
            : "border-line bg-muted text-ink-muted",
        )}
      >
        {deckGlyphs[deck.id]}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold text-ink">{deck.name}</span>
        <span className="text-xs leading-snug text-ink-muted">{deck.description}</span>
      </span>
    </label>
  );
}
