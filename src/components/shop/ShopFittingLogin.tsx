import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Loader2, Crown } from "lucide-react";
import { Link, useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkFittingClubAccess } from "@/lib/virtualTryOn.functions";
import { fittingEmailSchema, useFittingAccessStore } from "@/lib/fittingAccessStore";
import ShopHeader from "./ShopHeader";
import PromoPopup from "./PromoPopup";

export default function ShopFittingLogin() {
  const check = useServerFn(checkFittingClubAccess);
  const navigate = useNavigate();
  const savedEmail = useFittingAccessStore((state) => state.email);
  const hydrate = useFittingAccessStore((state) => state.hydrate);
  const enter = useFittingAccessStore((state) => state.enter);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsRegistration, setNeedsRegistration] = useState(false);
  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => { if (savedEmail) setEmail(savedEmail); }, [savedEmail]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = fittingEmailSchema.safeParse(email);
    if (!parsed.success) { setError("נא להזין כתובת מייל תקינה"); return; }
    setLoading(true); setError(""); setNeedsRegistration(false);
    try {
      const result = await check({ data: { email: parsed.data } });
      if (!result.eligible) {
        setNeedsRegistration(true);
        setError("המדידה מיועדת לחברות מועדון. אפשר להצטרף בחינם או לנסות מייל אחר.");
        return;
      }
      enter(parsed.data);
      navigate("/shop?tryon=1", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "לא ניתן להיכנס למדידה כרגע. נסי שוב.");
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader />
      <PromoPopup />
      <main dir="rtl" className="mx-auto max-w-md px-5 py-12 text-center">
        <Crown className="mx-auto mb-5 h-10 w-10 text-gold" />
        <h1 className="font-shop text-3xl text-gold mb-3">כניסה למדידה</h1>
        <p className="text-muted-foreground mb-7">חברת מועדון? הזיני את המייל שאיתו נרשמת.</p>
        <form onSubmit={submit} className="space-y-4 text-right">
          <Label htmlFor="fitting-email">המייל שלך</Label>
          <Input id="fitting-email" type="email" dir="ltr" autoComplete="email" required maxLength={255}
            value={email} onChange={(event) => { setEmail(event.target.value); setError(""); setNeedsRegistration(false); }} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading} className="w-full h-12 font-bold">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Mail className="h-4 w-4" /> כניסה למדידה</>}
          </Button>
        </form>
        <p className="mt-7 mb-3 text-sm text-muted-foreground">עדיין לא חברת מועדון?</p>
        <Button asChild variant={needsRegistration ? "default" : "outline"} className="w-full h-12">
          <Link to="/club?fitting=1">הרשמה למועדון בחינם</Link>
        </Button>
        <Button asChild variant="link" className="mt-5"><Link to="/shop">חזרה לחנות</Link></Button>
      </main>
    </div>
  );
}