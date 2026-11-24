import { Html, Head, Preview, Body, Container, Heading, Text, Button, Hr } from "@react-email/components";
import type { TemplateEntry } from "./registry";

function ClubConfirmation({ mailingConsent = false }: { mailingConsent?: boolean }) {
  return <Html lang="he" dir="rtl"><Head /><Preview>הצטרפותך למועדון באמונה שלמה אושרה</Preview>
    <Body style={{ backgroundColor: "#ffffff", fontFamily: "Arial, sans-serif" }}>
      <Container style={{ maxWidth: "560px", padding: "32px 24px", textAlign: "right", color: "#171717" }}>
        <Text style={{ color: "#956b20", fontSize: "20px", fontWeight: "bold" }}>באמונה שלמה</Text>
        <Heading>הצטרפותך למועדון אושרה</Heading>
        <Text>ברוכה הבאה למועדון הלקוחות של באמונה שלמה. המייל שלך אומת וההצטרפות הושלמה בהצלחה.</Text>
        <Text>{mailingConsent ? "אישרת לקבל דיוורים לחברות המועדון." : "לא נרשמה הסכמה לקבלת דיוורים לחברות המועדון."}</Text>
        <Button href="https://bemunashlema.co.il/club" style={{ backgroundColor: "#956b20", color: "#ffffff", padding: "14px 24px", borderRadius: "6px" }}>לאזור האישי במועדון</Button>
        <Hr style={{ borderColor: "#e4d8bd", marginTop: "28px" }} />
        <Text>הודעה זו נשלחה בעקבות הצטרפותך למועדון.</Text>
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: ClubConfirmation,
  subject: "הצטרפותך למועדון באמונה שלמה אושרה",
  displayName: "אישור הצטרפות למועדון החנות",
  previewData: { mailingConsent: true },
} satisfies TemplateEntry;