'use client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import {
  ArrowRight, MapPin, TrendingUp, Zap, BarChart3, Star, Users,
  ChevronDown, CheckCircle, Building2, Stethoscope, Dumbbell,
  UtensilsCrossed, ShoppingBag, GraduationCap, Home, Wrench
} from 'lucide-react'
import { LANDING_FAQS } from '@/components/landing/faqs'

const FEATURES = [
  { icon: MapPin, title: 'Geo-Grid Rank Tracking', desc: 'Visualise your ranking across a geographic grid of points — green to red by rank position, neighbourhood by neighbourhood.', color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
  { icon: Zap, title: 'AI SEO Action Planner', desc: 'Get prioritised, context-aware recommendations based on your real audit. Track progress and watch your score climb.', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  { icon: TrendingUp, title: 'Hyperlocal Keyword Intelligence', desc: 'Discover "best gym near Knowledge Park" before competitors. Opportunity scores, intent clustering, and AI keyword generation.', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { icon: BarChart3, title: 'Deep Business SEO Audit', desc: 'Live HTML crawl covers title, schema, NAP, mobile viewport, internal links, GBP completeness, reviews, and more.', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  { icon: Users, title: 'Competitor Gap Analysis', desc: 'AI-generated comparison reports highlighting why they rank higher — and your fastest path to overtake them.', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { icon: Star, title: 'GBP Optimiser + AI Chat', desc: 'AI descriptions, review responses, weekly posts, and an interactive SEO assistant with full access to your audit data.', color: 'text-amber-400', bg: 'bg-amber-500/10' },
]

const INDUSTRIES = [
  { icon: Stethoscope, name: 'Clinics & Hospitals', desc: 'Capture high-intent patient searches by locality and speciality.' },
  { icon: Dumbbell, name: 'Gyms & Fitness Centres', desc: 'Outrank nearby studios for neighbourhood fitness and trainer queries.' },
  { icon: UtensilsCrossed, name: 'Restaurants & Cafes', desc: 'Win Google Map Pack visibility during peak dining and coffee hours.' },
  { icon: ShoppingBag, name: 'Retail & Boutiques', desc: 'Drive foot traffic from surrounding streets with hyperlocal offers.' },
  { icon: GraduationCap, name: 'Coaching & Institutes', desc: 'Reach students and parents searching within specific sectors.' },
  { icon: Home, name: 'Real Estate & Brokers', desc: 'Rank for micro-market, society, and locality property keywords.' },
  { icon: Wrench, name: 'Home & Local Services', desc: 'Dominate emergency and "near me" service searches across zones.' },
  { icon: Building2, name: 'Digital Agencies', desc: 'Manage multi-location client audits, geo-grids, and PDF reports.' },
]

const PRICING = [
  { name: 'Starter', price: '₹1,499', period: '/month', features: ['1 Business Profile', 'Basic Geo-Grid (5×5)', 'Weekly Keyword Scan', 'AI Action Planner', 'Email Support'], cta: 'Start Free Trial', featured: false },
  { name: 'Growth', price: '₹3,999', period: '/month', features: ['5 Business Profiles', 'Advanced Geo-Grid (7×7)', 'Daily Keyword Intelligence', 'Competitor Analysis (10)', 'GBP Optimiser + AI Chat', 'PDF Reports', 'Priority Support'], cta: 'Start Free Trial', featured: true },
  { name: 'Agency', price: '₹9,999', period: '/month', features: ['Unlimited Businesses', 'Real-time Rank Monitoring', 'Full Competitor Suite', 'White-label Reports', 'API Access', 'Dedicated Account Manager'], cta: 'Contact Sales', featured: false },
]

const SAMPLE_TESTIMONIALS = [
  { quote: 'Seeing our dental clinic rank #1 in Pari Chowk while sitting at #14 in Knowledge Park showed us exactly which neighbourhood landing pages to build next.', author: 'Dr. Ananya Verma (Sample Demo)', role: 'Apex Dental Studio' },
  { quote: 'The AI SEO Action Planner turned a confusing technical audit into a simple weekly checklist that improved our Google Business Profile completeness from 58% to 92%.', author: 'Rohan Malhotra (Sample Demo)', role: 'IronPulse Fitness Club' },
  { quote: 'Combining geo-grid heatmaps with neighbourhood keyword opportunity scores saves our local SEO team hours of manual spreadsheet work every week.', author: 'Meera Kapoor (Sample Demo)', role: 'LocalGrowth Digital Agency' },
]

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-slate-800 rounded-xl overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center p-5 text-left hover:bg-slate-800/50 transition-colors"
      >
        <span className="font-medium text-slate-200">{q}</span>
        <ChevronDown className={`w-5 h-5 text-slate-400 flex-shrink-0 ml-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-5 pb-5 text-slate-400 text-sm leading-relaxed border-t border-slate-800 pt-4">{a}</div>}
    </div>
  )
}

export default function LandingClient() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Navbar */}
      <header>
        <nav aria-label="Main Navigation" className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/95 backdrop-blur border-b border-slate-800' : ''}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-brand flex items-center justify-center">
                <MapPin className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <span className="font-bold text-lg">HyperlocalSEO</span>
            </Link>
            <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
              {[['Features', '#features'], ['Industries', '#industries'], ['How It Works', '#how-it-works'], ['Pricing', '#pricing'], ['FAQs', '#faqs']].map(([l, h]) => (
                <a key={l} href={h} className="hover:text-slate-100 transition-colors">{l}</a>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Link href="/auth/login" className="text-sm text-slate-400 hover:text-slate-100 hidden sm:block">Sign In</Link>
              <Link href="/auth/signup" className="gradient-brand text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">Get Started Free</Link>
            </div>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="pt-32 pb-20 px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/40 via-slate-950 to-slate-950 pointer-events-none" />
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-indigo-500/8 rounded-full blur-3xl pointer-events-none" />
          <div className="relative max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm text-indigo-300 mb-8">
              <Zap className="w-4 h-4" aria-hidden="true" /> AI-Powered Hyperlocal Search Intelligence
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-tight">
              Get Found Where{' '}<span className="text-gradient">Your Customers</span>{' '}Search.
            </h1>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
              Discover local opportunities, outperform nearby competitors, and dominate neighbourhood search results with AI-powered hyperlocal SEO.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/signup" className="gradient-brand text-white font-semibold px-8 py-4 rounded-xl hover:opacity-90 transition-opacity flex items-center gap-2 justify-center text-lg">
                Start Free Analysis <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>
              <Link href="/auth/login" className="glass glass-hover text-slate-200 font-semibold px-8 py-4 rounded-xl flex items-center gap-2 justify-center text-lg">
                View Demo Dashboard
              </Link>
            </div>

            {/* Minimal dashboard preview */}
            <div className="mt-16 glass rounded-2xl p-1 max-w-4xl mx-auto">
              <div className="bg-slate-900 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-3 h-3 rounded-full bg-red-500" /><div className="w-3 h-3 rounded-full bg-amber-500" /><div className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span className="ml-2 text-xs text-slate-500">Hyperlocal SEO Optimiser — Apex Dental Studio</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                  {[['Overall SEO Score', '74/100', 'text-indigo-400'], ['Grid Visibility', '68%', 'text-emerald-400'], ['Keywords Tracked', '36', 'text-purple-400'], ['Avg Local Rank', '#4.8', 'text-amber-400']].map(([l, v, c]) => (
                    <div key={l} className="bg-slate-800/60 rounded-xl p-3">
                      <p className="text-xs text-slate-500 mb-1">{l}</p>
                      <p className={`text-xl font-bold ${c}`}>{v}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-800/40 rounded-xl p-3">
                    <p className="text-xs text-slate-500 mb-2">Geo-Grid Heatmap</p>
                    <div className="grid grid-cols-5 gap-1">
                      {['bg-emerald-500', 'bg-emerald-500', 'bg-amber-500', 'bg-orange-500', 'bg-red-500',
                        'bg-emerald-500', 'bg-amber-500', 'bg-amber-500', 'bg-orange-500', 'bg-red-500',
                        'bg-amber-500', 'bg-amber-500', 'bg-indigo-600', 'bg-amber-500', 'bg-orange-500',
                        'bg-orange-500', 'bg-amber-500', 'bg-orange-500', 'bg-red-500', 'bg-red-500',
                        'bg-red-500', 'bg-orange-500', 'bg-red-500', 'bg-red-500', 'bg-red-500'].map((c, i) => (
                        <div key={i} className={`aspect-square ${c} rounded opacity-80`} />
                      ))}
                    </div>
                  </div>
                  <div className="bg-slate-800/40 rounded-xl p-3 space-y-2">
                    <p className="text-xs text-slate-500 mb-2">AI Action Plan</p>
                    {[['🔴 Fix LocalBusiness Schema', 'Critical'], ['🟠 Add location H1 keywords', 'High'], ['🟡 Increase GBP photos', 'Medium']].map(([l]) => (
                      <div key={l} className="text-xs text-slate-300 truncate">{l}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-20 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-4xl font-bold mb-4">Everything to Dominate Local Search</h2>
              <p className="text-slate-400 max-w-2xl mx-auto">Six integrated hyperlocal SEO modules built to measure rankings, diagnose technical issues, and uncover neighbourhood keyword opportunities.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map(f => (
                <div key={f.title} className="glass rounded-2xl p-6 glass-hover group">
                  <div className={`w-12 h-12 ${f.bg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                    <f.icon className={`w-6 h-6 ${f.color}`} aria-hidden="true" />
                  </div>
                  <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Industries Served */}
        <section id="industries" className="py-20 px-4 bg-slate-900/30">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-4xl font-bold mb-4">Built for Every Local Business</h2>
              <p className="text-slate-400 max-w-2xl mx-auto">Whether you serve one neighbourhood or manage dozens of local storefronts, Hyperlocal SEO Optimiser adapts to your category and target service radius.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {INDUSTRIES.map(ind => (
                <div key={ind.name} className="glass rounded-2xl p-5">
                  <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center mb-3">
                    <ind.icon className="w-5 h-5 text-indigo-400" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-base mb-1">{ind.name}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{ind.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-20 px-4 bg-slate-900/50">
          <div className="max-w-5xl mx-auto text-center">
            <h2 className="text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-slate-400 mb-14">From sign-up to neighbourhood dominance in four steps.</p>
            <div className="grid md:grid-cols-4 gap-8">
              {[
                { n: '01', t: 'Add Your Business', d: 'Enter details, service areas, keywords, and Google Business Profile data.' },
                { n: '02', t: 'Run Your Audit', d: 'Live HTML crawl + profile scoring produces your weighted SEO score.' },
                { n: '03', t: 'See Your Rank Grid', d: 'Colour-coded geo-grid shows exactly where you rank vs competitors.' },
                { n: '04', t: 'Execute the Plan', d: 'AI action planner prioritises fixes — watch your score climb.' },
              ].map(s => (
                <div key={s.n} className="text-center">
                  <div className="w-12 h-12 gradient-brand rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-white font-bold text-sm">{s.n}</span>
                  </div>
                  <h3 className="font-semibold mb-2">{s.t}</h3>
                  <p className="text-sm text-slate-400">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-20 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-4xl font-bold mb-4">Simple, Transparent Pricing</h2>
              <p className="text-slate-400">All plans include a 14-day free trial. No credit card required.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {PRICING.map(plan => (
                <div key={plan.name} className={`rounded-2xl p-6 ${plan.featured ? 'gradient-brand' : 'glass'} relative`}>
                  {plan.featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-200 text-indigo-900 text-xs font-bold px-4 py-1 rounded-full">Most Popular</div>}
                  <h3 className="font-bold text-xl mb-1">{plan.name}</h3>
                  <div className="mb-4"><span className="text-3xl font-bold">{plan.price}</span><span className="text-sm opacity-70">{plan.period}</span></div>
                  <ul className="space-y-2 mb-6">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm"><CheckCircle className="w-4 h-4 flex-shrink-0 opacity-80" aria-hidden="true" />{f}</li>
                    ))}
                  </ul>
                  <Link href="/auth/signup" className={`block text-center py-3 rounded-xl font-semibold transition-opacity hover:opacity-90 ${plan.featured ? 'bg-white text-indigo-700' : 'gradient-brand text-white'}`}>
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sample Testimonials */}
        <section className="py-20 px-4 bg-slate-900/30">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-3">Why Local Teams Use Geo-Grid SEO</h2>
              <p className="text-slate-400 text-sm">Illustrative sample customer stories showing how local businesses apply neighbourhood search intelligence.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {SAMPLE_TESTIMONIALS.map(t => (
                <div key={t.author} className="glass rounded-2xl p-6 flex flex-col justify-between">
                  <p className="text-slate-300 text-sm leading-relaxed mb-5">&ldquo;{t.quote}&rdquo;</p>
                  <div>
                    <p className="font-semibold text-sm text-white">{t.author}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section id="faqs" className="py-20 px-4 bg-slate-900/50">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-4xl font-bold mb-10 text-center">Frequently Asked Questions</h2>
            <div className="space-y-3">{LANDING_FAQS.map(faq => <FAQItem key={faq.q} {...faq} />)}</div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 px-4">
          <div className="max-w-2xl mx-auto text-center glass rounded-3xl p-12">
            <h2 className="text-4xl font-bold mb-4">Own Your Neighbourhood. Dominate Local Search.</h2>
            <p className="text-slate-400 mb-8">Start your free analysis in under 2 minutes.</p>
            <Link href="/auth/signup" className="gradient-brand text-white font-semibold px-10 py-4 rounded-xl hover:opacity-90 transition-opacity inline-flex items-center gap-2 text-lg">
              Start Free Analysis <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-10 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg gradient-brand flex items-center justify-center"><MapPin className="w-3.5 h-3.5 text-white" aria-hidden="true" /></div>
            <span className="font-bold">HyperlocalSEO Optimiser</span>
          </div>
          <p className="text-slate-500 text-sm">© 2026 Hyperlocal SEO Optimiser. Own Your Neighbourhood.</p>
          <div className="flex flex-wrap gap-4 text-sm text-slate-500">
            <a href="#features" className="hover:text-slate-300">Features</a>
            <a href="#pricing" className="hover:text-slate-300">Pricing</a>
            <Link href="/auth/login" className="hover:text-slate-300">Dashboard</Link>
            <Link href="/auth/signup" className="hover:text-slate-300">Sign Up</Link>
            <a href="/sitemap.xml" className="hover:text-slate-300">Sitemap</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
