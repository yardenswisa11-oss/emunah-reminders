import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Lock, Unlock, Copy, Check } from "lucide-react";
import { toast } from "sonner";

function b64urlDecode(s: string): ArrayBuffer {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.split("-").join("+").split("_").join("/") + pad;
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const arr = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return buf;
}

async function decryptPayload(token: string, password: string): Promise<string> {
  const [saltP, ivP, ctP] = token.split(".");
  if (!saltP || !ivP || !ctP) throw new Error("קישור לא תקין");
  const salt = b64urlDecode(saltP);
  const iv = b64urlDecode(ivP);
  const ct = b64urlDecode(ctP);
  const enc = new TextEncoder();
  const pwBuf = new ArrayBuffer(password.length * 3);
  const pwBytes = enc.encodeInto(password, new Uint8Array(pwBuf)).written ?? 0;
  const keyMaterial = await crypto.subtle.importKey(
    "raw", pwBuf.slice(0, pwBytes), "PBKDF2", false, ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false, ["decrypt"],
  );
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  return new TextDecoder().decode(pt);
}

interface CardData {
  orderNumber: string;
  cardHolder: string;
  cardHolderId: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  installments: string;
}

export default function DecryptCard() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [data, setData] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) setToken(hash);
  }, []);

  async function handleDecrypt(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !password) return;
    setLoading(true);
    try {
      const json = await decryptPayload(token.trim(), password);
      setData(JSON.parse(json));
      toast.success("הפרטים נפתחו בהצלחה");
    } catch (err) {
      console.error(err);
      toast.error("סיסמה שגויה או קישור פגום");
    } finally {
      setLoading(false);
    }
  }

  function copy(label: string, val: string) {
    navigator.clipboard.writeText(val);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div dir="rtl" className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-lg p-6 space-y-4">
        {!data ? (
          <>
            <div className="flex items-center gap-2 text-primary">
              <Lock className="w-6 h-6" />
              <h1 className="text-2xl font-bold">פרטי אשראי מוצפנים</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              הזיני את הסיסמה כדי לפתוח את פרטי הכרטיס. הפענוח מתבצע בדפדפן שלך בלבד.
            </p>
            <form onSubmit={handleDecrypt} className="space-y-3">
              {!window.location.hash && (
                <div>
                  <Label htmlFor="token">קוד מוצפן</Label>
                  <Input
                    id="token" value={token} onChange={(e) => setToken(e.target.value)}
                    dir="ltr" placeholder="הדביקי את הקוד מהמייל"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="password">סיסמה</Label>
                <Input
                  id="password" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus dir="ltr"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading || !token || !password}>
                <Unlock className="w-4 h-4 ml-2" />
                {loading ? "מפענח..." : "פתחי פרטים"}
              </Button>
            </form>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-primary">
              <Unlock className="w-6 h-6" />
              <h1 className="text-2xl font-bold">פרטי אשראי — הזמנה #{data.orderNumber}</h1>
            </div>
            <div className="space-y-2 font-mono text-sm">
              {[
                { label: "בעל הכרטיס", val: data.cardHolder },
                { label: "ת\"ז", val: data.cardHolderId },
                { label: "מספר כרטיס", val: data.cardNumber },
                { label: "תוקף", val: data.cardExpiry },
                { label: "CVV", val: data.cardCvv },
                { label: "תשלומים", val: data.installments },
              ].map(({ label, val }) => (
                <div key={label} className="flex items-center justify-between border rounded-md p-3">
                  <div>
                    <div className="text-xs text-muted-foreground font-sans">{label}</div>
                    <div dir="ltr" className="text-base font-bold">{val}</div>
                  </div>
                  <Button size="sm" variant="ghost" aria-label={`העתק ${label}`} onClick={() => copy(label, val)}>
                    {copied === label ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              ))}
            </div>
            <div className="text-xs bg-amber-50 border-r-4 border-amber-500 p-3 rounded-sm text-amber-900">
              ⚠️ אחרי הסליקה, סגרי את החלון ומחקי את המייל.
            </div>
            <Button variant="outline" className="w-full" onClick={() => { setData(null); setPassword(""); }}>
              סגירה
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
