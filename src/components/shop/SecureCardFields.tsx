import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, ShieldCheck } from "lucide-react";

export type CardState = { number: string; expiry: string; cvv: string; holder: string; holderId: string; installments: string };
export const emptyCard: CardState = { number: "", expiry: "", cvv: "", holder: "", holderId: "", installments: "1" };

/** Returns an error message, or null when the card looks valid. */
export function cardError(card: CardState): string | null {
  const d = card.number.replace(/\D/g, "");
  if (d.length < 13 || d.length > 19) return "מספר כרטיס לא תקין";
  if (!/^\d{2}\/\d{2}$/.test(card.expiry)) return "תוקף כרטיס צריך להיות בפורמט MM/YY";
  if (card.cvv.replace(/\D/g, "").length < 3) return "קוד CVV לא תקין";
  if (!card.holder.trim()) return "נא להזין שם בעל הכרטיס";
  if (card.holderId.replace(/\D/g, "").length < 5) return "נא להזין תעודת זהות של בעל הכרטיס";
  return null;
}

export default function SecureCardFields({ card, setCard }: { card: CardState; setCard: (c: CardState) => void }) {
  return (
            <Card className="p-5 border-gold/40 space-y-4 relative overflow-hidden">

              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-gold to-emerald-500" />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/40">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  </div>
                  <h2 className="font-shop text-lg font-bold text-gold">תשלום מאובטח בכרטיס אשראי</h2>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-black/50 border border-gold/30 px-2.5 py-1">
                  <Lock className="h-3 w-3 text-emerald-400" />
                  <span className="text-[10px] font-bold text-warm-white/90">מוצפן</span>
                </div>
              </div>
              <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3">
                <p className="text-xs text-warm-white/90 leading-relaxed flex items-start gap-2">
                  <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>פרטי האשראי מועברים בערוץ מוצפן (SSL/TLS + AES-256) ואינם נשמרים במערכת או בדאטהבייס. משמשים לחיוב חד־פעמי במסוף מאובטח ונמחקים מיד לאחר הסליקה.</span>
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Label>שם בעל הכרטיס *</Label>
                  <Input
                    value={card.holder}
                    onChange={(e) => setCard({ ...card, holder: e.target.value })}
                    autoComplete="cc-name"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>מספר כרטיס *</Label>
                  <Input
                    value={card.number}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 19);
                      const formatted = digits.replace(/(.{4})/g, "$1 ").trim();
                      setCard({ ...card, number: formatted });
                    }}
                    placeholder="0000 0000 0000 0000"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    dir="ltr"
                    required
                  />
                </div>
                <div>
                  <Label>תוקף (MM/YY) *</Label>
                  <Input
                    value={card.expiry}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                      const formatted = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
                      setCard({ ...card, expiry: formatted });
                    }}
                    placeholder="MM/YY"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    dir="ltr"
                    maxLength={5}
                    required
                  />
                </div>
                <div>
                  <Label>CVV *</Label>
                  <Input
                    value={card.cvv}
                    onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                    placeholder="123"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    dir="ltr"
                    maxLength={4}
                    required
                  />
                </div>
                <div>
                  <Label>ת"ז בעל הכרטיס *</Label>
                  <Input
                    value={card.holderId}
                    onChange={(e) => setCard({ ...card, holderId: e.target.value.replace(/\D/g, "").slice(0, 9) })}
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={9}
                    required
                  />
                </div>
                <div>
                  <Label>מספר תשלומים</Label>
                  <select
                    value={card.installments}
                    onChange={(e) => setCard({ ...card, installments: e.target.value })}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                    dir="ltr"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={String(n)}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-warm-white/60 bg-black/30 rounded-md p-2">
                <Lock className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>פרטי הכרטיס מועברים בערוץ מאובטח ואינם נשמרים בשרת.</span>
              </div>
            </Card>
  );
}
