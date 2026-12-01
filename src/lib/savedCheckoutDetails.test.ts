import { describe, expect, it } from "vitest";
import { loadCheckoutDetailsFor, saveCheckoutDetails } from "./savedCheckoutDetails";

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
};
const details = { email: "Sara@Example.com", name: "שרה כהן", phone: "052-1234567", address: "הרצל 1", city: "בני ברק", zip: "5120001" };

describe("returning shopper details on her own device", () => {
  it("fills name, phone, street, city and zip for the same email", () => {
    const store = memory();
    saveCheckoutDetails(store, details);
    expect(loadCheckoutDetailsFor(store, " sara@example.com ")).toEqual({ ...details, email: "sara@example.com" });
  });
  it("gives nothing for a different email or an empty device", () => {
    const store = memory();
    expect(loadCheckoutDetailsFor(store, "sara@example.com")).toBeNull();
    saveCheckoutDetails(store, details);
    expect(loadCheckoutDetailsFor(store, "other@example.com")).toBeNull();
    expect(loadCheckoutDetailsFor(store, "")).toBeNull();
  });
});
