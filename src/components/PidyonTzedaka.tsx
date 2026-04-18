import { useState } from "react";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Heart, Send } from "lucide-react";

// ⚠️ עדכני את מספר הטלפון של הרב לקבלת תשלומי Bit / PayBox
const RABBI_PHONE = "0500000000";
const RABBI_NAME = "הרב";

const PRESET_AMOUNTS = [18, 36, 52, 104];

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "יש להזין שם (לפחות 2 תווים)" })
    .max(80, { message: "שם ארוך מדי" }),
  request: z
    .string()
    .trim()
    .min(2, { message: "יש להזין בקשה" })
    .max(500, { message: "הבקשה ארוכה מדי (עד 500 תווים)" }),
  amount: z
    .number({ invalid_type_error: "סכום לא תקין" })
    .positive({ message: "הסכום חייב להיות חיובי" })
    .max(100000, { message: "סכום גדול מדי" }),
});

const PidyonTzedaka = () => {
  const [name, setName] = useState("");
  const [request, setRequest] = useState("");
  const [amount, setAmount] = useState<number | "">("");

  const buildMessage = (n: string, r: string, a: number) =>
    `שלום ${RABBI_NAME},\nשמי: ${n}\nאני מבקש/ת פדיון צדקה בסך ${a} ₪.\nהבקשה: ${r}`;

  const handlePay = (provider: "bit" | "paybox") => {
    const parsed = formSchema.safeParse({
      name,
      request,
      amount: typeof amount === "number" ? amount : Number(amount),
    });
    if (!parsed.success) {
      toast({
        title: "בדקי את הפרטים",
        description: parsed.error.errors[0]?.message ?? "שגיאה בטופס",
        variant: "destructive",
      });
      return;
    }

    const msg = buildMessage(parsed.data.name, parsed.data.request, parsed.data.amount);
    const phoneClean = RABBI_PHONE.replace(/\D/g, "");

    // קישור תשלום
    const payUrl =
      provider === "bit"
        ? `https://www.bitpay.co.il/app/me/${phoneClean}?amount=${parsed.data.amount}`
        : `https://payboxapp.page.link/?link=https://link.payboxapp.com/getmoney?phoneNumber=${phoneClean}%26amount=${parsed.data.amount}`;

    // שליחת הפרטים בוואטסאפ לרב
    const waUrl = `https://wa.me/972${phoneClean.replace(/^0/, "")}?text=${encodeURIComponent(msg)}`;

    // פותח גם את התשלום וגם שולח את הפרטים בוואטסאפ
    window.open(waUrl, "_blank", "noopener,noreferrer");
    window.open(payUrl, "_blank", "noopener,noreferrer");

    toast({
      title: "מועברת לתשלום",
      description: "הפרטים נשלחו לרב בוואטסאפ. תזכי למצוות!",
    });
  };

  return (
    <section className="py-12 px-4 bg-background">
      <div className="container max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <Heart className="w-10 h-10 text-gold mx-auto mb-3" />
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary mb-2">
            פדיון צדקה
          </h2>
          <p className="text-muted-foreground">
            ניתן להעביר פדיון צדקה לרב יחד עם בקשה לתפילה
          </p>
        </div>

        <Card className="p-6 space-y-5 border-primary/20">
          <div className="space-y-2">
            <Label htmlFor="pidyon-name">שם מלא (לתפילה)</Label>
            <Input
              id="pidyon-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="לדוגמה: שרה בת רחל"
              maxLength={80}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pidyon-request">הבקשה</Label>
            <Textarea
              id="pidyon-request"
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="כתבי כאן את הבקשה לתפילה..."
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="space-y-2">
            <Label>סכום (₪)</Label>
            <div className="flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((a) => (
                <Button
                  key={a}
                  type="button"
                  variant={amount === a ? "default" : "outline"}
                  onClick={() => setAmount(a)}
                  className="flex-1 min-w-[70px]"
                >
                  {a} ₪
                </Button>
              ))}
            </div>
            <Input
              type="number"
              min={1}
              max={100000}
              value={amount}
              onChange={(e) =>
                setAmount(e.target.value === "" ? "" : Number(e.target.value))
              }
              placeholder="או סכום אחר"
              className="mt-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Button
              size="lg"
              onClick={() => handlePay("bit")}
              className="w-full bg-primary hover:bg-primary/90"
            >
              <Send className="w-4 h-4 ml-2" />
              תשלום ב-Bit
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => handlePay("paybox")}
              className="w-full"
            >
              <Send className="w-4 h-4 ml-2" />
              תשלום ב-PayBox
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center pt-2">
            התשלום מועבר ישירות לרב. פרטי הבקשה יישלחו אליו בוואטסאפ.
          </p>
        </Card>
      </div>
    </section>
  );
};

export default PidyonTzedaka;
