import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export default function ClubMailingConsent({ id, checked, onChange }: { id: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <div dir="rtl" className="flex items-start gap-2 text-right">
    <Checkbox id={id} required checked={checked} onCheckedChange={(value) => onChange(value === true)} className="mt-1" />
    <Label htmlFor={id} className="text-sm font-normal leading-6 text-foreground cursor-pointer">אני מאשרת לקבל דיוורים, עדכונים והטבות לחברות המועדון במייל (חובה להצטרפות).</Label>
  </div>;
}