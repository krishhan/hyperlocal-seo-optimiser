import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Start Free Analysis — Sign Up',
  description: 'Create your free Hyperlocal SEO Optimiser account to audit local SEO, track geo-grid rankings, and discover neighbourhood keywords.',
  alternates: { canonical: '/auth/signup' },
}

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children
}
