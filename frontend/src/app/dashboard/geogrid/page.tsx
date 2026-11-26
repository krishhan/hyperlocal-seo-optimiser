'use client'
import React, { useEffect, useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { geogridApi } from '@/services/api'
import GeoGridMap from '@/components/geogrid/GeoGridMap'
import { MapPin, Search, Play, RefreshCw, BarChart2, ShieldAlert, Award, Compass, Info } from 'lucide-react'

export default function GeoGridPage() {
  const { activeBusiness } = useBusiness()
  const [historyRuns, setHistoryRuns] = useState<any[]>([])
  const [currentRun, setCurrentRun] = useState<any>(null)
  const [selectedPoint, setSelectedPoint] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)

  // Form states
  const [keyword, setKeyword] = useState('')
  const [radiusKm, setRadiusKm] = useState(5.0)
  const [gridSize, setGridSize] = useState(5)

  useEffect(() => {
    if (!activeBusiness) return
    loadData()
  }, [activeBusiness])

  const loadData = async () => {
    if (!activeBusiness) return
    setLoading(true)
    try {
      const runs = await geogridApi.history(activeBusiness.id)
      setHistoryRuns(runs)
      if (runs.length > 0) {
        setCurrentRun(runs[0])
        setKeyword(runs[0].keyword)
        setRadiusKm(runs[0].radius_km)
        setGridSize(runs[0].grid_size)
        if (runs[0].points && runs[0].points.length > 0) {
          setSelectedPoint(runs[0].points[0])
        }
      } else {
        const defaultKw = activeBusiness.primary_keywords?.[0] || `best ${activeBusiness.category.toLowerCase()}`
        setKeyword(defaultKw)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleRunScan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness || !keyword.trim()) return
    setScanning(true)
    try {
      const result = await geogridApi.scan(activeBusiness.id, {
        keyword: keyword.trim(),
        radius_km: Number(radiusKm),
        grid_size: Number(gridSize),
        center_lat: activeBusiness.latitude,
        center_lng: activeBusiness.longitude,
      })
      setCurrentRun(result)
      if (result.points?.length > 0) {
        setSelectedPoint(result.points[0])
      }
      // Refresh historical list
      const runs = await geogridApi.history(activeBusiness.id)
      setHistoryRuns(runs)
    } catch (err: any) {
      alert(err.message || 'Scan failed to complete.')
    } finally {
      setScanning(false)
    }
  }

  if (!activeBusiness) {
    return (
      <div className="p-8 text-center text-slate-400">
        Please select a business from the sidebar.
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Compass className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Geo-Grid Local Rank Tracking
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Visualise ranking positions across neighbourhoods rather than relying on a single average city ranking.
          </p>
        </div>

        {/* Demo banner */}
        <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs px-3 py-1.5 rounded-xl">
          <Info className="w-4 h-4 flex-shrink-0" />
          <span>Modular Simulated SERP Engine (Ready for Live Google SERP API)</span>
        </div>
      </div>

      {/* Controls & Configuration Bar */}
      <form
        onSubmit={handleRunScan}
        className="glass rounded-2xl p-5 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Target Search Keyword
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. dentist near Pari Chowk, best gym"
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Search Radius ({radiusKm} km)
          </label>
          <input
            type="range"
            min="1"
            max="20"
            step="0.5"
            value={radiusKm}
            onChange={(e) => setRadiusKm(parseFloat(e.target.value))}
            className="w-full accent-indigo-500"
          />
          <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
            <span>1 km</span>
            <span>10 km</span>
            <span>20 km</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Grid Density
          </label>
          <select
            value={gridSize}
            onChange={(e) => setGridSize(parseInt(e.target.value))}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value={3}>3x3 Grid (9 points)</option>
            <option value={5}>5x5 Grid (25 points)</option>
            <option value={7}>7x7 Grid (49 points)</option>
          </select>
        </div>

        <div>
          <button
            type="submit"
            disabled={scanning}
            className="w-full gradient-brand text-white font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-sm shadow-lg shadow-indigo-500/20"
          >
            {scanning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Scanning Grid…
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                Run Heatmap Scan
              </>
            )}
          </button>
        </div>
      </form>

      {/* Main Grid Visualisation and Analytics */}
      {currentRun ? (
        <div className="space-y-6">
          {/* Metrics summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass rounded-2xl p-4 border border-slate-800">
              <p className="text-xs font-medium text-slate-400">Local Visibility Share</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold text-indigo-400">
                  {currentRun.visibility_percentage}%
                </span>
                <span className="text-xs text-slate-500">Share of Voice</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
                <div
                  className="bg-indigo-500 h-full rounded-full"
                  style={{ width: `${currentRun.visibility_percentage}%` }}
                />
              </div>
            </div>

            <div className="glass rounded-2xl p-4 border border-slate-800">
              <p className="text-xs font-medium text-slate-400">Average Local Rank</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold text-amber-400">
                  #{currentRun.average_rank}
                </span>
                <span className="text-xs text-slate-500">across grid</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Top 3 positions: <strong className="text-emerald-400">{currentRun.top3_count}</strong> points
              </p>
            </div>

            <div className="glass rounded-2xl p-4 border border-slate-800">
              <p className="text-xs font-medium text-slate-400">Best Performing Zone</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Award className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <span className="text-base font-bold text-white truncate">
                  #{currentRun.best_rank} · {currentRun.best_location}
                </span>
              </div>
              <p className="text-[11px] text-emerald-400 mt-2">Maximum local authority here</p>
            </div>

            <div className="glass rounded-2xl p-4 border border-slate-800">
              <p className="text-xs font-medium text-slate-400">Opportunity Zone (Weakest)</p>
              <div className="flex items-center gap-1.5 mt-1">
                <ShieldAlert className="w-5 h-5 text-red-400 flex-shrink-0" />
                <span className="text-base font-bold text-white truncate">
                  #{currentRun.worst_rank} · {currentRun.worst_location}
                </span>
              </div>
              <p className="text-[11px] text-red-400 mt-2">Competitors dominate this sector</p>
            </div>
          </div>

          {/* Interactive Geo-Grid Heatmap */}
          <GeoGridMap
            center={[currentRun.center_lat, currentRun.center_lng]}
            points={currentRun.points || []}
            selectedPoint={selectedPoint}
            onSelectPoint={(pt) => setSelectedPoint(pt)}
            gridSize={currentRun.grid_size}
            radiusKm={currentRun.radius_km}
          />

          {/* Historical Scans List */}
          {historyRuns.length > 1 && (
            <div className="glass rounded-2xl p-5 border border-slate-800">
              <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-indigo-400" />
                Historical Keyword Scans for Comparison
              </h3>
              <div className="divide-y divide-slate-800/80">
                {historyRuns.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      setCurrentRun(r)
                      setKeyword(r.keyword)
                      setRadiusKm(r.radius_km)
                      setGridSize(r.grid_size)
                      if (r.points?.length > 0) setSelectedPoint(r.points[0])
                    }}
                    className={`py-3 px-3 rounded-xl flex items-center justify-between cursor-pointer transition-colors ${
                      currentRun.id === r.id
                        ? 'bg-indigo-600/15 border border-indigo-500/30'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{r.keyword}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(r.recorded_at).toLocaleDateString()} · {r.grid_size}x{r.grid_size} grid ({r.radius_km} km)
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-indigo-400">
                        {r.visibility_percentage}% Vis.
                      </span>
                      <p className="text-xs text-slate-400">Avg #{r.average_rank}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="glass rounded-2xl p-12 text-center border border-slate-800">
          <Compass className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-300">No Geo-Grid scan for this keyword yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-5">
            Click "Run Heatmap Scan" above to compute simulated spatial rankings across {radiusKm} km.
          </p>
        </div>
      )}
    </div>
  )
}
