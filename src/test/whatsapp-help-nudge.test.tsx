import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import WhatsAppHelpNudge from "@/components/shop/WhatsAppHelpNudge";

const state = vi.hoisted(() => ({ path: "/shop", items: [] as unknown[], consent: true, mobile: false }));
vi.mock("@/lib/router-compat", () => ({ useLocation: () => ({ pathname: state.path }) }));
vi.mock("@/stores/cartStore", () => ({
  useCartStore: (pick: (s: { items: unknown[] }) => unknown) => pick({ items: state.items }),
}));
vi.mock("@/lib/consent", async (original) => ({
  ...(await original<typeof import("@/lib/consent")>()),
  canTrack: () => Promise.resolve(state.consent),
}));

const button = () => screen.queryByRole("link", { name: "לעזרה בוואטסאפ" });
/** 40 seconds of browsing with a scroll in the middle. */
const browseActively = () => {
  act(() => vi.advanceTimersByTime(25_000));
  fireEvent.scroll(window);
  act(() => vi.advanceTimersByTime(15_000));
};

describe("WhatsApp help bubble", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    Object.assign(state, { path: "/shop", items: [], consent: true, mobile: false });
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: state.mobile, media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    window.gtag = vi.fn();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("appears only after 40 seconds of active browsing with an empty cart", () => {
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(25_000));
    fireEvent.scroll(window);
    act(() => vi.advanceTimersByTime(14_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toHaveAttribute("href", expect.stringContaining("wa.me/972539419361"));
  });

  it("does not count time when the visitor is not browsing", () => {
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(120_000));
    expect(button()).not.toBeInTheDocument();
  });

  it("on phones appears at 30 seconds without activity, not before", () => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(29_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toBeInTheDocument();
  });

  it("offers phone help at 40 seconds even while the shopper keeps browsing", () => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    for (let i = 0; i < 3; i++) {
      act(() => vi.advanceTimersByTime(10_000));
      fireEvent.scroll(window);
      expect(button()).not.toBeInTheDocument();
    }
    act(() => vi.advanceTimersByTime(9_000));
    expect(button()).not.toBeInTheDocument();
    fireEvent.touchStart(window);
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "סגירת חלונית העזרה" }));
    act(() => vi.advanceTimersByTime(30_000));
    expect(button()).not.toBeInTheDocument();
  });

  it.each(["scroll", "touchstart", "pointerdown", "keydown"])("phone %s restarts the 30-second wait", (event) => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(5_000));
    fireEvent(window, new Event(event));
    act(() => vi.advanceTimersByTime(29_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toBeInTheDocument();
  });

  it("phone hidden time does not count and returning starts a fresh wait", () => {
    state.mobile = true;
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(5_000));
    hidden.mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(300_000));
    expect(button()).not.toBeInTheDocument();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(29_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toBeInTheDocument();
  });

  it("phone help does not interrupt another dialog", () => {
    state.mobile = true;
    const view = render(<><div role="dialog" data-state="open">בחירת צבע</div><WhatsAppHelpNudge /></>);
    act(() => vi.advanceTimersByTime(30_000));
    expect(button()).not.toBeInTheDocument();
    view.rerender(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(30_000));
    expect(button()).toBeInTheDocument();
  });

  it("phone help stays closed for the visit after dismissal", () => {
    state.mobile = true;
    const view = render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(30_000));
    fireEvent.click(screen.getByRole("button", { name: "סגירת חלונית העזרה" }));
    view.unmount();
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(240_000));
    expect(button()).not.toBeInTheDocument();
  });

  it.each(["/checkout", "/order-success"])("phone idle help never appears on %s", (path) => {
    state.mobile = true;
    state.path = path;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(240_000));
    expect(button()).not.toBeInTheDocument();
  });

  it("phone idle help never appears with products in the cart", () => {
    state.mobile = true;
    state.items = [{}];
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(240_000));
    expect(button()).not.toBeInTheDocument();
  });

  it("stays hidden once a product is in the cart", () => {
    state.items = [{}];
    render(<WhatsAppHelpNudge />);
    browseActively();
    expect(button()).not.toBeInTheDocument();
  });

  it("never shows during checkout", () => {
    state.path = "/checkout";
    render(<WhatsAppHelpNudge />);
    browseActively();
    expect(button()).not.toBeInTheDocument();
  });

  it("closes with X and does not return in the same visit", () => {
    const view = render(<WhatsAppHelpNudge />);
    browseActively();
    fireEvent.click(screen.getByRole("button", { name: "סגירת חלונית העזרה" }));
    expect(button()).not.toBeInTheDocument();
    view.unmount();
    render(<WhatsAppHelpNudge />);
    browseActively();
    expect(button()).not.toBeInTheDocument();
  });

  it("records the click in Google Analytics only with analytics consent", async () => {
    render(<WhatsAppHelpNudge />);
    browseActively();
    fireEvent.click(button()!);
    await act(async () => { await Promise.resolve(); });
    expect(window.gtag).toHaveBeenCalledWith("event", "whatsapp_help_click", expect.objectContaining({ page_path: "/shop" }));

    cleanup();
    sessionStorage.clear();
    state.consent = false;
    window.gtag = vi.fn();
    render(<WhatsAppHelpNudge />);
    browseActively();
    fireEvent.click(button()!);
    await act(async () => { await Promise.resolve(); });
    expect(window.gtag).not.toHaveBeenCalled();
  });
});
