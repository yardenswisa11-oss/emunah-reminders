import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { isIOSDevice } from "@/lib/installApp";
import { Share, PlusSquare, MoreVertical, Download } from "lucide-react";

export const InstallGuideDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) => {
  const ios = isIOSDevice();
  const steps = ios
    ? [
        { icon: Share, text: "לחצי על כפתור השיתוף בתחתית המסך" },
        { icon: PlusSquare, text: "בחרי \"הוסף למסך הבית\"" },
        { icon: Download, text: "לחצי \"הוסף\" — והאפליקציה אצלך 🤍" },
      ]
    : [
        { icon: MoreVertical, text: "לחצי על שלוש הנקודות למעלה" },
        { icon: Download, text: "בחרי \"התקנת אפליקציה\"" },
        { icon: PlusSquare, text: "אשרי — והאפליקציה אצלך 🤍" },
      ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-sm border-gold/40 bg-black text-warm-white">
        <DialogHeader className="text-right">
          <DialogTitle className="font-shop text-gold text-xl">עוד 3 צעדים קטנים</DialogTitle>
          <DialogDescription className="text-warm-white/70 font-shop-body">
            {ios ? "באייפון ההתקנה נעשית ככה:" : "הדפדפן שלך מתקין ככה:"}
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-gold/25 bg-gold/5 p-3">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-gold font-bold text-black">{i + 1}</span>
              <s.icon className="h-5 w-5 flex-shrink-0 text-gold" />
              <span className="font-shop-body text-sm">{s.text}</span>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
};
export default InstallGuideDialog;
