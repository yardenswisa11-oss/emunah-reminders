import { Volume2, VolumeX } from "lucide-react";
import { useTextToSpeech } from "@/hooks/useTextToSpeech";
import { cn } from "@/lib/utils";

interface SpeakButtonProps {
  text: string;
  className?: string;
  label?: string;
}

const SpeakButton = ({ text, className, label = "הקריאי לי" }: SpeakButtonProps) => {
  const { speak, stop, speaking, supported } = useTextToSpeech();

  return (
    <button
      type="button"
      onClick={() => {
        if (!supported) {
          window.alert("ההקראה הקולית לא נתמכת בדפדפן הזה. נסי לפתוח את האתר בדפדפן Chrome או Safari.");
          return;
        }
        if (speaking) {
          stop();
        } else {
          speak(text);
        }
      }}
      aria-label={speaking ? "עצור הקראה" : label}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-all border shadow-gold",
        speaking
          ? "bg-rose-500/20 border-rose-400/50 text-rose-300 animate-pulse"
          : "bg-gold/15 hover:bg-gold/25 border-gold/40 text-gold",
        className,
      )}
    >
      {speaking ? <VolumeX className="w-5 h-5 shrink-0" /> : <Volume2 className="w-5 h-5 shrink-0" />}
      {speaking ? "עצרי" : label}
    </button>
  );
};

export default SpeakButton;
