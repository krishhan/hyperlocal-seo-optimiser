'use client'
import { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { demoApi, auditApi, recommendationApi } from '@/services/api'
import { BarChart3, MapPin, KeySquare, Users, TrendingUp, AlertCircle, CheckCircle, Star, Zap } from 'lucide-react'
import Link from 'next/link'
import {
  RadialBarChart, RadialBar, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'

function ScoreCard({ label, value, max = 100, color = 'text-indigo-400', icon: Icon }: any) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-slate-500 font-medium">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>
            {typeof value === 'number' ? Math.round(value) : value}
            {max === 100 && typeof value === 'number' && <span className="text-sm font-normal text-slate-500">/100</span>}
          </p>
        </div>
        {Icon && <div className="p-2 bg-slate-800 rounded-xl"><Icon className={`w-5 h-5 ${color}`} /></div>}
      </div>
      {max === 100 && typeof value === 'number' && (
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full gradient-brand rounded-full transition-all duration-700" style={{ width: `${Math.min(100, value)}%` }} />
        </div>
      )}
    </div>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    Critical: 'bg-red-500/15 text-red-300 border-red-500/30',
    High: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Low: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  }
  return <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${map[priority] || map.Medium}`}>{priority}</span>
}

export default function DashboardOverview() {
  const { activeBusiness, refresh } = useBusiness()
  const [data, setData] = useState<any>(null)
  const [audit, setAudit] = useState<any>(null)
  const [recs, setRecs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!activeBusiness) return
    setLoading(true)
    Promise.all([
      demoApi.dashboard(activeBusiness.id).catch(() => null),
      auditApi.latest(activeBusiness.id).catch(() => null),
      recommendationApi.list(activeBusiness.id).catch(() => []),
    ]).then(([d, a, r]) => {
      setData(d)
      setAudit(a)
      setRecs(Array.isArray(r) ? r.slice(0, 5) : [])
      setLoading(false)
    })
  }, [activeBusiness])

  if (!activeBusiness) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center glass rounded-2xl p-10 max-w-md">
          <MapPin className="w-10 h-10 text-indigo-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">No business selected</h2>
          <p className="text-slate-400 text-sm mb-4">Add your first business to get started.</p>
          <Link href="/dashboard/settings" className="gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Add Business</Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading dashboard…</p>
        </div>
      </div>
    )
  }

  const scores = data?.scores || {}
  const geo = data?.geo_grid
  const trend = data?.ranking_trend || []
  const auditData = audit || {}

  const radarData = [
    { name: 'Technical', value: auditData.technical_score || 0 },
    { name: 'Keywords', value: auditData.local_keyword_score || 0 },
    { name: 'GBP', value: auditData.gbp_score || 0 },
    { name: 'Content', value: auditData.content_score || 0 },
    { name: 'Reviews', value: auditData.reviews_score || 0 },
    { name: 'Citations', value: auditData.citation_score || 0 },
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">{activeBusiness.name}</h1>
          <p className="text-slate-400 text-sm mt-1">{activeBusiness.category} · {activeBusiness.city}</p>
          {activeBusiness.is_demo_data && (
            <span className="text-xs bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full mt-2 inline-block">
              📊 Demo Data — simulated scores for demonstration
            </span>
          )}
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard/analysis" className="glass glass-hover px-4 py-2 rounded-xl text-sm font-medium text-slate-200">Run Audit</Link>
          <Link href="/dashboard/geogrid" className="gradient-brand text-white px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90">Scan Grid</Link>
        </div>
      </div>

      {/* Score Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <ScoreCard label="Overall SEO Score" value={scores.overall_seo_score || 0} icon={BarChart3} color="text-indigo-400" />
        <ScoreCard label="Website SEO Score" value={scores.website_seo_score || 0} icon={TrendingUp} color="text-blue-400" />
        <ScoreCard label="GBP Health Score" value={scores.gbp_health_score || 0} icon={Star} color="text-amber-400" />
        <ScoreCard label="Avg Rating" value={`${scores.average_rating || 0}★`} max={0} icon={Star} color="text-emerald-400" />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Keywords Tracked', value: data?.keywords_tracked || 0, color: 'text-purple-400', href: '/dashboard/keywords' },
          { label: 'Competitors', value: data?.competitors_tracked || 0, color: 'text-cyan-400', href: '/dashboard/competitors' },
          { label: 'Pending Tasks', value: data?.pending_tasks || 0, color: 'text-orange-400', href: '/dashboard/planner' },
          { label: 'Reports Generated', value: data?.report_count || 0, color: 'text-pink-400', href: '/dashboard/reports' },
        ].map(s => (
          <Link key={s.label} href={s.href} className="glass rounded-xl p-4 glass-hover">
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Audit Breakdown */}
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-4 text-sm text-slate-300 uppercase tracking-wide">Audit Score Breakdown</h3>
          <div className="space-y-3">
            {radarData.map(item => (
              <div key={item.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">{item.name}</span>
                  <span className="text-slate-200 font-medium">{Math.round(item.value)}/100</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.value >= 70 ? 'bg-emerald-500' : item.value >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <Link href="/dashboard/analysis" className="mt-4 block text-xs text-indigo-400 hover:text-indigo-300 text-center">View Full Audit →</Link>
        </div>

        {/* Geo-Grid Summary */}
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-4 text-sm text-slate-300 uppercase tracking-wide">Geo-Grid Visibility</h3>
          {geo ? (
            <>
              <div className="text-center mb-4">
                <p className="text-xs text-slate-500 mb-1">"{geo.keyword}"</p>
                <p className="text-4xl font-bold text-indigo-400">{geo.visibility_percentage}%</p>
                <p className="text-xs text-slate-500 mt-1">Local Visibility Score</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-emerald-500/10 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Top 3</p>
                  <p className="text-xl font-bold text-emerald-400">{geo.top3_count}</p>
                </div>
                <div className="bg-amber-500/10 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Top 10</p>
                  <p className="text-xl font-bold text-amber-400">{geo.top10_count}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-500 space-y-1">
                <p>🏆 Best: {geo.best_location} (#{geo.best_rank})</p>
                <p>⚠️ Worst: {geo.worst_location} (#{geo.worst_rank})</p>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <MapPin className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No geo-grid scans yet</p>
              <Link href="/dashboard/geogrid" className="mt-3 inline-block text-xs text-indigo-400 hover:text-indigo-300">Run First Scan →</Link>
            </div>
          )}
        </div>

        {/* AI Action Plan */}
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-4 text-sm text-slate-300 uppercase tracking-wide">AI Action Plan</h3>
          <div className="space-y-3">
            {recs.length > 0 ? recs.map(rec => (
              <div key={rec.id} className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  {rec.is_completed
                    ? <CheckCircle className="w-4 h-4 text-emerald-400" />
                    : <AlertCircle className="w-4 h-4 text-orange-400" />
                  }
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-300 leading-tight truncate">{rec.issue}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <PriorityBadge priority={rec.priority} />
                    <span className="text-xs text-emerald-400">+{rec.estimated_score_gain}pts</span>
                  </div>
                </div>
              </div>
            )) : (
              <div className="text-center py-6">
                <Zap className="w-7 h-7 text-slate-600 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">No recommendations yet</p>
                <Link href="/dashboard/analysis" className="mt-2 inline-block text-xs text-indigo-400">Run Audit First →</Link>
              </div>
            )}
          </div>
          {recs.length > 0 && (
            <Link href="/dashboard/planner" className="mt-4 block text-xs text-indigo-400 hover:text-indigo-300 text-center">
              View Full Action Plan ({data?.recommendations?.pending || 0} pending) →
            </Link>
          )}
        </div>
      </div>

      {/* Ranking Trend */}
      {trend.length > 1 && (
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-4 text-sm text-slate-300 uppercase tracking-wide">Ranking Trend (Simulated Demo)</h3>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={v => v.slice(5, 10)} />
              <YAxis reversed tick={{ fill: '#64748b', fontSize: 10 }} domain={[1, 25]} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                formatter={(v: any) => [`#${v}`, 'Avg Rank']}
              />
              <Line type="monotone" dataKey="avg_rank" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1', r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-xs text-slate-600 mt-2 text-center">Lower rank = better position. Data is simulated for demo purposes.</p>
        </div>
      )}
    </div>
  )
}
