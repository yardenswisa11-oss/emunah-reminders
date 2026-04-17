import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import logo from "@/assets/logo.png";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  const { user } = useAuth();
  return (
    <section
      className="relative min-h-[80vh] flex items-center justify-center overflow-hidden"
      style={{ backgroundImage: `url(${heroBg})`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/60 via-secondary/30 to-background" />
      <div className="relative z-10 text-center px-4 animate-fade-in-up">
        <img
          src={logo}
          alt="באמונה שלמה"
          width={180}
          height={180}
          className="mx-auto mb-6 drop-shadow-lg animate-float"
        />
        <h1 className="text-5xl md:text-7xl font-heading font-bold text-primary-foreground mb-4 drop-shadow-lg">
          באמונה שלמה
        </h1>
        <p className="text-xl md:text-2xl text-primary-foreground/90 font-light max-w-2xl mx-auto mb-8">
          תזכורות תפילה, ספירת העומר, ראש חודש וסגולות קדושות
        </p>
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
            className="bg-gradient-gold text-secondary font-bold px-8 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-gold transition-all duration-300 hover:scale-105"
          >
            🔔 הפעל התראות
          </button>
        ) : (
          <Link
            to="/auth"
            className="inline-block bg-gradient-gold text-secondary font-bold px-10 py-5 rounded-lg text-xl shadow-gold-lg hover:shadow-gold transition-all duration-300 hover:scale-105"
          >
            ✨ כניסה / הרשמה לקבלת התראות
          </Link>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
