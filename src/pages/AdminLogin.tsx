import { useState, useEffect } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const ADMIN_EMAIL = "tslil157@gmail.com";

const AdminLogin = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [target, setTarget] = useState<"dashboard" | "products">("dashboard");

  useEffect(() => {
    if (!authLoading && user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      navigate(target === "products" ? "/admin/products" : "/admin", { replace: true });
    }
  }, [authLoading, user, navigate, target]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      toast({
        title: "גישה נדחתה",
        description: "כתובת המייל הזו אינה מנהל המערכת.",
        variant: "destructive",
      });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      toast({ title: "שגיאת התחברות", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "ברוכה הבאה!", description: "מתחברת לפאנל הניהול..." });
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast({ title: "הכניסי מייל", variant: "destructive" });
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "נשלח מייל לאיפוס סיסמה", description: "בדקי את תיבת הדואר שלך." });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4" dir="rtl">
      <Card className="max-w-md w-full p-8 border-gold/40 bg-gradient-parchment">
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 rounded-full bg-gradient-gold shadow-gold mb-3">
            <Shield className="h-6 w-6 text-navy-deep" />
          </div>
          <h1 className="text-2xl font-heading font-bold text-gradient-gold">
            כניסת מנהל
          </h1>
          <p className="text-sm text-muted-foreground mt-1 text-center">
            התחברות נפרדת לניהול האתר והחנות
          </p>
        </div>

        <div className="flex gap-2 mb-5">
          <Button
            type="button"
            variant={target === "dashboard" ? "default" : "outline"}
            size="sm"
            className="flex-1"
            onClick={() => setTarget("dashboard")}
          >
            דשבורד ניהול
          </Button>
          <Button
            type="button"
            variant={target === "products" ? "default" : "outline"}
            size="sm"
            className="flex-1"
            onClick={() => setTarget("products")}
          >
            🧕 ניהול מוצרים
          </Button>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <Label htmlFor="email">מייל</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              dir="ltr"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="password">סיסמה</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              dir="ltr"
              className="mt-1"
            />
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "התחברות"}
          </Button>
          <button
            type="button"
            onClick={handleForgotPassword}
            className="block mx-auto text-sm text-gold hover:underline"
          >
            שכחתי סיסמה
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gold/20 text-center">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← חזרה לאתר
          </button>
        </div>
      </Card>
    </div>
  );
};

export default AdminLogin;
