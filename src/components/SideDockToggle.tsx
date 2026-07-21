import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

/**
 * A single small floating handle at the bottom-left of the screen.
 * Toggling it shows/hides the cluster of floating action buttons
 * (cart, virtual try-on, accessibility, scroll-to-top) so they stop
 * covering product photos on mobile.
 *
 * Individual floating buttons opt in by adding the `side-dock-item`
 * class — a global rule in index.css hides them unless `body.dock-open`.
 */
const SideDockToggle = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("dock-open", open);
    return () => document.body.classList.remove("dock-open");
  }, [open]);

  return (
    <button
      type="button"
      onClick={() => setOpen((o) => !o)}
      aria-label={open ? "סגור כלים צפים" : "פתח כלים צפים"}
      aria-expanded={open}
      className="fixed bottom-4 left-4 z-[65] h-11 w-11 rounded-full bg-black/70 backdrop-blur-md border border-gold/60 text-gold shadow-gold flex items-center justify-center hover:scale-110 transition-all"
    >
      {open ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
    </button>
  );
};

export default SideDockToggle;
