// Vitest copies DOM globals onto globalThis but skips localStorage and
// sessionStorage: Node >= 22 already defines them (experimental, and
// undefined without --localstorage-file), so keys present on the Node
// global are not overwritten. Install an in-memory Storage for DOM tests.
function memoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => [...entries.keys()][index] ?? null,
    removeItem: (key) => void entries.delete(key),
    setItem: (key, value) => void entries.set(key, String(value)),
  };
}

if (typeof window !== "undefined") {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    const value = memoryStorage();
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    if (window !== globalThis) {
      Object.defineProperty(window, key, { value, configurable: true, writable: true });
    }
  }
}
