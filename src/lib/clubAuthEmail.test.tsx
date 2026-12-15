import { describe, expect, it } from "vitest";
import { render } from "@react-email/render";
import { SignupEmail } from "./email-templates/signup";
import { MagicLinkEmail } from "./email-templates/magic-link";
import { checkoutEmailToken } from "./checkoutAuthEmail";

describe("club email codes when auth falls back to the app home", () => {
  const url = "https://auth.example.test/verify?redirect_to=https%3A%2F%2Femunah-reminders.lovable.app%2F";
  it("keeps the code available for a returning member despite the fallback destination", async () => {
    const html = await render(<MagicLinkEmail siteName="באמונה שלמה" confirmationUrl={url} token="123456" />);
    expect(html).toContain("123456");
    expect(html).not.toContain('href=');
  });
  it("keeps a new member on the code flow even with a home fallback", async () => {
    const html = await render(<SignupEmail siteName="באמונה שלמה" siteUrl="https://bemunashlema.co.il" recipient="member@example.test" confirmationUrl={url} token="123456" codeOnly={!!checkoutEmailToken(url, "123456")} />);
    expect(html).toContain("123456");
    expect(html).not.toContain("auth.example.test/verify");
    expect(html).not.toContain('href="https://bemunashlema.co.il"');
  });
  it("omits the confirmation link for an explicit club destination", async () => {
    const clubUrl = "https://auth.example.test/verify?redirect_to=https%3A%2F%2Fbemunashlema.co.il%2Fclub";
    const html = await render(<SignupEmail siteName="באמונה שלמה" siteUrl="https://bemunashlema.co.il" recipient="member@example.test" confirmationUrl={clubUrl} token="123456" codeOnly={!!checkoutEmailToken(clubUrl, "123456")} />);
    expect(html).toContain("123456");
    expect(html).not.toContain("auth.example.test/verify");
  });
  it("retains link confirmation for explicit reminders account signup", async () => {
    const accountUrl = "https://auth.example.test/verify?redirect_to=https%3A%2F%2Fbemunashlema.co.il%2Fauth";
    const html = await render(<SignupEmail siteName="באמונה שלמה" siteUrl="https://bemunashlema.co.il" recipient="member@example.test" confirmationUrl={accountUrl} token="123456" codeOnly={!!checkoutEmailToken(accountUrl, "123456")} />);
    expect(html).toContain("auth.example.test/verify");
  });
});