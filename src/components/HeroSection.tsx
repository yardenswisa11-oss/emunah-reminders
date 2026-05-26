import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { Sparkles } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  const { user } = useAuth();
  const { g } = useGender();

  const scrollToReminders = () => {
    document.getElementById("reminders")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      className="relative min-h-[90vh] flex items-center justify-center overflow-hidden"
      style={{ backgroundImage: `url(${heroBg})`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      {/* Dark overlay — lighter on mobile so the image stays visible behind the text */}
      <div className="absolute inset-0 bg-gradient-to-b from-navy-deep/50 via-navy/40 to-background/80 md:from-navy-deep/85 md:via-navy/75 md:to-background/95" />
      <div className="absolute inset-0 bg-black/20 md:bg-black/40" />
      <div className="absolute inset-0 bg-divine-glow opacity-30 md:opacity-50" />
      {/* Radial focus behind the text block so the copy stays readable without darkening the whole image */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.25)_55%,transparent_80%)] md:hidden" />

      <div className="relative z-10 text-center px-4 animate-fade-in-up max-w-4xl">
        {/* Decorative top ornament */}
        <div className="flex items-center justify-center gap-3 mb-6 opacity-90">
          <div className="h-px w-16 bg-gradient-to-l from-gold to-transparent" />
          <Sparkles className="w-5 h-5 text-gold-bright" />
          <div className="h-px w-16 bg-gradient-to-r from-gold to-transparent" />
        </div>

        <p className="font-display italic text-xl md:text-2xl text-gold-bright mb-6 tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
          "וְעָשׂוּ לִי מִשְׁכָּן וְשָׁכַנְתִּי בְּתוֹכָם"
        </p>

        <h1 className="font-heading font-extrabold text-4xl sm:text-5xl md:text-6xl text-gradient-gold leading-tight mb-5 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
          המקדש הדיגיטלי שלך
          <br className="hidden sm:block" />
          <span className="text-warm-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"> לחיים של אמונה</span>
        </h1>

        <p className="text-lg md:text-2xl text-warm-white font-medium max-w-2xl mx-auto mb-4 leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          תפילות יומיות, ספירת העומר, ראש חודש, סגולות, פדיון נפש,
          לוח עברי, זמני הדלקת נרות ופרשת השבוע — הכל במקום אחד.
        </p>

        <p className="text-sm md:text-base text-gold-bright font-semibold max-w-xl mx-auto mb-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          ✨ מצטרפים לאלפי מתפללים שמקבלים תזכורות קדושות בכל יום
        </p>

        {/* Decorative divider */}
        <div className="flex items-center justify-center gap-4 mb-10">
          <div className="h-px w-20 bg-gradient-to-l from-gold/60 to-transparent" />
          <div className="w-2 h-2 rotate-45 bg-gold" />
          <div className="h-px w-20 bg-gradient-to-r from-gold/60 to-transparent" />
        </div>

        {user ? (
          <button
            type="button"
            onClick={scrollToReminders}
            className="group relative z-20 inline-flex items-center gap-2 bg-gradient-gold text-navy-deep font-bold px-10 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-divine transition-all duration-500 hover:scale-105 cursor-pointer"
          >
            <span className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-r from-transparent via-warm-white/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative z-10 inline-flex items-center gap-2">
              ✨ {g("בחרי תזכורות קדושות", "בחר תזכורות קדושות")}
            </span>
          </button>
        ) : (
          <Link
            to="/auth"
            className="group relative inline-flex items-center gap-3 bg-gradient-gold text-navy-deep font-bold px-12 py-5 rounded-lg text-xl shadow-gold-lg hover:shadow-divine transition-all duration-500 hover:scale-105"
          >
            <Sparkles className="w-5 h-5" />
            <span>כניסה למקדש</span>
            <Sparkles className="w-5 h-5" />
          </Link>
        )}
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

export default HeroSection;
