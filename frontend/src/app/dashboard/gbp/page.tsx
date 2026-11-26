'use client'
import React, { useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { gbpApi } from '@/services/api'
import { 
  Star, Sparkles, MessageSquare, FileText, CheckCircle2, 
  Copy, RefreshCw, Send, Check
} from 'lucide-react'

export default function GoogleBusinessProfilePage() {
  const { activeBusiness } = useBusiness()
  const [activeTab, setActiveTab] = useState<'generator' | 'checklist'>('generator')
  const [action, setAction] = useState<string>('description')
  const [tone, setTone] = useState<string>('professional')
  const [reviewText, setReviewText] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [rating, setRating] = useState(5)
  const [postTopic, setPostTopic] = useState('')

  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState<any>(null)
  const [copied, setCopied] = useState(false)

  if (!activeBusiness) {
    return <div className="p-8 text-center text-slate-400">Please select a business.</div>
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await gbpApi.generate(activeBusiness.id, {
        action,
        tone,
        review_text: reviewText,
        reviewer_name: reviewerName,
        rating,
        post_topic: postTopic,
      })
      setOutput(res)
    } catch (err: any) {
      alert(err.message || 'Generation failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (!output?.content) return
    navigator.clipboard.writeText(output.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const checklistItems = [
    { key: 'verified_listing', label: 'Listing Claimed & Phone Verified', desc: 'Required to appear in Google 3-Pack.' },
    { key: 'primary_category_set', label: 'Exact Primary Business Category', desc: 'Largest algorithmic weight in local pack.' },
    { key: 'description_optimised', label: '700-char Location-Rich Description', desc: 'Mention primary localities and key services.' },
    { key: 'services_listed', label: 'Granular Local Services Added', desc: 'Enables high-intent Map Pack discoverability.' },
    { key: 'hours_updated', label: 'Operating & Holiday Hours Complete', desc: 'Google penalizes listings with missing hours.' },
    { key: 'photos_uploaded', label: '10+ High-Resolution Geocoded Photos', desc: 'Interior, exterior, team, and storefront.' },
    { key: 'qa_seeded', label: 'Pre-Seeded Local Q&A Section', desc: 'Answers questions about parking, landmarks, timings.' },
    { key: 'weekly_posts', label: 'Weekly Google Updates / Offers Published', desc: 'Maintains freshness and engagement signals.' },
  ]

  const checklist = activeBusiness.gbp_checklist || {}

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Star className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Google Business Profile (GBP) Optimiser
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Generate location-tailored descriptions, weekly posts, review responses, and category roadmaps.
          </p>
        </div>

        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('generator')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'generator' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            AI Asset Generator
          </button>
          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'checklist' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Profile Health Checklist
          </button>
        </div>
      </div>

      {activeTab === 'generator' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Controls */}
          <form onSubmit={handleGenerate} className="glass rounded-2xl p-6 border border-slate-800 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white">Generate Profile Asset</h3>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Select Output Type</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="description">SEO-Optimised Business Description</option>
                <option value="categories">Category Suggestions (Primary + Secondary)</option>
                <option value="services">High-Intent Service Offerings List</option>
                <option value="review_response">Customer Review Response</option>
                <option value="post">Google Business Update Post</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Tone of Voice</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="professional">Professional & Authoritative</option>
                <option value="warm">Warm & Welcoming</option>
                <option value="urgent">Direct & Action-Oriented</option>
              </select>
            </div>

            {action === 'review_response' && (
              <div className="space-y-3 p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Reviewer Name</label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Rating</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(parseInt(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    >
                      <option value={5}>5 Stars (Positive)</option>
                      <option value={4}>4 Stars (Good)</option>
                      <option value={3}>3 Stars (Neutral)</option>
                      <option value={1}>1-2 Stars (Critical)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Customer Review Copy</label>
                  <textarea
                    rows={2}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="e.g. Great treatment at Alpha 1 clinic, very gentle staff!"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>
            )}

            {action === 'post' && (
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Post Topic / Offer</label>
                <input
                  type="text"
                  value={postTopic}
                  onChange={(e) => setPostTopic(e.target.value)}
                  placeholder="e.g. Weekend dental checkup camp near Pari Chowk"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full gradient-brand text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Asset
            </button>
          </form>

          {/* Generated Result */}
          <div className="glass rounded-2xl p-6 border border-slate-800 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  Generated Content Preview
                </h3>
                {output && (
                  <span className="text-xs font-mono text-slate-500 uppercase">
                    Engine: {output.source_engine}
                  </span>
                )}
              </div>

              <div className="mt-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 text-xs leading-relaxed whitespace-pre-line min-h-[220px]">
                {output?.content || (
                  <span className="text-slate-500 italic">
                    Select an asset type and click "Generate Asset" to create customised content.
                  </span>
                )}
              </div>
            </div>

            {output && (
              <button
                onClick={handleCopy}
                className="w-full glass glass-hover text-slate-200 font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied to Clipboard!' : 'Copy to Clipboard'}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Checklist View */
        <div className="glass rounded-2xl p-6 border border-slate-800 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">GBP Ranking Factor Checklist</h3>
              <p className="text-xs text-slate-400 mt-0.5">8 key profile components that dictate Google Local Pack visibility.</p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-amber-400">{activeBusiness.gbp_health_score}</span>
              <span className="text-xs text-slate-500">/100 Health</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {checklistItems.map((item) => {
              const isChecked = checklist[item.key]
              return (
                <div
                  key={item.key}
                  className={`p-4 rounded-xl border transition-all ${
                    isChecked
                      ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-200'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                        isChecked ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">{item.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
