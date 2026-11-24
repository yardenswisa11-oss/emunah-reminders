import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowRight, Loader2, Search, Trash2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";


interface UserRow {
  user_id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  gender: string | null;
  signup_source?: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin: boolean;
}

const AdminUsers = () => {
  const navigate = useNavigate();
  const { user, loading: authBaseLoading } = useAuth();
  const { isAdmin, checking: roleChecking } = useIsAdmin(user?.id);
  const authLoading = authBaseLoading || roleChecking;
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState<UserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    const { data, error } = await supabase.functions.invoke("admin-api", {
      body: { action: "list_users" },
    });
    if (error || data?.error) {
      toast({
        title: "שגיאה בטעינה",
        description: error?.message || data?.error,
        variant: "destructive",
      });
      return;
    }
    setUsers((data.users ?? []) as UserRow[]);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [authLoading, user, isAdmin]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.email, u.first_name, u.last_name]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q)),
    );
  }, [users, search]);

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const { data, error } = await supabase.functions.invoke("admin-api", {
      body: { action: "delete_user", payload: { user_id: toDelete.user_id } },
    });
    setDeleting(false);
    if (error || data?.error) {
      toast({
        title: "שגיאה במחיקה",
        description: error?.message || data?.error,
        variant: "destructive",
      });
      return;
    }
    toast({ title: "המשתמש נמחק" });
    setUsers((prev) => prev.filter((u) => u.user_id !== toDelete.user_id));
    setToDelete(null);
  };

  if (authLoading || (user && isAdmin && loading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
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


  const fmtDate = (s: string | null) =>
    s ? new Date(s).toLocaleDateString("he-IL", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "—";
  const fmtDateTime = (s: string | null) =>
    s
      ? new Date(s).toLocaleString("he-IL", {
          day: "2-digit",
          month: "2-digit",
          year: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "מעולם לא";

  const sourceLabel = (s?: string | null) =>
    !s ? "לא ידוע" : s === "direct" ? "ישיר" : s.startsWith("referrer:") ? `אתר: ${s.slice(9)}` : s;

  const genderLabel = (g: string | null) =>
    g === "female" ? "נקבה" : g === "male" ? "זכר" : "—";

  return (
    <div className="min-h-screen bg-background py-6 px-3 sm:px-4" dir="rtl">
      <div className="container max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="h-6 w-6 text-gold" />
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-gradient-gold">
              ניהול נרשמים
            </h1>
            <Badge variant="outline" className="border-gold text-gold">
              {users.length}
            </Badge>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
            <ArrowRight className="h-4 w-4 ml-1" />
            לדשבורד
          </Button>
        </div>

        <Card className="p-3 sm:p-4 border-gold/30 mb-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="חיפוש לפי שם או אימייל..."
              className="pr-9"
            />
          </div>
        </Card>

        {/* Desktop table */}
        <Card className="hidden md:block border-gold/30 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">שם</TableHead>
                <TableHead className="text-right">אימייל</TableHead>
                <TableHead className="text-right">מגדר</TableHead>
                <TableHead className="text-right">מקור הגעה</TableHead>
                <TableHead className="text-right">הצטרפות</TableHead>
                <TableHead className="text-right">התחברות אחרונה</TableHead>
                <TableHead className="text-right">תפקיד</TableHead>
                <TableHead className="text-right">פעולות</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    לא נמצאו משתמשים
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((u) => (
                  <TableRow key={u.user_id}>
                    <TableCell className="font-medium">
                      {[u.first_name, u.last_name].filter(Boolean).join(" ") || "—"}
                    </TableCell>
                    <TableCell className="text-sm">{u.email || "—"}</TableCell>
                    <TableCell>{genderLabel(u.gender)}</TableCell>
                    <TableCell className="text-sm">{sourceLabel(u.signup_source)}</TableCell>
                    <TableCell className="text-sm">{fmtDate(u.created_at)}</TableCell>
                    <TableCell className="text-sm">{fmtDateTime(u.last_sign_in_at)}</TableCell>
                    <TableCell>
                      {u.is_admin ? (
                        <Badge className="bg-gradient-gold text-navy-deep">מנהל</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">משתמש</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={false}
                        onClick={() => setToDelete(u)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        {/* Mobile cards */}
        <div className="md:hidden space-y-3">
          {filtered.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground border-gold/30">
              לא נמצאו משתמשים
            </Card>
          ) : (
            filtered.map((u) => (
              <Card key={u.user_id} className="p-4 border-gold/30">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="font-bold text-foreground">
                      {[u.first_name, u.last_name].filter(Boolean).join(" ") || "ללא שם"}
                    </div>
                    <div className="text-xs text-muted-foreground break-all">{u.email}</div>
                  </div>
                  {u.is_admin && (
                    <Badge className="bg-gradient-gold text-navy-deep shrink-0">מנהל</Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
                  <div>מגדר: <span className="text-foreground">{genderLabel(u.gender)}</span></div>
                  <div>הצטרף: <span className="text-foreground">{fmtDate(u.created_at)}</span></div>
                  <div className="col-span-2">מקור הגעה: <span className="text-foreground">{sourceLabel(u.signup_source)}</span></div>
                  <div className="col-span-2">
                    התחברות אחרונה: <span className="text-foreground">{fmtDateTime(u.last_sign_in_at)}</span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  className="w-full"
                  disabled={false}
                  onClick={() => setToDelete(u)}
                >
                  <Trash2 className="h-4 w-4 ml-1" />
                  מחיקת משתמש
                </Button>
              </Card>
            ))
          )}
        </div>
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק את המשתמש?</AlertDialogTitle>
            <AlertDialogDescription>
              פעולה זו תמחק לצמיתות את {toDelete?.email || "המשתמש"} ואת כל הנתונים שלו. לא ניתן לבטל.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "מחק"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminUsers;
