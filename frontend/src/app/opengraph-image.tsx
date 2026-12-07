import { ImageResponse } from 'next/og'

export const alt = 'Hyperlocal SEO Optimiser — Own Your Neighbourhood. Dominate Local Search.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #020617 0%, #1e1b4b 55%, #0f172a 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              fontWeight: 700,
              color: '#ffffff',
            }}
          >
            H
          </div>
          <span style={{ fontSize: '28px', fontWeight: 700, color: '#e2e8f0' }}>
            Hyperlocal SEO Optimiser
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div style={{ fontSize: '58px', fontWeight: 800, lineHeight: 1.15, color: '#ffffff' }}>
            Get Found Where Your Customers Search.
          </div>
          <div style={{ fontSize: '26px', color: '#94a3b8', lineHeight: 1.4 }}>
            Geo-Grid Local Rank Tracking • AI SEO Action Planner • Neighbourhood Keyword Intelligence
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '22px', color: '#818cf8', fontWeight: 600 }}>
            www.hyperlocaloptimiser.website
          </span>
          <span
            style={{
              fontSize: '20px',
              padding: '10px 22px',
              borderRadius: '999px',
              background: 'rgba(99, 102, 241, 0.2)',
              border: '1px solid rgba(129, 140, 248, 0.4)',
              color: '#c7d2fe',
            }}
          >
            Own Your Neighbourhood
          </span>
        </div>
      </div>
    ),
    { ...size }
  )
}
