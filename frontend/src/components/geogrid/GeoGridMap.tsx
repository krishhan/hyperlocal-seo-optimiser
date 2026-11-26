'use client'
import React, { useEffect, useRef, useState } from 'react'
import 'leaflet/dist/leaflet.css'

interface Point {
  id: number
  grid_row: number
  grid_col: number
  latitude: number
  longitude: number
  locality_label: string
  keyword: string
  rank_position: number
  rank_tier: string
  top_competitor: string
}

interface GeoGridMapProps {
  center: [number, number]
  points: Point[]
  selectedPoint: Point | null
  onSelectPoint: (p: Point) => void
  gridSize: number
  radiusKm: number
}

export default function GeoGridMap({
  center,
  points,
  selectedPoint,
  onSelectPoint,
  gridSize,
  radiusKm,
}: GeoGridMapProps) {
  const [viewMode, setViewMode] = useState<'map' | 'grid'>('map')
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'green':
        return { bg: 'bg-emerald-500', text: 'text-emerald-950', fill: '#10B981' }
      case 'yellow':
        return { bg: 'bg-amber-400', text: 'text-amber-950', fill: '#FBBF24' }
      case 'orange':
        return { bg: 'bg-orange-500', text: 'text-orange-950', fill: '#F97316' }
      default:
        return { bg: 'bg-red-500', text: 'text-red-950', fill: '#EF4444' }
    }
  }

  useEffect(() => {
    if (viewMode !== 'map' || !mapContainerRef.current) return

    let cancelled = false
    let localMap: any = null

    import('leaflet').then((L) => {
      if (cancelled || !mapContainerRef.current) return

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }

      localMap = L.map(mapContainerRef.current, {
        center,
        zoom: radiusKm <= 3 ? 14 : radiusKm <= 7 ? 13 : 12,
        zoomControl: true,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(localMap)

      points.forEach((pt) => {
        const tier = getTierColor(pt.rank_tier)
        const isSelected = selectedPoint?.id === pt.id
        const label = pt.rank_position > 20 ? '20+' : `${pt.rank_position}`

        const icon = L.divIcon({
          className: 'custom-geogrid-marker',
          html: `<div style="
            width: ${isSelected ? '38px' : '32px'};
            height: ${isSelected ? '38px' : '32px'};
            border-radius: 9999px;
            background: ${tier.fill};
            color: #020617;
            font-weight: 800;
            font-size: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: ${isSelected ? '3px solid #818cf8' : '2px solid #0f172a'};
            box-shadow: 0 4px 12px rgba(0,0,0,0.45);
          ">${label}</div>`,
          iconSize: [isSelected ? 38 : 32, isSelected ? 38 : 32],
          iconAnchor: [isSelected ? 19 : 16, isSelected ? 19 : 16],
        })

        const marker = L.marker([pt.latitude, pt.longitude], { icon }).addTo(localMap)
        marker.bindPopup(
          `<div style="font-size:12px;color:#0f172a;">
            <strong>${pt.locality_label}</strong><br/>
            Rank: <b>#${pt.rank_position}</b><br/>
            Top Competitor: ${pt.top_competitor}
          </div>`
        )
        marker.on('click', () => onSelectPoint(pt))
      })

      mapInstanceRef.current = localMap
    })

    return () => {
      cancelled = true
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [viewMode, center, points, selectedPoint, radiusKm])

  return (
    <div className="relative w-full h-[520px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 flex flex-col">
      {/* Header / Switcher */}
      <div className="absolute top-4 left-14 right-4 z-[500] flex justify-between items-center pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/60 shadow-lg pointer-events-auto flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-200">
            {points.length} Geo-Grid Points ({radiusKm} km radius)
          </span>
        </div>

        <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/60 shadow-lg pointer-events-auto flex gap-1">
          <button
            onClick={() => setViewMode('map')}
            className={`px-3 py-1 text-xs rounded-lg font-medium transition-all ${
              viewMode === 'map'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Leaflet Map View
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1 text-xs rounded-lg font-medium transition-all ${
              viewMode === 'grid'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Matrix Grid View
          </button>
        </div>
      </div>

      {/* Main Visualizer Area */}
      <div className="relative flex-1 w-full h-full">
        {viewMode === 'map' ? (
          <div ref={mapContainerRef} className="w-full h-full z-10" />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6">
            <div
              className="grid gap-3.5 p-6 rounded-2xl bg-slate-950/70 border border-slate-800/80 shadow-2xl"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              }}
            >
              {points.map((pt) => {
                const tier = getTierColor(pt.rank_tier)
                const isSelected = selectedPoint?.id === pt.id
                const isCenter =
                  pt.grid_row === Math.floor(gridSize / 2) &&
                  pt.grid_col === Math.floor(gridSize / 2)

                return (
                  <button
                    key={pt.id}
                    onClick={() => onSelectPoint(pt)}
                    className={`relative group w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex flex-col items-center justify-center transition-all duration-200 transform hover:scale-110 shadow-lg ${
                      tier.bg
                    } ${
                      isSelected
                        ? 'ring-4 ring-indigo-400 scale-110 z-20 shadow-indigo-500/30'
                        : 'hover:z-10'
                    }`}
                  >
                    <span className={`text-base sm:text-lg font-black ${tier.text}`}>
                      {pt.rank_position > 20 ? '20+' : `#${pt.rank_position}`}
                    </span>
                    <span className="text-[10px] font-bold text-slate-950/75 truncate max-w-[50px] px-0.5">
                      {pt.locality_label.split(' ')[0]}
                    </span>
                    {isCenter && (
                      <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[9px] px-1 rounded-full font-bold shadow">
                        HQ
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer Info / Selected Point Drawer */}
      <div className="bg-slate-950/95 border-t border-slate-800 p-3.5 px-6 flex flex-wrap justify-between items-center gap-3 text-xs">
        {selectedPoint ? (
          <div className="flex items-center gap-4 text-slate-300">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-full ${getTierColor(selectedPoint.rank_tier).bg}`} />
              {selectedPoint.locality_label}
            </span>
            <span>
              Rank: <strong className="text-white">#{selectedPoint.rank_position}</strong>
            </span>
            <span className="text-slate-400">
              Top Competitor: <span className="text-indigo-300">{selectedPoint.top_competitor}</span>
            </span>
            <span className="text-slate-500 text-[11px]">
              ({selectedPoint.latitude.toFixed(4)}, {selectedPoint.longitude.toFixed(4)})
            </span>
          </div>
        ) : (
          <span className="text-slate-400">
            Click on any grid point to inspect neighbourhood ranking &amp; competitor data.
          </span>
        )}

        <div className="flex items-center gap-3 font-medium">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-slate-400">1–3</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-slate-400">4–10</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span className="text-slate-400">11–20</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-slate-400">21+</span>
          </div>
        </div>
      </div>
    </div>
  )
}
