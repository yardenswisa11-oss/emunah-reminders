import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ShopFittingLogin from "@/components/shop/ShopFittingLogin";
import { useFittingAccessStore } from "@/lib/fittingAccessStore";

const mocks = vi.hoisted(() => ({
  check: vi.fn(),
  requestCode: vi.fn(),
  verify: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/virtualTryOn.functions", () => ({ checkFittingClubAccess: mocks.check }));
vi.mock("@/lib/clubRegistration", () => ({ requestFittingClubCode: mocks.requestCode }));
vi.mock("@/lib/clubOtp", () => ({ verifyClubOtp: mocks.verify }));
vi.mock("@/lib/router-compat", () => ({
  useNavigate: () => mocks.navigate,
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock("@/components/shop/ShopHeader", () => ({ default: () => null }));
vi.mock("@/components/shop/PromoPopup", () => ({ default: () => null }));

describe("fitting email verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    useFittingAccessStore.setState({ email: null, hydrated: true });
    mocks.check.mockResolvedValue({ eligible: true });
    mocks.requestCode.mockImplementation(async (email: string) => email.trim().toLowerCase());
    mocks.verify.mockResolvedValue({ id: "member" });
  });
  afterEach(cleanup);

  it("sends a code to an eligible member and enters only after it verifies", async () => {
    render(<ShopFittingLogin />);
    fireEvent.change(screen.getByLabelText("המייל שלך"), { target: { value: " Member@Example.com " } });
    fireEvent.click(screen.getByRole("button", { name: "שלחי קוד אימות" }));
    const input = await screen.findByLabelText("קוד האימות למדידה");
    expect(mocks.check).toHaveBeenCalledWith({ data: { email: "member@example.com" } });
    expect(mocks.requestCode).toHaveBeenCalledWith("member@example.com");
    expect(mocks.navigate).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "אימות וכניסה למדידה" }));
    await waitFor(() => expect(mocks.verify).toHaveBeenCalledWith("member@example.com", "123456"));
    expect(useFittingAccessStore.getState().email).toBe("member@example.com");
    expect(mocks.navigate).toHaveBeenCalledWith("/shop?tryon=1", { replace: true });
  });

  it("does not send a fitting code to a nonmember", async () => {
    mocks.check.mockResolvedValue({ eligible: false });
    render(<ShopFittingLogin />);
    fireEvent.change(screen.getByLabelText("המייל שלך"), { target: { value: "other@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "שלחי קוד אימות" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("המדידה מיועדת לחברות מועדון");
    expect(mocks.requestCode).not.toHaveBeenCalled();
    expect(mocks.verify).not.toHaveBeenCalled();
  });

  it("keeps the member out when the emailed code is wrong", async () => {
    mocks.verify.mockRejectedValue(new Error("wrong code"));
    render(<ShopFittingLogin />);
    fireEvent.change(screen.getByLabelText("המייל שלך"), { target: { value: "member@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "שלחי קוד אימות" }));
    fireEvent.change(await screen.findByLabelText("קוד האימות למדידה"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "אימות וכניסה למדידה" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("הקוד שגוי או שפג תוקפו");
    expect(useFittingAccessStore.getState().email).toBeNull();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
