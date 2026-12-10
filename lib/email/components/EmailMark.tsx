import { Img } from "@react-email/components";

import { getBaseUrl } from "@/lib/urls";

type EmailMarkProps = {
  size?: number;
};

/**
 * WeMaAd Invoice mark (app/icon.svg → public/email-mark.png).
 * Hosted URL — Gmail/Outlook strip data URIs.
 */
export function EmailMark({ size = 40 }: EmailMarkProps) {
  return (
    <Img
      src={`${getBaseUrl()}/email-mark.png`}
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
