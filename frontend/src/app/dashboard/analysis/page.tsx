'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { auditApi } from '@/services/api'
import { 
  Building2, Globe, CheckCircle2, AlertTriangle, XCircle, 
  HelpCircle, RefreshCw, Play, ShieldCheck, FileSearch, ArrowUpRight
} from 'lucide-react'

export default function BusinessAnalysisPage() {
  const { activeBusiness, refresh } = useBusiness()
  const [audit, setAudit] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [running, setRunning] = useState(false)
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  // One-click edit fields for running fresh audit
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [serviceAreas, setServiceAreas] = useState('')
  const [primaryKeywords, setPrimaryKeywords] = useState('')

  useEffect(() => {
    if (!activeBusiness) return
    setUrl(activeBusiness.website_url || '')
    setName(activeBusiness.name || '')
    setCategory(activeBusiness.category || '')
    setCity(activeBusiness.city || '')
    setAddress(activeBusiness.address || '')
    setPhone(activeBusiness.phone || '')
    setServiceAreas((activeBusiness.target_service_areas || []).join(', '))
    setPrimaryKeywords((activeBusiness.primary_keywords || []).join(', '))
    loadAudit()
  }, [activeBusiness])

  const loadAudit = async () => {
    if (!activeBusiness) return
    setLoading(true)
    try {
      const data = await auditApi.latest(activeBusiness.id)
      setAudit(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return
    setRunning(true)
    try {
      const result = await auditApi.run(activeBusiness.id, {
        website_url: url.trim(),
        name: name.trim(),
        category: category.trim(),
        city: city.trim() || undefined,
        address: address.trim(),
        phone: phone.trim(),
        target_service_areas: serviceAreas.split(',').map((s) => s.trim()).filter(Boolean),
        primary_keywords: primaryKeywords.split(',').map((s) => s.trim()).filter(Boolean),
      })
      setAudit(result)
      await refresh()
    } catch (err: any) {
      alert(err.message || 'Audit crawl failed.')
    } finally {
      setRunning(false)
    }
  }

  if (!activeBusiness) {
    return <div className="p-8 text-center text-slate-400">Please select a business.</div>
  }

  const findings = audit?.findings || []
  const filteredFindings = findings.filter((f: any) => {
    const matchCat = filterCategory === 'all' || f.category.toLowerCase().includes(filterCategory.toLowerCase())
    const matchStatus = filterStatus === 'all' || f.status === filterStatus
    return matchCat && matchStatus
  })

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Building2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Business SEO Audit & Technical Engine
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Real HTML crawl, schema extraction, NAP verification, and weighted 7-factor hyperlocal scoring.
          </p>
        </div>

        <div className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
          Crawl Status:{' '}
          <span className="font-semibold text-indigo-400 uppercase">
            {audit?.fetch_status || 'Ready'}
          </span>
        </div>
      </div>

      {/* Crawl Runner Form */}
      <form onSubmit={handleRunAudit} className="glass rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Website URL to Crawl
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://yourclinic.com or leave blank for heuristics"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Business Name (NAP validation)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. New Delhi, Greater Noida"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Target Neighbourhoods (comma separated)
            </label>
            <input
              type="text"
              value={serviceAreas}
              onChange={(e) => setServiceAreas(e.target.value)}
              placeholder="e.g. Connaught Place, Khan Market"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Primary Keywords (comma separated)
            </label>
            <input
              type="text"
              value={primaryKeywords}
              onChange={(e) => setPrimaryKeywords(e.target.value)}
              placeholder="e.g. specialty coffee, cafe near me"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Full Physical Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop #, Sector/Area, City, Postal Code"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={running}
              className="w-full gradient-brand text-white font-semibold py-2 px-4 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-sm shadow-lg shadow-indigo-500/20"
            >
              {running ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Crawling HTML…
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  Execute SEO Audit
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Audit Scorecards */}
      {audit && (
        <>
          {/* Live Crawl Telemetry & Extracted HTML Card */}
          <div
            className={`glass rounded-2xl p-4 border text-xs space-y-3 ${
              audit.fetch_status === 'live_html'
                ? 'border-emerald-500/30 bg-emerald-950/10'
                : 'border-amber-500/30 bg-amber-950/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {audit.fetch_status === 'live_html' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
                <span className="font-semibold text-white">
                  {audit.fetch_status === 'live_html'
                    ? `Live HTML Crawled: ${audit.raw_metrics?.final_url || audit.audited_url} (HTTP ${audit.raw_metrics?.status_code || 200})`
                    : audit.fetch_status === 'manual_input'
                    ? 'Manual Profile Audit (No URL submitted)'
                    : `Live URL Fetch Unavailable (${audit.raw_metrics?.error || `HTTP ${audit.raw_metrics?.status_code || 'Blocked'}`}) — Using Baseline Profile Audit`}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Audited {new Date(audit.created_at).toLocaleString()}
              </span>
            </div>

            {audit.fetch_status === 'live_html' && audit.raw_metrics && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
                <div className="bg-slate-900/70 rounded-xl p-3">
                  <p className="text-[11px] text-slate-400 mb-0.5">Extracted &lt;title&gt; ({audit.raw_metrics.title_length || 0} chars)</p>
                  <p className="text-slate-200 font-medium truncate">{audit.raw_metrics.title || 'Missing'}</p>
                </div>
                <div className="bg-slate-900/70 rounded-xl p-3">
                  <p className="text-[11px] text-slate-400 mb-0.5">Meta Description ({audit.raw_metrics.meta_description_length || 0} chars)</p>
                  <p className="text-slate-200 truncate">{audit.raw_metrics.meta_description || 'Missing'}</p>
                </div>
                <div className="bg-slate-900/70 rounded-xl p-3">
                  <p className="text-[11px] text-slate-400 mb-0.5">Primary H1 · Words · Links · Schema</p>
                  <p className="text-slate-200 truncate">
                    {audit.raw_metrics.h1_texts?.[0] || 'No H1'} · {audit.raw_metrics.word_count || 0}w · {audit.raw_metrics.internal_links || 0} links · Schema: {audit.raw_metrics.has_schema ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass rounded-2xl p-4 border border-slate-800">
              <span className="text-xs text-slate-400">Overall Weighted Score</span>
              <p className="text-3xl font-extrabold text-indigo-400 mt-1">
                {audit.overall_score}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1.5">Combines 7 weighted signals</p>
            </div>

            <div className="glass rounded-2xl p-4 border border-slate-800">
              <span className="text-xs text-slate-400">Technical SEO</span>
              <p className="text-3xl font-extrabold text-blue-400 mt-1">
                {audit.technical_score}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1.5">HTTPS, Schema, Viewport, Alt</p>
            </div>

            <div className="glass rounded-2xl p-4 border border-slate-800">
              <span className="text-xs text-slate-400">Local Keyword Match</span>
              <p className="text-3xl font-extrabold text-purple-400 mt-1">
                {audit.local_keyword_score}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1.5">Title, H1, Meta & Body locality</p>
            </div>

            <div className="glass rounded-2xl p-4 border border-slate-800">
              <span className="text-xs text-slate-400">Citation & NAP Integrity</span>
              <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                {audit.citation_score}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1.5">Name, Address, Phone matches</p>
            </div>
          </div>

          {/* Detailed Audit Findings Table */}
          <div className="glass rounded-2xl p-6 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <FileSearch className="w-4 h-4 text-indigo-400" />
                  Audit Inspection Findings ({findings.length} checks executed)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Items marked "manual_verification" require browser rendering or external multi-directory APIs.
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-300"
                >
                  <option value="all">All Categories</option>
                  <option value="technical">Technical SEO</option>
                  <option value="keyword">Local Keywords</option>
                  <option value="content">Content</option>
                  <option value="google">Google Business</option>
                  <option value="citation">Citation / NAP</option>
                  <option value="reviews">Reviews</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-300"
                >
                  <option value="all">All Statuses</option>
                  <option value="fail">Failures</option>
                  <option value="warning">Warnings</option>
                  <option value="pass">Passed</option>
                  <option value="manual_verification">Manual Verification</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Check & Category</th>
                    <th className="py-2.5 px-3">Observed Value</th>
                    <th className="py-2.5 px-3">Recommendation</th>
                    <th className="py-2.5 px-3">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredFindings.map((f: any) => {
                    const statusConfig = {
                      pass: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                      warning: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
                      fail: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
                      manual_verification: { icon: HelpCircle, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                    }[f.status as 'pass' | 'warning' | 'fail' | 'manual_verification'] || { icon: HelpCircle, color: 'text-slate-400', bg: 'bg-slate-800' }

                    const Icon = statusConfig.icon

                    return (
                      <tr key={f.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-medium ${statusConfig.bg} ${statusConfig.color}`}>
                            <Icon className="w-3.5 h-3.5" />
                            <span className="capitalize">{f.status.replace('_', ' ')}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-200">{f.check_name}</p>
                          <p className="text-[11px] text-slate-500">{f.category}</p>
                          <p className="text-slate-400 mt-1 max-w-sm">{f.details}</p>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-300 max-w-xs truncate">
                          {f.current_value || 'None'}
                        </td>
                        <td className="py-3 px-3 text-slate-300 max-w-xs">
                          {f.recommended_value}
                        </td>
                        <td className="py-3 px-3 text-slate-400 font-mono text-[10px]">
                          {f.verification_type}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
