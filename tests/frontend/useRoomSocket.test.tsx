// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DECKS } from "../../shared/decks";
import type { RoomSnapshot } from "../../shared/protocol";
import { useRoomSocket } from "../../src/features/room/useRoomSocket";

const ALICE = "11111111-1111-4111-8111-111111111111";

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;

  readyState = 0;
  readonly sent: string[] = [];
  readonly closes: Array<{ code?: number; reason?: string }> = [];
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
  }

  send(data: string): void {
    this.sent.push(data);
  }

  close(code?: number, reason?: string): void {
    this.closes.push({ code, reason });
    this.readyState = 3;
    this.onclose?.({ code: code ?? 1000 } as CloseEvent);
  }

  open(): void {
    this.readyState = 1;
    this.onopen?.(new Event("open"));
  }

  receive(data: string): void {
    this.onmessage?.({ data } as MessageEvent);
  }

  serverClose(code: number): void {
    this.readyState = 3;
    this.onclose?.({ code } as CloseEvent);
  }

  get parsedSent(): unknown[] {
    return this.sent.map((entry) => {
      try {
        return JSON.parse(entry) as unknown;
      } catch {
        return entry;
      }
    });
  }
}

function snapshot(version: number): RoomSnapshot {
  return {
    code: "ABC234",
    deck: DECKS.fibonacci,
    phase: "voting",
    round: 1,
    participants: [],
    self: { id: ALICE, vote: null },
    version,
  };
}

function stateMessage(version: number): string {
  return JSON.stringify({ type: "state", snapshot: snapshot(version) });
}

function renderSocket(overrides: Partial<Parameters<typeof useRoomSocket>[0]> = {}) {
  return renderHook(() =>
    useRoomSocket({
      code: "ABC234",
      participantId: ALICE,
      name: "Alice",
      enabled: true,
      ...overrides,
    }),
  );
}

beforeEach(() => {
  FakeWebSocket.instances = [];
  vi.stubGlobal("WebSocket", FakeWebSocket);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useRoomSocket", () => {
  it("does not connect while disabled", () => {
    renderSocket({ enabled: false });

    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it("joins on open and applies state, ignoring stale versions and pongs", () => {
    const { result } = renderSocket();
    const socket = FakeWebSocket.instances[0];

    expect(socket.url).toContain("/api/rooms/ABC234/ws");
    expect(result.current.status).toBe("connecting");

    act(() => socket.open());
    expect(result.current.status).toBe("open");
    expect(socket.parsedSent).toEqual([{ type: "join", participantId: ALICE, name: "Alice" }]);

    act(() => socket.receive("pong"));
    expect(result.current.snapshot).toBeNull();

    act(() => socket.receive(stateMessage(5)));
    expect(result.current.snapshot?.version).toBe(5);

    act(() => socket.receive(stateMessage(4)));
    expect(result.current.snapshot?.version).toBe(5);

    act(() => socket.receive(stateMessage(6)));
    expect(result.current.snapshot?.version).toBe(6);
  });

  it("uses the latest name when joining after a rerender", () => {
    const { rerender } = renderHook(
      ({ name }: { name: string }) =>
        useRoomSocket({ code: "ABC234", participantId: ALICE, name, enabled: true }),
      { initialProps: { name: "Alice" } },
    );
    rerender({ name: "Alicia" });

    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    expect(socket.parsedSent).toEqual([{ type: "join", participantId: ALICE, name: "Alicia" }]);
  });

  it("surfaces server errors", () => {
    const { result } = renderSocket();
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    act(() =>
      socket.receive(JSON.stringify({ type: "error", code: "INVALID_NAME", message: "Nope." })),
    );

    expect(result.current.error).toEqual({ code: "INVALID_NAME", message: "Nope." });
  });

  it("reconnects after an abnormal close and rejoins", () => {
    const { result } = renderSocket();
    const first = FakeWebSocket.instances[0];
    act(() => first.open());
    act(() => first.receive(stateMessage(2)));

    act(() => first.serverClose(1006));
    expect(result.current.status).toBe("reconnecting");
    expect(FakeWebSocket.instances).toHaveLength(1);

    act(() => vi.advanceTimersByTime(2_000));
    expect(FakeWebSocket.instances).toHaveLength(2);

    const second = FakeWebSocket.instances[1];
    act(() => second.open());
    expect(second.parsedSent).toEqual([{ type: "join", participantId: ALICE, name: "Alice" }]);

    act(() => second.receive(stateMessage(3)));
    expect(result.current.snapshot?.version).toBe(3);
  });

  it("treats room-gone closes as fatal and does not reconnect", () => {
    const { result } = renderSocket();
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    act(() => socket.serverClose(4001));

    expect(result.current.status).toBe("closed");
    expect(result.current.error?.code).toBe("ROOM_GONE");

    act(() => vi.advanceTimersByTime(30_000));
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it("sends ping heartbeats and closes sockets that miss a pong", () => {
    renderSocket();
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    act(() => vi.advanceTimersByTime(25_000));
    expect(socket.sent).toContain("ping");
    expect(socket.closes).toHaveLength(0);

    act(() => vi.advanceTimersByTime(25_000));
    expect(socket.closes).toEqual([{ code: 4000, reason: "Heartbeat timeout" }]);
  });

  it("resets the heartbeat when any message arrives", () => {
    renderSocket();
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    act(() => vi.advanceTimersByTime(25_000));
    act(() => socket.receive(stateMessage(1)));
    act(() => vi.advanceTimersByTime(25_000));

    expect(socket.sent.filter((entry) => entry === "ping")).toHaveLength(2);
    expect(socket.closes).toHaveLength(0);
  });

  it("sends actions and closes after leaving", () => {
    const { result } = renderSocket();
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    act(() => result.current.actions.vote("5"));
    act(() => result.current.actions.reveal());
    act(() => result.current.actions.reset());
    act(() => result.current.actions.leave());

    expect(socket.parsedSent).toEqual([
      { type: "join", participantId: ALICE, name: "Alice" },
      { type: "vote", card: "5" },
      { type: "reveal" },
      { type: "reset" },
      { type: "leave" },
    ]);

    act(() => vi.advanceTimersByTime(100));
    expect(socket.closes).toEqual(expect.arrayContaining([{ code: 1000, reason: "Left room" }]));
  });

  it("closes the socket on unmount", () => {
    const { unmount } = renderSocket();
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    unmount();

    expect(socket.closes).toEqual([{ code: 1000, reason: "Leaving room" }]);
  });
});
