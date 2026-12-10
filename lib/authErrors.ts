export const AUTH_ERROR_CODES = [
  "Verification",
  "Configuration",
  "AccessDenied",
  "Default",
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export function normalizeAuthErrorCode(
  value: string | undefined | null
): AuthErrorCode {
  if (value === "Verification") return "Verification";
  if (value === "Configuration") return "Configuration";
  if (value === "AccessDenied") return "AccessDenied";
  return "Default";
}

export function authErrorPrimaryHref(code: AuthErrorCode): string {
  switch (code) {
    case "Configuration":
      return "/";
    case "Verification":
    case "AccessDenied":
    case "Default":
      return "/login";
    default: {
      const _exhaustive: never = code;
      return _exhaustive;
    }
  }
}
