import { describe, it, expect, vi, afterEach } from "vitest";
import { getLang, UI } from "../src/lib/i18n";

afterEach(() => vi.unstubAllGlobals());

describe("i18n static UI dictionary", () => {
  it("has identical non-empty keys in id and en", () => {
    const idKeys = Object.keys(UI.id).sort();
    const enKeys = Object.keys(UI.en).sort();
    expect(idKeys).toEqual(enKeys);
    for (const k of idKeys) {
      expect(UI.id[k].trim().length).toBeGreaterThan(0);
      expect(UI.en[k].trim().length).toBeGreaterThan(0);
    }
  });

  it("returns 'id' safely even if localStorage access throws SecurityError", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    expect(getLang()).toBe("id");
  });
});
