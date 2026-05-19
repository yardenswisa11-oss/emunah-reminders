import { useEffect, useState } from "react";
import { Bell, BellRing, BellOff, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  requestNotificationPermission,
  getNotificationPermission,
  type NotificationPermissionState,
} from "@/lib/notifications";
import { subscribeUserToPush, isPushSupported } from "@/lib/push";

interface RabbiOption {
  key: string;
  label: string;
}

interface Props {
  rabbis: RabbiOption[];
}

const FollowRabbiPanel = ({ rabbis }: Props) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>(
    getNotificationPermission()
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (cancelled) return;
      setUserId(user?.id ?? null);
      if (user) {
        const { data } = await supabase
          .from("rabbi_subscriptions")
          .select("channel_key")
          .eq("user_id", user.id)
          .maybeSingle();
        if (!cancelled) setSelected(data?.channel_key ?? null);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelect = async (key: string) => {
    if (!userId) {
      toast({
        title: "צריך להתחבר",
        description: "התחברי לאפליקציה כדי לקבל התראות על שיעורים חדשים",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      // Ensure push permission + subscription
      if (permission !== "granted") {
        const result = await requestNotificationPermission();
        setPermission(result);
        if (result !== "granted") {
          toast({
            title: "ההתראות לא הופעלו",
            description: "צריך לאפשר התראות בדפדפן",
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
      }
      if (isPushSupported()) {
        await subscribeUserToPush();
      }

      const { error } = await supabase
        .from("rabbi_subscriptions")
        .upsert(
          {
            user_id: userId,
            channel_key: key,
            last_video_id: null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
      if (error) throw error;

      setSelected(key);
      const label = rabbis.find((r) => r.key === key)?.label || "הרב";
      toast({
        title: "✅ נרשמת בהצלחה",
        description: `תקבלי התראה כשיעלה שיעור חדש של ${label}`,
      });
    } catch (e: any) {
      toast({
        title: "שגיאה בשמירה",
        description: e?.message || "נסי שוב",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUnfollow = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await supabase.from("rabbi_subscriptions").delete().eq("user_id", userId);
      setSelected(null);
      toast({ title: "המינוי בוטל" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  const selectedLabel = rabbis.find((r) => r.key === selected)?.label;

  return (
    <div className="mb-6 rounded-2xl border-2 border-gold/50 bg-gradient-to-br from-navy-deep/90 via-card/80 to-royal-purple/40 p-4 sm:p-5 shadow-gold">
      <div className="flex items-center gap-2 mb-3">
        {selected ? (
          <BellRing className="w-5 h-5 text-gold" />
        ) : (
          <Bell className="w-5 h-5 text-gold animate-pulse" />
        )}
        <h3 className="font-heading text-lg sm:text-xl font-bold text-gradient-gold">
          קבלי התראה כשעולה שיעור חדש
        </h3>
      </div>

      {selected ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-gold/15 border border-gold/40">
            <Check className="w-4 h-4 text-gold shrink-0" strokeWidth={3} />
            <p className="text-sm text-foreground">
              את עוקבת אחרי <strong className="text-gold">{selectedLabel}</strong> —
              תקבלי התראה לנייד כשיעלה שיעור חדש.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleUnfollow}
              disabled={saving}
              className="text-xs px-3 py-1.5 rounded-md border border-gold/30 text-foreground/80 hover:bg-gold/10 transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              <BellOff className="w-3.5 h-3.5" />
              בטלי מינוי
            </button>
            <span className="text-xs px-3 py-1.5 text-muted-foreground">
              להחלפת רב — בחרי רב אחר למטה
            </span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-foreground/80 mb-3 leading-relaxed">
          בחרי רב אחד שתרצי לעקוב אחריו. בכל פעם שיעלה לערוץ היוטיוב שלו שיעור חדש —
          תקבלי התראה ישירות לנייד 📺
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
        {rabbis.map((r) => {
          const isActive = selected === r.key;
          return (
            <button
              key={r.key}
              onClick={() => !isActive && handleSelect(r.key)}
              disabled={saving || isActive}
              className={`text-[11px] sm:text-xs py-2 px-2 rounded-md font-semibold transition-all text-center leading-tight ${
                isActive
                  ? "bg-gradient-gold text-navy-deep shadow-gold cursor-default"
                  : "bg-card/60 border border-gold/30 text-foreground/90 hover:bg-gold/15 hover:border-gold/60 disabled:opacity-50"
              }`}
            >
              {isActive && "✦ "}
              {r.label}
            </button>
          );
        })}
      </div>

      {!userId && (
        <p className="mt-3 text-[11px] text-center text-muted-foreground">
          🔒 צריך להתחבר לאפליקציה כדי להירשם להתראות
        </p>
      )}
    </div>
  );
};

export default FollowRabbiPanel;
