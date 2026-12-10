// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => cleanup());
import { DECKS } from "../../shared/decks";
import type { PublicParticipant, RoomSnapshot } from "../../shared/protocol";
import type { ConnectionStatus } from "../../src/components/StatusPill";
import { RoomBoard } from "../../src/features/room/RoomBoard";
import type { RoomSocketActions } from "../../src/features/room/useRoomSocket";

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";
const CAROL = "33333333-3333-4333-8333-333333333333";

function participant(overrides: Partial<PublicParticipant>): PublicParticipant {
  return {
    id: BOB,
    name: "Bob",
    connected: true,
    hasVoted: false,
    vote: null,
    ...overrides,
  };
}

function snapshot(overrides: Partial<RoomSnapshot>): RoomSnapshot {
  return {
    code: "ABC234",
    deck: DECKS.fibonacci,
    phase: "voting",
    round: 1,
    participants: [
      participant({ id: ALICE, name: "Alice", hasVoted: true, vote: "5" }),
      participant({ id: BOB, name: "Bob" }),
    ],
    self: { id: ALICE, vote: "5" },
    version: 2,
    ...overrides,
  };
}

function actions(): RoomSocketActions {
  return { vote: vi.fn(), reveal: vi.fn(), reset: vi.fn(), leave: vi.fn() };
}

function renderBoard(
  snap: RoomSnapshot,
  status: ConnectionStatus = "open",
): { socketActions: RoomSocketActions } {
  const socketActions = actions();
  render(<RoomBoard snapshot={snap} status={status} actions={socketActions} />);
  return { socketActions };
}

describe("RoomBoard while voting", () => {
  it("summarizes progress and names who is still waiting", () => {
    renderBoard(snapshot({}));

    expect(screen.getByText("1 of 2 cards are in")).toBeTruthy();
    expect(screen.getByText(/Waiting on Bob\. Votes stay secret/)).toBeTruthy();
    expect(screen.getByText("Round 1")).toBeTruthy();
  });

  it("tells me to pick a card when I am the only one left", () => {
    renderBoard(
      snapshot({
        participants: [
          participant({ id: ALICE, name: "Alice" }),
          participant({ id: BOB, name: "Bob", hasVoted: true, vote: null }),
        ],
        self: { id: ALICE, vote: null },
      }),
    );

    expect(screen.getByText("Waiting on you. Pick a card from the tray below.")).toBeTruthy();
    expect(screen.getByText("Your card is still open · pick one below")).toBeTruthy();
  });

  it("sends votes, toggles my card off, and reveals", () => {
    const { socketActions } = renderBoard(snapshot({}));

    fireEvent.click(screen.getByRole("button", { name: "Vote 8" }));
    expect(socketActions.vote).toHaveBeenCalledWith("8");

    fireEvent.click(screen.getByRole("button", { name: "Vote 5" }));
    expect(socketActions.vote).toHaveBeenCalledWith(null);

    fireEvent.click(screen.getByRole("button", { name: /Reveal 1 card/ }));
    expect(socketActions.reveal).toHaveBeenCalledTimes(1);
  });

  it("disables the tray while reconnecting", () => {
    renderBoard(snapshot({}), "reconnecting");

    expect(screen.getByRole("button", { name: "Vote 8" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: /Reveal/ })).toHaveProperty("disabled", true);
    expect(screen.getAllByText("Reconnecting to the table…").length).toBeGreaterThan(0);
  });

  it("does not offer reveal before any card is in", () => {
    renderBoard(
      snapshot({
        participants: [
          participant({ id: ALICE, name: "Alice" }),
          participant({ id: BOB, name: "Bob" }),
        ],
        self: { id: ALICE, vote: null },
      }),
    );

    expect(screen.getByRole("button", { name: "Reveal cards" })).toHaveProperty("disabled", true);
    expect(screen.getByText("Who is feeling brave?")).toBeTruthy();
  });

  it("lists several waiting names compactly", () => {
    renderBoard(
      snapshot({
        participants: [
          participant({ id: ALICE, name: "Alice", hasVoted: true, vote: "3" }),
          participant({ id: BOB, name: "Bob" }),
          participant({ id: CAROL, name: "Carol" }),
          participant({
            id: "44444444-4444-4444-8444-444444444444",
            name: "Dan",
          }),
          participant({
            id: "55555555-5555-4555-8555-555555555555",
            name: "Erin",
          }),
        ],
        self: { id: ALICE, vote: "3" },
      }),
    );

    expect(
      screen.getByText("Waiting on Bob, Carol and 2 more. Votes stay secret until the reveal."),
    ).toBeTruthy();
  });
});

describe("RoomBoard after reveal", () => {
  it("shows results and starts a new round", () => {
    const { socketActions } = renderBoard(
      snapshot({
        phase: "revealed",
        participants: [
          participant({ id: ALICE, name: "Alice", hasVoted: true, vote: "5" }),
          participant({ id: BOB, name: "Bob", hasVoted: true, vote: "8" }),
        ],
        self: { id: ALICE, vote: "5" },
      }),
    );

    expect(screen.getByText("Average")).toBeTruthy();
    expect(screen.getAllByText("6.5")).toHaveLength(2); // average and median
    expect(screen.getByText("The cards are on the table.")).toBeTruthy();
    expect(screen.queryByText(/Consensus/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /New round/ }));
    expect(socketActions.reset).toHaveBeenCalledTimes(1);
  });

  it("celebrates consensus", () => {
    renderBoard(
      snapshot({
        phase: "revealed",
        participants: [
          participant({ id: ALICE, name: "Alice", hasVoted: true, vote: "5" }),
          participant({ id: BOB, name: "Bob", hasVoted: true, vote: "5" }),
        ],
        self: { id: ALICE, vote: "5" },
      }),
    );

    expect(screen.getByText(/Consensus: 5/)).toBeTruthy();
  });

  it("handles a reveal with no cards", () => {
    renderBoard(
      snapshot({
        phase: "revealed",
        participants: [participant({ id: ALICE, name: "Alice" })],
        self: { id: ALICE, vote: null },
      }),
    );

    expect(screen.getByText(/Nobody put a card down/)).toBeTruthy();
  });

  it("keeps reset disabled while disconnected", () => {
    renderBoard(
      snapshot({
        phase: "revealed",
        participants: [participant({ id: ALICE, name: "Alice", hasVoted: true, vote: "5" })],
        self: { id: ALICE, vote: "5" },
      }),
      "reconnecting",
    );

    expect(screen.getByRole("button", { name: /New round/ })).toHaveProperty("disabled", true);
  });
});
