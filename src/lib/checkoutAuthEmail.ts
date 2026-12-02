// Keep normal account-confirmation links outside the inline checkout flow.
export function checkoutEmailToken(confirmationUrl: string, token: string | null) {
  try {
    const url = new URL(confirmationUrl);
    const destination = url.searchParams.get("redirect_to");
    const path = destination ? new URL(destination, url.origin).pathname : url.pathname;
    return path === "/checkout" || path === "/club" ? token ?? "" : "";
  } catch {
    return "";
  }
}