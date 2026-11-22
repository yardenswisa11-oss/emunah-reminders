import { getDisplayPrice, LAUNCH_PERCENT } from "@/lib/promo";
import { cn } from "@/lib/utils";

type Props = {
  adminPrice: number;
  productType?: string[] | string | null;
  size?: "sm" | "lg";
  className?: string;
};

/** Shop price with the launch discount: new price in gold, the old price crossed out. */
export const PriceTag = ({ adminPrice, productType, size = "sm", className }: Props) => {
  const { now, was } = getDisplayPrice(adminPrice, productType);
  return (
    <div className={cn("flex items-baseline gap-1.5", className)} dir="rtl">
      <p className={cn("font-shop font-extrabold text-gold leading-none", size === "lg" ? "text-xl" : "text-lg")}>
        ₪{now.toFixed(0)}
      </p>
      {was != null && (
        <>
          <p
            className={cn("font-shop text-warm-white/55 line-through decoration-gold/80 leading-none", size === "lg" ? "text-base" : "text-sm")}
            aria-label={`במקום ₪${was.toFixed(0)}`}
          >
            ₪{was.toFixed(0)}
          </p>
          <span dir="ltr" className="rounded-full border border-promo-highlight/60 bg-background px-1.5 py-0.5 text-[10px] font-shop font-extrabold text-promo-highlight leading-none">
            -{LAUNCH_PERCENT}%
          </span>
        </>
      )}
    </div>
  );
};

export default PriceTag;
