import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Mail, Send, CheckCircle, Youtube, BookOpen, CalendarDays, BookMarked } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { getParashaDatesForYear } from "@/lib/parashaDates";
import { HebrewCalendar, ParshaEvent, Locale, HDate } from "@hebcal/core";
import TopNav from "@/components/TopNav";
import Footer from "@/components/Footer";

interface ParashaInfo {
  name: string;
  dateGregorian: string;
  dateHebrew: string;
  iso: string;
  book: string;
}

/** מחזיר את שם הפרשה הקרובה (השבת הקרובה) בעברית. */
function getCurrentParashaName(il: boolean = true): string | null {
  const today = new HDate();
  const events = HebrewCalendar.calendar({
    start: today,
    end: today.add(14, "d"),
    sedrot: true,
    noHolidays: true,
    il,
  });
  for (const ev of events) {
    if (!(ev instanceof ParshaEvent)) continue;
    const enName = ev.parsha[0];
    const heName =
      Locale.lookupTranslation(`Parashat ${enName}`, "he") ||
      Locale.lookupTranslation(enName, "he") ||
      enName;
    return heName.replace(/^פרשת\s+/, "").trim();
  }
  return null;
}

const BOOK_ORDER: Record<string, number> = {
  בראשית: 1,
  שמות: 2,
  ויקרא: 3,
  במדבר: 4,
  דברים: 5,
};

const BOOK_ICONS: Record<string, string> = {
  בראשית: "🌍",
  שמות: "🔥",
  ויקרא: "🕊️",
  במדבר: "🏜️",
  דברים: "📜",
};

function inferBook(name: string): string {
  const order = [
    "בראשית", "נח", "לך לך", "וירא", "חיי שרה", "תולדות", "ויצא", "וישלח", "וישב", "מקץ",
    "ויגש", "ויחי",
    "שמות", "וארא", "בא", "בשלח", "יתרו", "משפטים", "תרומה", "תצוה", "כי תישא",
    "ויקהל", "פקודי",
    "ויקרא", "צו", "שמיני", "תזריע", "מצורע", "אחרי מות", "קדושים", "אמור",
    "בהר", "בחוקותי",
    "במדבר", "נשא", "בהעלותך", "שלח", "קרח", "חוקת", "בלק", "פינחס",
    "מטות", "מסעי",
    "דברים", "ואתחנן", "עקב", "ראה", "שופטים", "כי תצא", "כי תבוא", "נצבים",
    "וילך", "האזינו", "וזאת הברכה",
  ];
  const idx = order.indexOf(name);
  if (idx === -1) return "תורה";
  if (idx < 12) return "בראשית";
  if (idx < 23) return "שמות";
  if (idx < 33) return "ויקרא";
  if (idx < 43) return "במדבר";
  return "דברים";
}

