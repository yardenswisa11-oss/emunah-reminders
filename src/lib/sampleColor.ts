// Extract the dominant color from an image using color quantization.
// Bins RGB pixels into a coarse histogram, ignores near-white/black/gray
// pixels (assumed background), and returns the hex of the most-populated bin.
export async function sampleDominantColor(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const finish = (hex: string | null) => resolve(hex);
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const size = 96;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) return finish(null);
          ctx.drawImage(img, 0, 0, size, size);
          const { data } = ctx.getImageData(0, 0, size, size);

          const BIN = 24; // quantization step
          const buckets = new Map<string, { r: number; g: number; b: number; n: number; weight: number }>();

          for (let i = 0; i < data.length; i += 4) {
            const R = data[i], G = data[i + 1], B = data[i + 2], A = data[i + 3];
            if (A < 200) continue;
            const max = Math.max(R, G, B), min = Math.min(R, G, B);
            const lum = (max + min) / 2;
            const sat = max === 0 ? 0 : (max - min) / max;
            // Skip white / cream backgrounds and pure black shadows
            if (lum > 235) continue;
            if (lum < 20) continue;
            // Skip pure gray unless there's nothing else
            const isGray = sat < 0.12;
            const key = `${Math.round(R / BIN)}_${Math.round(G / BIN)}_${Math.round(B / BIN)}`;
            const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0, weight: 0 };
            bucket.r += R;
            bucket.g += G;
            bucket.b += B;
            bucket.n += 1;
            // Boost saturated & mid-luminance colors so pattern > background
            const w = (isGray ? 0.2 : 1) * (1 + sat * 2);
            bucket.weight += w;
            buckets.set(key, bucket);
          }

          if (buckets.size === 0) return finish(null);
          let best: { r: number; g: number; b: number; n: number; weight: number } | null = null;
          for (const b of buckets.values()) {
            if (!best || b.weight > best.weight) best = b;
          }
          if (!best) return finish(null);
          const R = Math.round(best.r / best.n);
          const G = Math.round(best.g / best.n);
          const B = Math.round(best.b / best.n);
          const hex = "#" + [R, G, B].map((n) => n.toString(16).padStart(2, "0")).join("");
          finish(hex);
        } catch {
          finish(null);
        }
      };
      img.onerror = () => finish(null);
      img.src = src;
    } catch {
      finish(null);
    }
  });
}
