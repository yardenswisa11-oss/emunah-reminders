import { Html, Head, Preview, Body, Container, Section, Heading, Text, Button, Hr } from "@react-email/components";
import { hostedPaymentUrlSchema, type HostedPaymentEmailData } from "@/lib/hostedPayment";
import type { TemplateEntry } from "./registry";

type Props = Partial<HostedPaymentEmailData>;

function HostedPaymentRequest({ customerName, orderNumber, total, paymentUrl, kind = "order" }: Props) {
  const safeUrl = hostedPaymentUrlSchema.safeParse(paymentUrl);
  const hasTotal = typeof total === "number" && Number.isFinite(total) && total > 0;
  const ready = safeUrl.success && hasTotal && Boolean(orderNumber?.trim());
  return (
    <Html lang="he" dir="rtl">
      <Head />
      <Preview>הזמנתך בבאמונה שלמה ממתינה להשלמת התשלום</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={header}><Text style={brand}>באמונה שלמה</Text><Heading style={heading}>ההזמנה התקבלה 💛</Heading></Section>
          <Section style={content}>
            <Text style={text}>שלום {customerName || "לקוחה יקרה"},</Text>
            <Text style={text}>{kind === "gift_card" ? "בקשת הגיפטקארד שלך נשמרה וממתינה לתשלום." : "הזמנתך נשמרה וממתינה לתשלום."}</Text>
            {orderNumber && <Text style={text}>מספר הזמנה: <strong>{orderNumber}</strong></Text>}
            {hasTotal && <Text style={amount}>סה״כ לתשלום: ₪{total.toFixed(2)}</Text>}
            {ready && safeUrl.success ? (
              <Section style={action}><Button href={safeUrl.data} style={button}>להשלמת התשלום</Button></Section>
            ) : (
              <Text style={text}>הקישור לתשלום עדיין אינו זמין. אין צורך להזין פרטי אשראי במייל.</Text>
            )}
            <Hr style={divider} />
            <Text style={note}>{kind === "gift_card" ? "הגיפטקארד יופעל ויישלח לנמענת רק לאחר אישור התשלום." : "ההזמנה תועבר להמשך טיפול ומשלוח לאחר אישור התשלום."}</Text>
            <Text style={note}>אין לשלוח מספר כרטיס אשראי או קוד CVV במייל או בוואטסאפ.</Text>
            <Text style={footer}>באהבה, באמונה שלמה</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const template = {
  component: HostedPaymentRequest,
  subject: "הזמנתך ממתינה לתשלום | באמונה שלמה",
  displayName: "הזמנה — קישור להשלמת התשלום (בהכנה)",
  // No invented provider URL: the preview deliberately omits the payment CTA.
  previewData: { customerName: "לקוחה יקרה", orderNumber: "PREVIEW", total: 235, kind: "order" },
} satisfies TemplateEntry;

const main = { backgroundColor: "#ffffff", fontFamily: "Arial, sans-serif", padding: "24px 12px" };
const container = { maxWidth: "600px", margin: "0 auto", border: "1px solid #d4af37", borderRadius: "8px", overflow: "hidden" };
const header = { backgroundColor: "#0a0a0a", padding: "24px", textAlign: "center" as const };
const brand = { color: "#d4af37", fontSize: "15px", fontWeight: 700, margin: "0 0 12px" };
const heading = { color: "#d4af37", fontSize: "26px", margin: "0" };
const content = { padding: "24px" };
const text = { color: "#222222", fontSize: "16px", lineHeight: "1.7", margin: "0 0 16px" };
const amount = { ...text, fontSize: "22px", fontWeight: 700 };
const action = { textAlign: "center" as const, padding: "12px 0 24px" };
const button = { backgroundColor: "#d4af37", color: "#0a0a0a", fontWeight: 700, fontSize: "17px", borderRadius: "6px", padding: "14px 28px" };
const divider = { borderColor: "#dddddd", margin: "8px 0 20px" };
const note = { color: "#555555", fontSize: "14px", lineHeight: "1.7", margin: "0 0 12px" };
const footer = { color: "#222222", fontSize: "14px", margin: "24px 0 0" };