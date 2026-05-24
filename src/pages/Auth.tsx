import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";

const emailSchema = z.string().trim().email({ message: "כתובת אימייל לא תקינה" }).max(255);
const passwordSchema = z.string().min(6, { message: "סיסמה חייבת להיות לפחות 6 תווים" }).max(72);
const nameSchema = z.string().trim().min(1, { message: "שדה חובה" }).max(50);

const Auth = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);

  // login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // signup state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(false);
      navigate("/", { replace: true });
    }
  }, [authLoading, navigate, user]);

  const handleGoogle = async () => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setLoading(false);
      toast({ title: "שגיאה בכניסה", description: result.error.message, variant: "destructive" });
      return;
    }
    if (!result.redirected) {
      setLoading(false);
      navigate("/", { replace: true });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailParse = emailSchema.safeParse(loginEmail);
    const passParse = passwordSchema.safeParse(loginPassword);
    if (!emailParse.success || !passParse.success) {
      toast({
        title: "פרטים שגויים",
        description: emailParse.success ? passParse.error?.issues[0]?.message : emailParse.error.issues[0]?.message,
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: emailParse.data,
      password: passParse.data,
    });
    if (error) {
      setLoading(false);
      const msg = error.message.includes("Invalid login credentials")
        ? "אימייל או סיסמה שגויים"
        : error.message;
      toast({ title: "שגיאה בכניסה", description: msg, variant: "destructive" });
      return;
    }
    toast({ title: "ברוכה הבאה! 💛" });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const fn = nameSchema.safeParse(firstName);
    const ln = nameSchema.safeParse(lastName);
    const emailParse = emailSchema.safeParse(signupEmail);
    const passParse = passwordSchema.safeParse(signupPassword);
    if (!fn.success || !ln.success || !emailParse.success || !passParse.success) {
      toast({
        title: "פרטים שגויים",
        description:
          (!fn.success && "שם פרטי חסר") ||
          (!ln.success && "שם משפחה חסר") ||
          (!emailParse.success && emailParse.error.issues[0]?.message) ||
          (!passParse.success && passParse.error.issues[0]?.message) ||
          "",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: emailParse.data,
      password: passParse.data,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { first_name: fn.data, last_name: ln.data },
      },
    });
    if (error) {
      setLoading(false);
      const msg = error.message.includes("already registered")
        ? "האימייל כבר רשום במערכת"
        : error.message;
      toast({ title: "שגיאה בהרשמה", description: msg, variant: "destructive" });
      return;
    }
    setLoading(false);
    toast({
      title: "נרשמת בהצלחה! 🌸",
      description: "שלחנו לך מייל לאימות הכתובת. אנא בדקי את תיבת הדואר שלך.",
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8" dir="rtl">
      <Card className="w-full max-w-md border-primary/30 shadow-gold-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-heading text-foreground">
            ✨ כניסה / הרשמה
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            בואי להצטרף לקהילה שלנו 🌸
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">כניסה</TabsTrigger>
              <TabsTrigger value="signup">הרשמה</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-3 pt-3">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">אימייל</Label>
                  <Input
                    id="login-email"
                    type="email"
                    dir="ltr"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password">סיסמה</Label>
                  <Input
                    id="login-password"
                    type="password"
                    dir="ltr"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading || authLoading}
                  size="lg"
                  className="w-full font-bold"
                >
                  {loading ? "מתחברת..." : "כניסה"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-3 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="first-name">שם פרטי</Label>
                    <Input
                      id="first-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="last-name">שם משפחה</Label>
                    <Input
                      id="last-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-email">אימייל</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    dir="ltr"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password">סיסמה (לפחות 6 תווים)</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    dir="ltr"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading || authLoading}
                  size="lg"
                  className="w-full font-bold"
                >
                  {loading ? "נרשמת..." : "הרשמה"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">או</span>
            </div>
          </div>

          <Button
            onClick={handleGoogle}
            disabled={loading || authLoading}
            size="lg"
            variant="outline"
            className="w-full gap-3 text-base font-semibold py-6 border-2 hover:bg-primary/5"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            המשיכי עם Google
          </Button>

          <p className="text-xs text-center text-muted-foreground pt-2">
            בלחיצה על הכפתורים את מאשרת את תנאי השימוש
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
