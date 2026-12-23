import { useEffect, useState } from "react";
import { Bell, Check, Trash2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { REMINDER_GUIDES } from "@/lib/reminderGuides";

interface InAppNotification {
  id: string;
  title: string;
  body: string | null;
  url: string | null;
  is_read: boolean;
  created_at: string;
}

const NOTIFICATION_TARGETS: Record<string, string> = {
  "לימוד יומי": "/app#daily-learning",
  "חיזוק יומי מסיפורי צדיקים": "/app#daily-strengthening",
};

const normalizeNotificationUrl = (url: string | null): string | null => {
  if (url === "/") return "/app";
  if (url?.startsWith("/#")) return `/app${url.slice(1)}`;
  return url;
};

const notificationSectionId = (url: string): string | null => {
  if (url.startsWith("/app#")) return url.slice(5);
  if (url.startsWith("/#")) return url.slice(2);
  if (url.startsWith("#")) return url.slice(1);
  return null;
};

const resolveNotificationUrl = (notification: InAppNotification): string | null => {
  const titleTarget = NOTIFICATION_TARGETS[notification.title];
  const url = normalizeNotificationUrl(notification.url);
  if (titleTarget && (!url || url === "/app")) return titleTarget;
  return url || titleTarget || null;
};

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "עכשיו";
  if (m < 60) return `לפני ${m} דק'`;
  const h = Math.floor(m / 60);
  if (h < 24) return `לפני ${h} שע'`;
  const d = Math.floor(h / 24);
  return `לפני ${d} ימים`;
};

const NotificationsBell = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<InAppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<InAppNotification | null>(null);

  const unread = items.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    let cancelled = false;

    const load = async () => {
      const { data } = await supabase
        .from("in_app_notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (!cancelled && data) setItems(data as InAppNotification[]);
    };
    load();

    const channel = supabase
      .channel(`in_app_notif_${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "in_app_notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setItems((prev) => [payload.new as InAppNotification, ...prev].slice(0, 30));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user]);

  const markAllRead = async () => {
    if (!user || unread === 0) return;
    const ids = items.filter((n) => !n.is_read).map((n) => n.id);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from("in_app_notifications")
      .update({ is_read: true })
      .in("id", ids);
  };

  const handleClick = async (n: InAppNotification) => {
    if (!n.is_read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      await supabase
        .from("in_app_notifications")
        .update({ is_read: true })
        .eq("id", n.id);
    }
    // Open the guide dialog instead of immediately navigating.
    setOpen(false);
    setActive({ ...n, is_read: true, url: resolveNotificationUrl(n) });
  };

  const goToSection = () => {
    if (!active?.url) return;
    const url = active.url;
    setActive(null);
    const sectionId = notificationSectionId(url);
    if (sectionId) {
      const el = document.getElementById(sectionId);
      if (el) {
        window.history.replaceState(null, "", `/app#${sectionId}`);
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.location.href = `/app#${sectionId}`;
      }
    } else {
      window.location.href = url;
    }
  };

  const hasSectionTarget = (url: string | null): boolean => {
    if (!url) return false;
    if (notificationSectionId(url)) return true;
    return url.startsWith("/") || url.startsWith("http");
  };


  const removeAll = async () => {
    if (!user || items.length === 0) return;
    setItems([]);
    await supabase
      .from("in_app_notifications")
      .delete()
      .eq("user_id", user.id);
  };

  if (!user) return null;

  return (
    <>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          aria-label="התראות"
          className="relative w-10 h-10 rounded-full flex items-center justify-center text-gold hover:bg-gold/10 transition-colors"
        >
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border border-black">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 p-0 bg-navy-deep border-gold/40"
        dir="rtl"
      >
        <div className="flex items-center justify-between px-3 py-2 border-b border-gold/30">
          <span className="text-sm font-bold text-gold">התראות</span>
          <div className="flex items-center gap-1">
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="text-[11px] text-gold/80 hover:text-gold flex items-center gap-1 px-2 py-1 rounded-sm hover:bg-gold/10"
              >
                <Check className="w-3 h-3" />
                סמן הכל כנקרא
              </button>
            )}
            {items.length > 0 && (
              <button
                onClick={removeAll}
                className="text-[11px] text-red-300 hover:text-red-200 flex items-center gap-1 px-2 py-1 rounded-sm hover:bg-red-500/10"
              >
                <Trash2 className="w-3 h-3" />
                נקה
              </button>
            )}
          </div>
        </div>
        <ScrollArea className="max-h-[60vh]">
          {items.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-warm-white/70">
              אין התראות חדשות
            </div>
          ) : (
            <ul className="divide-y divide-gold/15">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => handleClick(n)}
                    className={cn(
                      "w-full text-right px-3 py-3 hover:bg-gold/5 transition-colors flex gap-2",
                      !n.is_read && "bg-gold/10"
                    )}
                  >
                    {!n.is_read && (
                      <span className="mt-1.5 w-2 h-2 rounded-full bg-gold shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-warm-white leading-tight">
                        {n.title}
                      </p>
                      {n.body && (
                        <p className="text-xs text-warm-white/80 mt-0.5 leading-snug">
                          {n.body}
                        </p>
                      )}
                      <p className="text-[10px] text-gold/70 mt-1">
                        {timeAgo(n.created_at)}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>

    <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
      <DialogContent
        dir="rtl"
        className="max-w-md bg-navy-deep border-gold/40 text-warm-white max-h-[85vh] overflow-y-auto"
      >
        {active && (() => {
          const guide = REMINDER_GUIDES[active.title];
          return (
            <>
              <DialogHeader>
                <DialogTitle className="text-gold text-right text-lg">
                  {active.title}
                </DialogTitle>
              </DialogHeader>

              {active.body && (
                <p className="text-sm text-warm-white/90 leading-snug whitespace-pre-line border-r-2 border-gold/40 pr-3">
                  {active.body}
                </p>
              )}

              {guide ? (
                <div className="space-y-3 mt-2 text-sm leading-relaxed">
                  <div>
                    <h4 className="text-gold font-bold mb-1">מה זה?</h4>
                    <p className="text-warm-white/90">{guide.what}</p>
                  </div>
                  {guide.blessing && (
                    <div>
                      <h4 className="text-gold font-bold mb-1">הברכה / הנוסח</h4>
                      <p className="text-warm-white/90 bg-gold/5 rounded-md p-2 border border-gold/20">
                        {guide.blessing}
                      </p>
                    </div>
                  )}
                  <div>
                    <h4 className="text-gold font-bold mb-1">איך עושים?</h4>
                    <p className="text-warm-white/90">{guide.how}</p>
                  </div>
                  {guide.tip && (
                    <div>
                      <h4 className="text-gold font-bold mb-1">טיפ קטן 💡</h4>
                      <p className="text-warm-white/90">{guide.tip}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-warm-white/70 text-sm mt-2">
                  אין הסבר מפורט להתראה זו עדיין.
                </p>
              )}

              {hasSectionTarget(active.url) && (
                <button
                  onClick={goToSection}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-md bg-gold/15 hover:bg-gold/25 text-gold border border-gold/30 px-3 py-2 text-sm font-bold transition-colors"
                >
                  לקטע באתר
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

            </>
          );
        })()}
      </DialogContent>
    </Dialog>
    </>
  );
};

export default NotificationsBell;
