'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { keywordApi } from '@/services/api'
import { 
  KeySquare, Sparkles, Filter, Layers, TrendingUp, 
  Search, CheckCircle2, ChevronRight, BarChart3, Info
} from 'lucide-react'

export default function KeywordIntelligencePage() {
  const { activeBusiness } = useBusiness()
  const [keywords, setKeywords] = useState<any[]>([])
  const [clusters, setClusters] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  // Filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLocality, setSelectedLocality] = useState('all')
  const [selectedIntent, setSelectedIntent] = useState('all')
  const [minOpportunity, setMinOpportunity] = useState(0)

  // Generator modal states
  const [showGenModal, setShowGenModal] = useState(false)
  const [genCategory, setGenCategory] = useState('')
  const [genCity, setGenCity] = useState('')
  const [genNeighbourhoods, setGenNeighbourhoods] = useState('')
  const [genSeeds, setGenSeeds] = useState('')

  useEffect(() => {
    if (!activeBusiness) return
    setGenCategory(activeBusiness.category || '')
    setGenCity(activeBusiness.city || '')
    setGenNeighbourhoods((activeBusiness.target_service_areas || []).join(', '))
    setGenSeeds((activeBusiness.primary_keywords || []).join(', '))
    loadKeywords()
  }, [activeBusiness])

  const loadKeywords = async () => {
    if (!activeBusiness) return
    setLoading(true)
    try {
      const [kws, cls] = await Promise.all([
        keywordApi.list(activeBusiness.id, { limit: 100 }),
        keywordApi.clusters(activeBusiness.id),
      ])
      setKeywords(kws)
      setClusters(cls)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return
    setGenerating(true)
    try {
      await keywordApi.generate(activeBusiness.id, {
        category: genCategory.trim(),
        city: genCity.trim(),
        neighbourhoods: genNeighbourhoods.split(',').map(s => s.trim()).filter(Boolean),
        seed_keywords: genSeeds.split(',').map(s => s.trim()).filter(Boolean),
        use_ai: true,
      })
      setShowGenModal(false)
      loadKeywords()
    } catch (err: any) {
      alert(err.message || 'Generation failed.')
    } finally {
      setGenerating(false)
    }
  }

  if (!activeBusiness) {
    return <div className="p-8 text-center text-slate-400">Please select a business.</div>
  }

  // Filter logic
  const localities = Array.from(new Set(keywords.map(k => k.target_locality))).filter(Boolean)
  const filteredKeywords = keywords.filter(k => {
    const matchSearch = !searchQuery || k.keyword.toLowerCase().includes(searchQuery.toLowerCase())
    const matchLoc = selectedLocality === 'all' || k.target_locality === selectedLocality
    const matchIntent = selectedIntent === 'all' || k.search_intent === selectedIntent
    const matchOpp = k.opportunity_score >= minOpportunity
    return matchSearch && matchLoc && matchIntent && matchOpp
  })

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <KeySquare className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Hyperlocal Keyword Intelligence
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Discover neighbourhood-specific search opportunities that competitors ignore.
          </p>
        </div>

        <button
          onClick={() => setShowGenModal(true)}
          className="gradient-brand text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:opacity-90 shadow-lg shadow-indigo-500/20"
        >
          <Sparkles className="w-4 h-4" />
          Generate New Opportunities
        </button>
      </div>

      {/* Cluster Overview Cards */}
      {clusters.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Top Hyperlocal Keyword Clusters
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {clusters.slice(0, 4).map(c => (
              <div key={c.id} className="glass rounded-xl p-3.5 border border-slate-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-bold text-indigo-300 truncate max-w-[150px]">{c.name}</span>
                  <span className="text-xs font-mono text-emerald-400 font-bold">{c.avg_opportunity_score} Opp</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{c.keyword_count} keywords clustered</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="glass rounded-2xl p-4 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center text-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keyword copy…"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <select
          value={selectedLocality}
          onChange={(e) => setSelectedLocality(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
        >
          <option value="all">All Localities</option>
          {localities.map(l => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>

        <select
          value={selectedIntent}
          onChange={(e) => setSelectedIntent(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
        >
          <option value="all">All Search Intents</option>
          <option value="Transactional">Transactional</option>
          <option value="Commercial">Commercial</option>
          <option value="Local Navigation">Local Navigation</option>
          <option value="Informational">Informational</option>
        </select>

        <div className="flex items-center gap-2">
          <span className="text-slate-400 whitespace-nowrap">Min Opp: {minOpportunity}</span>
          <input
            type="range"
            min="0"
            max="95"
            step="5"
            value={minOpportunity}
            onChange={(e) => setMinOpportunity(parseInt(e.target.value))}
            className="w-full accent-indigo-500"
          />
        </div>
      </div>

      {/* Keywords Data Table */}
      <div className="glass rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>Showing {filteredKeywords.length} of {keywords.length} keywords</span>
          <span className="text-[11px] text-amber-400/80">
            * Search volumes and KD are algorithmic estimates for demonstration.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-3">Keyword Query</th>
                <th className="py-2.5 px-3">Locality</th>
                <th className="py-2.5 px-3">Intent</th>
                <th className="py-2.5 px-3">Est. Vol</th>
                <th className="py-2.5 px-3">KD / Comp</th>
                <th className="py-2.5 px-3">Opportunity Score</th>
                <th className="py-2.5 px-3">Strategic Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredKeywords.map((k) => {
                const oppColor =
                  k.opportunity_score >= 85
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : k.opportunity_score >= 70
                    ? 'text-amber-400 bg-amber-500/10'
                    : 'text-slate-300 bg-slate-800'

                return (
                  <tr key={k.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-semibold text-white">
                      {k.keyword}
                    </td>
                    <td className="py-3 px-3 text-indigo-300">
                      {k.target_locality}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium text-[11px]">
                        {k.search_intent}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {k.estimated_volume}/mo
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[11px] font-semibold ${
                        k.competition_level === 'Low' ? 'text-emerald-400' : k.competition_level === 'Medium' ? 'text-amber-400' : 'text-red-400'
                      }`}>
                        {k.competition_level} (KD {k.keyword_difficulty})
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-1 rounded-xl font-bold font-mono text-sm ${oppColor}`}>
                        {k.opportunity_score}/100
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400 max-w-xs text-[11px] leading-relaxed">
                      {k.rationale}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generator Modal */}
      {showGenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass rounded-3xl p-6 max-w-lg w-full border border-slate-700 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Generate Hyperlocal Keywords
            </h3>
            <p className="text-xs text-slate-400">
              Combines seed keywords with local neighbourhoods and search modifiers, evaluated through our opportunity formula.
            </p>

            <form onSubmit={handleGenerate} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Business Category</label>
                <input
                  type="text"
                  value={genCategory}
                  onChange={(e) => setGenCategory(e.target.value)}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target City</label>
                <input
                  type="text"
                  value={genCity}
                  onChange={(e) => setGenCity(e.target.value)}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Specific Neighbourhoods / Sectors (comma-separated)
                </label>
                <input
                  type="text"
                  value={genNeighbourhoods}
                  onChange={(e) => setGenNeighbourhoods(e.target.value)}
                  placeholder="Alpha 1, Pari Chowk, Knowledge Park, Beta 1"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Seed Services / Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={genSeeds}
                  onChange={(e) => setGenSeeds(e.target.value)}
                  placeholder="dentist, dental implants, root canal"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowGenModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="gradient-brand text-white font-semibold px-5 py-2 rounded-xl hover:opacity-90 disabled:opacity-50"
                >
                  {generating ? 'Synthesizing…' : 'Generate Keywords'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
