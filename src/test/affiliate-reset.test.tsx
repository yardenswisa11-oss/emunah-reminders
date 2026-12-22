import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  it("does not expose reset controls to nonadmins", async () => {
    mocks.admin = false;
    render(<AdminAffiliates />);
    await screen.findByText("דף זה זמין למנהל בלבד.");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});