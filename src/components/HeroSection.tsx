import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles } from "lucide-react";
import logo from "@/assets/logo.png";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  const { user } = useAuth();
  return (
    <section
      className="relative min-h-[90vh] flex items-center justify-center overflow-hidden"
      style={{ backgroundImage: `url(${heroBg})`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      {/* Multi-layer atmospheric overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-navy-deep/80 via-navy/60 to-background" />
      <div className="absolute inset-0 bg-divine-glow" />

      {/* Subtle radial vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,hsl(var(--navy-deep)/0.6)_100%)]" />

      <div className="relative z-10 text-center px-4 animate-fade-in-up max-w-4xl">
        {/* Logo with divine glow */}
        <div className="relative mx-auto mb-8 w-44 h-44 md:w-52 md:h-52">
          {/* Rotating outer halo */}
          <div
            className="absolute inset-[-20px] rounded-full opacity-60"
            style={{
              background: "conic-gradient(from 0deg, transparent, hsl(var(--gold-bright) / 0.4), transparent, hsl(var(--gold) / 0.3), transparent)",
              animation: "divine-rotate 20s linear infinite",
            }}
          />
          {/* Soft glow halo */}
          <div className="absolute inset-[-10px] rounded-full bg-gradient-radial from-gold-bright/30 via-gold/10 to-transparent blur-2xl animate-pulse-glow" />
          {/* Logo */}
          <img
            src={logo}
            alt="באמונה שלמה"
            width={208}
            height={208}
            className="relative w-full h-full object-contain drop-shadow-[0_8px_30px_rgba(212,165,82,0.5)] animate-float"
          />
        </div>

        {/* Decorative top ornament */}
        <div className="flex items-center justify-center gap-3 mb-4 opacity-80">
          <div className="h-px w-12 bg-gradient-to-l from-gold to-transparent" />
          <Sparkles className="w-4 h-4 text-gold-bright" />
          <div className="h-px w-12 bg-gradient-to-r from-gold to-transparent" />
        </div>

        <h1 className="font-display font-medium text-6xl md:text-8xl mb-3 tracking-wide">
          <span className="text-gradient-divine animate-shimmer-text drop-shadow-[0_4px_20px_rgba(212,165,82,0.4)]">
            באמונה שלמה
          </span>
        </h1>

        <p className="font-display italic text-xl md:text-2xl text-gold-light/90 mb-2 tracking-wide">
          "וְצַדִּיק בֶּאֱמוּנָתוֹ יִחְיֶה"
        </p>

        <p className="text-base md:text-lg text-warm-white/80 font-light max-w-xl mx-auto mb-10 leading-relaxed">
          מקדש דיגיטלי לתפילה, ספירת העומר, ראש חודש וסגולות קדושות
        </p>

        {/* Decorative divider */}
        <div className="flex items-center justify-center gap-4 mb-10">
          <div className="h-px w-20 bg-gradient-to-l from-gold/60 to-transparent" />
          <div className="w-2 h-2 rotate-45 bg-gold" />
          <div className="h-px w-20 bg-gradient-to-r from-gold/60 to-transparent" />
        </div>

        {user ? (
          <button
            onClick={() => {
              if ("Notification" in window) {
                Notification.requestPermission().then((perm) => {
                  if (perm === "granted") {
                    new Notification("באמונה שלמה", { body: "ההתראות הופעלו בהצלחה! 🕎" });
                  }
                });
              }
            }}
            className="group relative inline-flex items-center gap-2 bg-gradient-gold text-navy-deep font-bold px-10 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-divine transition-all duration-500 hover:scale-105"
          >
            <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-transparent via-warm-white/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            🔔 הפעל התראות קדושות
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
