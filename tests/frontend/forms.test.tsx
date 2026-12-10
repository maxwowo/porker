// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { RoomInfo } from "../../shared/protocol";
import { NAME_REQUIREMENT } from "../../shared/validation";
import { CreateRoomForm } from "../../src/features/home/CreateRoomForm";
import { JoinRoomForm } from "../../src/features/home/JoinRoomForm";
import { JoinGate } from "../../src/features/room/JoinGate";
import { createRoom } from "../../src/lib/api";

vi.mock("../../src/lib/api", () => ({
  createRoom: vi.fn(),
  ApiError: class ApiError extends Error {
    readonly code: string;
    readonly status: number;
    constructor(message: string, code: string, status: number) {
      super(message);
      this.code = code;
      this.status = status;
    }
  },
}));

const mockedCreateRoom = vi.mocked(createRoom);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
  window.localStorage.clear();
});

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderWithRouter(element: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={element} />
        <Route path="/r/:code" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CreateRoomForm", () => {
  it("rejects a blank name before calling the API", () => {
    renderWithRouter(<CreateRoomForm />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /Deal me in/ }));

    expect(screen.getByRole("alert")).toHaveProperty("textContent", NAME_REQUIREMENT);
    expect(mockedCreateRoom).not.toHaveBeenCalled();
  });

  it("creates a room with the chosen deck and navigates to it", async () => {
    mockedCreateRoom.mockResolvedValue({ code: "ABC234" });
    renderWithRouter(<CreateRoomForm />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "  Sam  " } });
    fireEvent.click(screen.getByLabelText(/T-shirt/));
    fireEvent.click(screen.getByRole("button", { name: /Deal me in/ }));

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/r/ABC234");
    });
    expect(mockedCreateRoom).toHaveBeenCalledWith("tshirt");
    expect(window.localStorage.getItem("porker:name")).toBe(JSON.stringify("Sam"));
  });

  it("surfaces API failures and re-enables the form", async () => {
    mockedCreateRoom.mockRejectedValue(new Error("network down"));
    renderWithRouter(<CreateRoomForm />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Sam" } });
    fireEvent.click(screen.getByRole("button", { name: /Deal me in/ }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByText(/could not be created/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Deal me in/ })).toHaveProperty("disabled", false);
  });
});

describe("JoinRoomForm", () => {
  it("rejects a malformed code", () => {
    renderWithRouter(<JoinRoomForm />);

    fireEvent.change(screen.getByLabelText("Have a code?"), { target: { value: "AB" } });
    fireEvent.click(screen.getByRole("button", { name: "Join" }));

    expect(screen.getByRole("alert").textContent).toContain("not valid");
    expect(screen.queryByTestId("location")).toBeNull();
  });

  it("normalizes the code and navigates", async () => {
    renderWithRouter(<JoinRoomForm />);

    fireEvent.change(screen.getByLabelText("Have a code?"), { target: { value: "abc-234" } });
    expect(screen.getByLabelText("Have a code?")).toHaveProperty("value", "ABC234");

    fireEvent.click(screen.getByRole("button", { name: "Join" }));

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe("/r/ABC234");
    });
  });
});

describe("JoinGate", () => {
  const info: RoomInfo = {
    code: "ABC234",
    deckId: "tshirt",
    phase: "voting",
    round: 2,
    participantCount: 3,
  };

  it("shows the room facts", () => {
    render(<JoinGate code="ABC234" info={info} onJoin={vi.fn()} />);

    expect(screen.getByText("Room ABC234")).toBeTruthy();
    expect(screen.getByText("T-shirt")).toBeTruthy();
    expect(screen.getByText("3 people")).toBeTruthy();
    expect(screen.getByText("Round 2")).toBeTruthy();
  });

  it("rejects a blank name", () => {
    const onJoin = vi.fn();
    render(<JoinGate code="ABC234" info={info} onJoin={onJoin} />);

    fireEvent.change(screen.getByLabelText("Display name"), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: "Join the table" }));

    expect(screen.getByRole("alert")).toHaveProperty("textContent", NAME_REQUIREMENT);
    expect(onJoin).not.toHaveBeenCalled();
  });

  it("joins with the normalized name", () => {
    const onJoin = vi.fn();
    render(<JoinGate code="ABC234" info={info} onJoin={onJoin} />);

    fireEvent.change(screen.getByLabelText("Display name"), {
      target: { value: "  Sam   Smith " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join the table" }));

    expect(onJoin).toHaveBeenCalledWith("Sam Smith");
  });
});
