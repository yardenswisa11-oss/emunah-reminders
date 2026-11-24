import { Html, Head, Preview, Body, Container, Section, Heading, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

// Warm welcome with the personal coupon — intentionally no links or buttons.
function ClubConfirmation({ coupon }: { coupon?: string }) {
  return <Html lang="he" dir="rtl"><Head /><Preview>ברוכה הבאה למשפחת באמונה שלמה 💛</Preview>
    <Body style={main}>
      <Container style={card}>
        <Section style={{ padding: "36px 32px 8px", textAlign: "center" }}>
          <Text style={pill}>באמונה שלמה</Text>
        </Section>
        <Section style={{ padding: "18px 32px 28px", textAlign: "center" }}>
          <Heading style={h1}>ברוכה הבאה למשפחה 💛</Heading>
          <Text style={lead}>
            תודה שהצטרפת למועדון הלקוחות של <strong>באמונה שלמה</strong>.
            <br />
            שמחות שאת איתנו! את בין הראשונות לדעת על השקות, מבצעים וקולקציות חדשות.
          </Text>
          {coupon && <Section style={codeBox}>
            <Text style={codeLabel}>קוד הקופון האישי שלך</Text>
            <Text style={codeText}>{coupon}</Text>
            <Text style={codeNote}>10% הנחה על ההזמנה הראשונה · תקף רק עם המייל הזה</Text>
          </Section>}
          <Text style={lead}>מאחלות לך הרבה שמחה, אמונה וברכה 🤍</Text>
          <Text style={footer}>באמונה שלמה</Text>
        </Section>
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: ClubConfirmation,
  subject: "ברוכה הבאה למשפחת באמונה שלמה ✨",
  displayName: "ברוכה הבאה למועדון",
  previewData: { coupon: "CLUB-1A2B3C4D" },
} satisfies TemplateEntry;

const gold = "#d4af37";
const cream = "#f5efe6";
const main = { backgroundColor: "#ffffff", fontFamily: "Arial, sans-serif", padding: "32px 12px" };
const card = { maxWidth: "600px", margin: "0 auto", backgroundColor: "#0a0a0a", border: "1px solid rgba(212,175,55,0.3)", borderRadius: "18px" };
const pill = { display: "inline-block", margin: 0, padding: "12px 18px", borderRadius: "999px", backgroundColor: gold, color: "#0a0a0a", fontWeight: 800, fontSize: "14px" };
const h1 = { margin: "8px 0 10px", color: gold, fontSize: "28px" };
const lead = { margin: "0 0 16px", color: cream, fontSize: "15px", lineHeight: "1.7" };
const footer = { color: gold, fontSize: "13px", margin: "12px 0 0" };
const codeBox = { margin: "8px auto 18px", padding: "18px 22px", border: `2px dashed ${gold}`, borderRadius: "14px" };
const codeLabel = { fontSize: "12px", color: gold, margin: "0 0 6px" };
const codeText = { fontSize: "26px", fontWeight: 900, letterSpacing: "0.12em", color: gold, margin: 0, direction: "ltr" as const };
const codeNote = { fontSize: "12px", color: cream, margin: "8px 0 0" };
