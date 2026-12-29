import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FreeShippingBar from "@/components/shop/FreeShippingBar";

const bar = () => screen.getByRole("progressbar", { name: "התקדמות למשלוח חינם" });

describe("Free shipping progress bar", () => {
  it("tells the shopper how much more to add below the threshold", () => {
    render(<FreeShippingBar total={120} threshold={350} />);

    expect(screen.getByText(/הוסיפי עוד/)).toHaveTextContent("230 ₪");
    expect(bar()).toHaveAttribute("aria-valuenow", "120");
    expect(bar()).toHaveAttribute("aria-valuemax", "350");
  });

  it("congratulates once the threshold is reached", () => {
    render(<FreeShippingBar total={350} threshold={350} />);

    expect(screen.getByText("מזל טוב! זכית במשלוח חינם 📦")).toBeInTheDocument();
    expect(bar()).toHaveAttribute("aria-valuenow", "350");
  });

  it("stays hidden while the free shipping offer is off", () => {
    render(<FreeShippingBar total={400} threshold={null} />);

    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
