import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import SamsungNightNotice from "@/components/SamsungNightNotice";

const state = vi.hoisted(() => ({ night: true }));
vi.mock("@/hooks/useSamsungInternet", () => ({ useSamsungInternet: () => state.night }));

describe("night notice dismissal", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    state.night = true;
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  it("disappears automatically after fifteen seconds and stays dismissed", () => {
    const view = render(<SamsungNightNotice />);
    act(() => vi.advanceTimersByTime(14_999));
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    view.unmount();
    render(<SamsungNightNotice />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("allows earlier dismissal with the close button", () => {
    render(<SamsungNightNotice />);
    fireEvent.click(screen.getByRole("button", { name: "סגירת ההודעה" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(sessionStorage.getItem("samsung-night-notice-dismissed")).toBe("1");
  });
  it("does not show or start a timer during day mode", () => {
    state.night = false;
    const timer = vi.spyOn(window, "setTimeout");
    render(<SamsungNightNotice />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(timer).not.toHaveBeenCalledWith(expect.any(Function), 15_000);
    timer.mockRestore();
  });
});