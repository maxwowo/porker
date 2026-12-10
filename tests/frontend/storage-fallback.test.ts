// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";

// Kept in its own file: this test replaces window.localStorage with a
// throwing getter, which would poison other tests sharing the environment.
describe("storage fallback", () => {
  it("falls back to an in-memory store when browser storage is blocked", async () => {
    vi.resetModules();
    for (const key of ["localStorage", "sessionStorage"] as const) {
      Object.defineProperty(window, key, {
        configurable: true,
        get() {
          throw new Error("denied");
        },
      });
    }

    const storage = await import("../../src/lib/storage");
    storage.writeJson("porker:test", 42);

    expect(storage.readJson("porker:test")).toBe(42);
  });
});
