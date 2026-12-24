import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminCategories from "@/pages/AdminCategories";

const mocks = vi.hoisted(() => ({ upload: vi.fn(), upsert: vi.fn(), toast: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "admin" }, loading: false }) }));
vi.mock("@/hooks/useIsAdmin", () => ({ useIsAdmin: () => ({ isAdmin: true, checking: false }) }));
vi.mock("@/lib/router-compat", () => ({ useNavigate: () => vi.fn(), Navigate: () => null }));
vi.mock("@/hooks/use-toast", () => ({ toast: mocks.toast }));
vi.mock("@/lib/shopPhotoCleanup", () => ({ removeUnusedShopPhotos: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => ({ select: async () => ({ data: [], error: null }), upsert: mocks.upsert }),
  storage: { from: () => ({ upload: mocks.upload, createSignedUrl: async () => ({ data: { signedUrl: "https://example.com/square-test.jpg" }, error: null }) }) },
} }));

describe("square category photo editing", () => {
  beforeEach(() => {
    cleanup(); vi.clearAllMocks();
    mocks.upload.mockResolvedValue({ error: null });
    mocks.upsert.mockResolvedValue({ error: null });
  });
  it("uploads the selected photo under square and updates its preview", async () => {
    render(<AdminCategories />);
    const name = await screen.findByDisplayValue("מטפחות מרובעות");
    const card = name.closest(".space-y-3");
    if (!card) throw new Error("Missing square category editor");
    const input = card.querySelector('input[type="file"]');
    if (!input) throw new Error("Missing photo upload");
    const file = new File(["test-photo"], "square.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ key: "square", image_url: "https://example.com/square-test.jpg" }), { onConflict: "key" },
    ));
    expect(mocks.upload).toHaveBeenCalledWith(expect.stringMatching(/^categories\/square-/), file, expect.any(Object));
    await waitFor(() => expect(screen.getByAltText("מטפחות מרובעות")).toHaveAttribute("src", "https://example.com/square-test.jpg"));
  });
});
