import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="bg-secondary text-warm-white py-10 px-4">
    <div className="container max-w-4xl mx-auto text-center">
      <h3 className="text-2xl font-heading font-bold text-gold mb-3">באמונה שלמה</h3>
      <p className="text-warm-white/90 mb-4">
        "אני מאמין באמונה שלמה בביאת המשיח, ואף על פי שיתמהמה, עם כל זה אחכה לו בכל יום שיבוא"
      </p>

      <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mb-4 text-sm">
        <Link to="/terms" className="text-gold hover:text-gold/80 underline-offset-4 hover:underline">
          תקנון השימוש
        </Link>
        <span className="text-warm-white/40">·</span>
        <Link to="/privacy" className="text-gold hover:text-gold/80 underline-offset-4 hover:underline">
          מדיניות פרטיות
        </Link>
        <span className="text-warm-white/40">·</span>
        <Link to="/accessibility" className="text-gold hover:text-gold/80 underline-offset-4 hover:underline">
          הצהרת נגישות
        </Link>
      </nav>

      <p className="text-sm text-warm-white/70">
        © {new Date().getFullYear()} כל הזכויות שמורות לקבוצת צ.י תוכנה ודיגיטל בע"מ | ט.ל.ח
      </p>
    </div>
  </footer>
);

export default Footer;
