import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Whether the sale category currently has at least one live product.
 * Returns null while loading. Sale opens automatically as soon as an admin
 * assigns the "סייל" category to an active product.
 */
export function useSaleAvailable(): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .contains("product_type", ["סייל"])
      .eq("active", true)
      .is("deleted_at", null)
      .then(({ count, error }) => {
        if (cancelled) return;
        setAvailable(error ? false : (count ?? 0) > 0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return available;
}
