import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ExitIntentPopup from "@/components/shop/ExitIntentPopup";

const state = vi.hoisted(() => ({ path: "/shop", mouse: true }));
vi.mock("@/lib/router-compat", () => ({ useLocation: () => ({ pathname: state.path }) }));
const exit = (clientY = 0) => fireEvent.mouseLeave(document.documentElement, { clientY });
const popup = () => screen.queryByRole("dialog");

describe("exit intent only", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    state.path = "/shop";
    state.mouse = true;
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: state.mouse, media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

  it("only opens at the top edge after browsing, once per visit", () => {
    const view = render(<ExitIntentPopup />);
    exit();
    expect(popup()).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(8000));
    exit(200);
    expect(popup()).not.toBeInTheDocument();
    exit();
    expect(popup()).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ממשיכה לגלוש" }));
    view.unmount();
    render(<ExitIntentPopup />);
    exit();
    expect(popup()).not.toBeInTheDocument();
  });

  it("never treats scrolling or returning from another app as exit intent", () => {
    render(<ExitIntentPopup />);
    act(() => vi.advanceTimersByTime(8000));
    fireEvent.scroll(window);
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(6000));
    fireEvent(document, new Event("visibilitychange"));
    expect(popup()).not.toBeInTheDocument();
    expect(sessionStorage.getItem("exit_popup_shown_v1")).toBeNull();
  });

  it("does not open on touch phones", () => {
    state.mouse = false;
    render(<ExitIntentPopup />);
    act(() => vi.advanceTimersByTime(9000));
    exit();
    expect(popup()).not.toBeInTheDocument();
  });

  it("never interrupts another dialog or checkout", () => {
    const view = render(<><div role="dialog" data-state="open">בחירת צבע</div><ExitIntentPopup /></>);
    act(() => vi.advanceTimersByTime(9000));
    exit();
    expect(screen.queryByText("רגע לפני שאת הולכת 💛")).not.toBeInTheDocument();
    view.unmount();
    state.path = "/checkout";
    render(<ExitIntentPopup />);
    act(() => vi.advanceTimersByTime(9000));
    exit();
    expect(popup()).not.toBeInTheDocument();
  });
});