const ParashaPage = () => {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const parashaDates = useMemo(() => getParashaDatesForYear(currentYear), [currentYear]);

  const currentParashaName = useMemo(() => getCurrentParashaName(), []);

  const [videoState, setVideoState] = useState<{ videoId: string | null; title: string; loading: boolean }>({
    videoId: null,
    title: "",
    loading: true,
  });

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subError, setSubError] = useState("");
  const [subLoading, setSubLoading] = useState(false);

  // Load latest video from Rabbi Meir Eliyahu
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data, error } = await supabase.functions.invoke<{ videoId?: string; title?: string }>(
          "latest-torah-lesson",
          { method: "POST", body: { channel: "meir-eliyahu" } },
        );
        if (cancelled) return;
        if (error) throw error;
        setVideoState({
          videoId: data?.videoId ?? null,
          title: data?.title ?? "שיעור מאת הרב מאיר אליהו",
          loading: false,
        });
      } catch {
        if (cancelled) return;
        setVideoState({ videoId: null, title: "שיעור מאת הרב מאיר אליהו", loading: false });
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  // SEO
  useEffect(() => {
    document.title = "פרשת השבוע | באמונה שלמה";
    const meta = document.querySelector('meta[name="description"]');
    const content = "שיעור פרשת השבוע עם הרב מאיר אליהו — צפייה ישירה ורשימת תפוצה";
    if (meta) meta.setAttribute("content", content);
    else {
      const m = document.createElement("meta");
      m.name = "description";
      m.content = content;
      document.head.appendChild(m);
    }
  }, []);

  const pastParashot: ParashaInfo[] = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const list = Object.entries(parashaDates)
      .map(([name, info]) => ({
        name,
        dateGregorian: info.gregorian,
        dateHebrew: info.hebrew,
        iso: info.iso,
        book: inferBook(name),
      }))
      .filter((p) => p.iso < todayIso)
      .sort((a, b) => b.iso.localeCompare(a.iso));
    return list.slice(0, 12);
  }, [parashaDates]);

  const embedUrl = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const params = `rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=1${origin ? `&origin=${encodeURIComponent(origin)}` : ""}`;
    if (videoState.videoId) {
      return `https://www.youtube-nocookie.com/embed/${videoState.videoId}?${params}`;
    }
    // Fallback: Rabbi Meir Eliyahu uploads playlist
    const playlist = "https://www.youtube-nocookie.com/embed/videoseries?list=UULlBotitx4zAGffm_Wdh7Bg&rel=0&modestbranding=1";
    return `${playlist}&${params}`;
  }, [videoState.videoId]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError("");
    if (!email.trim() || !email.includes("@")) {
      setSubError("יש להזין כתובת אימייל תקינה");
      return;
    }
    setSubLoading(true);
    try {
      const { error } = await supabase.from("newsletter_subscribers").insert({
        email: email.trim().toLowerCase(),
        source: "parasha-weekly",
      });
      if (error) {
        if (error.message?.includes("duplicate") || error.code === "23505") {
          setSubscribed(true);
        } else {
          setSubError("אירעה שגיאה בהרשמה. נסו שוב.");
        }
      } else {
        setSubscribed(true);
      }
    } catch {
      setSubError("אירעה שגיאה בהרשמה. נסו שוב.");
    } finally {
      setSubLoading(false);
    }
  };

  const handlePlayPast = (parasha: ParashaInfo) => {
    // Navigate to YouTube search for this parasha by Rabbi Meir Eliyahu
    const query = encodeURIComponent(`הרב מאיר אליהו פרשת ${parasha.name}`);
    window.open(`https://www.youtube.com/results?search_query=${query}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main dir="rtl" className="pt-6 pb-16 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-black/40 px-4 py-1.5 mb-4 backdrop-blur">
              <BookOpen className="h-3.5 w-3.5 text-gold-bright" />
              <span className="text-[11px] font-semibold tracking-wider text-gold-bright">
                פרשת השבוע — שיעור עם הרב מאיר אליהו
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-heading font-extrabold text-warm-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
              {currentParashaName ? `פרשת ${currentParashaName}` : "פרשת השבוע"}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-warm-white/80 max-w-xl mx-auto">
              צפו בשיעור הפרשה הישיר של הרב מאיר אליהו, והירשמו לרשימת התפוצה השבועית לקבלת שיעורים חדשים ישירות למייל.
            </p>
          </div>

          {/* Video + Newsletter */}
          <div className="grid lg:grid-cols-3 gap-6 mb-14">
            {/* Video player */}
            <div className="lg:col-span-2">
              <div className="relative w-full overflow-hidden rounded-2xl border border-gold/30 shadow-gold-lg bg-navy-deep/40 aspect-video">
                {videoState.loading ? (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 rounded-full border-2 border-gold border-t-transparent animate-spin" />
                      <span className="text-sm text-warm-white/70">טוען שיעור…</span>
                    </div>
                  </div>
                ) : (
                  <iframe
                    src={embedUrl}
                    title={videoState.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="absolute inset-0 w-full h-full"
                  />
                )}
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground/80">
                <Youtube className="h-3.5 w-3.5 text-gold/70" />
                <span>מתוך ערוץ היוטיוב הרשמי של הרב מאיר אליהו</span>
              </div>
            </div>

            {/* Newsletter signup */}
            <div className="lg:col-span-1">
              <Card className="h-full border border-gold/30 bg-gradient-to-b from-navy-deep to-navy shadow-elegant">
                <CardContent className="p-5 sm:p-6 flex flex-col justify-center h-full">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-10 w-10 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                      <Mail className="h-5 w-5 text-navy-deep" />
                    </div>
                    <div>
                      <h3 className="text-lg font-heading font-bold text-warm-white">רשימת תפוצה שבועית</h3>
                      <p className="text-xs text-warm-white/60">שיעור פרשה חדש כל שבוע ישירות למייל</p>
                    </div>
                  </div>

                  {subscribed ? (
                    <div className="flex flex-col items-center gap-3 py-6 text-center">
                      <CheckCircle className="h-12 w-12 text-emerald-400" />
                      <p className="text-lg font-bold text-warm-white">נרשמתם בהצלחה!</p>
                      <p className="text-sm text-warm-white/70">שיעור הפרשה השבועי יגיע למייל שלכם בקרוב.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubscribe} className="space-y-3">
                      <div>
                        <Input
                          type="email"
                          placeholder="האימייל שלך"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="border-gold/30 bg-black/40 text-warm-white placeholder:text-warm-white/40 focus-visible:ring-gold"
                          dir="rtl"
                        />
                      </div>
                      {subError && (
                        <p className="text-xs text-red-400">{subError}</p>
                      )}
                      <Button
                        type="submit"
                        disabled={subLoading}
                        className="w-full gap-2"
                      >
                        <Send className="h-4 w-4" />
                        {subLoading ? "שולח…" : "הירשמו עכשיו"}
                      </Button>
                      <p className="text-[10px] text-warm-white/50 text-center leading-relaxed">
                        בהרשמה אתם מאשרים קבלת דואר אלקטרוני שבועי. ניתן לבטל את ההרשמה בכל עת.
                      </p>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Past parashot */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <BookMarked className="h-5 w-5 text-gold" />
              <h2 className="text-2xl sm:text-3xl font-heading font-bold text-warm-white">פרשות קודמות</h2>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {pastParashot.map((parasha) => (
              <button
                key={parasha.name}
                onClick={() => handlePlayPast(parasha)}
                className="group relative overflow-hidden rounded-xl border border-gold/25 bg-gradient-to-b from-navy-light/60 to-navy-deep shadow-elegant transition-all hover:border-gold/60 hover:shadow-gold text-right"
              >
                {/* Thumbnail area */}
                <div className="relative aspect-[4/3] bg-gradient-to-br from-navy-light to-navy-deep flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_30%_40%,hsl(var(--gold))_1px,transparent_2px),radial-gradient(circle_at_70%_60%,hsl(var(--gold))_1px,transparent_2px)] bg-[size:24px_24px]" />
                  <div className="relative z-10 flex flex-col items-center gap-1 px-2">
                    <span className="text-2xl">{BOOK_ICONS[parasha.book] || "📖"}</span>
                    <span className="text-xs font-bold text-gold/80">{parasha.book}</span>
                  </div>
                  {/* Play overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-gold shadow-divine">
                      <Play className="h-4 w-4 fill-current text-navy-deep" />
                    </span>
                  </div>
                </div>
                {/* Info */}
                <div className="p-2.5 sm:p-3">
                  <h3 className="text-sm font-bold text-warm-white leading-tight mb-1 truncate">
                    {parasha.name}
                  </h3>
                  <div className="flex items-center gap-1 text-[10px] text-warm-white/60">
                    <CalendarDays className="h-3 w-3" />
                    <span className="truncate">{parasha.dateGregorian}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ParashaPage;
