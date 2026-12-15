import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { loadShopGoogleTagManager } from "@/lib/googleTagManager";

/** Starts the additional Google tag when a visitor enters a public shop page. */
const GoogleTagManagerRoutes = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    loadShopGoogleTagManager(pathname);
  }, [pathname]);
  return null;
};

export default GoogleTagManagerRoutes;
