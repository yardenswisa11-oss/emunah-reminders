import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "@/lib/router-compat";
import { isHelpNudgePath } from "@/lib/helpNudge";
import { cn } from "@/lib/utils";

const WHATSAPP_URL =
  "https://wa.me/972539419361?text=%D7%94%D7%99%D7%99!%20%D7%A8%D7%90%D7%99%D7%AA%D7%99%20%D7%90%D7%AA%20%D7%94%D7%97%D7%A0%D7%95%D7%AA%20%D7%91%D7%90%D7%AA%D7%A8%20%D7%91%D7%90%D7%9E%D7%95%D7%A0%D7%94%20%D7%A9%D7%9C%D7%9E%D7%94%20%D7%95%D7%99%D7%A9%20%D7%9C%D7%99%20%D7%A9%D7%90%D7%9C%D7%94%20%F0%9F%98%8A";

/** The green WhatsApp button, on every browsing page of the shop (never in checkout). */
const FloatingWhatsAppButton = () => {
  const { pathname } = useLocation();
  const onProduct = pathname.startsWith("/product");
  const [productSlot, setProductSlot] = useState<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    if (!onProduct) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const updateViewport = () => setIsDesktop(mq.matches);
    updateViewport();
    mq.addEventListener("change", updateViewport);
    setProductSlot(null);
    const findSlot = () => {
      const slot = document.querySelector<HTMLElement>("[data-product-whatsapp-mobile-slot]");
      if (!slot) return false;
      setProductSlot(slot);
      return true;
    };
    let observer: MutationObserver | null = null;
    if (!findSlot()) {
      observer = new MutationObserver(() => {
        if (findSlot()) observer?.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      mq.removeEventListener("change", updateViewport);
      observer?.disconnect();
    };
  }, [onProduct, pathname]);
  if (!isHelpNudgePath(pathname)) return null;
  // On phones the product and giveaway pages have a bar at the bottom, and /daily its own WhatsApp bar.
  const onGiveaway = pathname.startsWith("/giveaway");
  const onDaily = pathname.startsWith("/daily");
  const onShopHome = pathname === "/shop";
  const icon = (
    <svg
      viewBox="0 0 24 24"
      className={onProduct && !isDesktop ? "h-6 w-6 shrink-0" : "h-7 w-7 shrink-0"}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
  // On mobile product pages, dock WhatsApp inside the bottom purchase bar so it stays at the bottom without covering photos, arrows or buttons.
  if (onProduct && !isDesktop) {
    if (!productSlot) return null;
    return createPortal(
      <div data-whatsapp-anchor className="relative">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="שלחי הודעה בווצאפ"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lg shadow-whatsapp/30 hover:scale-105 transition-all duration-300"
        >
          {icon}
        </a>
      </div>,
      productSlot,
    );
  }
  const button = (
    <div
      data-whatsapp-anchor
      className={cn(
        "fixed right-6 z-50",
        onProduct ? "bottom-6 hidden md:block" : onGiveaway ? "bottom-24 md:bottom-6" : onShopHome ? "bottom-16 md:bottom-6" : "bottom-6",
        onDaily && "hidden md:block",
      )}
    >
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="שלחי הודעה בווצאפ"
      className={cn(
        "flex items-center gap-2 rounded-full bg-whatsapp text-whatsapp-foreground shadow-lg shadow-whatsapp/30 hover:shadow-xl hover:shadow-whatsapp/40 hover:scale-105 transition-all duration-300 font-shop-body font-bold",
        onProduct ? "p-3 lg:pl-3 lg:pr-5" : "pl-3 pr-5 py-3",
      )}
    >
      {icon}
      <span className={onProduct ? "hidden lg:inline" : "hidden sm:inline"}>שלחי הודעה</span>
    </a>
    </div>
  );
  return button;
};

export default FloatingWhatsAppButton;
