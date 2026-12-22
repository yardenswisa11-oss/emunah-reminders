import { describe, expect, it } from "vitest";
import { safeJsonLd, seoHead } from "./seo";

describe("structured data in the page head", () => {
  it("cannot close its script tag with stored category text", () => {
    const label = '</script><script>alert(1)</script>';
    const head = seoHead({ title: "t", description: "d", path: "/shop/x", jsonLd: { name: label } });
    const printed = head.scripts[0]!.children;
    expect(printed).not.toContain("<");
    expect(printed).not.toContain(">");
    expect(JSON.parse(printed).name).toBe(label);
  });

  it("keeps ordinary Hebrew text readable", () => {
    expect(JSON.parse(safeJsonLd({ name: "מטפחות ערב" })).name).toBe("מטפחות ערב");
  });
});
