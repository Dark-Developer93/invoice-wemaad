import { Img } from "@react-email/components";

import { getEmailBrandLogoUrl } from "@/lib/urls";

type EmailMarkProps = {
  size?: number;
};

/**
 * WeMaAd Invoice mark (public/email-mark.png).
 * Absolute https PNG from NEXT_PUBLIC_APP_URL — Gmail/Outlook strip data URIs
 * and block SVG; *.vercel.app hosts 308-redirect and break email proxies.
 */
export function EmailMark({ size = 40 }: EmailMarkProps) {
  return (
    <Img
      src={getEmailBrandLogoUrl()}
      width={size}
      height={size}
      alt="WeMaAd Invoice"
      style={{
        display: "block",
        border: "0",
        outline: "none",
        textDecoration: "none",
        width: `${size}px`,
        height: `${size}px`,
      }}
    />
  );
}
