import { useRef, useState, useEffect, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  children: ReactNode;
  className?: string;
}

export const CarouselRow = ({ children, className = "" }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = () => {
    const el = ref.current;
    if (!el) return;
    // RTL: scrollLeft is <= 0. Start is 0, end is -(scrollWidth - clientWidth)
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setCanPrev(pos > 4); // can go back (toward start / right)
    setCanNext(pos < max - 4); // can go forward (toward left)
  };

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    // The row can start hidden (a closed category) and get its width only when opened.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scrollBy = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const amount = el.clientWidth * 0.8;
    // In RTL, negative scrollLeft goes further left. dir=1 means "next" (toward left).
    el.scrollBy({ left: dir === 1 ? -amount : amount, behavior: "smooth" });
  };

  return (
    <div className="relative group/car">
      {canNext && (
        <p
          data-testid="carousel-swipe-hint"
          className="md:hidden mb-2 flex items-center justify-end gap-1 text-sm font-shop font-bold text-gold"
        >
          החליקי הצידה לעוד דגמים
          <ChevronLeft className="h-4 w-4 motion-safe:animate-pulse" aria-hidden="true" />
        </p>
      )}
      <div
        ref={ref}
        className={`flex gap-3 md:gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth ${className}`}
      >
        {children}
      </div>

      {/* Prev arrow (desktop only) — right side in RTL */}
      <button
        type="button"
        aria-label="הקודם"
        onClick={() => scrollBy(-1)}
        disabled={!canPrev}
        className={`hidden md:flex absolute top-1/2 -translate-y-1/2 right-0 md:-right-3 z-20 h-11 w-11 items-center justify-center rounded-full bg-black/80 border border-gold/50 text-gold shadow-gold hover:bg-gold hover:text-black transition-all disabled:opacity-0 disabled:pointer-events-none`}
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Next arrow (desktop only) — left side in RTL */}
      <button
        type="button"
        aria-label="הבא"
        onClick={() => scrollBy(1)}
        disabled={!canNext}
        className={`hidden md:flex absolute top-1/2 -translate-y-1/2 left-0 md:-left-3 z-20 h-11 w-11 items-center justify-center rounded-full bg-black/80 border border-gold/50 text-gold shadow-gold hover:bg-gold hover:text-black transition-all disabled:opacity-0 disabled:pointer-events-none`}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
    </div>
  );
};

export default CarouselRow;
