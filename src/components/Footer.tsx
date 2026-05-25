import { Link } from "react-router-dom";
import FeedbackButton from "./FeedbackButton";
import { Instagram } from "lucide-react";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema";

const Footer = () => (
  <footer className="bg-secondary text-warm-white py-10 px-4">
    <div className="container max-w-4xl mx-auto text-center">
      <h3 className="text-2xl font-heading font-bold text-gold mb-3">באמונה שלמה</h3>
      <p className="text-warm-white/90 mb-4">
        "אני מאמין באמונה שלמה בביאת המשיח, ואף על פי שיתמהמה, עם כל זה אחכה לו בכל יום שיבוא"
      </p>

      <div className="max-w-2xl mx-auto mb-5 p-3 rounded-lg border border-gold/30 bg-gold/5">
        <p className="text-xs sm:text-sm text-warm-white/90 leading-relaxed">
          <strong className="text-gold">שימו לב:</strong> כלל התכנים באתר זה (הלכות, תפילות, שיעורים, תזכורות ותשובות הצ'אט) נוצרים בסיוע בינה מלאכותית ועשויים להכיל אי-דיוקים.
          אין להסתמך עליהם באופן בלעדי — בכל שאלה הלכתית או אישית יש להתייעץ עם רב מוסמך.
        </p>
      </div>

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
      <div className="flex items-center justify-center gap-4 mb-4">
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="אינסטגרם - b.emuna.shlema"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-gold/40 bg-gold/10 text-gold hover:bg-gold/20 hover:scale-110 transition-all"
        >
          <Instagram className="h-4 w-4" />
        </a>
      </div>
      <div className="mb-4 flex justify-center">
        <FeedbackButton />
      </div>


      <p className="text-sm text-warm-white/70">
        © {new Date().getFullYear()} כל הזכויות שמורות לקבוצת צ.י תוכנה ודיגיטל בע"מ | ט.ל.ח
      </p>

    </div>
  </footer>
);

export default Footer;
