import { useState } from "react";
import { z } from "zod";
import { MessageSquareWarning, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const feedbackSchema = z.object({
  name: z.string().trim().max(100).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .max(255)
    .email({ message: "כתובת אימייל לא תקינה" })
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(3, { message: "אנא תאר את הטעות (לפחות 3 תווים)" })
    .max(2000, { message: "התיאור ארוך מדי" }),
});

const FeedbackButton = () => {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleOpen = (next: boolean) => {
    if (next) {
      setName(
        [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ?? "",
      );
      setEmail(user?.email ?? "");
    }
    setOpen(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = feedbackSchema.safeParse({ name, email, message });
    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "טופס לא תקין";
      toast({ title: "שגיאה", description: first, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("feedback").insert({
      user_id: user?.id ?? null,
      name: parsed.data.name || null,
      email: parsed.data.email || null,
      message: parsed.data.message,
      page_url:
        typeof window !== "undefined"
          ? window.location.pathname + window.location.search
          : null,
    });
    setSubmitting(false);
    if (error) {
      toast({
        title: "שליחה נכשלה",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "תודה רבה! 🙏",
      description: "הפנייה התקבלה ונבדוק אותה בהקדם",
    });
    setMessage("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          size="icon"
          aria-label="דווח על טעות"
          className="fixed bottom-4 left-4 z-50 h-12 w-12 rounded-full bg-gradient-gold text-navy-deep shadow-gold-lg hover:shadow-divine hover:scale-105 transition-all"
        >
          <MessageSquareWarning className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-gold/30">
        <DialogHeader>
          <DialogTitle className="text-gradient-gold text-right">
            דיווח על טעות
          </DialogTitle>
          <DialogDescription className="text-right">
            מצאת טעות באפליקציה? נשמח לשמוע ולתקן בהקדם.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3" dir="rtl">
          <div>
            <Label htmlFor="fb-name">שם (אופציונלי)</Label>
            <Input
              id="fb-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="השם שלך"
            />
          </div>
          <div>
            <Label htmlFor="fb-email">אימייל (אופציונלי)</Label>
            <Input
              id="fb-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={255}
              placeholder="כדי שנוכל לחזור אליך"
            />
          </div>
          <div>
            <Label htmlFor="fb-message">תיאור הטעות *</Label>
            <Textarea
              id="fb-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              rows={5}
              required
              placeholder="ספר לנו מה מצאת..."
            />
          </div>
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
};

export default FeedbackButton;
