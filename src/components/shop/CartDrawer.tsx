import { useState, useEffect } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ShoppingBag, Minus, Plus, Trash2, ArrowLeft, Loader2, Truck } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { getVariantImageUrl } from "@/lib/shopify";
import { calcPromo, getCartUnitPrice, LAUNCH_PERCENT, CLUB_PERCENT } from "@/lib/promo";
import { Sparkles } from "lucide-react";
import { DEFAULT_FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";

export const CartDrawer = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const { items, isLoading, isSyncing, updateQuantity, removeItem } = useCartStore();
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const promo = calcPromo(items);
  const totalPrice = promo.subtotal;
  const freeShippingRemaining = Math.max(0, Math.ceil(DEFAULT_FREE_SHIPPING_THRESHOLD - promo.total));
  const freeShippingProgress = Math.min(100, Math.max(0, (promo.total / DEFAULT_FREE_SHIPPING_THRESHOLD) * 100));

  const handleCheckout = () => {
    setIsOpen(false);
    navigate("/checkout");
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative h-9 w-9 md:h-10 md:w-10 shrink-0 border-gold/40 hover:border-gold"
          aria-label="עגלת קניות"
        >
          <ShoppingBag className="h-[18px] w-[18px] md:h-5 md:w-5 text-gold" />
          {totalItems > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-gold text-navy-deep">
              {totalItems}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg flex flex-col h-full" dir="rtl">
        <SheetHeader>
          <SheetTitle className="text-gradient-gold text-right">עגלת הקניות</SheetTitle>
          <SheetDescription className="text-right">
            {totalItems === 0 ? "העגלה ריקה" : `${totalItems} פריטים בעגלה`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col flex-1 pt-3 min-h-0">
          {items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">העגלה ריקה</p>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-3 rounded-lg border border-gold/30 bg-black/40 p-3 text-right space-y-2" aria-label="התקדמות למשלוח חינם">
                <div className="flex items-center gap-2 text-sm text-warm-white/90">
                  <Truck className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  {freeShippingRemaining > 0 ? (
                    <span>הוסיפי עוד <strong className="text-gold">{freeShippingRemaining} ₪</strong> וקבלי משלוח חינם עד הבית</span>
                  ) : (
                    <span className="font-bold text-gold">מזל טוב! זכית במשלוח חינם 📦</span>
                  )}
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gold/15" role="progressbar" aria-label="התקדמות למשלוח חינם" aria-valuemin={0} aria-valuemax={DEFAULT_FREE_SHIPPING_THRESHOLD} aria-valuenow={Math.min(DEFAULT_FREE_SHIPPING_THRESHOLD, Math.max(0, promo.total))}>
                  <div className="h-full rounded-full bg-gradient-gold transition-[width] duration-300" style={{ width: `${freeShippingProgress}%` }} />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto pr-2 min-h-0">
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.variantId} className="flex gap-4 p-2 border-b border-gold/10">
                      <div className="w-16 h-16 bg-secondary/20 rounded-md overflow-hidden flex-shrink-0">
                        {(() => {
                          const url = getVariantImageUrl(item.product.node, item.variantId)
                            || item.product.node.images?.edges?.[0]?.node?.url;
                          return url ? (
                            <img
                              src={url}
                              alt={item.product.node.title}
                              className="w-full h-full object-cover"
                            />
                          ) : null;
                        })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{item.product.node.title}</h4>
                        <p className="text-sm text-muted-foreground">
                          {item.selectedOptions.filter((o) => !o.name?.startsWith("_")).map((o) => o.value).join(" • ")}
                        </p>
                        {(() => {
                          const { now, was } = getCartUnitPrice(item, promo.bogoFreeQuantity > 0);
                          return (
                            <p className="font-semibold text-gold">
                              ₪{now.toFixed(0)}
                              {was != null && (
                                <span className="mr-1.5 text-xs font-normal text-muted-foreground line-through">₪{was.toFixed(0)}</span>
                              )}
                            </p>
                          );
                        })()}
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => removeItem(item.variantId)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-3 pb-2">
                {/* Launch promo callout */}
                <div className="rounded-lg border border-gold/40 bg-gradient-to-l from-gold/10 to-transparent p-3 text-right">
                  <div className="flex items-center gap-2 text-gold font-shop font-bold text-sm">
                    <Sparkles className="h-4 w-4" />
                    מבצע השקה — {LAUNCH_PERCENT}% הנחה
                  </div>
                  <p className="text-xs text-warm-white/80 mt-1">
                    על כל המטפחות המשולבות, בעיצוב מיוחד והפרימיום · ההנחה כבר מחושבת במחיר
                  </p>
                  <p className="text-[11px] text-warm-white/70 mt-1.5">
                    חברות מועדון: {CLUB_PERCENT}% הנחה על שאר המוצרים (אין כפל הנחות).
                  </p>
                </div>
                </div>
              </div>
              <div className="flex-shrink-0 space-y-2 pt-3 border-t border-gold/30 bg-background">
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                  <span>סכום ביניים</span>
                  <span>₪{totalPrice.toFixed(0)}</span>
                </div>
                {promo.launchDiscount > 0 && (
                  <div className="flex justify-between items-center text-sm text-gold">
                    <span>הנחת השקה {LAUNCH_PERCENT}%</span>
                    <span>-₪{promo.launchDiscount.toFixed(0)}</span>
                  </div>
                )}
                {promo.bogoFreeQuantity > 0 && (
                  <div className="flex justify-between items-center text-sm text-gold">
                    <span>מבצע 2+1 · {promo.bogoFreeQuantity} במתנה</span>
                    <span>-₪{promo.bogoDiscount.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                  <span>משלוח</span>
                  <span>יחושב בקופה</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gold/10">
                  <span className="text-lg font-semibold">סה"כ ביניים</span>
                  <span className="text-xl font-bold text-gold">₪{promo.total.toFixed(0)}</span>
                </div>
                <Button
                  onClick={handleCheckout}
                  className="w-full bg-gradient-gold text-navy-deep hover:opacity-90"
                  size="lg"
                  disabled={items.length === 0 || isLoading || isSyncing}
                >
                  {isLoading || isSyncing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <ArrowLeft className="w-4 h-4 ml-2" />
                      מעבר לקופה
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
