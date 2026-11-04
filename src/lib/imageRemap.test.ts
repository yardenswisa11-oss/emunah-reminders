import { describe, it, expect } from "vitest";
import { remapVariantImages, orderMoveToFront, orderRemove, orderSwap } from "./imageRemap";

const v = (img: string) => ({ options: [{ name: "צבע", value: "#fff" }, { name: "_image", value: img }] });
const imgOf = (x: { options: { name: string; value: string }[] }) =>
  x.options.find((o) => o.name === "_image")?.value;

describe("variant photo links", () => {
  it("setting photo 10 as main keeps every colour on its own photo", () => {
    const out = remapVariantImages([v("0"), v("2"), v("5"), v("10")], orderMoveToFront(13, 10));
    expect(out.map(imgOf)).toEqual(["1", "3", "6", "0"]);
  });

  it("removing a photo drops the link of the colour that used it and shifts the rest", () => {
    const out = remapVariantImages([v("0"), v("2"), v("5")], orderRemove(6, 2));
    expect(out.map(imgOf)).toEqual(["0", undefined, "4"]);
  });

  it("swapping two photos swaps their colour links", () => {
    const out = remapVariantImages([v("1"), v("2")], orderSwap(4, 1, 2));
    expect(out.map(imgOf)).toEqual(["2", "1"]);
  });
});
