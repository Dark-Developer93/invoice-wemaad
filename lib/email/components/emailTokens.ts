/**
 * Cairo Press tokens for transactional email (inline hex — no CSS variables).
 * Matches app/globals.css, InvoicePDF, and the WeMaAd mark.
 */
export const emailTokens = {
  paper: "#F2EDE3",
  cream: "#FBF8F2",
  creamSoft: "#F7F2E8",
  ink: "#0C0F16",
  inkMuted: "#5C6370",
  border: "#D6CFC2",
  cyan: "#1BD8EB",
  cyanTint: "#D7F8FC",
  panel: "#151921",
  panelSoft: "#1C212B",
  onInk: "#F2EDE3",
  statusPaid: "#2F6B4F",
  statusPaidBg: "#E8F3EC",
  statusPending: "#B8860B",
  statusPendingBg: "#FBF3DC",
  statusOverdue: "#B91C1C",
  statusOverdueBg: "#FCE8E8",
} as const;

export type EmailTone = "neutral" | "info" | "pending" | "overdue" | "success";

export function toneColors(tone: EmailTone): {
  background: string;
  borderColor: string;
  badgeBackground: string;
  badgeColor: string;
} {
  switch (tone) {
    case "info":
      return {
        background: emailTokens.cyanTint,
        borderColor: emailTokens.cyan,
        badgeBackground: emailTokens.cyanTint,
        badgeColor: emailTokens.ink,
      };
    case "pending":
      return {
        background: emailTokens.statusPendingBg,
        borderColor: emailTokens.statusPending,
        badgeBackground: emailTokens.statusPendingBg,
        badgeColor: emailTokens.statusPending,
      };
    case "overdue":
      return {
        background: emailTokens.statusOverdueBg,
        borderColor: emailTokens.statusOverdue,
        badgeBackground: emailTokens.statusOverdueBg,
        badgeColor: emailTokens.statusOverdue,
      };
    case "success":
      return {
        background: emailTokens.statusPaidBg,
        borderColor: emailTokens.statusPaid,
        badgeBackground: emailTokens.statusPaidBg,
        badgeColor: emailTokens.statusPaid,
      };
    case "neutral":
      return {
        background: emailTokens.creamSoft,
        borderColor: emailTokens.border,
        badgeBackground: emailTokens.creamSoft,
        badgeColor: emailTokens.ink,
      };
    default: {
      const _exhaustive: never = tone;
      return _exhaustive;
    }
  }
}
