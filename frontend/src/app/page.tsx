import type { Metadata } from 'next'
import LandingClient from '@/components/landing/LandingClient'
import { LANDING_FAQS } from '@/components/landing/faqs'

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.hyperlocaloptimiser.website').replace(/\/$/, '')

export const metadata: Metadata = {
  title: 'Hyperlocal SEO Optimiser | Local Rank Tracker & AI SEO Audit',
  description:
    'Discover local opportunities, track geo-grid neighbourhood rankings, run live SEO audits, and optimise your Google Business Profile with AI-powered hyperlocal SEO.',
  alternates: {
    canonical: '/',
  },
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Hyperlocal SEO Optimiser',
      url: SITE_URL,
      description:
        'AI-Powered Local Search Intelligence & Business Growth Platform helping local businesses dominate neighbourhood search results.',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Hyperlocal SEO Optimiser',
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Hyperlocal SEO Optimiser',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: SITE_URL,
      description:
        'SaaS platform featuring Geo-Grid Local Rank Tracking, AI SEO Action Planner, Neighbourhood Keyword Intelligence, Live HTML Audits, and Google Business Profile optimisation.',
      offers: {
        '@type': 'Offer',
        price: '1499',
        priceCurrency: 'INR',
      },
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'FAQPage',
      mainEntity: LANDING_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    },
  ],
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LandingClient />
    </>
  )
}
