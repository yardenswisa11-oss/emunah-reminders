import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { metaPageView } from "@/lib/metaPixel";

/** Sends a Meta PageView for every shop page, including in-app (React Router) navigation. */
const MetaPixelRoutes = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    metaPageView(pathname);
  }, [pathname]);
  return null;
};
export default MetaPixelRoutes;
