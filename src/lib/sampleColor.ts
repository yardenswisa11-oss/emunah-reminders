// Samples the dominant (average-of-saturated-pixels) color from an image URL.
// Returns a hex string like "#a1b2c3", or null if sampling fails (CORS, etc).
export async function sampleDominantColor(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const size = 64;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, size, size);
          const { data } = ctx.getImageData(0, 0, size, size);
          let r = 0, g = 0, b = 0, count = 0;
          let rAll = 0, gAll = 0, bAll = 0, cntAll = 0;
          for (let i = 0; i < data.length; i += 4) {
            const R = data[i], G = data[i + 1], B = data[i + 2], A = data[i + 3];
            if (A < 200) continue;
            // Skip near-white & near-black backgrounds
            const max = Math.max(R, G, B), min = Math.min(R, G, B);
            const lum = (max + min) / 2;
            const sat = max === 0 ? 0 : (max - min) / max;
            rAll += R; gAll += G; bAll += B; cntAll++;
            if (lum > 240 || lum < 15) continue;
            if (sat < 0.15) continue;
            r += R; g += G; b += B; count++;
          }
          const useSat = count > 20;
          const R = Math.round((useSat ? r / count : rAll / Math.max(cntAll, 1)));
          const G = Math.round((useSat ? g / count : gAll / Math.max(cntAll, 1)));
          const B = Math.round((useSat ? b / count : bAll / Math.max(cntAll, 1)));
          const hex = "#" + [R, G, B].map((n) => n.toString(16).padStart(2, "0")).join("");
          resolve(hex);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}
