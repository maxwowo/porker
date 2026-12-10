// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatNumber, pluralize } from "../../src/lib/format";

beforeEach(() => {
  vi.resetModules();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("storage", () => {
  it("round-trips JSON through localStorage", async () => {
    const storage = await import("../../src/lib/storage");

    storage.writeJson("porker:test", { hello: "world" });
    expect(window.localStorage.getItem("porker:test")).toBe(JSON.stringify({ hello: "world" }));
    expect(storage.readJson("porker:test")).toEqual({ hello: "world" });
  });

  it("returns null for missing and corrupt values", async () => {
    const storage = await import("../../src/lib/storage");

    expect(storage.readJson("porker:missing")).toBeNull();
    window.localStorage.setItem("porker:corrupt", "{not json");
    expect(storage.readJson("porker:corrupt")).toBeNull();
  });
});

describe("identity", () => {
  it("creates one stable identity per room", async () => {
    const identity = await import("../../src/lib/identity");

    const first = identity.getOrCreateIdentity("abc234");
    expect(first.participantId).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(identity.getOrCreateIdentity("ABC234").participantId).toBe(first.participantId);
    expect(identity.peekIdentity("ABC234")?.participantId).toBe(first.participantId);
    expect(identity.getOrCreateIdentity("XYZ789").participantId).not.toBe(first.participantId);
  });

  it("discards a stored identity with an invalid participant id", async () => {
    window.localStorage.setItem("porker:identity:ABC234", JSON.stringify({ participantId: "bad" }));
    const identity = await import("../../src/lib/identity");

    expect(identity.peekIdentity("ABC234")).toBeNull();
    expect(identity.getOrCreateIdentity("ABC234").participantId).not.toBe("bad");
  });

  it("remembers the display name", async () => {
    const identity = await import("../../src/lib/identity");

    expect(identity.loadName()).toBe("");
    identity.saveName("Sam");
    expect(identity.loadName()).toBe("Sam");
  });
});

describe("theme", () => {
  it("defaults to the system theme and persists the choice", async () => {
    const theme = await import("../../src/lib/theme");

    expect(theme.storedTheme()).toBeNull();
    theme.saveTheme("dark");
    expect(theme.storedTheme()).toBe("dark");

    window.localStorage.setItem("porker:theme", JSON.stringify("blue"));
    expect(theme.storedTheme()).toBeNull();
  });

  it("applies the theme to the document element", async () => {
    const theme = await import("../../src/lib/theme");

    theme.applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");

    theme.applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("reads the system preference", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query.includes("dark"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const theme = await import("../../src/lib/theme");

    expect(theme.systemTheme()).toBe("dark");
    vi.unstubAllGlobals();
  });
});

describe("format", () => {
  it("pluralizes with a default and a custom plural", () => {
    expect(pluralize(1, "card")).toBe("1 card");
    expect(pluralize(2, "card")).toBe("2 cards");
    expect(pluralize(3, "person", "people")).toBe("3 people");
  });

  it("formats numbers without forced or excess decimals", () => {
    expect(formatNumber(6.5)).toBe("6.5");
    expect(formatNumber(5)).toBe("5");
    expect(formatNumber(4.666)).toBe("4.67");
  });
});
