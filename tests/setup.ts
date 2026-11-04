import { afterEach, vi } from "vitest";

// Browser storage for unit tests, independent of Node's experimental disk
// storage. Installed before importing persisted stores; never used by the app.
const values = new Map<string, string>();
const storage: Storage = {
  get length() { return values.size; },
  clear: () => values.clear(),
  getItem: (key) => values.get(key) ?? null,
  key: (index) => [...values.keys()][index] ?? null,
  removeItem: (key) => { values.delete(key); },
  setItem: (key, value) => { values.set(key, String(value)); },
};
vi.stubGlobal("localStorage", storage);
afterEach(() => storage.clear());
