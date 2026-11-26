'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { reportApi } from '@/services/api'
import { FileText, Download, Plus, Calendar, RefreshCw } from 'lucide-react'

export default function ReportsPage() {
  const { activeBusiness } = useBusiness()
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [title, setTitle] = useState('')

  useEffect(() => {
    if (!activeBusiness) return
    loadReports()
  }, [activeBusiness])

  const loadReports = async () => {
    if (!activeBusiness) return
    setLoading(true)
    try {
      const data = await reportApi.list(activeBusiness.id)
      setReports(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return
    setGenerating(true)
    try {
      await reportApi.create(activeBusiness.id, {
        title: title.trim() || `${activeBusiness.name} — Hyperlocal SEO Report`,
        report_type: 'comprehensive_seo',
      })
      setTitle('')
      loadReports()
    } catch (err: any) {
      alert(err.message || 'Failed to create report.')
    } finally {
      setGenerating(false)
    }
  }

  const handleDownloadPdf = async (report: any) => {
    if (!activeBusiness) return
    setDownloadingId(report.id)
    try {
      const token = localStorage.getItem('hso_token')
      const url = reportApi.pdfUrl(activeBusiness.id, report.id)
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`)
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = objectUrl
      a.download = `hyperlocal_seo_report_${activeBusiness.id}_${report.id}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
    } catch (err: any) {
      alert(err.message || 'Failed to download PDF.')
    } finally {
      setDownloadingId(null)
    }
  }

  if (!activeBusiness) {
    return <div className="p-8 text-center text-slate-400">Please select a business.</div>
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400">
              <FileText className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Executive SEO PDF Reports
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Download comprehensive multi-page PDF reports containing technical audits, geo-grid rankings, and action plans.
          </p>
        </div>
      </div>

      <form onSubmit={handleGenerateReport} className="glass rounded-2xl p-5 border border-slate-800 flex flex-col sm:flex-row gap-3 items-center">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Report Title (optional, e.g. Q1 Greater Noida Ranking Audit)"
          className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={generating}
          className="w-full sm:w-auto gradient-brand text-white text-sm font-semibold px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 whitespace-nowrap shadow-lg shadow-indigo-500/20"
        >
          {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Compile New PDF Report
        </button>
      </form>

      <div className="glass rounded-2xl p-6 border border-slate-800 space-y-4">
        <h3 className="text-sm font-semibold text-white">Generated Reports Archive ({reports.length})</h3>

        {loading ? (
          <div className="text-center py-8 text-slate-400 text-sm">Loading reports…</div>
        ) : reports.length > 0 ? (
          <div className="divide-y divide-slate-800/80">
            {reports.map((r) => {
              const snap = r.summary_snapshot || {}
              return (
                <div key={r.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">{r.title}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(r.created_at).toLocaleDateString()} at {new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span>Overall Score: <strong className="text-indigo-400">{r.overall_score}/100</strong></span>
                      {snap.geo_grid_visibility && (
                        <span>Visibility: <strong className="text-emerald-400">{snap.geo_grid_visibility}%</strong></span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDownloadPdf(r)}
                    disabled={downloadingId === r.id}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors w-fit disabled:opacity-50"
                  >
                    {downloadingId === r.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    {downloadingId === r.id ? 'Downloading…' : 'Download PDF Report'}
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-10 text-slate-500 text-sm">
            No reports created yet. Click above to generate your first client-ready PDF report.
          </div>
        )}
      </div>
    </div>
  )
}
