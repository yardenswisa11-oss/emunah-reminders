import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function PersonalClubCoupon({ code: suppliedCode }: { code?: string }) {
  const [code, setCode] = useState(suppliedCode ?? "");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (suppliedCode) { setCode(suppliedCode); return; }
    let cancelled = false;
    supabase.rpc("ensure_my_club_coupon").then(({ data, error: failure }) => {
      if (cancelled) return;
      if (failure || !data) setError("לא הצלחנו לטעון את הקופון האישי. נסי שוב בכניסה למועדון.");
      else setCode(data);
    });
    return () => { cancelled = true; };
  }, [suppliedCode]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); toast.success("הקופון האישי הועתק"); }
    catch { toast.error("לא הצלחנו להעתיק את הקופון"); }
  };
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  return <div className="min-w-0 space-y-2 text-center">
    <Button variant="outline" disabled={!code} onClick={copy} aria-label="העתקת הקופון האישי" className="h-auto min-h-12 w-full max-w-sm border-dashed border-gold text-gold whitespace-normal py-3">
      {copied ? <Check className="size-4 shrink-0" /> : <Copy className="size-4 shrink-0" />}
      <span dir="ltr" className="break-all font-mono text-sm">{code || "טוענת קופון אישי…"}</span>
    </Button>
    <p className="text-xs text-muted-foreground">10% ברכישה הראשונה על מוצרים שלא במבצע; למימוש בחשבון שלך בלבד.</p>
  </div>;
}