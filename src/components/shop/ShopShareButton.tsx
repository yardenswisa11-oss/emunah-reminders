import { Share2 } from "lucide-react";
import { toast } from "sonner";

/**
 * Shares the shop with a preview that shows the boutique (not the reminders app).
 * /shop-share.html is a static page with shop-specific og tags that instantly
 * redirects real visitors to /shop.
 */
export const SHOP_SHARE_URL = "https://bemunashlema.co.il/shop-share.html";

const SHARE_TITLE = "באמונה שלמה — חנות מטפחות יוקרה";
const SHARE_TEXT =
  "👑 באמונה שלמה — מטפחות מעוצבות בעבודת יד\nפרימיום, משולבות וסייל · משלוח עד הבית לכל הארץ";

type Props = {
  scrolled?: boolean;
  className?: string;
};

export const ShopShareButton = ({ scrolled, className = "" }: Props) => {
  const handleShare = async () => {
    const data = {
      title: SHARE_TITLE,
      text: SHARE_TEXT,
      url: SHOP_SHARE_URL,
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${SHARE_TEXT}\n${SHOP_SHARE_URL}`);
      toast.success("הקישור לחנות הועתק — אפשר להדביק ולשתף");
    } catch {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT}\n${SHOP_SHARE_URL}`)}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label="שיתוף החנות"
      title="שיתוף החנות"
      className={`inline-flex items-center justify-center h-9 w-9 md:h-10 md:w-10 rounded-full border transition-colors ${
        scrolled
          ? "border-gold/40 text-gold hover:bg-gold/10"
          : "border-gold/30 text-gold hover:bg-gold/10"
      } ${className}`}
    >
      <Share2 className="h-[18px] w-[18px] md:h-5 md:w-5" />
    </button>
  );
};
