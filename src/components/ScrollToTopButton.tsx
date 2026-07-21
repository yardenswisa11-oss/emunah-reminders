import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const ScrollToTopButton = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="חזרה למעלה"
      className="side-dock-item fixed bottom-44 left-4 sm:bottom-24 z-40 w-12 h-12 rounded-full bg-gradient-gold text-navy-deep shadow-gold-lg hover:shadow-divine flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 border border-gold/40"
    >
      <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
    </button>
  );
};

export default ScrollToTopButton;
