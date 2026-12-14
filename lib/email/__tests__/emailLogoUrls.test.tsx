import { render } from "@react-email/render";
import { describe, expect, it, afterEach } from "vitest";

import { CairoPressEmailLayout } from "../components/CairoPressEmailLayout";
import { EmailMark } from "../components/EmailMark";

const tinyPng =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("email logo rendering", () => {
  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
  });

  it("EmailMark uses absolute PNG on the app origin", async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    const html = await render(<EmailMark size={40} />);
    expect(html).toContain('src="https://invoice.wemaad.net/email-mark.png"');
    expect(html).toContain('alt="WeMaAd Invoice"');
    expect(html).toContain('width="40"');
    expect(html).toContain('height="40"');
    expect(html).not.toContain("data:image");
    expect(html).not.toContain(".svg");
  });

  it("falls back to brand mark when a raw data URI is passed to the layout", async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    const html = await render(
      <CairoPressEmailLayout
        title="Invoice"
        previewText="Preview"
        badgeLabel="Invoice"
        badgeBackground="#E0F7FA"
        badgeColor="#0F766E"
        companyLogoUrl={tinyPng}
        companyName="Nile Studio"
      >
        <p>Body</p>
      </CairoPressEmailLayout>
    );
    expect(html).toContain('src="https://invoice.wemaad.net/email-mark.png"');
    expect(html).toContain("Nile Studio");
    expect(html).not.toContain(tinyPng);
    expect(html).not.toContain("data:image");
  });

  it("renders a signed /api/logo URL with alt text", async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    const logo =
      "https://invoice.wemaad.net/api/logo/user-1?token=abc123&v=deadbeef";
    const html = await render(
      <CairoPressEmailLayout
        title="Invoice"
        previewText="Preview"
        badgeLabel="Invoice"
        badgeBackground="#E0F7FA"
        badgeColor="#0F766E"
        companyLogoUrl={logo}
        companyName="Nile Studio"
      >
        <p>Body</p>
      </CairoPressEmailLayout>
    );
    // react-email HTML-escapes & in attributes
    expect(html).toContain(
      'src="https://invoice.wemaad.net/api/logo/user-1?token=abc123&amp;v=deadbeef"'
    );
    expect(html).toContain('alt="Nile Studio logo"');
    expect(html).toContain('width="40"');
    expect(html).toContain('height="40"');
    expect(html).not.toContain("email-mark.png");
    expect(html).not.toContain("data:image");
  });

  it("renders a public https company logo with alt text", async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    const logo = "https://cdn.example/brand/logo.png";
    const html = await render(
      <CairoPressEmailLayout
        title="Invoice"
        previewText="Preview"
        badgeLabel="Invoice"
        badgeBackground="#E0F7FA"
        badgeColor="#0F766E"
        companyLogoUrl={logo}
        companyName="Nile Studio"
      >
        <p>Body</p>
      </CairoPressEmailLayout>
    );
    expect(html).toContain(`src="${logo}"`);
    expect(html).toContain('alt="Nile Studio logo"');
    expect(html).toContain('width="40"');
    expect(html).toContain('height="40"');
    expect(html).not.toContain("email-mark.png");
  });
});
