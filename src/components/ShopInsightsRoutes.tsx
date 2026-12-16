import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "@/lib/router-compat";
import { onShopInsightsConsentChange, shieldShopInsights, syncShopInsights } from "@/lib/shopInsights";

/** Keeps visitor recordings to the shop's browse pages; private pages are blocked before they paint. */
const ShopInsightsRoutes = () => {
  const { pathname } = useLocation();
  const current = useRef(pathname);
  current.current = pathname;

  useLayoutEffect(() => {
    shieldShopInsights(pathname);
  }, [pathname]);

  useEffect(() => {
    void syncShopInsights(() => current.current);
  }, [pathname]);

  useEffect(() => onShopInsightsConsentChange(() => void syncShopInsights(() => current.current)), []);

  return null;
};

export default ShopInsightsRoutes;
