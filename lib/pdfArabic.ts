import bidiFactory from "bidi-js";
// arabic-persian-reshaper has no official types
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ArabicReshaper = require("arabic-persian-reshaper") as {
  ArabicShaper: { convertArabic: (text: string) => string };
};

const bidi = bidiFactory();

/** Shape + reorder Arabic for @react-pdf (limited native bidi). */
export function shapeArabic(text: string): string {
  if (!text) return text;
  if (!/[\u0600-\u06FF]/.test(text)) return text;
  const shaped = ArabicReshaper.ArabicShaper.convertArabic(text);
  const embeddingLevels = bidi.getEmbeddingLevels(shaped);
  const reorder = bidi.getReorderedString(shaped, embeddingLevels);
  return reorder;
}

export function maybeShape(text: string, language: string): string {
  return language === "ar" ? shapeArabic(text) : text;
}
