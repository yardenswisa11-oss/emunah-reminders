import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { HostedPaymentContact } from "@/lib/hostedPayment";

interface Props {
  value: HostedPaymentContact;
  onChange: (value: HostedPaymentContact) => void;
  disabled?: boolean;
  idPrefix?: string;
}

/** Ready for the hosted-payment checkout; intentionally not mounted yet. */
export default function HostedPaymentContactFields({ value, onChange, disabled = false, idPrefix = "hosted-payment" }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" dir="rtl">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-name`}>שם מלא *</Label>
        <Input id={`${idPrefix}-name`} name="name" autoComplete="name" value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} maxLength={120} disabled={disabled} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-phone`}>טלפון *</Label>
        <Input id={`${idPrefix}-phone`} name="phone" type="tel" autoComplete="tel" value={value.phone} onChange={(event) => onChange({ ...value, phone: event.target.value })} maxLength={40} disabled={disabled} dir="ltr" required />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-email`}>מייל *</Label>
        <Input id={`${idPrefix}-email`} name="email" type="email" autoComplete="email" value={value.email} onChange={(event) => onChange({ ...value, email: event.target.value })} maxLength={255} disabled={disabled} dir="ltr" required />
      </div>
    </div>
  );
}