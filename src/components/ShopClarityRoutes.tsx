import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { syncShopClarity } from "@/lib/shopClarity";

/** Starts Microsoft Clarity when a visitor enters a public shop page and analytics consent allows it. */
const ShopClarityRoutes = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    void syncShopClarity(pathname);
  }, [pathname]);
  return null;
};

export default ShopClarityRoutes;
