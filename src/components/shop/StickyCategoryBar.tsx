import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { shopCategoryPath } from "@/lib/shopCategories";

type Props = {
  /** Categories to show, in order. */
  items: readonly { key: string; label: string }[];
  /** Id of the on-page categories block; the bar appears once it has scrolled away. */
  watchId: string;
  onShowAll: () => void;
};

/**
 * Phone-only row of category links that stays under the shop header while
 * scrolling, so shoppers can switch category without scrolling back up.
 * Rendered inside the header (absolutely, below it) so it never shifts the page.
 */
const StickyCategoryBar = ({ items, watchId, onShowAll }: Props) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target) return;
    let frame = 0;
    // Show only after the categories block has scrolled above the screen.
    const check = () => {
      frame = 0;
      setVisible(target.getBoundingClientRect().bottom < 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [watchId]);

  if (!visible) return null;

  const chip =
    "inline-flex h-9 shrink-0 items-center rounded-full border border-gold/50 bg-black px-4 font-shop text-xs font-bold text-gold transition-colors hover:bg-gold/10";

  return (
    <nav
      dir="rtl"
      aria-label="מעבר מהיר בין קטגוריות"
      className="md:hidden absolute inset-x-0 top-full border-b border-gold/30 bg-black shadow-md"
    >
      <div className="flex items-center gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        <button type="button" onClick={onShowAll} className={chip}>
          כל המוצרים
        </button>
        {items.map((c) => (
          <Link key={c.key} to={shopCategoryPath(c.key)} className={chip}>
            {c.label}
          </Link>
        ))}
      </div>
    </nav>
  );
};

export default StickyCategoryBar;
