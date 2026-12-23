import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Eye, EyeOff, Sparkles, Copy, Check } from "lucide-react";
import { z } from "zod";
import { getTrafficSource } from "@/lib/trafficSource";

const emailSchema = z.string().trim().email({ message: "כתובת אימייל לא תקינה (לדוגמה: name@gmail.com)" }).max(255);
const passwordSchema = z.string().min(1, { message: "יש להזין סיסמה" }).max(72);
const nameSchema = z.string().trim().min(1, { message: "יש להזין שם פרטי" }).max(50);

// תרגום שגיאות נפוצות לעברית ברורה
const translateAuthError = (raw: string): string => {
  const m = raw.toLowerCase();
  if (m.includes("invalid login credentials")) return "אימייל או סיסמה שגויים. נסו שוב.";
  if (m.includes("already registered") || m.includes("user already")) return "האימייל הזה כבר רשום. נסו להתחבר במקום להירשם.";
  if (m.includes("email not confirmed")) return "האימייל עדיין לא אומת. בדקו את תיבת המייל ולחצו על הקישור.";
  if (m.includes("password should be at least")) return "הסיסמה קצרה מדי, נדרשים לפחות 6 תווים.";
  if (m.includes("weak") || m.includes("pwned") || m.includes("easy to guess") || m.includes("known to be")) return "הסיסמה הזו חלשה מדי או נמצאת ברשימת סיסמאות דלופות. בחרו סיסמה אחרת — למשל שילוב של אותיות גדולות, קטנות ומספרים (דוגמה: Emunah2026!).";
  if (m.includes("rate limit") || m.includes("too many")) return "ניסיונות רבים מדי. נסו שוב בעוד דקה.";
  if (m.includes("invalid email")) return "כתובת האימייל לא תקינה.";
  if (m.includes("network") || m.includes("fetch")) return "בעיית חיבור לאינטרנט. בדקו את החיבור ונסו שוב.";
  if (m.includes("signup") && m.includes("disabled")) return "ההרשמה סגורה כרגע. נסו שוב מאוחר יותר.";
  return raw || "אירעה שגיאה. נסו שוב.";
};

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const safeRedirect = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : "/app";
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);

  // login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("rememberMe") !== "0";
  });

  // signup state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupGender, setSignupGender] = useState<"female" | "male" | "">("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [suggestedPass, setSuggestedPass] = useState("");
  const [copied, setCopied] = useState(false);

  const generatePasswordIdea = () => {
    const words = ["Emunah", "Tikva", "Or", "Simcha", "Shalom", "Bracha", "Ahava", "Torah", "Mitzvah", "Tefillah"];
    const word = words[Math.floor(Math.random() * words.length)];
    const year = new Date().getFullYear() + Math.floor(Math.random() * 3);
    const suffix = Math.floor(Math.random() * 90) + 10;
    const pass = `${word}${year}!${suffix}`;
    setSuggestedPass(pass);
    setSignupPassword(pass);
    setCopied(false);
  };

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(false);
      navigate(safeRedirect, { replace: true });
    }
  }, [authLoading, navigate, user]);




  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim()) {
      toast({ title: "חסר אימייל", description: "יש להזין כתובת אימייל.", variant: "destructive" });
      return;
    }
    const emailParse = emailSchema.safeParse(loginEmail);
    if (!emailParse.success) {
      toast({ title: "אימייל לא תקין", description: emailParse.error.issues[0].message, variant: "destructive" });
      return;
    }
    if (!loginPassword) {
      toast({ title: "חסרה סיסמה", description: "יש להזין סיסמה.", variant: "destructive" });
      return;
    }
    setLoading(true);
    localStorage.setItem("rememberMe", rememberMe ? "1" : "0");
    sessionStorage.setItem("session_active", "1");
    const { error } = await supabase.auth.signInWithPassword({
      email: emailParse.data,
      password: loginPassword,
    });
    if (error) {
      setLoading(false);
      toast({ title: "שגיאה בכניסה", description: translateAuthError(error.message), variant: "destructive" });
      return;
    }
    toast({ title: "ברוכים הבאים! 💛" });
  };

  const handleForgotPassword = async () => {
    const emailParse = emailSchema.safeParse(loginEmail);
    if (!emailParse.success) {
      toast({ title: "הזיני אימייל", description: "כתבי קודם את האימייל שלך בשדה למעלה, ואז לחצי 'שכחתי סיסמה'.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(emailParse.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast({ title: "שגיאה", description: translateAuthError(error.message), variant: "destructive" });
      return;
    }
    toast({ title: "נשלח מייל לאיפוס סיסמה 📧", description: "בדקי את תיבת המייל (כולל ספאם) ולחצי על הקישור." });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    // בדיקות מפורטות אחת אחת — להגיד למשתמש בדיוק מה חסר
    const fn = nameSchema.safeParse(firstName);
    if (!fn.success) {
      toast({ title: "חסר שם פרטי", description: "יש להזין שם פרטי כדי שנוכל לפנות אליך.", variant: "destructive" });
      return;
    }
    if (!signupGender) {
      toast({ title: "יש לבחור מגדר", description: "בחירת מגדר עוזרת לנו להתאים את התכנים עבורך.", variant: "destructive" });
      return;
    }
    if (!signupEmail.trim()) {
      toast({ title: "חסר אימייל", description: "יש להזין כתובת אימייל תקינה.", variant: "destructive" });
      return;
    }
    const emailParse = emailSchema.safeParse(signupEmail);
    if (!emailParse.success) {
      toast({ title: "אימייל לא תקין", description: emailParse.error.issues[0].message, variant: "destructive" });
      return;
    }
    if (!signupPassword) {
      toast({ title: "חסרה סיסמה", description: "יש לבחור סיסמה לחשבון.", variant: "destructive" });
      return;
    }
    const passParse = passwordSchema.safeParse(signupPassword);
    if (!passParse.success) {
      toast({ title: "סיסמה לא תקינה", description: passParse.error.issues[0].message, variant: "destructive" });
      return;
    }
    setLoading(true);
    const { data: signupData, error } = await supabase.auth.signUp({
      email: emailParse.data,
      password: passParse.data,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { first_name: fn.data, last_name: lastName.trim() || null, gender: signupGender, signup_source: getTrafficSource() },
      },
    });
    if (error) {
      setLoading(false);
      toast({ title: "שגיאה בהרשמה", description: translateAuthError(error.message), variant: "destructive" });
      return;
    }
    setLoading(false);
    if (!signupData.session) {
      toast({ title: "כמעט סיימנו 📧", description: "שלחנו מייל לאישור הכתובת. לחצו על הקישור שבמייל (בדקו גם בספאם) ואז התחברו." });
      return;
    }
    toast({
      title: signupGender === "male" ? "נרשמת בהצלחה! 🌟" : "נרשמת בהצלחה! 🌸",
      description: signupGender === "male"
        ? "ברוך הבא! אתה כבר מחובר."
        : "ברוכה הבאה! את כבר מחוברת.",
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
            הצטרפו לקהילה שלנו 🌸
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
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showLoginPass ? "text" : "password"}
                      dir="ltr"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label={showLoginPass ? "הסתר סיסמה" : "הצג סיסמה"}
                      tabIndex={-1}
                    >
                      {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-primary cursor-pointer"
                  />
                  זכור אותי — התחברות אוטומטית בפעם הבאה
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-sm text-primary hover:underline text-right block w-full"
                >
                  שכחתי סיסמה
                </button>
                <Button
                  type="submit"
                  disabled={loading || authLoading}
                  size="lg"
                  className="w-full font-bold"
                >
                  {loading ? "מתחבר..." : "כניסה"}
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
                    <Label htmlFor="last-name">שם משפחה <span className="text-muted-foreground font-normal">(לא חובה)</span></Label>
                    <Input
                      id="last-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>אני...</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSignupGender("female")}
                      className={`py-3 rounded-md border-2 text-sm font-bold transition-colors ${
                        signupGender === "female"
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      אישה 👩
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignupGender("male")}
                      className={`py-3 rounded-md border-2 text-sm font-bold transition-colors ${
                        signupGender === "male"
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      גבר 👨
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    זה יעזור לנו להתאים את כל התכנים בלשון הנכונה עבורך.
                  </p>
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
                  <Label htmlFor="signup-password">סיסמה</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showSignupPass ? "text" : "password"}
                      dir="ltr"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="בחרי סיסמה"
                      className="pl-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPass((v) => !v)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label={showSignupPass ? "הסתר סיסמה" : "הצג סיסמה"}
                      tabIndex={-1}
                    >
                      {showSignupPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      type="button"
                      onClick={generatePasswordIdea}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      לחץ לרעיון לסיסמה
                    </button>
                    {suggestedPass && (
                      <span className="inline-flex items-center gap-1 bg-muted rounded-md px-2 py-0.5 text-xs text-foreground font-mono" dir="ltr">
                        {suggestedPass}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(suggestedPass);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                          }}
                          className="text-muted-foreground hover:text-foreground"
                          aria-label="העתק סיסמה"
                        >
                          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={loading || authLoading}
                  size="lg"
                  className="w-full font-bold"
                >
                  {loading ? "נרשם..." : "הרשמה"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>


          <p className="text-xs text-center text-muted-foreground pt-2">
            בלחיצה על הכפתורים הנך מאשר/ת את תנאי השימוש
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
