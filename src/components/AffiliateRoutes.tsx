import { useEffect } from "react";
import { useLocation } from "@/lib/router-compat";
import { captureAffiliateVisit } from "@/lib/affiliate";

/** Records a visit when someone lands through an affiliate / paid-ad link. */
const AffiliateRoutes = () => {
  const { search } = useLocation();
  useEffect(() => {
    void captureAffiliateVisit(window.location.search);
  }, [search]);
  return null;
};
export default AffiliateRoutes;
