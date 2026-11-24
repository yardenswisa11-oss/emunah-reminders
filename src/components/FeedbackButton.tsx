import { useState, forwardRef, useImperativeHandle } from "react";
import { feedbackSchema } from "@/lib/feedbackValidation";
import { MessageSquareWarning, Send, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type FeedbackVariant = "error" | "support";

const COPY: Record<FeedbackVariant, {
  trigger: string;
  title: string;
  description: string;
  label: string;
  placeholder: string;
}> = {
  error: {
    trigger: "מצאתם טעות?",
    title: "דיווח על טעות",
    description: "מצאת טעות באפליקציה? נשמח לשמוע ולתקן בהקדם.",
    label: "תיאור הטעות *",
    placeholder: "ספר לנו מה מצאת...",
  },
  support: {
    trigger: "תמיכה ופניות",
    title: "תמיכה ופניות",
    description: "יש לך שאלה, בקשה או דיווח? כתבי לנו ונחזור אלייך בהקדם.",
    label: "תוכן הפנייה *",
    placeholder: "כתבי לנו במה אפשר לעזור...",
  },
};

export type FeedbackButtonHandle = { open: () => void };

interface FeedbackButtonProps {
  variant?: FeedbackVariant;
  hideTrigger?: boolean;
}

const FeedbackButton = forwardRef<FeedbackButtonHandle, FeedbackButtonProps>(
  ({ variant = "error", hideTrigger = false }, ref) => {
  const copy = COPY[variant];
  const Icon = variant === "support" ? LifeBuoy : MessageSquareWarning;

  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const validatePhone = (value: string) => {
    const result = feedbackSchema.shape.phone.safeParse(value);
    setPhoneError(result.success ? "" : result.error.errors[0]?.message ?? "מספר הטלפון לא תקין");
  };

  useImperativeHandle(ref, () => ({ open: () => setOpen(true) }), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = feedbackSchema.safeParse({ name, message, phone, email });
    validatePhone(phone);
    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "טופס לא תקין";
      toast({ title: "שגיאה", description: first, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const submittedEmail = parsed.data.email?.trim() || "";
    const submittedPhone = parsed.data.phone?.trim() || "";
    // Saved and emailed to the shop owner by the server.
    const { data, error } = await supabase.functions.invoke("submit-inquiry", {
      body: {
        kind: variant,
        name: parsed.data.name || "",
        email: submittedEmail,
        phone: submittedPhone,
        message: parsed.data.message,
        page_url:
          typeof window !== "undefined"
            ? (window.location.pathname + window.location.search).slice(0, 500)
            : undefined,
      },
    });
    setSubmitting(false);
    if (error || !data?.ok) {
      toast({
        title: "שליחה נכשלה",
        description: "לא הצלחנו לשלוח את הפנייה, נסי שוב בעוד רגע",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "תודה רבה! 🙏",
      description: "הפנייה התקבלה ונבדוק אותה בהקדם",
    });
    setMessage("");
    setName("");
    setPhone("");
    setPhoneError("");
    setEmail("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button
            aria-label={copy.trigger}
            className="h-auto py-1.5 px-3 rounded-full bg-royal-purple text-warm-white border border-royal-purple-light/60 shadow-elegant hover:bg-royal-purple-light transition-colors inline-flex items-center gap-1.5 font-medium whitespace-nowrap"
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-xs whitespace-nowrap">{copy.trigger}</span>
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-md border-gold/30">
        <DialogHeader>
          <DialogTitle className="text-gradient-gold text-right">
            {copy.title}
          </DialogTitle>
          <DialogDescription className="text-right">
            {copy.description}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3" dir="rtl">
          <div>
            <Label htmlFor="fb-name">שם (לא חובה)</Label>
            <Input
              id="fb-name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              placeholder={[profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "השם שלך"}
            />
          </div>
          <div>
            <Label htmlFor="fb-message">{copy.label}</Label>
            <Textarea
              id="fb-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              rows={5}
              required
              placeholder={copy.placeholder}
            />
          </div>
          <div>
            <Label htmlFor="fb-phone">טלפון ליצירת קשר (לא חובה)</Label>
            <Input
              id="fb-phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (phoneError) validatePhone(e.target.value);
              }}
              onBlur={() => validatePhone(phone)}
              autoComplete="tel"
              aria-invalid={!!phoneError}
              aria-describedby={phoneError ? "fb-phone-error" : undefined}
              maxLength={30}
              placeholder="לדוגמה: 050-1234567"
              dir="ltr"
            />
            {phoneError && <p id="fb-phone-error" role="alert" className="mt-1 text-sm text-destructive">{phoneError}</p>}
          </div>
          <div>
            <Label htmlFor="fb-email">מייל (לא חובה)</Label>
            <Input
              id="fb-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={255}
              placeholder={user?.email || "name@example.com"}
              dir="ltr"
            />
          </div>
          <p className="text-xs text-muted-foreground text-right">
            השאירי טלפון או מייל כדי שנוכל לחזור אלייך — שניהם לא חובה.
          </p>
          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-gold text-navy-deep hover:opacity-90"
          >
            <Send className="h-4 w-4 ml-2" />
            {submitting ? "שולח..." : "שלח פנייה"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
});

FeedbackButton.displayName = "FeedbackButton";

export default FeedbackButton;
