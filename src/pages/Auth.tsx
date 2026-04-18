import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

const Auth = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSendLink = async (e: React.FormEvent) => {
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
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "✨ קישור כניסה נשלח!", description: "בדקי את תיבת המייל ולחצי על הקישור" });
      setSent(true);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <Card className="w-full max-w-md border-primary/30 shadow-gold-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-heading text-secondary">
            {sent ? "📬 בדקי את המייל" : "✨ כניסה / הרשמה"}
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            {sent
              ? `שלחנו קישור כניסה ל-${email}. לחצי עליו כדי להיכנס - זה הכל!`
              : "פשוט וקליל - בלי סיסמה ובלי קודים"}
          </p>
        </CardHeader>
        <CardContent>
          {!sent ? (
            <form onSubmit={handleSendLink} className="space-y-4">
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
                {loading ? "שולחת..." : "📩 שלחי לי קישור כניסה"}
              </Button>
            </form>
          ) : (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                לא קיבלת? בדקי בתיקיית הספאם או נסי שוב.
              </p>
              <Button
                onClick={() => setSent(false)}
                variant="outline"
                className="w-full"
              >
                שלחי שוב
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
