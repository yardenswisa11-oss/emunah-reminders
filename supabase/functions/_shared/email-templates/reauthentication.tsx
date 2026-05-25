/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body, Container, Head, Heading, Html, Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'

interface Props { token: string }

export const ReauthenticationEmail = ({ token }: Props) => (
  <Html lang="he" dir="rtl">
    <Head />
    <Preview>קוד האימות שלך</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={card}>
          <Heading style={h1}>אישור זהות</Heading>
          <Text style={text}>השתמשי בקוד הבא כדי לאשר את הזהות שלך:</Text>
          <Text style={codeStyle}>{token}</Text>
          <Text style={muted}>הקוד יפוג בקרוב. אם לא ביקשת — אפשר להתעלם.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

const main = { backgroundColor: '#ffffff', fontFamily: 'Heebo, Arial, sans-serif' }
const container = { padding: '24px 16px', maxWidth: '560px', margin: '0 auto' }
const card = { backgroundColor: '#ffffff', border: '1px solid #f0e1b8', borderRadius: '14px', padding: '28px 24px', boxShadow: '0 4px 24px -8px rgba(196,154,58,0.18)', textAlign: 'center' as const }
const h1 = { fontSize: '22px', fontWeight: 700 as const, color: '#0a0a0a', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#3a3a3a', lineHeight: '1.7', margin: '0 0 8px' }
const muted = { fontSize: '13px', color: '#888', lineHeight: '1.6', margin: '20px 0 0' }
const codeStyle = { fontFamily: 'Courier, monospace', fontSize: '28px', fontWeight: 700 as const, color: '#d4a436', letterSpacing: '6px', margin: '20px 0' }
