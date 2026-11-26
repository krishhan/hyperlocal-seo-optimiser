'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { recommendationApi } from '@/services/api'
import { 
  ClipboardList, CheckCircle, Circle, RefreshCw, AlertCircle, 
  ArrowUpRight, Sparkles, Filter, Check, Clock, TrendingUp
} from 'lucide-react'

export default function ActionPlannerPage() {
  const { activeBusiness, refresh } = useBusiness()
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [filterPriority, setFilterPriority] = useState('all')
  const [showCompleted, setShowCompleted] = useState(true)

  useEffect(() => {
    if (!activeBusiness) return
    loadRecommendations()
  }, [activeBusiness, showCompleted])

  const loadRecommendations = async () => {
    if (!activeBusiness) return
    setLoading(true)
    try {
      const data = await recommendationApi.list(activeBusiness.id, showCompleted)
      setRecommendations(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = async (rec: any) => {
    try {
      const updated = await recommendationApi.toggle(activeBusiness.id, rec.id, !rec.is_completed)
      setRecommendations(prev => prev.map(r => r.id === rec.id ? updated : r))
      refresh()
    } catch (err: any) {
      alert(err.message || 'Failed to update task.')
    }
  }

  const handleGenerateFreshPlan = async () => {
    if (!activeBusiness) return
    setGenerating(true)
    try {
      const fresh = await recommendationApi.generate(activeBusiness.id)
      setRecommendations(fresh)
      refresh()
    } catch (err: any) {
      alert(err.message || 'Failed to re-generate action plan.')
    } finally {
      setGenerating(false)
    }
  }

  if (!activeBusiness) {
    return <div className="p-8 text-center text-slate-400">Please select a business.</div>
  }

  const filteredRecs = recommendations.filter(r => {
    const matchPrio = filterPriority === 'all' || r.priority === filterPriority
    return matchPrio
  })

  const completedCount = recommendations.filter(r => r.is_completed).length
  const totalCount = recommendations.length
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  const totalProjectedGain = recommendations
    .filter(r => !r.is_completed)
    .reduce((acc, r) => acc + (r.estimated_score_gain || 0), 0)

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <ClipboardList className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              AI SEO Action Planner & Task Board
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Prioritised tasks directly generated from your audit findings with expected impact and effort.
          </p>
        </div>

        <button
          onClick={handleGenerateFreshPlan}
          disabled={generating}
          className="gradient-brand text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:opacity-90 disabled:opacity-50 shadow-lg shadow-indigo-500/20"
        >
          {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Re-Analyze & Generate Plan
        </button>
      </div>

      {/* Progress & Target Score Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-4 border border-slate-800">
          <p className="text-xs text-slate-400">Action Plan Completion</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-indigo-400">{completionPct}%</span>
            <span className="text-xs text-slate-500">{completedCount} of {totalCount} tasks completed</span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full" style={{ width: `${completionPct}%` }} />
          </div>
        </div>

        <div className="glass rounded-2xl p-4 border border-slate-800">
          <p className="text-xs text-slate-400">Current SEO Health</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-amber-400">{activeBusiness.overall_seo_score}</span>
            <span className="text-xs text-slate-500">/100 baseline score</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Weighted 7-factor hyperlocal calculation</p>
        </div>

        <div className="glass rounded-2xl p-4 border border-slate-800">
          <p className="text-xs text-slate-400">Projected Score Gain</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-emerald-400">+{totalProjectedGain.toFixed(1)}</span>
            <span className="text-xs text-slate-500">points upon finishing pending</span>
          </div>
          <p className="text-[11px] text-emerald-400/90 mt-2">Target SEO Score: {Math.min(100, Math.round(activeBusiness.overall_seo_score + totalProjectedGain))}/100</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 glass rounded-xl p-3 border border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Filter Priority:</span>
          {['all', 'Critical', 'High', 'Medium', 'Low'].map(p => (
            <button
              key={p}
              onClick={() => setFilterPriority(p)}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                filterPriority === p
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {p === 'all' ? 'All' : p}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 cursor-pointer text-slate-300">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded accent-indigo-500"
          />
          <span>Show Completed Tasks</span>
        </label>
      </div>

      {/* Tasks Checklist */}
      <div className="space-y-3">
        {filteredRecs.length > 0 ? (
          filteredRecs.map((rec) => {
            const prioBadge = {
              Critical: 'bg-red-500/15 text-red-300 border-red-500/30',
              High: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
              Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
              Low: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
            }[rec.priority as 'Critical' | 'High' | 'Medium' | 'Low'] || 'bg-slate-800 text-slate-300'

            return (
              <div
                key={rec.id}
                className={`glass rounded-2xl p-5 border transition-all ${
                  rec.is_completed
                    ? 'border-emerald-500/30 bg-emerald-950/10 opacity-75'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => handleToggle(rec)}
                    className="mt-1 flex-shrink-0 text-slate-500 hover:text-indigo-400 transition-colors"
                  >
                    {rec.is_completed ? (
                      <CheckCircle className="w-6 h-6 text-emerald-400" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-600" />
                    )}
                  </button>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${prioBadge}`}>
                          {rec.priority}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">
                          {rec.category}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">
                          Effort: {rec.effort}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                        +{rec.estimated_score_gain} pts
                      </span>
                    </div>

                    <h3 className={`text-base font-bold ${rec.is_completed ? 'line-through text-slate-400' : 'text-white'}`}>
                      {rec.issue}
                    </h3>

                    <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800/80 space-y-1.5 text-xs">
                      <p className="text-slate-300">
                        <strong className="text-indigo-300">Action Plan: </strong>
                        {rec.suggested_solution}
                      </p>
                      <p className="text-slate-400">
                        <strong className="text-slate-400">Why it matters locally: </strong>
                        {rec.why_it_matters}
                      </p>
                      <p className="text-slate-500">
                        <strong>Expected Impact: </strong>
                        {rec.expected_impact}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="glass rounded-2xl p-10 text-center border border-slate-800 text-slate-400">
            No recommendations match your filters.
          </div>
        )}
      </div>
    </div>
  )
}
