import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import WhatsAppHelpNudge from "@/components/shop/WhatsAppHelpNudge";

const state = vi.hoisted(() => ({ path: "/shop", items: [] as unknown[], consent: true }));
vi.mock("@/lib/router-compat", () => ({ useLocation: () => ({ pathname: state.path }) }));
vi.mock("@/stores/cartStore", () => ({
  useCartStore: (pick: (s: { items: unknown[] }) => unknown) => pick({ items: state.items }),
}));
vi.mock("@/lib/consent", async (original) => ({
  ...(await original<typeof import("@/lib/consent")>()),
  canTrack: () => Promise.resolve(state.consent),
}));

const button = () => screen.queryByRole("link", { name: "אשמח לעזרה בוואטסאפ" });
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
    Object.assign(state, { path: "/shop", items: [], consent: true });
    window.gtag = vi.fn();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("appears only after 40 seconds of active browsing with an empty cart", () => {
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(25_000));
    fireEvent.scroll(window);
    act(() => vi.advanceTimersByTime(14_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toHaveAttribute("href", expect.stringContaining("wa.me/972539419361"));
    expect(screen.getByText(/היי יקרה ❤️ עדיין מחפשת את המטפחת המושלמת שלך\?/)).toBeInTheDocument();
  });

  it("does not count time when the visitor is not browsing", () => {
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(120_000));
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
