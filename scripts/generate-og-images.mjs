/**
 * Generate locale OG preview cards (1200×630) into public/og-en.png and public/og-ar.png.
 * Uses Chromium so Arabic shaping/RTL is correct (sharp/SVG alone is not enough).
 *
 * Run: node scripts/generate-og-images.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const WIDTH = 1200;
const HEIGHT = 630;

const arabicFontRegular = fs
  .readFileSync(path.join(root, "public/fonts/NotoNaskhArabic-Regular.ttf"))
  .toString("base64");
const arabicFontBold = fs
  .readFileSync(path.join(root, "public/fonts/NotoNaskhArabic-Bold.ttf"))
  .toString("base64");

const copy = {
  en: {
    lang: "en",
    dir: "ltr",
    brand: "WeMaAd Invoice",
    headline: "Get paid in any language.",
    subhead: "Professional invoicing for freelancers and small businesses.",
    domain: "invoice.wemaad.net",
    card: {
      title: "Invoice",
      billTo: "Bill to",
      client: "Nile Studio",
      address: "Cairo, Egypt",
      invoiceNoLabel: "No.",
      invoiceNo: "WM-058",
      dateLabel: "Date",
      date: "10 Mar 2026",
      item1: "Brand identity",
      item1Amt: "8,000",
      item2: "Landing page",
      item2Amt: "10,000",
      totalLabel: "Total",
      total: "EGP 18,000",
      paid: "Paid",
    },
  },
  ar: {
    lang: "ar",
    dir: "rtl",
    brand: "وي ماد إنفويس",
    headline: "احصل على مستحقاتك بأي لغة.",
    subhead: "فوترة احترافية للمستقلين والشركات الصغيرة.",
    domain: "invoice.wemaad.net",
    card: {
      title: "فاتورة",
      billTo: "فاتورة إلى",
      client: "استوديو النيل",
      address: "القاهرة، مصر",
      invoiceNoLabel: "رقم",
      invoiceNo: "WM-058",
      dateLabel: "التاريخ",
      date: "١٠ مارس ٢٠٢٦",
      item1: "هوية بصرية",
      item1Amt: "٨٬٠٠٠",
      item2: "صفحة هبوط",
      item2Amt: "١٠٬٠٠٠",
      totalLabel: "الإجمالي",
      total: "١٨٬٠٠٠ ج.م",
      paid: "مدفوعة",
    },
  },
};

function buildHtml(locale) {
  const t = copy[locale];
  const c = t.card;
  const isAr = locale === "ar";

  return `<!DOCTYPE html>
<html lang="${t.lang}" dir="${t.dir}">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    @font-face {
      font-family: "Noto Naskh Arabic";
      src: url(data:font/ttf;base64,${arabicFontRegular}) format("truetype");
      font-weight: 400;
      font-style: normal;
    }
    @font-face {
      font-family: "Noto Naskh Arabic";
      src: url(data:font/ttf;base64,${arabicFontBold}) format("truetype");
      font-weight: 700;
      font-style: normal;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${WIDTH}px;
      height: ${HEIGHT}px;
      overflow: hidden;
      background: #F2EDE3;
      color: #0C0F16;
      font-family: ${isAr ? `"Noto Naskh Arabic", "Playfair Display", serif` : `"Barlow", system-ui, sans-serif`};
      -webkit-font-smoothing: antialiased;
    }
    .frame {
      position: relative;
      width: 100%;
      height: 100%;
      padding: 56px 64px;
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 48px;
      align-items: center;
      background:
        radial-gradient(ellipse 55% 70% at ${isAr ? "18%" : "82%"} 42%, rgba(27, 216, 235, 0.18), transparent 60%),
        linear-gradient(180deg, #FBF8F2 0%, #F2EDE3 55%, #EDE6D8 100%);
    }
    .frame::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 6px;
      background: #1BD8EB;
    }
    .frame::after {
      content: "";
      position: absolute;
      inset: auto 0 0 0;
      height: 1px;
      background: #D6CFC2;
    }
    .copy { position: relative; z-index: 1; max-width: 560px; }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 28px;
      font-family: ${isAr ? `"Noto Naskh Arabic", serif` : `"Playfair Display", serif`};
      font-weight: 700;
      font-size: ${isAr ? "28px" : "26px"};
      letter-spacing: ${isAr ? "0" : "0.04em"};
      line-height: 1;
    }
    .mark {
      width: 36px;
      height: 36px;
      border: 1.5px solid #0C0F16;
      background: #F2EDE3;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .mark svg { width: 22px; height: 22px; }
    h1 {
      font-family: ${isAr ? `"Noto Naskh Arabic", serif` : `"Playfair Display", serif`};
      font-weight: 700;
      font-size: ${isAr ? "54px" : "58px"};
      line-height: 1.12;
      letter-spacing: ${isAr ? "0" : "-0.02em"};
      margin-bottom: 18px;
      max-width: 14ch;
    }
    .rule {
      width: 72px;
      height: 3px;
      background: #1BD8EB;
      margin-bottom: 18px;
    }
    .sub {
      font-size: ${isAr ? "24px" : "22px"};
      line-height: 1.45;
      color: #5C6370;
      max-width: 28ch;
      font-weight: 400;
    }
    .domain {
      display: inline-flex;
      align-items: center;
      margin-top: 36px;
      padding: 10px 16px;
      border: 1px solid #0C0F16;
      background: #FBF8F2;
      font-family: "Barlow", "Noto Naskh Arabic", sans-serif;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: 0.04em;
      direction: ltr;
      unicode-bidi: isolate;
    }
    .visual {
      position: relative;
      z-index: 1;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .invoice {
      width: 360px;
      background: #FFFFFF;
      border: 1px solid rgba(12, 15, 22, 0.12);
      box-shadow: 0 18px 48px rgba(12, 15, 22, 0.14);
      padding: 28px 26px 24px;
      transform: rotate(${isAr ? "2deg" : "-2deg"});
      font-family: ${isAr ? `"Noto Naskh Arabic", serif` : `"Barlow", sans-serif`};
    }
    .inv-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 22px;
    }
    .inv-brand {
      border: 1px solid #0C0F16;
      padding: 6px 10px;
      font-family: "Playfair Display", "Noto Naskh Arabic", serif;
      font-size: 12px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      font-weight: 700;
      direction: ltr;
      unicode-bidi: isolate;
    }
    .inv-title {
      font-family: ${isAr ? `"Noto Naskh Arabic", serif` : `"Playfair Display", serif`};
      font-size: 28px;
      font-weight: 700;
      line-height: 1;
    }
    .inv-meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      font-size: 13px;
      margin-bottom: 18px;
    }
    .muted {
      color: rgba(12, 15, 22, 0.55);
      font-size: 11px;
      text-transform: ${isAr ? "none" : "uppercase"};
      letter-spacing: ${isAr ? "0" : "0.08em"};
      margin-bottom: 4px;
    }
    .inv-lines {
      border-top: 1px solid rgba(12, 15, 22, 0.15);
      padding-top: 10px;
    }
    .line {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-top: 1px solid rgba(12, 15, 22, 0.08);
      font-size: 13px;
    }
    .line:first-child { border-top: 0; }
    .total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1.5px solid #0C0F16;
      margin-top: 8px;
      padding-top: 10px;
      font-size: 15px;
      font-weight: 700;
    }
    .paid {
      position: absolute;
      ${isAr ? "left" : "right"}: 18px;
      bottom: 54px;
      border: 2px solid #2F6B4F;
      color: #2F6B4F;
      padding: 6px 14px;
      font-family: ${isAr ? `"Noto Naskh Arabic", serif` : `"Playfair Display", serif`};
      font-size: 16px;
      font-weight: 700;
      letter-spacing: ${isAr ? "0" : "0.18em"};
      text-transform: ${isAr ? "none" : "uppercase"};
      transform: rotate(-12deg);
      opacity: 0.85;
      background: rgba(255, 255, 255, 0.72);
    }
  </style>
</head>
<body>
  <div class="frame">
    <div class="copy">
      <div class="brand">
        <span class="mark" aria-hidden="true">
          <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="2" width="10" height="12" fill="#0C0F16"/>
            <rect x="4.5" y="4" width="7" height="1.2" fill="#F2EDE3"/>
            <rect x="4.5" y="6.5" width="7" height="1.2" fill="#F2EDE3"/>
            <rect x="4.5" y="9" width="4.5" height="1.2" fill="#1BD8EB"/>
          </svg>
        </span>
        <span>${t.brand}</span>
      </div>
      <h1>${t.headline}</h1>
      <div class="rule"></div>
      <p class="sub">${t.subhead}</p>
      <div class="domain">${t.domain}</div>
    </div>
    <div class="visual">
      <article class="invoice" dir="${t.dir}">
        <div class="inv-top">
          <div class="inv-brand">WeMaAd</div>
          <div class="inv-title">${c.title}</div>
        </div>
        <div class="inv-meta">
          <div>
            <div class="muted">${c.billTo}</div>
            <div><strong>${c.client}</strong></div>
            <div style="color:rgba(12,15,22,0.7);margin-top:2px">${c.address}</div>
          </div>
          <div style="font-variant-numeric:tabular-nums">
            <div><span class="muted" style="display:inline">${c.invoiceNoLabel}</span> ${c.invoiceNo}</div>
            <div style="margin-top:6px"><span class="muted" style="display:inline">${c.dateLabel}</span> ${c.date}</div>
          </div>
        </div>
        <div class="inv-lines">
          <div class="line"><span>${c.item1}</span><span>${c.item1Amt}</span></div>
          <div class="line"><span>${c.item2}</span><span>${c.item2Amt}</span></div>
          <div class="total"><span>${c.totalLabel}</span><span>${c.total}</span></div>
        </div>
        <div class="paid">${c.paid}</div>
      </article>
    </div>
  </div>
</body>
</html>`;
}

async function renderLocale(browser, locale) {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
  });
  await page.setContent(buildHtml(locale), { waitUntil: "networkidle" });
  // Ensure webfonts are applied before capture.
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await page.waitForTimeout(250);

  const outPath = path.join(root, `public/og-${locale}.png`);
  // Capture at 2× then downscale so WhatsApp/social previews stay crisp at 1200×630.
  const raw = await page.screenshot({
    type: "png",
    clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
    omitBackground: false,
  });
  await page.close();

  await sharp(raw)
    .resize(WIDTH, HEIGHT, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  const stat = fs.statSync(outPath);
  console.log(`wrote ${outPath} (${stat.size} bytes)`);
}

async function main() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  });
  try {
    for (const locale of ["en", "ar"]) {
      await renderLocale(browser, locale);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
