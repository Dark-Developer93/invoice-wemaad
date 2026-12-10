import { describe, expect, it } from "vitest";
import { createRequire } from "module";
import {
  containsPresentationForms,
  isLogicalArabicText,
  pdfText,
  prepareArabicForPdf,
} from "../pdfArabic";

const require = createRequire(import.meta.url);

describe("pdfArabic", () => {
  it("passes logical Arabic through unchanged (no reshape / no bidi)", () => {
    const sample = "فاتورة احترافية";
    expect(pdfText(sample)).toBe(sample);
    expect(prepareArabicForPdf(sample)).toBe(sample);
    expect(isLogicalArabicText(sample)).toBe(true);
    expect(containsPresentationForms(sample)).toBe(false);
  });

  it("keeps mixed Arabic / Latin / digits in logical order", () => {
    const mixed = "EGP 18,000.00 مع الضريبة";
    expect(pdfText(mixed, "ar")).toBe(mixed);
    expect(prepareArabicForPdf(mixed)).toBe(mixed);
  });

  it("detects presentation-form reshaping (the old broken pipeline)", () => {
    const reshaper = require("arabic-persian-reshaper") as {
      ArabicShaper: { convertArabic: (t: string) => string };
    };
    const logical = "فاتورة";
    const shaped = reshaper.ArabicShaper.convertArabic(logical);
    expect(shaped).not.toBe(logical);
    expect(containsPresentationForms(shaped)).toBe(true);
    expect(isLogicalArabicText(shaped)).toBe(false);
  });

  it("treats nullish as empty", () => {
    expect(pdfText(null)).toBe("");
    expect(pdfText(undefined)).toBe("");
  });

  it("leaves English strings untouched", () => {
    expect(pdfText("Invoice", "en")).toBe("Invoice");
  });
});
