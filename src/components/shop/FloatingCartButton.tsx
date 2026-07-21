import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ShoppingBag, X } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { calcPromo } from "@/lib/promo";

const SHOP_ROUTES = ["/shop", "/product", "/wishlist", "/checkout", "/gift-card", "/club", "/about"];

const FloatingCartButton = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { items } = useCartStore();
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const [dismissed, setDismissed] = useState(false);

  // Re-show whenever cart contents change
  useEffect(() => {
    setDismissed(false);
  }, [totalItems]);

  const onShopArea = SHOP_ROUTES.some((p) => location.pathname.startsWith(p));
  if (!onShopArea || totalItems === 0) return null;
  if (location.pathname.startsWith("/checkout")) return null;
  if (dismissed) return null;

  const total = calcPromo(items).total;

  return (
    <div
      dir="rtl"
      className="side-dock-item fixed left-4 bottom-56 sm:bottom-44 z-40 flex items-center gap-1"
    >
      <button
        onClick={() => navigate("/checkout")}
        aria-label="מעבר לקופה"
        className="flex items-center gap-2 rounded-full bg-red-600 text-white font-bold shadow-2xl border-2 border-red-400/50 px-4 py-3 hover:scale-105 active:scale-95 transition-transform"
      >
        <span className="relative inline-flex">
          <ShoppingBag className="h-5 w-5" />
          <span className="absolute -top-2 -right-2 h-5 min-w-5 px-1 rounded-full bg-white text-red-600 text-[11px] font-bold flex items-center justify-center">
            {totalItems}
          </span>
        </span>
        <span className="text-sm whitespace-nowrap">לתשלום · ₪{total.toFixed(0)}</span>
      </button>
      <button
        onClick={() => setDismissed(true)}
        aria-label="סגירה"
        className="h-6 w-6 rounded-full bg-red-700/90 text-white border border-red-400/50 flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export default FloatingCartButton;
