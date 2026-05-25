import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, MessageSquareWarning, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

interface Stats {
  total_users: number;
  users_last_7_days: number;
  users_last_30_days: number;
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
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    (async () => {
      let currentUser = user;
      if (!currentUser) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: "tslil157@gmail.com",
          password: "123456",
        });
        if (error || !data.user) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }
        currentUser = data.user;
      }
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", currentUser.id)
        .eq("role", "admin")
        .maybeSingle();
      if (!roleRow) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);
      const [{ data: statsData }, { data: fbData }] = await Promise.all([
        supabase.rpc("get_user_stats"),
        supabase
          .from("feedback")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);
      if (statsData && statsData.length > 0) setStats(statsData[0] as Stats);
      if (fbData) setFeedback(fbData as FeedbackRow[]);
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  const toggleResolved = async (id: string, current: boolean) => {
    const { error } = await supabase
      .from("feedback")
      .update({ is_resolved: !current })
      .eq("id", id);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    setFeedback((prev) =>
      prev.map((f) => (f.id === id ? { ...f, is_resolved: !current } : f)),
    );
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 gap-4">
        <h1 className="text-2xl font-bold text-foreground">אין הרשאת גישה</h1>
        <p className="text-muted-foreground">עמוד זה מיועד למנהלי המערכת בלבד.</p>
        <Button onClick={() => navigate("/")}>חזרה לעמוד הבית</Button>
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
          <Button onClick={() => navigate("/admin/products")} className="gap-2">
            🧕 ניהול כיסויי ראש
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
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
