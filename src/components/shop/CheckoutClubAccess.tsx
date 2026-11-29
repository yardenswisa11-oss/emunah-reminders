import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

interface Props {
  email: string;
  onEmailChange: (email: string) => void;
  checking: boolean;
  checked: boolean;
  error: string;
}

export default function CheckoutClubAccess({ email, onEmailChange, checking, checked, error }: Props) {
  return (
    <div className="space-y-3">
      <Label htmlFor="checkout-member-email">המייל שאיתו הצטרפת למועדון</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="checkout-member-email"
          type="email"
          autoComplete="email"
          dir="ltr"
          maxLength={255}
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
            }
          }}
          className="min-w-0 flex-1"
        />
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
        {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {checking ? "בודקת זכאות להנחה…" : checked
          ? "10% הנחה לחברות מועדון בקנייה הראשונה בלבד — ללא כפל הנחות."
          : "10% הנחה לקנייה הראשונה — ללא כפל הנחות."}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}