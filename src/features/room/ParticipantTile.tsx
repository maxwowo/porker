import { Check } from "lucide-react";
import type { DeckId } from "../../../shared/decks";
import type { PublicParticipant } from "../../../shared/protocol";
import { voteLabel } from "../../../shared/decks";
import { Avatar } from "../../components/Avatar";
import { PlayingCard } from "../../components/PlayingCard";
import { cn } from "../../lib/cn";

interface ParticipantTileProps {
  participant: PublicParticipant;
  deckId: DeckId;
  revealed: boolean;
  isSelf: boolean;
  revealDelay: number;
}

export function ParticipantTile({
  participant,
  deckId,
  revealed,
  isSelf,
  revealDelay,
}: ParticipantTileProps) {
  const cardVisible = participant.hasVoted && (revealed || isSelf);
  const cardLabel = participant.vote === null ? "" : voteLabel(deckId, participant.vote);
  const cardFace = cardVisible ? "front" : participant.hasVoted ? "back" : "empty";
  const showPickedBadge = participant.hasVoted && !revealed;
  const voteStatus = participantStatus(participant, revealed);

  return (
    <div
      className={cn(
        "flex w-[4.6rem] flex-col items-center text-center sm:w-20",
        !participant.connected && "opacity-45",
      )}
    >
      <div className="relative">
        <Avatar name={participant.name} participantId={participant.id} />
        <span
          role="img"
          className={cn(
            "absolute bottom-0 right-0 size-3 rounded-full border-2 border-table",
            participant.connected ? "bg-good" : "bg-on-table/30",
          )}
          aria-label={participant.connected ? "Connected" : "Away"}
        />
      </div>

      <div className="relative mt-4">
        <PlayingCard
          face={cardFace}
          label={cardVisible ? cardLabel : ""}
          size="sm"
          className={cn(
            isSelf && !revealed && "ring-2 ring-accent ring-offset-2 ring-offset-table",
            !isSelf && showPickedBadge && "ring-2 ring-warn/80 ring-offset-2 ring-offset-table",
            revealed && participant.hasVoted && "card-reveal",
          )}
          style={
            revealed && participant.hasVoted ? { animationDelay: `${revealDelay}ms` } : undefined
          }
        />

        {showPickedBadge && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full shadow-card ring-2 ring-table",
              isSelf ? "bg-accent text-on-accent" : "bg-warn text-table-deep",
            )}
          >
            <Check className="size-3" strokeWidth={3.5} />
          </span>
        )}
      </div>

      <div className="mt-2 flex max-w-full items-center gap-1">
        <span className="truncate text-xs font-medium text-on-table">{participant.name}</span>
        {isSelf && (
          <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-on-table/80">
            you
          </span>
        )}
      </div>
      <span
        className={cn(
          "mt-1 inline-flex items-center gap-1.5 text-[0.65rem] font-medium",
          voteStatus.text,
        )}
      >
        <span className={cn("size-1.5 rounded-full", voteStatus.dot)} />
        {voteStatus.label}
      </span>
      {cardVisible && cardLabel && <span className="sr-only">Voted {cardLabel}</span>}
    </div>
  );
}

interface ParticipantStatus {
  label: string;
  dot: string;
  text: string;
}

function participantStatus(participant: PublicParticipant, revealed: boolean): ParticipantStatus {
  if (!participant.connected) {
    return { label: "Away", dot: "bg-on-table/25", text: "text-on-table/70" };
  }

  if (revealed) {
    return participant.hasVoted
      ? { label: "Revealed", dot: "bg-good", text: "text-on-table/75" }
      : { label: "No card", dot: "bg-on-table/25", text: "text-on-table/65" };
  }

  return participant.hasVoted
    ? { label: "Card in", dot: "bg-good", text: "text-on-table/80" }
    : { label: "Waiting", dot: "bg-warn", text: "text-on-table/70" };
}
