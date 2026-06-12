import { CreditCard, Lock } from "lucide-react";

/**
 * Brand-styled payment badges shown on checkout & shop pages.
 * Real charge happens via Tranzila — this component is purely informational.
 */
const methods = [
  {
    label: "ויזה / מאסטרקארד",
    badge: (
      <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-slate-900 font-bold text-xs shadow-sm">
        <CreditCard className="h-4 w-4 text-slate-700" />
        <span className="tracking-tight">VISA</span>
        <span className="text-orange-500">●</span>
        <span className="text-red-500 -mr-1">●</span>
        <span className="text-slate-700 text-[10px] mr-0.5">Mastercard</span>
      </div>
    ),
  },
  {
    label: "ביט",
    badge: (
      <div className="px-3 py-2 rounded-lg font-bold text-xs shadow-sm" style={{ background: "#00C853", color: "#fff" }}>
        <span style={{ fontFamily: "Heebo, sans-serif" }}>bit</span>
      </div>
    ),
  },
  {
    label: "פייפאל",
    badge: (
      <div className="px-3 py-2 rounded-lg bg-white font-bold text-xs shadow-sm flex items-baseline">
        <span style={{ color: "#003087", fontStyle: "italic" }}>Pay</span>
        <span style={{ color: "#009CDE", fontStyle: "italic" }}>Pal</span>
      </div>
    ),
  },
  {
    label: "פייבוקס",
    badge: (
      <div className="px-3 py-2 rounded-lg font-bold text-xs shadow-sm" style={{ background: "#6E2B8B", color: "#fff" }}>
        Paybox
      </div>
    ),
  },
];

type Props = {
  variant?: "full" | "compact";
  className?: string;
};

const PaymentMethods = ({ variant = "full", className = "" }: Props) => {
  if (variant === "compact") {
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`} dir="rtl">
        {methods.map((m) => (
          <div key={m.label} title={m.label}>{m.badge}</div>
        ))}
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-gold/30 bg-black/40 p-4 ${className}`} dir="rtl">
      <div className="flex items-center gap-2 mb-3">
        <Lock className="h-4 w-4 text-gold" />
        <h3 className="font-shop text-sm font-bold text-warm-white">
          אמצעי תשלום מאובטחים
        </h3>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {methods.map((m) => (
          <div key={m.label} title={m.label}>{m.badge}</div>
        ))}
      </div>
      <p className="text-[11px] text-warm-white/60 mt-3 leading-relaxed">
        התשלום מתבצע בעמוד מאובטח של טרנזילה (SSL/PCI). אפשר לשלם בכרטיס אשראי,
        ביט, פייפאל או פייבוקס.
      </p>
    </div>
  );
};

export default PaymentMethods;
