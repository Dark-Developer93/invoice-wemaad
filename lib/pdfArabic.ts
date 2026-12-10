/**
 * Arabic helpers for @react-pdf/renderer.
 *
 * Important: do NOT pre-reshape or pre-bidi Arabic before handing it to
 * react-pdf. fontkit (via Noto Naskh Arabic, which ships OpenType GSUB
 * init/medi/fina/rlig) shapes logical Unicode natively, and textkit applies
 * the Unicode Bidirectional Algorithm itself.
 *
 * Feeding presentation forms + a manual bidi reorder double-processes the
 * string: letters come out isolated and/or reversed. Always pass logical
 * Arabic (U+0600–U+06FF) and let the PDF engine shape + order it.
 */

/** Arabic Presentation Forms-A/B — produced by manual reshapers. */
const ARABIC_PRESENTATION_FORMS = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Identity for PDF text. Kept as an explicit API so call sites stay language-
 * aware and we can reject accidental presentation-form input in tests.
 */
export function prepareArabicForPdf(text: string): string {
  return text;
}

export function pdfText(
  text: string | null | undefined,
  // language kept for call-site clarity; shaping is fontkit's job for both.
  language: "en" | "ar" = "ar"
): string {
  void language;
  return text ?? "";
}

/** True when the string has no Arabic presentation forms (safe for fontkit). */
export function isLogicalArabicText(text: string): boolean {
  return !ARABIC_PRESENTATION_FORMS.test(text);
}

export function containsPresentationForms(text: string): boolean {
  return ARABIC_PRESENTATION_FORMS.test(text);
}
