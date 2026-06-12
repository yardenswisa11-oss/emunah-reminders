import { useLocation, useNavigate } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { calcPromo } from "@/lib/promo";

const SHOP_ROUTES = ["/shop", "/product", "/wishlist", "/checkout", "/gift-card", "/club", "/about"];

const FloatingCartButton = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { items } = useCartStore();
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);

  const onShopArea = SHOP_ROUTES.some((p) => location.pathname.startsWith(p));
  if (!onShopArea || totalItems === 0) return null;
  if (location.pathname.startsWith("/checkout")) return null;

  const total = calcPromo(items).total;

  return (
    <button
      onClick={() => navigate("/checkout")}
      aria-label="מעבר לקופה"
      dir="rtl"
      className="fixed left-4 bottom-6 z-40 flex items-center gap-2 rounded-full bg-gradient-to-l from-gold-dark via-gold to-gold-dark text-black font-bold shadow-2xl border-2 border-black/10 px-4 py-3 hover:scale-105 active:scale-95 transition-transform"
    >
      <span className="relative inline-flex">
        <ShoppingBag className="h-5 w-5" />
        <span className="absolute -top-2 -right-2 h-5 min-w-5 px-1 rounded-full bg-black text-gold text-[11px] font-bold flex items-center justify-center">
          {totalItems}
        </span>
      </span>
      <span className="text-sm whitespace-nowrap">לתשלום · ₪{total.toFixed(0)}</span>
    </button>
  );
};

export default FloatingCartButton;
