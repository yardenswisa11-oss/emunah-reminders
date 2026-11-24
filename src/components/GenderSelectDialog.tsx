import { useEffect, useState } from "react";
import { useLocation } from "@/lib/router-compat";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Crown, Sparkles } from "lucide-react";

const APP_PATHS = ["/", "/app", "/parasha"];

const GenderSelectDialog = () => {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { pathname } = useLocation();
  // Only the reminders app personalises by gender — never block shoppers.
  const isAppPage = APP_PATHS.includes(pathname);

  useEffect(() => {
    if (isAppPage && !loading && user && profile && !profile.gender) {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [isAppPage, loading, user, profile]);

  const choose = async (gender: "female" | "male") => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ gender })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) {
      toast({ title: "שגיאה בשמירה", description: error.message, variant: "destructive" });
      return;
    }
    await refreshProfile();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent dir="rtl" className="max-w-md" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-heading text-gradient-gold">
            ברוכים הבאים 🌸
          </DialogTitle>
          <DialogDescription className="text-center pt-2">
            כדי להתאים את התוכן במיוחד עבורך, ספרי/ספר לנו:
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 pt-4">
          <Button
            disabled={saving}
            onClick={() => choose("female")}
            className="h-28 flex-col gap-2 bg-gradient-to-br from-pink-500/20 to-rose-500/20 border-2 border-pink-300/40 hover:from-pink-500/30 hover:to-rose-500/30 text-foreground"
            variant="outline"
          >
            <Crown className="h-7 w-7 text-pink-500" />
            <span className="text-base font-bold">אישה</span>
          </Button>
          <Button
            disabled={saving}
            onClick={() => choose("male")}
            className="h-28 flex-col gap-2 bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border-2 border-blue-300/40 hover:from-blue-500/30 hover:to-indigo-500/30 text-foreground"
            variant="outline"
          >
            <Sparkles className="h-7 w-7 text-blue-500" />
            <span className="text-base font-bold">גבר</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default GenderSelectDialog;
