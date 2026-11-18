import * as React from 'npm:react@18.3.1'
import {
  Body, Button, Container, Head, Heading, Html, Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const DISCOUNT_CODE_FALLBACK = 'WELCOME10'

interface Props {
  email?: string
  code?: string
}

const NewsletterWelcomeEmail = ({ email, code }: Props) => (
  <Html lang="he" dir="rtl">
    <Head />
    <Preview>10% הנחה במתנה — ברוכה הבאה למשפחת באמונה שלמה</Preview>
    <Body style={main}>
      <Container style={card}>
        <Section style={{ padding: '36px 32px 8px', textAlign: 'center' as const }}>
          <Text style={pill}>BAEMUNAH SHLEMA</Text>
        </Section>
        <Section style={{ padding: '18px 32px 0', textAlign: 'center' as const }}>
          <Heading style={h1}>ברוכה הבאה למשפחה 💛</Heading>
          <Text style={lead}>
            תודה שהצטרפת למועדון הלקוחות של <strong>באמונה שלמה</strong>.
            <br />
            את בין הראשונות לדעת על השקות, מבצעים, וקולקציות חדשות.
          </Text>
        </Section>
        <Section style={{ padding: '8px 32px 4px', textAlign: 'center' as const }}>
          <Section style={codeBox}>
            <Text style={codeLabel}>קוד ההנחה שלך</Text>
            <Text style={codeText}>{code || DISCOUNT_CODE_FALLBACK}</Text>
            <Text style={codeNote}>10% הנחה על ההזמנה הראשונה</Text>
          </Section>
        </Section>
        <Section style={{ padding: '24px 32px 8px', textAlign: 'center' as const }}>
          <Button style={button} href="https://www.bemunashlema.co.il/shop">לחנות שלנו ←</Button>
        </Section>
        <Section style={{ padding: '18px 32px 28px', textAlign: 'center' as const }}>
          <Text style={footer}>
            קיבלת את המייל הזה כי נרשמת ב‑bemunashlema.co.il{email ? ` עם הכתובת ${email}` : ''}.
            <br />
            באמונה שלמה · ט.ל.ח
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: NewsletterWelcomeEmail,
  subject: '10% הנחה במתנה — ברוכה הבאה למשפחת באמונה שלמה ✨',
  displayName: 'ברוכה הבאה למועדון',
  previewData: { email: 'customer@example.com', code: 'WELCOME10' },
} satisfies TemplateEntry

const gold = '#d4af37'
const cream = '#f5efe6'
const main = { backgroundColor: '#ffffff', fontFamily: '-apple-system, Segoe UI, Roboto, Arial, sans-serif', padding: '32px 12px' }
const card = { maxWidth: '600px', margin: '0 auto', backgroundColor: '#0a0a0a', border: '1px solid rgba(212,175,55,0.3)', borderRadius: '18px', overflow: 'hidden' as const }
const pill = { display: 'inline-block', margin: 0, padding: '14px 18px', borderRadius: '999px', backgroundColor: gold, color: '#0a0a0a', fontWeight: 800 as const, letterSpacing: '.18em', fontSize: '12px' }
const h1 = { margin: '8px 0 6px', color: gold, fontSize: '28px', letterSpacing: '.04em' }
const lead = { margin: '0 0 18px', color: cream, opacity: 0.85, fontSize: '15px', lineHeight: '1.7' }
const codeBox = { display: 'inline-block', padding: '22px 28px', border: `2px dashed ${gold}`, borderRadius: '14px', backgroundColor: 'rgba(212,175,55,0.08)' }
const codeLabel = { fontSize: '11px', letterSpacing: '.3em', color: gold, margin: '0 0 6px' }
const codeText = { fontSize: '32px', fontWeight: 900 as const, letterSpacing: '.35em', color: gold, margin: 0 }
const codeNote = { fontSize: '12px', color: cream, opacity: 0.7, margin: '8px 0 0' }
const button = { display: 'inline-block', padding: '14px 32px', borderRadius: '999px', backgroundColor: gold, color: '#0a0a0a', fontWeight: 800 as const, textDecoration: 'none', fontSize: '15px' }
const footer = { color: cream, opacity: 0.6, fontSize: '12px', lineHeight: '1.6', margin: 0 }
