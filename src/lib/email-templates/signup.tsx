import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
  token?: string
  codeOnly?: boolean
}

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
  token,
  codeOnly = !!token,
}: SignupEmailProps) => (
  <Html lang="he" dir="rtl">
    <Head />
    <Preview>אישור המייל שלך — {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>אישור המייל שלך</Heading>
        <Text style={text}>
          תודה על ההרשמה אל{' '}
          {codeOnly ? <strong>{siteName}</strong> : <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>}
          !
        </Text>
        <Text style={text}>
          {token ? 'הזיני את הקוד במסך שבו ביקשת אותו כדי לאמת את הכתובת (' : 'לחצי על הכפתור לאימות הכתובת ('}
          <Link href={`mailto:${recipient}`} style={link}>
            {recipient}
          </Link>
          ).
        </Text>
        {token && <Text dir="ltr" style={{ ...h1, textAlign: 'center' }}>{token}</Text>}
        {!codeOnly && (
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          אישור המייל
        </Button>
        )}
        <Text style={footer}>
          אם לא ביקשת להירשם, אפשר להתעלם מההודעה.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail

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
const link = { color: 'inherit', textDecoration: 'underline' }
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
