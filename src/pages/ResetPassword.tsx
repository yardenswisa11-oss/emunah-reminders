import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Eye, EyeOff, Lock, Check } from "lucide-react";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [validHash, setValidHash] = useState<boolean | null>(null);

  useEffect(() => {
    const hash = window.location.hash;
    const hasRecovery = hash.includes("type=recovery");
    setValidHash(hasRecovery);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      toast({ title: "חסרה סיסמה", description: "יש להזין סיסמה חדשה.", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "סיסמאות לא תואמות", description: "הסיסמה ואימות הסיסמה אינם זהים.", variant: "destructive" });
      return;
    }
    if (password.length < 1) {
      toast({ title: "סיסמה קצרה", description: "יש להזין סיסמה תקינה.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: "הסיסמה עודכנה בהצלחה! 🔒",
      description: "אפשר להתחבר עכשיו עם הסיסמה החדשה.",
    });
    setTimeout(() => navigate("/auth", { replace: true }), 1500);
  };

  if (validHash === false) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8" dir="rtl">
        <Card className="w-full max-w-md border-destructive/30 shadow-gold-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-xl font-heading text-foreground">
              ⚠️ קישור לא תקין
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              הקישור לשחזור הסיסמה פג או אינו תקין. נסי לבקש קישור חדש.
            </p>
            <Button onClick={() => navigate("/forgot-password")}>
              בקשי קישור חדש
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8" dir="rtl">
      <Card className="w-full max-w-md border-primary/30 shadow-gold-lg">
        <CardHeader className="text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
            <Lock className="w-7 h-7" />
          </div>
          <CardTitle className="text-2xl font-heading text-foreground">
            בחירת סיסמה חדשה
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            הזיני סיסמה חדשה לחשבון שלך
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">סיסמה חדשה</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPass ? "text" : "password"}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPass ? "הסתר סיסמה" : "הצג סיסמה"}
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">אימות סיסמה</Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showPass ? "text" : "password"}
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10"
                  required
                />
                {confirmPassword && password === confirmPassword && (
                  <Check className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                )}
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading || validHash === null}
              size="lg"
              className="w-full font-bold mt-2"
            >
              {loading ? "מעדכן..." : "עדכון סיסמה"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
