import { Heading, Link, Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";

import { formatEmailMessageWithBidi } from "../formatEmailNodes";
import { getEmailMessages } from "../getEmailMessages";
import { CairoPressEmailLayout } from "./CairoPressEmailLayout";
import { InvoiceSummaryBlock } from "./InvoiceSummaryBlock";
import {
  button,
  buttonContainer,
  localizedHeading,
  noticeBox,
  text,
} from "./emailStyles";
import { emailTokens } from "./emailTokens";

type InvoiceEmailTemplateProps = {
  title: string;
  previewText: string;
  badge: { label: string; background: string; color: string };
  heading: string;
  notice: { text: string; background: string; borderColor: string };
  detailsHeading: string;
  bodyText: string;
  buttonText: string;
  clientName: string;
  invoiceNumber: string;
  invoiceDueDate: string;
  invoiceAmount: string;
  invoiceLink: string;
  amountBreakdown?: Array<{ label: string; value: string }>;
  /** Secondary CTA — client reports they already paid. */
  claimPaidLink?: string;
  claimPaidButtonText?: string;
  alreadyPaidHint?: string;
  locale?: Locale;
  brandAccentColor?: string;
  companyLogoUrl?: string;
  companyName?: string;
};

export function InvoiceEmailTemplate({
  title,
  previewText,
  badge,
  heading,
  notice,
  detailsHeading,
  bodyText,
  buttonText,
  clientName,
  invoiceNumber,
  invoiceDueDate,
  invoiceAmount,
  invoiceLink,
  amountBreakdown,
  claimPaidLink,
  claimPaidButtonText,
  alreadyPaidHint,
  locale = "en",
  brandAccentColor,
  companyLogoUrl,
  companyName,
}: InvoiceEmailTemplateProps) {
  const t = getEmailMessages(locale);
  const noticeBorder = brandAccentColor ?? notice.borderColor;
  const noticeStyle = noticeBox(locale, {
    background: notice.background,
    borderColor: noticeBorder,
  });

  const primaryButton = brandAccentColor
    ? {
        ...button,
        backgroundColor: brandAccentColor,
        border: `2px solid ${brandAccentColor}`,
      }
    : button;

  const secondaryButton = {
    ...button,
    backgroundColor: emailTokens.cream,
    color: emailTokens.ink,
    border: `1px solid ${emailTokens.ink}`,
  };

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={title}
      previewText={previewText}
      badgeLabel={badge.label}
      badgeBackground={badge.background}
      badgeColor={badge.color}
      brandAccentColor={brandAccentColor}
      companyLogoUrl={companyLogoUrl}
      companyName={companyName}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {heading}
      </Heading>

      <Text className="cp-text" style={text}>
        {formatEmailMessageWithBidi(t.hello, { name: clientName })}
      </Text>

      <div style={noticeStyle}>
        <Text className="cp-text" style={{ ...text, margin: 0 }}>
          {notice.text}
        </Text>
      </div>

      <InvoiceSummaryBlock
        locale={locale}
        invoiceNumber={invoiceNumber}
        invoiceDueDate={invoiceDueDate}
        invoiceAmount={invoiceAmount}
        amountBreakdown={amountBreakdown}
        heading={detailsHeading}
      />

      <Text className="cp-text" style={text}>
        {bodyText}
      </Text>

      <div style={buttonContainer}>
        <Link href={invoiceLink} className="cp-btn" style={primaryButton}>
          {buttonText}
        </Link>
      </div>

      {claimPaidLink ? (
        <>
          {alreadyPaidHint ? (
            <Text className="cp-text" style={text}>
              {alreadyPaidHint}
            </Text>
          ) : null}
          <div style={buttonContainer}>
            <Link
              href={claimPaidLink}
              className="cp-btn"
              style={secondaryButton}
            >
              {claimPaidButtonText ?? t.alreadyPaidButton}
            </Link>
          </div>
        </>
      ) : null}
    </CairoPressEmailLayout>
  );
}
