import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from '@react-email/components'

interface MagicLinkEmailProps {
  siteName: string
  confirmationUrl: string
  token?: string
}

export const MagicLinkEmail = ({
  siteName,
  confirmationUrl,
  token,
}: MagicLinkEmailProps) => (
  <Html lang="he" dir="rtl">
    <Head />
    <Preview>אישור המייל וכניסה אל {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>אישור המייל וכניסה</Heading>
        <Text style={text}>
          {token ? 'הזיני את הקוד הבא במסך שבו ביקשת אותו. אין צורך לצאת מהקופה.' : `לחצי על הכפתור כדי לאמת את המייל ולהיכנס אל ${siteName}.`}
        </Text>
        {token && <Text dir="ltr" style={{ ...h1, textAlign: 'center' }}> {token} </Text>}
        {!token && (
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          אישור המייל וכניסה
        </Button>
        )}
        <Text style={footer}>
          אם לא ביקשת אימות זה, אפשר להתעלם מההודעה.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default MagicLinkEmail

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#000000',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#55575d',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const button = {
  backgroundColor: '#956b20',
  color: '#ffffff',
  fontSize: '14px',
  border: '1px solid #000000',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #ffffff !important; color: #000000 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #ffffff !important; color: #000000 !important; }
  [data-ogsb] .dm-btn { background-color: #ffffff !important; color: #000000 !important; }
`
