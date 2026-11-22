import { useEffect, useState } from "react";
import { Sparkles, Wand2, Crown } from "lucide-react";
import { storefrontApiRequest, STOREFRONT_PRODUCTS_QUERY } from "@/lib/shopify";

const VirtualTryOnHeroBanner = () => {
  const open = () => window.dispatchEvent(new CustomEvent("open-virtual-tryon"));
  const [modelImg, setModelImg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 30 });
        const edges = data?.data?.products?.edges || [];
        // Prefer a scarf (מטפחת) — skip volume/נפח/tzitzit products
        const isScarf = (t: string) =>
          /מטפחת|scarf|כיסוי|tichel/i.test(t) &&
          !/נפח|volume|תחתונית|ציצית|גרב|בגד/i.test(t);
        let pick: string | null = null;
        for (const e of edges) {
          const title = e?.node?.title || "";
          const url = e?.node?.images?.edges?.[0]?.node?.url;
          if (url && isScarf(title)) { pick = url; break; }
        }
        if (!pick) {
          for (const e of edges) {
            const title = e?.node?.title || "";
            const url = e?.node?.images?.edges?.[0]?.node?.url;
            if (url && !/נפח|volume/i.test(title)) { pick = url; break; }
          }
        }
        if (pick) setModelImg(pick);
      } catch {}
    })();
  }, []);

  return (
    <section dir="rtl" className="px-3 sm:px-4 pt-4">
      <button
        type="button"
        onClick={open}
        className="group relative block w-full max-w-6xl mx-auto overflow-hidden rounded-3xl border-2 border-gold/60 bg-gradient-to-l from-black via-[#1a1208] to-black shadow-2xl hover:shadow-[0_20px_60px_-15px_hsl(var(--gold)/0.6)] transition-all"
      >
        {/* shimmer */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gold/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

        <div className="relative flex flex-row items-center gap-3 sm:gap-6 p-4 sm:p-7 text-right">
          {/* Model photo */}
          <div className="flex-shrink-0 relative">
            <div className="absolute -inset-1 rounded-2xl bg-gold/30 blur-xl animate-pulse" />
            <div className="relative h-24 w-20 sm:h-32 sm:w-28 rounded-2xl overflow-hidden border-2 border-gold/70 shadow-gold-lg bg-black">
              {modelImg ? (
                <img
                  src={modelImg}
                  alt="דוגמנית עם מטפחת"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-gold via-yellow-300 to-gold flex items-center justify-center">
                  <Wand2 className="h-10 w-10 text-black" strokeWidth={2.5} />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-full bg-black/70 text-gold text-[9px] px-1.5 py-0.5 border border-gold/50">
                <Sparkles className="h-2.5 w-2.5" /> AI
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 text-right">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/15 border border-gold/50 text-gold text-[10px] sm:text-xs tracking-[0.15em] mb-1.5">
              <Crown className="h-3 w-3" /> בלעדי · ראשונים בישראל
            </div>
            <h2 className="font-shop text-lg sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-l from-gold via-yellow-200 to-gold leading-tight">
              מדידה וירטואלית AI
            </h2>
            <p className="mt-1 text-warm-white/85 text-[11px] sm:text-sm md:text-base leading-snug">
              צלמי את עצמך, בחרי מטפחת — וקבלי תוך שניות תצוגה איך היא נראית עלייך.
            </p>
            <p className="mt-1 text-gold/90 text-[10px] sm:text-xs">לחברות מועדון · מדידה אחת ביום</p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-gold to-yellow-300 text-black font-shop font-black px-3.5 py-1.5 sm:px-6 sm:py-3 text-xs sm:text-base shadow-gold">
              <Sparkles className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              נסי עכשיו
            </span>
          </div>
        </div>
      </button>
    </section>
  );
};

export default VirtualTryOnHeroBanner;
