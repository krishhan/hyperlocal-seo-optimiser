import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/hooks/useAuth'
import { BusinessProvider } from '@/hooks/useBusiness'

const inter = Inter({ subsets: ['latin'] })

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.hyperlocaloptimiser.website').replace(/\/$/, '')
const GSC_VERIFICATION = process.env.NEXT_PUBLIC_GSC_VERIFICATION

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Hyperlocal SEO Optimiser | Local Rank Tracker & AI SEO Audit',
    template: '%s | Hyperlocal SEO Optimiser',
  },
  description:
    'AI-powered hyperlocal SEO platform with geo-grid local rank tracking, neighbourhood keyword intelligence, live HTML SEO audits, and Google Business Profile tools.',
  keywords: [
    'hyperlocal SEO',
    'local SEO optimiser',
    'geo-grid rank tracker',
    'local search intelligence',
    'neighbourhood keyword finder',
    'Google Business Profile audit',
    'local SEO audit tool',
  ],
  authors: [{ name: 'Hyperlocal SEO Optimiser' }],
  creator: 'Hyperlocal SEO Optimiser',
  publisher: 'Hyperlocal SEO Optimiser',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'Hyperlocal SEO Optimiser',
    title: 'Hyperlocal SEO Optimiser | Own Your Neighbourhood. Dominate Local Search.',
    description:
      'Discover local opportunities, track geo-grid rankings, audit your website SEO, and outperform nearby competitors with AI-powered hyperlocal SEO.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hyperlocal SEO Optimiser | Local Rank Tracker & AI SEO Audit',
    description:
      'Geo-grid local rank tracking, neighbourhood keyword intelligence, live SEO audits, and AI action plans for local businesses.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  ...(GSC_VERIFICATION
    ? { verification: { google: GSC_VERIFICATION } }
    : {}),
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-950 text-slate-100 antialiased`}>
        <AuthProvider>
          <BusinessProvider>
            {children}
          </BusinessProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
