import { describe, expect, it } from "vitest";
import { cardPhotoPath, cardPhotoUrl } from "./shopPhotoThumb";

describe("card photos", () => {
  it("keeps the small copy beside the original under one name", () => {
    expect(cardPhotoPath("abc-123.jpeg")).toBe("thumbs/abc-123.webp");
    expect(cardPhotoPath("abc-123.png")).toBe("thumbs/abc-123.webp");
  });

  it("shows the small copy when there is one", () => {
    expect(cardPhotoUrl({ url: "full.jpg", thumbUrl: "small.webp" })).toBe("small.webp");
  });

  it("falls back to the full photo when no small copy exists", () => {
    expect(cardPhotoUrl({ url: "full.jpg", thumbUrl: null })).toBe("full.jpg");
    expect(cardPhotoUrl({ url: "full.jpg" })).toBe("full.jpg");
    expect(cardPhotoUrl(undefined)).toBeUndefined();
  });
});
