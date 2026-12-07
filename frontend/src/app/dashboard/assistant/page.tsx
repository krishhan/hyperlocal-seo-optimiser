'use client'
import React, { useEffect, useState, useRef } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { assistantApi, contentApi } from '@/services/api'
import { Bot, Send, Trash2, Sparkles, User, RefreshCw, FileText, Copy, Check } from 'lucide-react'

export default function AIAssistantPage() {
  const { activeBusiness } = useBusiness()
  const [activeTab, setActiveTab] = useState<'chat' | 'content'>('chat')
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Local Content Generator state
  const [contentType, setContentType] = useState('landing_page')
  const [targetLocality, setTargetLocality] = useState('')
  const [primaryKeyword, setPrimaryKeyword] = useState('')
  const [tone, setTone] = useState('persuasive')
  const [genLoading, setGenLoading] = useState(false)
  const [generatedContent, setGeneratedContent] = useState<any>(null)
  const [copied, setCopied] = useState(false)

  const quickPrompts = [
    'Which neighbourhood gives us the fastest ranking win right now?',
    'Why is our top competitor ranking above us?',
    'What are the priority website SEO fixes for this week?',
    'Generate a 30-day hyperlocal ranking strategy for our business.',
  ]

  useEffect(() => {
    if (!activeBusiness) return
    setTargetLocality(activeBusiness.target_service_areas?.[0] || activeBusiness.city || '')
    setPrimaryKeyword(activeBusiness.primary_keywords?.[0] || activeBusiness.category || '')
    loadHistory()
  }, [activeBusiness])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadHistory = async () => {
    if (!activeBusiness) return
    try {
      const hist = await assistantApi.history(activeBusiness.id)
      setMessages(hist)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || input
    if (!textToSend.trim() || !activeBusiness || loading) return

    const tempUserMsg = {
      id: Date.now(),
      role: 'user',
      message: textToSend,
      source_engine: 'user',
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempUserMsg])
    if (!messageText) setInput('')
    setLoading(true)

    try {
      const res = await assistantApi.chat(activeBusiness.id, textToSend)
      setMessages((prev) => [...prev, res])
    } catch (err: any) {
      alert(err.message || 'Assistant response failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleClear = async () => {
    if (!confirm('Clear conversation history?')) return
    try {
      await assistantApi.clearHistory(activeBusiness.id)
      setMessages([])
    } catch (err: any) {
      alert(err.message || 'Failed to clear.')
    }
  }

  const handleGenerateContent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return
    setGenLoading(true)
    try {
      const res = await contentApi.generate(activeBusiness.id, {
        content_type: contentType,
        target_locality: targetLocality,
        primary_keyword: primaryKeyword,
        tone,
      })
      setGeneratedContent(res)
    } catch (err: any) {
      alert(err.message || 'Content generation failed.')
    } finally {
      setGenLoading(false)
    }
  }

  const handleCopy = () => {
    if (!generatedContent?.content) return
    navigator.clipboard.writeText(generatedContent.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!activeBusiness) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center glass rounded-2xl p-8 max-w-md border border-slate-800">
          <Bot className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white mb-1">No business selected</h2>
          <p className="text-slate-400 text-xs mb-4">Add your business profile in Settings before chatting with the AI SEO Assistant.</p>
          <a href="/dashboard/settings" className="inline-block gradient-brand text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:opacity-90">
            Go to Settings
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-6xl mx-auto h-[calc(100vh-2rem)] flex flex-col space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-400" />
            AI SEO Assistant & Local Content Generator
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Context-aware SEO advisor and hyperlocal copywriter for {activeBusiness.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'chat' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              AI Chat Assistant
            </button>
            <button
              onClick={() => setActiveTab('content')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'content' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Local Content Generator
            </button>
          </div>
          {activeTab === 'chat' && messages.length > 0 && (
            <button
              onClick={handleClear}
              className="text-xs text-slate-500 hover:text-red-400 flex items-center gap-1 transition-colors p-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {activeTab === 'chat' ? (
        <>
          <div className="flex flex-wrap gap-2 flex-shrink-0">
            {quickPrompts.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="glass glass-hover text-[11px] text-slate-300 px-3 py-1.5 rounded-full border border-slate-800 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {messages.map((m) => {
              const isUser = m.role === 'user'
              return (
                <div key={m.id} className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-indigo-600 text-white' : 'gradient-brand text-white'}`}>
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div className={`rounded-2xl p-4 max-w-2xl text-xs leading-relaxed ${isUser ? 'bg-indigo-600/30 border border-indigo-500/30 text-white' : 'glass border border-slate-800 text-slate-200 whitespace-pre-line'}`}>
                    {m.message}
                    {!isUser && m.source_engine && (
                      <p className="mt-2 text-[10px] text-slate-500 font-mono">Engine: {m.source_engine}</p>
                    )}
                  </div>
                </div>
              )
            })}
            {loading && (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl gradient-brand flex items-center justify-center text-white">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                </div>
                <div className="glass rounded-2xl px-4 py-3 text-xs text-slate-400">
                  Analyzing local context and synthesizing recommendation…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2 flex-shrink-0 pt-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything (e.g. How to rank higher in Alpha 1?)"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="gradient-brand text-white px-5 rounded-xl flex items-center justify-center hover:opacity-90 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 overflow-y-auto">
          <form onSubmit={handleGenerateContent} className="glass rounded-2xl p-6 border border-slate-800 space-y-4 text-xs h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Hyperlocal Content Generator
            </h3>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Content Format</label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="landing_page">Location-Specific Landing Page</option>
                <option value="blog_topics">Hyperlocal SEO Blog Topics</option>
                <option value="meta_descriptions">Optimised Title & Meta Descriptions</option>
                <option value="faqs">Local FAQ Schema Questions & Answers</option>
                <option value="service_descriptions">Local Service Description</option>
                <option value="gbp_post">Google Business Profile Post</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Target Neighbourhood / Locality</label>
              <input
                type="text"
                value={targetLocality}
                onChange={(e) => setTargetLocality(e.target.value)}
                placeholder="e.g. Pari Chowk, Alpha 1"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Primary Target Keyword</label>
              <input
                type="text"
                value={primaryKeyword}
                onChange={(e) => setPrimaryKeyword(e.target.value)}
                placeholder="e.g. dental implants in Alpha 1"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="persuasive">Persuasive & Conversion-Focused</option>
                <option value="informative">Informative & Educational</option>
                <option value="professional">Formal & Clinical</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={genLoading}
              className="w-full gradient-brand text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              {genLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Hyperlocal Copy
            </button>
          </form>

          <div className="glass rounded-2xl p-6 border border-slate-800 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  Generated Output
                </h3>
                {generatedContent && (
                  <span className="text-xs font-mono text-slate-500 uppercase">
                    Engine: {generatedContent.source_engine}
                  </span>
                )}
              </div>
              <div className="mt-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 text-xs leading-relaxed whitespace-pre-line min-h-[260px]">
                {generatedContent?.content || (
                  <span className="text-slate-500 italic">
                    Choose a content format and locality on the left, then click &quot;Generate Hyperlocal Copy&quot;.
                  </span>
                )}
              </div>
            </div>

            {generatedContent && (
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
      )}
    </div>
  )
}
