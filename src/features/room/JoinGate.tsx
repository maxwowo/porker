import { EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { getDeck } from "../../../shared/decks";
import type { RoomInfo } from "../../../shared/protocol";
import {
  MAX_NAME_LENGTH,
  NAME_REQUIREMENT,
  normalizeDisplayName,
} from "../../../shared/validation";
import { Button } from "../../components/Button";
import { CardFan } from "../../components/CardFan";
import { PigMark } from "../../components/Logo";
import { Pill } from "../../components/Pill";
import { TextField } from "../../components/TextField";
import { pluralize } from "../../lib/format";
import { loadName } from "../../lib/identity";

interface JoinGateProps {
  code: string;
  info: RoomInfo;
  onJoin: (name: string) => void;
}

export function JoinGate({ code, info, onJoin }: JoinGateProps) {
  const [name, setName] = useState(loadName);
  const [error, setError] = useState<string | null>(null);
  const deck = getDeck(info.deckId);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeDisplayName(name);

    if (!normalized) {
      setError(NAME_REQUIREMENT);
      return;
    }

    onJoin(normalized);
  }

  const facts = [
    deck.name,
    pluralize(info.participantCount, "person", "people"),
    info.phase === "voting" ? `Round ${info.round}` : "Revealed",
  ];

  return (
    <div className="mx-auto grid max-w-4xl items-stretch gap-4 py-6 lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="lattice lattice-frame relative flex flex-col overflow-hidden rounded-[1.75rem] p-7 text-on-table shadow-table sm:p-9">
        <Pill tone="table-strong" size="sm" className="self-start uppercase tracking-[0.14em]">
          <PigMark className="size-3.5 text-accent" />
          Room {code}
        </Pill>
        <h1 className="mt-6 text-balance font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.04em]">
          Pull up a chair.
        </h1>
        <p className="mt-3 max-w-xs text-pretty text-sm leading-6 text-on-table/75">
          The table is set. Pick a name and join the round.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {facts.map((fact) => (
            <Pill key={fact} tone="table" size="sm">
              {fact}
            </Pill>
          ))}
        </div>

        <CardFan className="mt-10 self-center" />
      </aside>

      <section className="flex flex-col justify-center rounded-[1.75rem] border border-line bg-surface p-7 shadow-panel sm:p-9">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          <ShieldCheck className="size-4" />
          No account needed
        </div>
        <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-[-0.035em] text-ink">
          What should we call you?
        </h2>
        <p className="mt-2 text-pretty text-sm leading-6 text-ink-muted">
          Your name is only visible to people in this room. Nothing is stored after it expires.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <TextField
            label="Display name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            placeholder="e.g. Sam"
            autoComplete="nickname"
            maxLength={MAX_NAME_LENGTH}
            autoFocus
            required
            error={error}
          />
          <Button type="submit" size="lg" className="w-full">
            Join the table
          </Button>
        </form>

        <p className="mt-5 flex items-start gap-2 rounded-xl bg-accent-soft/60 px-3.5 py-3 text-xs leading-5 text-ink-muted">
          <EyeOff className="mt-0.5 size-4 shrink-0 text-accent" />
          Votes stay hidden until someone at the table reveals them.
        </p>
      </section>
    </div>
  );
}
