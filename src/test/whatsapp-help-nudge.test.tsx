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

const button = () => screen.queryByRole("link", { name: state.mobile ? "היי אהובה ❤️ צריכה עזרה בבחירת המטפחת שלך?" : "לעזרה בוואטסאפ" });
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
    const anchor = document.createElement("div");
    anchor.setAttribute("data-whatsapp-anchor", "");
    anchor.innerHTML = '<a href="https://wa.me/972539419361" aria-label="שלחי הודעה בווצאפ">WA</a>';
    document.body.appendChild(anchor);
    vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue({ left: 309, right: 369, top: 776, bottom: 828, width: 60, height: 52 } as DOMRect);
  });
  afterEach(() => {
    cleanup();
    document.querySelector("[data-whatsapp-anchor]")?.remove();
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

  it("shows on phones after 30 seconds while actively browsing and disappears after 18 seconds", () => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    for (let i = 0; i < 2; i++) {
      act(() => vi.advanceTimersByTime(10_000));
      fireEvent.scroll(window);
      expect(button()).not.toBeInTheDocument();
    }
    act(() => vi.advanceTimersByTime(10_000));
    expect(button()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(17_999));
    expect(button()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(60_000));
    expect(button()).not.toBeInTheDocument();
  });

  it.each(["scroll", "touchstart", "pointerdown", "keydown"])("phone %s does not restart the 30-second wait", (event) => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(5_000));
    fireEvent(window, new Event(event));
    act(() => vi.advanceTimersByTime(24_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toBeInTheDocument();
  });

  it("phone hidden time does not count toward 30 visible seconds", () => {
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
    act(() => vi.advanceTimersByTime(24_000));
    expect(button()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(button()).toBeInTheDocument();
  });

  it("phone help does not interrupt another dialog", () => {
    state.mobile = true;
    const view = render(<><div role="dialog" data-state="open">בחירת צבע</div><WhatsAppHelpNudge /></>);
    act(() => vi.advanceTimersByTime(30_000));
    expect(button()).not.toBeInTheDocument();
    view.rerender(<>{null}<WhatsAppHelpNudge /></>);
    act(() => vi.advanceTimersByTime(1_000));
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

  it("shares the WhatsApp button's parent and hides when that button is hidden", () => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(30_000));
    const bubble = screen.getByRole("complementary", { name: "עזרה בבחירת מטפחת" });
    const anchor = document.querySelector<HTMLElement>("[data-whatsapp-anchor]")!;
    expect(bubble.parentElement).toBe(anchor);
    vi.mocked(anchor.getBoundingClientRect).mockReturnValue({ width: 0, height: 0 } as DOMRect);
    fireEvent(window, new Event("resize"));
    expect(button()).not.toBeInTheDocument();
  });

  it("hides rather than detaching when scrolling brings an add-to-cart button underneath, and returns when clear", () => {
    state.mobile = true;
    render(<><button>הוסיפי לעגלה</button><WhatsAppHelpNudge /></>);
    act(() => vi.advanceTimersByTime(30_000));
    const bubble = screen.getByRole("complementary", { name: "עזרה בבחירת מטפחת" });
    const purchase = screen.getByRole("button", { name: "הוסיפי לעגלה" });
    vi.spyOn(bubble, "getBoundingClientRect").mockReturnValue({ left: 79, right: 303, top: 780, bottom: 824, width: 224, height: 44 } as DOMRect);
    const purchaseRect = vi.spyOn(purchase, "getBoundingClientRect").mockReturnValue({ left: 100, right: 180, top: 790, bottom: 830, width: 80, height: 40 } as DOMRect);
    fireEvent.scroll(window);
    expect(button()).not.toBeInTheDocument();
    expect(bubble.parentElement).toHaveAttribute("data-whatsapp-anchor");
    purchaseRect.mockReturnValue({ left: 100, right: 180, top: 600, bottom: 640, width: 80, height: 40 } as DOMRect);
    fireEvent.scroll(window);
    expect(button()).toBeVisible();
  });

  it.each(["/cart", "/checkout", "/order-success"])("phone idle help never appears on %s", (path) => {
    state.mobile = true;
    state.path = path;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(240_000));
    expect(button()).not.toBeInTheDocument();
  });

  it("clicking the mobile bubble opens the existing WhatsApp link and dismisses it", async () => {
    state.mobile = true;
    render(<WhatsAppHelpNudge />);
    act(() => vi.advanceTimersByTime(30_000));
    expect(button()).toHaveAttribute("href", expect.stringContaining("wa.me/972539419361"));
    expect(button()).toHaveAttribute("target", "_blank");
    fireEvent.click(button()!);
    await act(async () => { await Promise.resolve(); });
    expect(button()).not.toBeInTheDocument();
    expect(window.gtag).toHaveBeenCalledTimes(1);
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
