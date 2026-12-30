import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import AdminAffiliates from "@/pages/AdminAffiliates";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), toast: vi.fn(), admin: true, user: { id: "admin" } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user, loading: false }) }));
vi.mock("@/hooks/useIsAdmin", () => ({ useIsAdmin: () => ({ isAdmin: mocks.admin, checking: false }) }));
vi.mock("@/lib/router-compat", () => ({ useNavigate: () => vi.fn(), Navigate: () => null }));
vi.mock("@/hooks/use-toast", () => ({ toast: mocks.toast }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: mocks.rpc,
  from: () => ({ select: () => ({ not: async () => ({ data: [], error: null }), order: async () => ({ data: [
    { id: "one", name: "משפיענית א", slug: "one", channel: "influencer", active: true, commission_percent: 10 },
    { id: "two", name: "משפיענית ב", slug: "two", channel: "influencer", active: true, commission_percent: 10 },
    { id: "tohar", name: "טוהר יונתן", slug: "tohar", channel: "influencer", active: true, commission_percent: 5 },
    { id: "google", name: "גוגל ממומן", slug: "google-ads", channel: "google", active: true, commission_percent: 0 },
    { id: "facebook", name: "פייסבוק ממומן", slug: "facebook-paid", channel: "facebook", active: true, commission_percent: 0 },
  ] }) }) }),
} }));

