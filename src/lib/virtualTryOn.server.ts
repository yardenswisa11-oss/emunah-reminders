import { generateImage, streamChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";
import { TYING_STYLES, type TyingKey, type PublicTryOnInput, type FittingProduct, type FittingResult } from "./virtualTryOn";

const TYING_PROMPTS: Record<TyingKey, string> = {
  model: "Replicate EXACTLY the same tying/wrapping style shown on the model in the product reference photo: identical folds, identical knot position, identical volume, identical placement of the ends and identical way the fabric frames the face. Copy the wrap geometry precisely, only adapt it to the person's head shape and photo angle. Keep exactly one head and one face, and cover all the hair.",
  classic: "Tie the scarf in a classic modest Jewish style: smoothly wrapped around the head, fully covering the hair, with a clean knot at the back of the head and the ends tucked in neatly.",
  turban: "Wrap the scarf as an elegant turban: tightly twisted around the head, crossed at the front, with the ends tucked in so no fabric hangs down.",
  bow: "Tie the scarf with a decorative bow on the side (or top) of the head — the bow should be neat, symmetrical and clearly visible, while the rest of the hair is fully covered.",
  volume: "Wrap the scarf with high volume / puff on the top-back of the head (popular Israeli 'nefach' style), creating a tall rounded-sm silhouette, ends tied at the nape.",
  tails: "Create a simple Israeli falling-ends wrap. Cover the hair with ONE scarf layer and make ONE small knot centered at the nape. From that single knot, show EXACTLY TWO narrow fabric ends only: one end falls vertically over the viewer's left shoulder and one end falls vertically over the viewer's right shoulder. Both ends begin behind the ears, remain below the jaw, and hang down with gravity to chest level. The face, cheeks, chin and neck front stay completely clear. Do not wrap either end around the face or neck. Do not add bows, loops, side knots, turban folds, floating fabric, wide wings, extra tails, duplicated fabric, a second scarf, a second head, or a second face.",
  "side-knot": "Tie the scarf with a romantic knot on one side of the head, ends slightly visible, hair fully covered, soft draping around the face.",
};

/** Stored styling advice for one scarf photo + tying style; both calls must never throw. */
export type AdviceCache = { read: () => Promise<string | null>; write: (advice: string) => Promise<void> };

export async function generateFittingImage(input: PublicTryOnInput, product: FittingProduct, release: () => Promise<void>, adviceCache?: AdviceCache): Promise<FittingResult> {
  const userImage = input.userImage;
  const scarfImage = product.image;
  const productTitle = product.title;
  const productCategories = product.categories;
  const tyingStyle = TYING_STYLES.find((style) => style.key === input.tyingStyle)?.label ?? "קלאסי";
  const tyingInstructions = TYING_PROMPTS[input.tyingStyle];
    const isFallingEnds = tyingStyle === 'זנבות נופלים';
    const tyingBlock = tyingInstructions
      ? `\n\nTYING STYLE — REQUIRED: "${tyingStyle ?? 'classic'}".\n${tyingInstructions}\nThe final wrap must clearly match this tying style.${isFallingEnds ? '\nFINAL GEOMETRY CHECK BEFORE OUTPUT: count one woman, one head, one face, one scarf, one nape knot, and exactly two separate downward fabric ends. If any count differs, correct the image before returning it. The two ends are fabric attached to the same scarf—not hair, arms, faces, or duplicated body parts.' : ''}`
      : '';

    const prompt = `You are a virtual try-on engine for headscarves (mitpachat / tichel).

INPUT:
- IMAGE 1 = the customer (a woman). This is the PERSON.
- IMAGE 2 = the EXACT product to place on her head: a headscarf called "${productTitle ?? 'mitpachat'}"${productCategories?.length ? ` (categories: ${productCategories.join(', ')})` : ''}.

ABSOLUTE RULES — do not deviate:
1. The scarf in the output MUST be a faithful, identical copy of the scarf in IMAGE 2. Match it precisely:
   - Same exact COLORS (every color, in the same proportions).
   - Same exact PATTERN / print / motifs / stripes / embroidery / sequins / texture.
   - Same FABRIC type and sheen (silk vs cotton vs velvet vs knit, matte vs shiny).
   - Same overall STYLE and visible decorations (fringes, ties, volume, layers).
   Do NOT invent a different scarf. Do NOT change the color. Do NOT swap the pattern. Do NOT generate a generic scarf. If unsure, copy IMAGE 2 literally.
2. Keep the woman from IMAGE 1 fully intact: same face, same facial features, same skin tone, same expression, same earrings, same neckline/shoulders, same background and lighting. Change ONLY the hair/head covering area — wrap the scarf from IMAGE 2 on her head in a natural, modest, well-tied way (Jewish religious style) with realistic folds, shadows and lighting that match IMAGE 1.
3. Photorealistic result. No cartoon, no illustration, no watermark, no text overlay.
4. EXACTLY ONE person, ONE head and ONE face in the output. Never duplicate, mirror, clone or repeat the face, head, hair or scarf. No second head, no reflected/mirrored copy of any body part, no extra limbs. Keep the original photo orientation and framing exactly as in IMAGE 1.
5. The scarf must be anatomically correct: it sits on the head only, follows the real shape of the skull, and never covers the eyes, nose, mouth or chin. Fabric that hangs must fall downward naturally with gravity — no floating fabric, no symmetric "wings", no fabric shapes that look like another head.${tyingBlock}

Then, in addition to the image, write a short, warm styling recommendation in HEBREW (3-5 sentences): whether this specific scarf flatters her${tyingStyle ? ` in the "${tyingStyle}" tying style` : ''}, suitable occasions, and matching jewelry/clothing. Refer to the actual colors and pattern of the scarf in IMAGE 2.

Return BOTH the generated image and the Hebrew text.`;

    try {
      const response = await generateImage({
        model: "google/gemini-3.1-flash-lite-image",
        modalities: ["image", "text"],
        messages: [{ role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: userImage } },
          { type: "image_url", image_url: { url: scarfImage } },
        ] }],
      });
      const output = response.data[0];
      const image = output?.url || (output?.b64_json ? `data:image/png;base64,${output.b64_json}` : "");
      if (!image) {
        await release();
        throw new Error("המדידה לא החזירה תמונה. נסי תמונה אחרת.");
      }
      // Advice describes the scarf itself (catalog photo), never the customer, so it is
      // identical for every shopper and is stored instead of being generated again.
      let recommendation = (await adviceCache?.read()) ?? "";
      if (!recommendation) {
        try {
          const advice = await streamChatCompletion({
            model: "google/gemini-3.1-flash-lite",
            messages: [{ role: "user", content: [
              { type: "text", text: `כתבי המלצת סטיילינג חמה וקצרה בעברית (3–5 משפטים) על המטפחת "${productTitle}" בקשירת "${tyingStyle}" בתמונה: התייחסי לצבעים ולדוגמה שנראים, לאירועים מתאימים ולבגדים ותכשיטים. אל תמציאי תכונות שאינן נראות.` },
              { type: "image_url", image_url: { url: scarfImage } },
            ] }],
          });
          for await (const event of advice) {
            if ("choices" in event) recommendation += event.choices[0]?.delta.content ?? "";
          }
          recommendation = recommendation.trim();
          if (recommendation) await adviceCache?.write(recommendation);
        } catch (error) {
          // A failed recommendation must not discard a successful, already billed image.
          console.error("Fitting recommendation failed", error instanceof GatewayError ? error.code : "application_error");
        }
      }
      return { image, recommendation, remaining: 0 };
    } catch (error) {
      if (error instanceof GatewayError) {
        // Only release a reservation when generation is known not to have started.
        // Unknown outcomes may already have generated/billed and must not be replayed.
        if (error.outcome === "not_started") await release();
        console.error("Fitting gateway error", error.code, error.httpStatus, error.ids);
        throw new Error(error.httpStatus === 429
          ? "שירות המדידה עמוס כרגע. נסי שוב מאוחר יותר."
          : "שירות המדידה לא זמין כרגע. נסי שוב מאוחר יותר.");
      }
      throw error;
    }
}
