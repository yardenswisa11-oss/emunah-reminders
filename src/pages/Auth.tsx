import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

const Auth = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<"details" | "code">("details");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) {
      toast({ title: "נא למלא שם ואימייל", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        data: { first_name: firstName.trim(), last_name: lastName.trim() },
      },
    });
    setLoading(false);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "✨ קוד נשלח!", description: "בדקי את תיבת המייל - יש שם קוד בן 6 ספרות" });
      setStep("code");
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      toast({ title: "הקוד חייב להיות 6 ספרות", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: "email",
    });
    setLoading(false);
    if (error) {
      toast({ title: "קוד שגוי", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `ברוכה הבאה, ${firstName}! 🌸` });
      navigate("/");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <Card className="w-full max-w-md border-primary/30 shadow-gold-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-heading text-secondary">
            {step === "details" ? "✨ כניסה / הרשמה" : "🔑 הזיני את הקוד"}
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            {step === "details"
              ? "פשוט וקליל - בלי סיסמה"
              : `שלחנו קוד בן 6 ספרות ל-${email}. העתיקי אותו לכאן 👇`}
          </p>
        </CardHeader>
        <CardContent>
          {step === "details" ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <Label htmlFor="firstName">שם פרטי *</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="שרה"
                  maxLength={50}
                  required
                />
              </div>
              <div>
                <Label htmlFor="lastName">שם משפחה</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="כהן"
                  maxLength={50}
                />
              </div>
              <div>
                <Label htmlFor="email">אימייל *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sarah@example.com"
                  maxLength={255}
                  required
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-gradient-gold text-secondary font-bold">
                {loading ? "שולחת..." : "📩 שלחי לי קוד"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <Label htmlFor="code">קוד אימות (6 ספרות)</Label>
                <Input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="text-center text-2xl tracking-widest"
                  maxLength={6}
                  required
                  autoFocus
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-gradient-gold text-secondary font-bold">
                {loading ? "מאמתת..." : "✅ אמתי כניסה"}
              </Button>
              <button
                type="button"
                onClick={() => setStep("details")}
                className="w-full text-sm text-muted-foreground underline"
              >
                חזרה
              </button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
