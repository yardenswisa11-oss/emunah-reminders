// Only explicit reminders-account signup uses a link. Missing/fallback
// redirects must never turn a club code request into a trip to the app home.
export function checkoutEmailToken(confirmationUrl: string, token: string | null) {
  try {
    const url = new URL(confirmationUrl);
    const destination = url.searchParams.get("redirect_to");
    const path = destination ? new URL(destination, url.origin).pathname : url.pathname;
    return path === "/auth" ? "" : token ?? "";
  } catch {
    return token ?? "";
  }
}