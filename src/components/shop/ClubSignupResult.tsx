export default function ClubSignupResult({ alreadyMember }: { verified?: boolean; alreadyMember: boolean }) {
  return <div dir="rtl" className="space-y-2 text-center" role="status">
    <p className="font-bold text-gold">{alreadyMember ? "את כבר חברת מועדון 💛" : "ברוכה הבאה למשפחת באמונה שלמה 💛"}</p>
    <p className="text-sm text-muted-foreground">{alreadyMember ? "קוד הקופון האישי שלך נשלח אלייך במייל ההצטרפות." : "שלחנו לך מייל הצטרפות עם קוד הקופון האישי שלך. בדקי גם בספאם ובקידומי מכירות."}</p>
  </div>;
}