describe("per-affiliate reset confirmation", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    mocks.admin = true;
    mocks.rpc.mockResolvedValue({ data: [], error: null });
  });
  it("does not reset on opening or cancelling confirmation", async () => {
    render(<AdminAffiliates />);
    fireEvent.click(await screen.findByRole("button", { name: "איפוס נתונים — משפיענית א" }));
    fireEvent.click(screen.getByRole("button", { name: "ביטול" }));
    expect(mocks.rpc.mock.calls.filter(([name]) => name === "reset_affiliate_stats")).toHaveLength(0);
  });
  it("resets only the chosen affiliate and reloads its statistics", async () => {
    render(<AdminAffiliates />);
    fireEvent.click(await screen.findByRole("button", { name: "איפוס נתונים — משפיענית ב" }));
    fireEvent.click(screen.getByRole("button", { name: "אישור איפוס" }));
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("reset_affiliate_stats", { _affiliate_id: "two" }));
    await waitFor(() => expect(mocks.rpc.mock.calls.filter(([name]) => name === "affiliate_stats")).toHaveLength(2));
    expect(mocks.rpc.mock.calls.filter(([name]) => name === "reset_affiliate_stats")).toHaveLength(1);
  });
  it("keeps confirmation available for retry after a failed reset", async () => {
    mocks.rpc.mockImplementation(async (name: string) => ({ data: [], error: name === "reset_affiliate_stats" ? { message: "forbidden" } : null }));
    render(<AdminAffiliates />);
    fireEvent.click(await screen.findByRole("button", { name: "איפוס נתונים — משפיענית א" }));
    fireEvent.click(screen.getByRole("button", { name: "אישור איפוס" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "האיפוס נכשל" })));
    expect(screen.getByRole("button", { name: "אישור איפוס" })).toBeEnabled();
    expect(mocks.rpc.mock.calls.filter(([name]) => name === "affiliate_stats")).toHaveLength(1);
  });
  it("shows Tohar's two copyable links with separate category statistics", async () => {
    mocks.rpc.mockImplementation(async (name: string) => ({
      data: name === "affiliate_campaign_stats" ? [
        { affiliate_id: "tohar", campaign: "scarves", visits: 7, unique_visitors: 3, add_to_carts: 2, purchases: 1, revenue: 152, cancelled_orders: 0, pending_orders: 1, commission: 7.6 },
        { affiliate_id: "tohar", campaign: "volume", visits: 4, unique_visitors: 2, add_to_carts: 1, purchases: 2, revenue: 190, cancelled_orders: 0, pending_orders: 0, commission: 9.5 },
      ] : [],
      error: null,
    }));
    render(<AdminAffiliates />);
    expect((await screen.findByLabelText("קישור מטפחות — טוהר יונתן") as HTMLInputElement).value).toContain("cat=scarves");
    const volumeLink = new URL((screen.getByLabelText("קישור נפחים — טוהר יונתן") as HTMLInputElement).value);
    expect(volumeLink.pathname).toBe("/shop/volume");
    expect(volumeLink.searchParams.get("utm_content")).toBe("volume");
    expect(volumeLink.searchParams.get("ref")).toBe("tohar");
    expect(screen.getByRole("button", { name: "העתקת קישור מטפחות — טוהר יונתן" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "העתקת קישור נפחים — טוהר יונתן" })).toBeInTheDocument();
    expect(within(screen.getByTestId("tohar-campaign-scarves")).getByText("7")).toBeInTheDocument();
    expect(within(screen.getByTestId("tohar-campaign-scarves")).getByText("₪7.6")).toBeInTheDocument();
    expect(within(screen.getByTestId("tohar-campaign-volume")).getByText("4")).toBeInTheDocument();
    expect(within(screen.getByTestId("tohar-campaign-volume")).getByText("₪9.5")).toBeInTheDocument();
  });
  it("reloads general and campaign statistics for the selected period", async () => {
    const view = render(<AdminAffiliates period="today" />);
    await screen.findByRole("button", { name: "איפוס נתונים — משפיענית א" });
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("affiliate_stats", { _period: "today" }));
    expect(mocks.rpc).toHaveBeenCalledWith("affiliate_campaign_stats", { _period: "today" });

    view.rerender(<AdminAffiliates period="7d" />);
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("affiliate_stats", { _period: "7d" }));
    expect(mocks.rpc).toHaveBeenCalledWith("affiliate_campaign_stats", { _period: "7d" });
    expect(mocks.rpc.mock.calls.filter(([name]) => name === "affiliate_stats")).toHaveLength(2);
  });
  it("loads yesterday and a complete custom date range in both reports", async () => {
    const view = render(<AdminAffiliates period="yesterday" />);
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("affiliate_stats", { _period: "yesterday" }));
    expect(mocks.rpc).toHaveBeenCalledWith("affiliate_campaign_stats", { _period: "yesterday" });

    view.rerender(<AdminAffiliates period="custom" from="2026-12-01" to="2026-12-03" />);
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("affiliate_stats", { _period: "custom:2026-12-01:2026-12-03" }));
    expect(mocks.rpc).toHaveBeenCalledWith("affiliate_campaign_stats", { _period: "custom:2026-12-01:2026-12-03" });
  });
  it("keeps the custom date controls connected to the selected range", async () => {
    const onDateRangeChange = vi.fn();
    render(<AdminAffiliates period="custom" from="2026-12-01" to="2026-12-03" onDateRangeChange={onDateRangeChange} />);
    const from = await screen.findByLabelText("מתאריך");
    fireEvent.change(from, { target: { value: "2026-12-02" } });
    expect(onDateRangeChange).toHaveBeenCalledWith({ from: "2026-12-02", to: "2026-12-03" });
  });
  it("does not expose reset controls to nonadmins", async () => {
    mocks.admin = false;
    render(<AdminAffiliates />);
    await screen.findByText("דף זה זמין למנהל בלבד.");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it.each(["גוגל ממומן", "פייסבוק ממומן"])("shows three category-specific paid links for %s", async (name) => {
    render(<AdminAffiliates />);
    const evening = new URL((await screen.findByLabelText(`קישור מטפחות ערב — ${name}`) as HTMLInputElement).value);
    const daily = new URL((screen.getByLabelText(`קישור מטפחות יומיום — ${name}`) as HTMLInputElement).value);
    const volume = new URL((screen.getByLabelText(`קישור בובואים / נפחים — ${name}`) as HTMLInputElement).value);
    expect(evening.searchParams.get("cat")).toBe("evening-scarves");
    expect(daily.pathname).toBe("/shop/daily");
    expect(volume.pathname).toBe("/shop/volume");
    for (const url of [evening, daily, volume]) expect(url.searchParams.get("ref")).toBe(name === "גוגל ממומן" ? "google-ads" : "facebook-paid");
    expect(screen.getByRole("button", { name: `העתקת קישור מטפחות ערב — ${name}` })).toBeEnabled();
  });
});
