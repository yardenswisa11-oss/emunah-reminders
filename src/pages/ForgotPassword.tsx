import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { ArrowRight, Mail } from "lucide-react";

const emailSchema = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast({ title: "חסר אימייל", description: "יש להזין כתובת אימייל.", variant: "destructive" });
      return;
    }
    if (!emailSchema.test(email.trim())) {
      toast({ title: "אימייל לא תקין", description: "כתובת האימייל לא בפורמט תקין.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    setSent(true);
    toast({
      title: "נשלח בהצלחה! 📧",
      description: "אם כתובת האימייל רשומה, ישלח אליך מייל עם קישור לשחזור הסיסמה.",
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8" dir="rtl">
      <Card className="w-full max-w-md border-primary/30 shadow-gold-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-heading text-foreground">
            🔑 שחזור סיסמה
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            הזיני את כתובת האימייל ונשלח לך קישור לאיפוס הסיסמה
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {sent ? (
            <div className="text-center space-y-4 py-6">
              <div className="mx-auto w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                <Mail className="w-8 h-8" />
              </div>
              <p className="text-foreground font-medium">
                מייל נשלח בהצלחה!
              </p>
              <p className="text-sm text-muted-foreground">
                בדקי את תיבת הדואר (וגם את תיקיית הספאם) ולחצי על הקישור שקיבלת.
              </p>
              <Button
                variant="outline"
                onClick={() => navigate("/auth")}
                className="mt-2"
              >
                חזרה לכניסה
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">אימייל</Label>
                <Input
                  id="reset-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                size="lg"
                className="w-full font-bold"
              >
                {loading ? "שולח..." : (
                  <>
                    שלח קישור לאיפוס
                    <ArrowRight className="w-4 h-4 mr-2" />
                  </>
                )}
              </Button>
              <p className="text-center text-sm">
                <button
                  type="button"
                  onClick={() => navigate("/auth")}
                  className="text-primary hover:underline"
                >
                  חזרה לכניסה
                </button>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ForgotPassword;
