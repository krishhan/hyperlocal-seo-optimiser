'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { competitorApi } from '@/services/api'
import { 
  Users, Plus, Trash2, ArrowUpRight, ShieldCheck, 
  Sparkles, ExternalLink, RefreshCw, BarChart2, Star
} from 'lucide-react'

export default function CompetitorAnalysisPage() {
  const { activeBusiness } = useBusiness()
  const [competitors, setCompetitors] = useState<any[]>([])
  const [comparison, setComparison] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)

  // New competitor form
  const [name, setName] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [category, setCategory] = useState('')
  const [locality, setLocality] = useState('')
  const [reviews, setReviews] = useState(40)
  const [rating, setRating] = useState(4.5)

  useEffect(() => {
    if (!activeBusiness) return
    loadData()
  }, [activeBusiness])

  const loadData = async () => {
    if (!activeBusiness) return
    setLoading(true)
    try {
      const [comps, compReport] = await Promise.all([
        competitorApi.list(activeBusiness.id),
        competitorApi.comparison(activeBusiness.id),
      ])
      setCompetitors(comps)
      setComparison(compReport)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleAddCompetitor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness || !name.trim()) return
    try {
      await competitorApi.add(activeBusiness.id, {
        name: name.trim(),
        website_url: websiteUrl.trim(),
        category: category.trim() || activeBusiness.category,
        locality: locality.trim() || activeBusiness.city,
        review_count: Number(reviews),
        average_rating: Number(rating),
      })
      setShowAddModal(false)
      setName('')
      setWebsiteUrl('')
      loadData()
    } catch (err: any) {
      alert(err.message || 'Failed to add competitor.')
    }
  }

  const handleDelete = async (compId: number) => {
    if (!confirm('Remove this competitor?')) return
    try {
      await competitorApi.delete(activeBusiness.id, compId)
      loadData()
    } catch (err: any) {
      alert(err.message || 'Failed to delete.')
    }
  }

  if (!activeBusiness) {
    return <div className="p-8 text-center text-slate-400">Please select a business.</div>
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Local Competitor Intelligence & Benchmarking
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Track surrounding businesses, analyze keyword overlaps, and read AI gap reports.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="gradient-brand text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:opacity-90 shadow-lg shadow-indigo-500/20"
        >
          <Plus className="w-4 h-4" />
          Add Competitor
        </button>
      </div>

      {/* Head-to-Head Comparison Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-5 border border-indigo-500/30 bg-indigo-950/20">
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Your Business</span>
          <h3 className="text-lg font-bold text-white mt-1">{activeBusiness.name}</h3>
          <div className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Overall SEO Score</span>
              <strong className="text-indigo-400">{activeBusiness.overall_seo_score}/100</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Customer Reviews</span>
              <strong>{activeBusiness.review_count} ({activeBusiness.average_rating}★)</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Primary Locality</span>
              <span>{activeBusiness.city}</span>
            </div>
          </div>
        </div>

        {competitors.slice(0, 2).map((comp) => (
          <div key={comp.id} className="glass rounded-2xl p-5 border border-slate-800 relative group">
            <button
              onClick={() => handleDelete(comp.id)}
              className="absolute top-4 right-4 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Competitor</span>
            <h3 className="text-lg font-bold text-white mt-1 truncate pr-6">{comp.name}</h3>
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Estimated SEO Score</span>
                <strong className={comp.seo_score > activeBusiness.overall_seo_score ? 'text-amber-400' : 'text-emerald-400'}>
                  {comp.seo_score}/100
                </strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Customer Reviews</span>
                <strong>{comp.review_count} ({comp.average_rating}★)</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Keyword Overlap</span>
                <span className="font-mono text-indigo-300">{comp.keyword_overlap}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* AI Competitor Comparison Report */}
      {comparison && comparison.report && (
        <div className="glass rounded-2xl p-6 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              AI Competitive Gap Analysis Report
            </h3>
            <span className="text-xs font-mono text-slate-500 uppercase">
              Engine: {comparison.source_engine}
            </span>
          </div>

          <div className="prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed whitespace-pre-line">
            {comparison.report}
          </div>
        </div>
      )}

      {/* Competitors List Table */}
      <div className="glass rounded-2xl p-5 border border-slate-800 space-y-4">
        <h3 className="text-sm font-semibold text-white">All Tracked Competitors ({competitors.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-3">Competitor Name</th>
                <th className="py-2.5 px-3">Locality</th>
                <th className="py-2.5 px-3">SEO Benchmark</th>
                <th className="py-2.5 px-3">Reviews</th>
                <th className="py-2.5 px-3">Identified Weakness</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {competitors.map((c) => (
                <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3">
                    <p className="font-semibold text-white">{c.name}</p>
                    {c.website_url && (
                      <a href={c.website_url} target="_blank" rel="noreferrer" className="text-[11px] text-indigo-400 hover:underline inline-flex items-center gap-1">
                        {c.website_url} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-300">{c.locality}</td>
                  <td className="py-3 px-3 font-mono font-bold text-indigo-300">{c.seo_score}/100</td>
                  <td className="py-3 px-3 text-slate-300">{c.review_count} ({c.average_rating}★)</td>
                  <td className="py-3 px-3 text-slate-400 max-w-xs truncate">
                    {c.weaknesses?.[0] || 'Generic online positioning'}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="text-slate-500 hover:text-red-400 transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass rounded-3xl p-6 max-w-md w-full border border-slate-700 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              Add Local Competitor
            </h3>

            <form onSubmit={handleAddCompetitor} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Business Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Clove Dental, Anytime Fitness"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Website URL (optional)</label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://competitor.com"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Locality</label>
                  <input
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Pari Chowk"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Review Count</label>
                  <input
                    type="number"
                    value={reviews}
                    onChange={(e) => setReviews(parseInt(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Average Star Rating ({rating}★)</label>
                <input
                  type="range"
                  min="1.0"
                  max="5.0"
                  step="0.1"
                  value={rating}
                  onChange={(e) => setRating(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="gradient-brand text-white font-semibold px-5 py-2 rounded-xl hover:opacity-90"
                >
                  Add Competitor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
