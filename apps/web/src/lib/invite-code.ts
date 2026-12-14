const INVITE_CODE_COOKIE = "openstarter_invite_code";
const INVITE_CODE_MAX_AGE_SECONDS = 600;

export function rememberInviteCode(code: string): void {
  if (typeof document === "undefined") {
    return;
  }
  const value = code.trim();
  if (!value) {
    return;
  }
  document.cookie = `${INVITE_CODE_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${INVITE_CODE_MAX_AGE_SECONDS}; SameSite=Lax`;
}
