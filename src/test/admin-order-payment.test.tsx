import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminOrders from "@/pages/AdminOrders";

const mocks = vi.hoisted(() => ({ update: vi.fn(), toast: vi.fn(), status: "pending", fail: false }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "admin" }, loading: false }) }));
vi.mock("@/lib/router-compat", () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
vi.mock("@/hooks/use-toast", () => ({ toast: mocks.toast }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (table: string) => {
  if (table === "user_roles") {
    const chain = { eq: () => chain, maybeSingle: async () => ({ data: { role: "admin" } }) };
    return { select: () => chain };
  }
  return {
    select: () => ({ order: async () => ({ data: [{ id: "order-one", order_number: 123, customer_name: "לקוחה לדוגמה", customer_email: "test@example.com", subtotal: 152, shipping: 25, total: 177, payment_status: mocks.status, fulfillment_status: "unfulfilled", created_at: "2026-12-22", order_items: [] }] }) }),
    update: (patch: { payment_status: string }) => {
      mocks.update(patch);
      return { eq: () => ({ select: () => ({ single: async () => {
        if (mocks.fail) return { data: null, error: { message: "forbidden" } };
        mocks.status = patch.payment_status;
        return { data: { id: "order-one" }, error: null };
      } }) }) };
    },
  };
} } }));

describe("manual received-payment confirmation", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); mocks.status = "pending"; mocks.fail = false; });
  it("does not mark paid if the owner cancels", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<AdminOrders />);
    fireEvent.click(await screen.findByRole("button", { name: "סימון כשולמה — הזמנה #123" }));
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("marks the existing order paid after confirmation and reloads", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<AdminOrders />);
    fireEvent.click(await screen.findByRole("button", { name: "סימון כשולמה — הזמנה #123" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ payment_status: "paid" }));
    await screen.findByText("שולמה");
    expect(screen.queryByRole("button", { name: "סימון כשולמה — הזמנה #123" })).not.toBeInTheDocument();
  });
  it("keeps the pending order available if the save is denied", async () => {
    mocks.fail = true;
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<AdminOrders />);
    fireEvent.click(await screen.findByRole("button", { name: "סימון כשולמה — הזמנה #123" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "שגיאה" })));
    expect(screen.getByRole("button", { name: "סימון כשולמה — הזמנה #123" })).toBeEnabled();
    expect(mocks.status).toBe("pending");
  });
});