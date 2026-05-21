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

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={() => (speaking ? stop() : speak(text))}
      aria-label={speaking ? "עצור הקראה" : label}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all border",
        speaking
          ? "bg-rose-500/20 border-rose-400/50 text-rose-300 animate-pulse"
          : "bg-gold/15 hover:bg-gold/25 border-gold/40 text-gold",
        className,
      )}
    >
      {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      {speaking ? "עצרי" : label}
    </button>
  );
};

export default SpeakButton;
