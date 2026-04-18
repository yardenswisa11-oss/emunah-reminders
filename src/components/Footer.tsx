const Footer = () => (
  <footer className="bg-secondary text-secondary-foreground py-10 px-4">
    <div className="container max-w-4xl mx-auto text-center">
      <h3 className="text-2xl font-heading font-bold text-gold mb-3">באמונה שלמה</h3>
      <p className="text-secondary-foreground/70 mb-4">
        "אני מאמין באמונה שלמה בביאת המשיח, ואף על פי שיתמהמה, עם כל זה אחכה לו בכל יום שיבוא"
      </p>
      <p className="text-sm text-secondary-foreground/50">
        © {new Date().getFullYear()} כל הזכויות שמורות לקבוצת צ.י תוכנה ודיגיטל בע"מ | ט.ל.ח
      </p>
    </div>
  </footer>
);

export default Footer;
