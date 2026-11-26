import type { Metadata, Viewport } from 'next'
import './globals.css'
import Providers from '@/components/Providers'

export const metadata: Metadata = {
  title: 'Matri-Setu | Maternal Healthcare Coordination',
  description: 'A digital maternal healthcare coordination platform for early identification and coordinated referral of high-risk pregnancies in remote Uttarakhand.',
  manifest: '/manifest.json',
  keywords: ['maternal health', 'pregnancy', 'Uttarakhand', 'ANC', 'referral', 'healthcare'],
  authors: [{ name: 'Matri-Setu Team' }],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1E5AA8',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Matri-Setu" />
      </head>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
