#!/usr/bin/env node
/**
 * Verifies Next.js output file tracing included pdfkit standard fonts.
 * Run after `pnpm build` — fails if Helvetica.cjs (etc.) is missing from NFT files.
 *
 * Cause: pdfkit 0.21 loads fonts via runtime require; without
 * outputFileTracingIncludes, Vercel omits them and PDF generation crashes.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FONT_MARKER = "standard-fonts";
const REQUIRED_FONT = "Helvetica.cjs";

const CANDIDATES = [
  ".next/server/app/api/invoice/[invoiceId]/route.js.nft.json",
  ".next/server/app/dashboard/invoices/page.js.nft.json",
];

function readNft(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) {
    return { ok: false, reason: `missing file: ${relPath}` };
  }
  const data = JSON.parse(fs.readFileSync(abs, "utf8"));
  const files = Array.isArray(data.files) ? data.files : [];
  const withFonts = files.filter((f) => String(f).includes(FONT_MARKER));
  const hasHelvetica = files.some((f) => String(f).includes(REQUIRED_FONT));
  if (!hasHelvetica) {
    return {
      ok: false,
      reason: `${relPath}: no ${REQUIRED_FONT} in traced files (found ${withFonts.length} standard-fonts entries)`,
      sample: withFonts.slice(0, 5),
    };
  }
  return {
    ok: true,
    path: relPath,
    standardFontCount: withFonts.length,
    helvetica: files.find((f) => String(f).includes(REQUIRED_FONT)),
  };
}

const results = CANDIDATES.map(readNft);
for (const r of results) {
  if (r.ok) {
    console.log(`OK  ${r.path}`);
    console.log(`    Helvetica: ${r.helvetica}`);
    console.log(`    standard-fonts entries: ${r.standardFontCount}`);
  } else {
    console.error(`FAIL ${r.reason}`);
    if (r.sample?.length) console.error(`    sample: ${r.sample.join(", ")}`);
  }
}

if (results.some((r) => !r.ok)) {
  process.exit(1);
}

console.log("\nAll checked NFT traces include pdfkit standard fonts.");
