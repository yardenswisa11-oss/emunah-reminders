import { ChevronUp, ChevronDown, Clock } from "lucide-react";

interface DigitalTimePickerProps {
  value: string; // "HH:MM"
  onChange: (value: string) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

const DigitalTimePicker = ({ value, onChange }: DigitalTimePickerProps) => {
  const [hStr = "08", mStr = "00"] = (value || "08:00").split(":");
  const h = parseInt(hStr, 10) || 0;
  const m = parseInt(mStr, 10) || 0;

  const set = (nh: number, nm: number) => {
    const fh = ((nh % 24) + 24) % 24;
    const fm = ((nm % 60) + 60) % 60;
    onChange(`${pad(fh)}:${pad(fm)}`);
  };

  return (
    <div dir="ltr" className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-gradient-to-b from-navy-deep to-navy-deep/90 px-3 py-2 shadow-inner">
      <Clock className="w-3.5 h-3.5 text-gold/80 flex-shrink-0" />

      {/* Hours */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          aria-label="הוסף שעה"
          onClick={(e) => { e.stopPropagation(); set(h + 1, m); }}
          className="text-gold/70 hover:text-gold transition active:scale-90"
        >
          <ChevronUp className="w-4 h-4" strokeWidth={3} />
        </button>
        <input
          type="number"
          min={0}
          max={23}
          value={pad(h)}
          onChange={(e) => {
            const v = parseInt(e.target.value, 10);
            if (!isNaN(v)) set(v, m);
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-10 text-center bg-transparent font-mono text-2xl font-bold tabular-nums text-gold tracking-wider focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          style={{ textShadow: "0 0 8px hsl(var(--primary) / 0.6)" }}
        />
        <button
          type="button"
          aria-label="הפחת שעה"
          onClick={(e) => { e.stopPropagation(); set(h - 1, m); }}
          className="text-gold/70 hover:text-gold transition active:scale-90"
        >
          <ChevronDown className="w-4 h-4" strokeWidth={3} />
        </button>
      </div>

      <span className="font-mono text-2xl font-bold text-gold animate-pulse leading-none">:</span>

      {/* Minutes */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          aria-label="הוסף 5 דקות"
          onClick={(e) => { e.stopPropagation(); set(h, m + 5); }}
          className="text-gold/70 hover:text-gold transition active:scale-90"
        >
          <ChevronUp className="w-4 h-4" strokeWidth={3} />
        </button>
        <input
          type="number"
          min={0}
          max={59}
          value={pad(m)}
          onChange={(e) => {
            const v = parseInt(e.target.value, 10);
            if (!isNaN(v)) set(h, v);
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-10 text-center bg-transparent font-mono text-2xl font-bold tabular-nums text-gold tracking-wider focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          style={{ textShadow: "0 0 8px hsl(var(--primary) / 0.6)" }}
        />
        <button
          type="button"
          aria-label="הפחת 5 דקות"
          onClick={(e) => { e.stopPropagation(); set(h, m - 5); }}
          className="text-gold/70 hover:text-gold transition active:scale-90"
        >
          <ChevronDown className="w-4 h-4" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
};

export default DigitalTimePicker;
