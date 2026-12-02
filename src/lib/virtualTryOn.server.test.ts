import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateImage, streamChatCompletion } from "@lovable.dev/ai-gateway";
import { generateFittingImage } from "./virtualTryOn.server";

vi.mock("@lovable.dev/ai-gateway", () => ({
  generateImage: vi.fn(),
  streamChatCompletion: vi.fn(),
  GatewayError: class extends Error {},
}));

const input = { userImage: "data:image/png;base64,aGVsbG8=", productId: "00000000-0000-4000-8000-000000000001", tyingStyle: "classic" as const };
const product = { title: "מטפחת", categories: [], image: "https://example.com/scarf.jpg" };

describe("economical fitting generation", () => {
  beforeEach(() => vi.resetAllMocks());

  it("uses the cheaper image model with both reference photos and returns encoded output", async () => {
    vi.mocked(generateImage).mockResolvedValue({ data: [{ b64_json: "aGVsbG8=" }] });
    vi.mocked(streamChatCompletion).mockRejectedValue(new Error("advice unavailable"));
    const release = vi.fn();
    await expect(generateFittingImage(input, product, release)).resolves.toEqual({
      image: "data:image/png;base64,aGVsbG8=", recommendation: "", remaining: 0,
    });
    expect(generateImage).toHaveBeenCalledTimes(1);
    expect(generateImage).toHaveBeenCalledWith(expect.objectContaining({
      model: "google/gemini-3.1-flash-lite-image",
      messages: [expect.objectContaining({ content: [
        expect.objectContaining({ type: "text" }),
        { type: "image_url", image_url: { url: input.userImage } },
        { type: "image_url", image_url: { url: product.image } },
      ] })],
    }));
    expect(streamChatCompletion).toHaveBeenCalledWith(expect.objectContaining({ model: "google/gemini-3.1-flash-lite" }));
    expect(release).not.toHaveBeenCalled();
  });

  it("releases the quota when no image was returned, without generating advice", async () => {
    vi.mocked(generateImage).mockResolvedValue({ data: [] });
    const release = vi.fn();
    await expect(generateFittingImage(input, product, release)).rejects.toThrow("לא החזירה תמונה");
    expect(release).toHaveBeenCalledTimes(1);
    expect(streamChatCompletion).not.toHaveBeenCalled();
  });

  it("reuses stored styling advice instead of asking the AI again", async () => {
    vi.mocked(generateImage).mockResolvedValue({ data: [{ b64_json: "aGVsbG8=" }] });
    const cache = { read: vi.fn().mockResolvedValue("המלצה שמורה"), write: vi.fn() };
    const result = await generateFittingImage(input, product, vi.fn(), cache);
    expect(result.recommendation).toBe("המלצה שמורה");
    expect(streamChatCompletion).not.toHaveBeenCalled();
    expect(cache.write).not.toHaveBeenCalled();
  });

  it("stores new advice written from the catalog photo, not the customer's photo", async () => {
    vi.mocked(generateImage).mockResolvedValue({ data: [{ b64_json: "aGVsbG8=" }] });
    vi.mocked(streamChatCompletion).mockResolvedValue((async function* () {
      yield { choices: [{ delta: { content: "המלצה חדשה" } }] };
    })() as never);
    const cache = { read: vi.fn().mockResolvedValue(null), write: vi.fn() };
    const result = await generateFittingImage(input, product, vi.fn(), cache);
    expect(result.recommendation).toBe("המלצה חדשה");
    expect(cache.write).toHaveBeenCalledWith("המלצה חדשה");
    const sent = JSON.stringify(vi.mocked(streamChatCompletion).mock.calls[0]?.[0]);
    expect(sent).toContain(product.image);
    expect(sent).not.toContain(input.userImage);
  });
});
