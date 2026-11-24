import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import PersonalClubCoupon from "./PersonalClubCoupon";

export default function ClubSignupResult({ verified, alreadyMember }: { verified: boolean; alreadyMember: boolean }) {
  return <div dir="rtl" className="space-y-4 text-center" role="status">
    <p className="font-bold text-gold">{verified ? alreadyMember ? "את כבר חברת מועדון 💛" : "הצטרפותך למועדון אושרה 💛" : "בקשת קישור האישור התקבלה"}</p>
    {verified ? <PersonalClubCoupon /> : <p className="text-sm text-muted-foreground">ההצטרפות עדיין לא הושלמה. לחצי על הקישור במייל כדי לאמת את הכתובת ולהופיע במועדון; לאחר האישור יופיע הקופון האישי. בדקי גם בספאם ובקידומי מכירות.</p>}
    <Button asChild variant="outline"><Link to="/club">לאזור האישי במועדון</Link></Button>
  </div>;
}