import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Admin status from the user_roles table (never from the email address). */
export function useIsAdmin(userId: string | null | undefined) {
  const [result, setResult] = useState<{ userId: string; isAdmin: boolean } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setResult({ userId, isAdmin: !!data });
      });
    return () => { cancelled = true; };
  }, [userId]);
  const checked = !!userId && result?.userId === userId;
  return { isAdmin: checked ? result!.isAdmin : false, checking: !!userId && !checked };
}
