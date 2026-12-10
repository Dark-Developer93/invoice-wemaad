import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

function leafKeys(
  obj: Record<string, unknown>,
  prefix = ""
): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...leafKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

describe("message catalog parity", () => {
  it("keeps identical leaf keys in en.json and ar.json", () => {
    const enKeys = leafKeys(en as Record<string, unknown>).sort();
    const arKeys = leafKeys(ar as Record<string, unknown>).sort();

    const missingInAr = enKeys.filter((k) => !arKeys.includes(k));
    const missingInEn = arKeys.filter((k) => !enKeys.includes(k));

    expect({ missingInAr, missingInEn }).toEqual({
      missingInAr: [],
      missingInEn: [],
    });
    expect(arKeys).toEqual(enKeys);
  });

  it("has non-empty Arabic values for every leaf", () => {
    const empty: string[] = [];
    for (const key of leafKeys(ar as Record<string, unknown>)) {
      const parts = key.split(".");
      let cur: unknown = ar;
      for (const part of parts) {
        cur = (cur as Record<string, unknown>)[part];
      }
      if (typeof cur !== "string" || cur.trim() === "") {
        empty.push(key);
      }
    }
    expect(empty).toEqual([]);
  });
});
