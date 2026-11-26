import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, MessageSquareWarning, CheckCircle2, Loader2, ArrowRight, Smartphone, Sparkles, Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";

interface Stats {
  total_users: number;
  users_last_7_days: number;
  users_last_30_days: number;
  pwa_installs_total?: number;
  pwa_installs_last_7_days?: number;
}

interface FeedbackRow {
  id: string;
  name: string | null;
  email: string | null;
  message: string;
  page_url: string | null;
  is_resolved: boolean;
  created_at: string;
  user_id: string | null;
}


const Admin = () => {
  const navigate = useNavigate();
  const { user, loading: authBaseLoading } = useAuth();
  const { isAdmin, checking: roleChecking } = useIsAdmin(user?.id);
  const authLoading = authBaseLoading || roleChecking;
  const [stats, setStats] = useState<Stats | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data, error } = await supabase.functions.invoke("admin-api", {
        body: { action: "dashboard" },
      });
      if (error || data?.error) {
        toast({
          title: "שגיאה בטעינה",
          description: error?.message || data?.error,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }
      setStats(data.stats);
      setFeedback(data.feedback);
      setLoading(false);
    })();
  }, [authLoading, user, isAdmin]);

  const toggleResolved = async (id: string, current: boolean) => {
    const { data, error } = await supabase.functions.invoke("admin-api", {
      body: { action: "toggle_feedback", payload: { id, value: !current } },
    });
    if (error || data?.error) {
      toast({ title: "שגיאה", description: error?.message || data?.error, variant: "destructive" });
      return;
    }
    setFeedback((prev) =>
      prev.map((f) => (f.id === id ? { ...f, is_resolved: !current } : f)),
    );
  };

  if (authLoading || (user && isAdmin && loading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4" dir="rtl">
        <Card className="max-w-md w-full p-8 text-center border-gold/30">
          <h1 className="text-2xl font-heading font-bold mb-3 text-foreground">אין גישה</h1>
          <p className="text-muted-foreground mb-6">דף זה זמין למנהל בלבד.</p>
          <Button onClick={() => navigate("/")}>חזרה לאתר</Button>
        </Card>
      </div>
    );
  }



  const unresolvedCount = feedback.filter((f) => !f.is_resolved).length;

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold">
            דשבורד ניהול
          </h1>
          <Button variant="outline" size="sm" onClick={() => navigate("/")}>
            <ArrowRight className="h-4 w-4 ml-1" />
            לאתר
          </Button>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <Button onClick={() => navigate("/admin/users")} className="gap-2">
            <Users className="h-4 w-4" />
            ניהול נרשמים
          </Button>
          <Button onClick={() => navigate("/admin/club")} className="gap-2">
            <Sparkles className="h-4 w-4" />
            חברות מועדון
          </Button>
          <Button onClick={() => navigate("/admin/giving")} className="gap-2">
            <Crown className="h-4 w-4" />
            מיזם החסד
          </Button>
          <Button onClick={() => navigate("/admin/affiliates")} className="gap-2">
            📣 משפיעניות ושיווק שותפים
          </Button>
          <Button onClick={() => navigate("/admin/products")} className="gap-2">
            🧕 ניהול כיסויי ראש
          </Button>
          <Button onClick={() => navigate("/admin/categories")} className="gap-2">
            🖼️ תמונות קטגוריות
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="p-5 border-gold/30 bg-gradient-parchment">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-gradient-gold">
                <Users className="h-5 w-5 text-navy-deep" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">סה״כ משתמשים</p>
                <p className="text-3xl font-bold text-foreground">
                  {stats?.total_users ?? 0}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-5 border-gold/30 bg-gradient-parchment">
            <p className="text-sm text-muted-foreground mb-1">נרשמו ב־7 ימים</p>
            <p className="text-3xl font-bold text-foreground">
              {stats?.users_last_7_days ?? 0}
            </p>
          </Card>
          <Card className="p-5 border-gold/30 bg-gradient-parchment">
            <p className="text-sm text-muted-foreground mb-1">נרשמו ב־30 ימים</p>
            <p className="text-3xl font-bold text-foreground">
              {stats?.users_last_30_days ?? 0}
            </p>
          </Card>
          <Card className="p-5 border-gold/30 bg-gradient-parchment">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-gradient-gold">
                <Smartphone className="h-5 w-5 text-navy-deep" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">התקנות אפליקציה</p>
                <p className="text-3xl font-bold text-foreground">
                  {stats?.pwa_installs_total ?? 0}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  +{stats?.pwa_installs_last_7_days ?? 0} בשבוע האחרון
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Feedback */}
        <div className="flex items-center gap-2 mb-4">
          <MessageSquareWarning className="h-5 w-5 text-gold" />
          <h2 className="text-xl font-heading font-bold text-foreground">
            פניות משתמשים
          </h2>
          {unresolvedCount > 0 && (
            <Badge variant="destructive">{unresolvedCount} לא טופלו</Badge>
          )}
        </div>

        {feedback.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-gold/30">
            עדיין לא התקבלו פניות.
          </Card>
        ) : (
          <div className="space-y-3">
            {feedback.map((f) => (
              <Card
                key={f.id}
                className={`p-4 border ${
                  f.is_resolved
                    ? "border-muted bg-muted/20 opacity-70"
                    : "border-gold/40 bg-card"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                  <div className="text-sm">
                    <span className="font-semibold text-foreground">
                      {f.name || "אנונימי"}
                    </span>
                    {f.email && (
                      <a
                        href={`mailto:${f.email}`}
                        className="text-gold hover:underline mr-2"
                      >
                        {f.email}
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{new Date(f.created_at).toLocaleString("he-IL")}</span>
                    {f.is_resolved && (
                      <Badge variant="outline" className="text-green-600">
                        טופל
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-foreground whitespace-pre-wrap text-sm leading-relaxed mb-2">
                  {f.message}
                </p>
                {f.page_url && (
                  <p className="text-xs text-muted-foreground mb-2">
                    📍 {f.page_url}
                  </p>
                )}
                <Button
                  size="sm"
                  variant={f.is_resolved ? "outline" : "default"}
                  onClick={() => toggleResolved(f.id, f.is_resolved)}
                >
                  <CheckCircle2 className="h-4 w-4 ml-1" />
                  {f.is_resolved ? "סמן כלא טופל" : "סמן כטופל"}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
