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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const feedbackSchema = z.object({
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
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = feedbackSchema.safeParse({ message });
    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "טופס לא תקין";
      toast({ title: "שגיאה", description: first, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const fullName = [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .join(" ");
    const { error } = await supabase.from("feedback").insert({
      user_id: user?.id ?? null,
      name: fullName || null,
      email: user?.email ?? null,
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          aria-label="דיווח על טעות"
          className="fixed bottom-40 left-4 md:bottom-4 md:left-20 z-50 h-auto py-1.5 px-3 rounded-full bg-royal-purple text-warm-white border border-royal-purple-light/60 shadow-elegant hover:bg-royal-purple-light transition-colors flex items-center gap-1.5 font-medium whitespace-nowrap transform-gpu will-change-transform [backface-visibility:hidden]"
        >
          <MessageSquareWarning className="h-4 w-4 shrink-0" />
          <span className="text-xs whitespace-nowrap">מצאתם טעות?</span>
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
