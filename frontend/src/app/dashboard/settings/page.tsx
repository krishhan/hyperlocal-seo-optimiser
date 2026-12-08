'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { businessApi } from '@/services/api'
import { Settings, Sliders, MapPin, Save, Plus, Building } from 'lucide-react'

export default function SettingsPage() {
  const { activeBusiness, businesses, setActiveBusiness, refresh } = useBusiness()

  // Business profile form
  const [name, setName] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [serviceAreas, setServiceAreas] = useState('')
  const [primaryKeywords, setPrimaryKeywords] = useState('')

  // Scoring weights
  const [weights, setWeights] = useState({
    technical_seo: 20,
    local_keyword_optimisation: 20,
    business_profile_optimisation: 20,
    content_optimisation: 15,
    reviews_and_reputation: 10,
    citation_consistency: 10,
    local_competition: 5,
  })

  // New business creation form
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newBizName, setNewBizName] = useState('')
  const [newBizUrl, setNewBizUrl] = useState('')
  const [newBizCat, setNewBizCat] = useState('')
  const [newBizCity, setNewBizCity] = useState('')
  const [newBizAreas, setNewBizAreas] = useState('')
  const [newBizKeywords, setNewBizKeywords] = useState('')
  const [creatingBiz, setCreatingBiz] = useState(false)

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!activeBusiness) return
    setName(activeBusiness.name || '')
    setWebsiteUrl(activeBusiness.website_url || '')
    setCategory(activeBusiness.category || '')
    setCity(activeBusiness.city || '')
    setAddress(activeBusiness.address || '')
    setPhone(activeBusiness.phone || '')
    setServiceAreas((activeBusiness.target_service_areas || []).join(', '))
    setPrimaryKeywords((activeBusiness.primary_keywords || []).join(', '))
    if (activeBusiness.scoring_weights) {
      setWeights({ ...weights, ...activeBusiness.scoring_weights })
    }
  }, [activeBusiness])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return
    setSaving(true)
    try {
      await businessApi.update(activeBusiness.id, {
        name,
        website_url: websiteUrl,
        category,
        city,
        address,
        phone,
        target_service_areas: serviceAreas.split(',').map(s => s.trim()).filter(Boolean),
        primary_keywords: primaryKeywords.split(',').map(s => s.trim()).filter(Boolean),
        scoring_weights: weights,
      })
      alert('Business profile updated successfully.')
      refresh()
    } catch (err: any) {
      alert(err.message || 'Failed to update.')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreatingBiz(true)
    try {
      const created = await businessApi.create({
        name: newBizName.trim(),
        website_url: newBizUrl.trim(),
        category: newBizCat.trim(),
        city: newBizCity.trim(),
        target_service_areas: newBizAreas.split(',').map((s) => s.trim()).filter(Boolean),
        primary_keywords: newBizKeywords.split(',').map((s) => s.trim()).filter(Boolean),
      })
      setShowCreateModal(false)
      setNewBizName('')
      setNewBizUrl('')
      setNewBizCat('')
      setNewBizCity('')
      setNewBizAreas('')
      setNewBizKeywords('')
      await refresh()
      setActiveBusiness(created)
    } catch (err: any) {
      alert(err.message || 'Creation failed.')
    } finally {
      setCreatingBiz(false)
    }
  }

  if (!activeBusiness) {
    return (
      <div className="p-6 max-w-2xl mx-auto mt-8">
        <div className="glass rounded-3xl p-8 border border-slate-800 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-white">Add Your First Business</h1>
            <p className="text-sm text-slate-400 mt-1">
              Enter your business details below. We will automatically run your initial live HTML audit, geocode your city, generate local keywords, and scan your 5x5 geo-grid.
            </p>
          </div>
          <form onSubmit={handleCreateBusiness} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Business Name</label>
                <input
                  type="text"
                  value={newBizName}
                  onChange={(e) => setNewBizName(e.target.value)}
                  required
                  placeholder="e.g. Apex Dental Studio"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Website URL (optional)</label>
                <input
                  type="text"
                  value={newBizUrl}
                  onChange={(e) => setNewBizUrl(e.target.value)}
                  placeholder="https://yourbusiness.com"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Category</label>
                <input
                  type="text"
                  value={newBizCat}
                  onChange={(e) => setNewBizCat(e.target.value)}
                  required
                  placeholder="e.g. Dentist, Cafe, Gym"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">City</label>
                <input
                  type="text"
                  value={newBizCity}
                  onChange={(e) => setNewBizCity(e.target.value)}
                  required
                  placeholder="e.g. New Delhi"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Target Neighbourhoods (comma separated)</label>
              <input
                type="text"
                value={newBizAreas}
                onChange={(e) => setNewBizAreas(e.target.value)}
                placeholder="e.g. Connaught Place, Karol Bagh, Patel Nagar"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Primary Keywords (comma separated)</label>
              <input
                type="text"
                value={newBizKeywords}
                onChange={(e) => setNewBizKeywords(e.target.value)}
                placeholder="e.g. dentist near me, root canal clinic"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={creatingBiz}
              className="gradient-brand text-white font-semibold px-6 py-3 rounded-xl hover:opacity-90 disabled:opacity-50"
            >
              {creatingBiz ? 'Setting Up & Auditing…' : 'Create Business & Run Initial Audit'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  const totalWeights = Object.values(weights).reduce((a, b) => a + b, 0)

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-slate-800 text-slate-300">
              <Settings className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Business Profile & Algorithmic Settings
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Configure business NAP signals, target areas, and customize the 7-factor scoring weights.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="glass glass-hover text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-2 border border-slate-700"
        >
          <Plus className="w-4 h-4" />
          Add Another Business
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Settings */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-2 glass rounded-2xl p-6 border border-slate-800 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Building className="w-4 h-4 text-indigo-400" />
            Business Details & Local Footprint
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Business Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Business Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Website URL</label>
              <input
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://yourbusiness.com"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Primary City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Physical Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Target Service Areas / Neighbourhoods (comma-separated)
            </label>
            <input
              type="text"
              value={serviceAreas}
              onChange={(e) => setServiceAreas(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Primary Keywords (comma-separated)
            </label>
            <input
              type="text"
              value={primaryKeywords}
              onChange={(e) => setPrimaryKeywords(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="gradient-brand text-white font-semibold py-2.5 px-6 rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>

        {/* Configurable Scoring Weights */}
        <div className="glass rounded-2xl p-6 border border-slate-800 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              SEO Scoring Engine Weights
            </h3>
            <span className={`font-mono text-xs font-bold ${totalWeights === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
              Total: {totalWeights}%
            </span>
          </div>

          <p className="text-slate-400 text-[11px]">
            Customise how our audit engine computes your overall 0–100 score based on your business priorities.
          </p>

          <div className="space-y-3">
            {[
              { key: 'technical_seo', label: 'Technical SEO' },
              { key: 'local_keyword_optimisation', label: 'Local Keywords' },
              { key: 'business_profile_optimisation', label: 'GBP Profile' },
              { key: 'content_optimisation', label: 'Content Depth' },
              { key: 'reviews_and_reputation', label: 'Reviews' },
              { key: 'citation_consistency', label: 'NAP Citations' },
              { key: 'local_competition', label: 'Competition Gap' },
            ].map((f) => (
              <div key={f.key}>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-300">{f.label}</span>
                  <span className="font-mono text-indigo-400">{(weights as any)[f.key]}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={(weights as any)[f.key]}
                  onChange={(e) =>
                    setWeights({
                      ...weights,
                      [f.key]: parseInt(e.target.value),
                    })
                  }
                  className="w-full accent-indigo-500"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Business Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass rounded-3xl p-6 max-w-md w-full border border-slate-700 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Add New Business Profile</h3>
            <form onSubmit={handleCreateBusiness} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Business Name</label>
                <input
                  type="text"
                  value={newBizName}
                  onChange={(e) => setNewBizName(e.target.value)}
                  required
                  placeholder="e.g. MetroCare Clinic"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Website URL (optional)</label>
                <input
                  type="text"
                  value={newBizUrl}
                  onChange={(e) => setNewBizUrl(e.target.value)}
                  placeholder="https://metrocareclinic.com"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Category</label>
                <input
                  type="text"
                  value={newBizCat}
                  onChange={(e) => setNewBizCat(e.target.value)}
                  required
                  placeholder="e.g. Clinic, Gym, Restaurant"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">City</label>
                <input
                  type="text"
                  value={newBizCity}
                  onChange={(e) => setNewBizCity(e.target.value)}
                  required
                  placeholder="e.g. Greater Noida"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Neighbourhoods</label>
                <input
                  type="text"
                  value={newBizAreas}
                  onChange={(e) => setNewBizAreas(e.target.value)}
                  placeholder="e.g. Pari Chowk, Alpha 1"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Primary Keywords</label>
                <input
                  type="text"
                  value={newBizKeywords}
                  onChange={(e) => setNewBizKeywords(e.target.value)}
                  placeholder="e.g. clinic near me, skin specialist"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingBiz}
                  className="gradient-brand text-white font-semibold px-5 py-2 rounded-xl hover:opacity-90 disabled:opacity-50"
                >
                  {creatingBiz ? 'Creating…' : 'Create Business'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
