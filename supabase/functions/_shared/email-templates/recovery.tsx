/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

// Brand name shown in the email (kept in Hebrew regardless of the sender config).
const BRAND = 'באמונה שלמה'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="he" dir="rtl">
    <Head />
    <Preview>איפוס סיסמה ל-{BRAND}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Heading style={brand}>✨ {BRAND}</Heading>
        </Section>
        <Section style={card}>
          <Heading style={h1}>איפוס סיסמה</Heading>
          <Text style={text}>
            קיבלנו בקשה לאיפוס הסיסמה שלך. לחצי על הכפתור כדי לבחור סיסמה חדשה.
          </Text>
          <Section style={{ textAlign: 'center' as const, margin: '28px 0' }}>
            <Button style={button} href={confirmationUrl}>
              איפוס סיסמה
            </Button>
          </Section>
          <Text style={muted}>
            אם לא ביקשת לאפס סיסמה — אפשר להתעלם מהמייל הזה. הסיסמה לא תשתנה.
          </Text>
        </Section>
        <Text style={footer}>💛 {BRAND}</Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const main = { backgroundColor: '#ffffff', fontFamily: 'Heebo, Arial, sans-serif' }
const container = { padding: '24px 16px', maxWidth: '560px', margin: '0 auto' }
const header = { textAlign: 'center' as const, padding: '8px 0 16px' }
const brand = { fontSize: '22px', fontWeight: 700 as const, color: '#0a0a0a', margin: 0 }
const card = {
  backgroundColor: '#ffffff',
  border: '1px solid #f0e1b8',
  borderRadius: '14px',
  padding: '28px 24px',
  boxShadow: '0 4px 24px -8px rgba(196,154,58,0.18)',
}
const h1 = { fontSize: '22px', fontWeight: 700 as const, color: '#0a0a0a', margin: '0 0 16px', textAlign: 'right' as const }
const text = { fontSize: '15px', color: '#3a3a3a', lineHeight: '1.7', margin: '0 0 8px', textAlign: 'right' as const }
const muted = { fontSize: '13px', color: '#888', lineHeight: '1.6', margin: '20px 0 0', textAlign: 'right' as const }
const button = {
  backgroundColor: '#d4a436',
  backgroundImage: 'linear-gradient(135deg, #efc659, #d4a436 50%, #b8851f)',
  color: '#0a0a0a',
  fontSize: '15px',
  fontWeight: 700 as const,
  borderRadius: '12px',
  padding: '14px 28px',
  textDecoration: 'none',
  display: 'inline-block',
}
const footer = { fontSize: '12px', color: '#999', textAlign: 'center' as const, margin: '24px 0 0' }
