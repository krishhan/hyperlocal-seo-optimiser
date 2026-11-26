'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, Building2, MapPin, KeySquare, Users, Star, 
  Bot, ClipboardList, FileText, Settings, ChevronLeft, ChevronRight,
  LogOut, MapPinned, Menu
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useBusiness } from '@/hooks/useBusiness'
import { useRouter } from 'next/navigation'

const NAV = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Business Analysis', href: '/dashboard/analysis', icon: Building2 },
  { label: 'Geo-Grid Tracker', href: '/dashboard/geogrid', icon: MapPin },
  { label: 'Keyword Intelligence', href: '/dashboard/keywords', icon: KeySquare },
  { label: 'Competitor Analysis', href: '/dashboard/competitors', icon: Users },
  { label: 'Google Business Profile', href: '/dashboard/gbp', icon: Star },
  { label: 'AI SEO Assistant', href: '/dashboard/assistant', icon: Bot },
  { label: 'Action Planner', href: '/dashboard/planner', icon: ClipboardList },
  { label: 'Reports', href: '/dashboard/reports', icon: FileText },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const { businesses, activeBusiness, setActiveBusiness } = useBusiness()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/auth/login')
  }

  return (
    <aside className={`${collapsed ? 'w-16' : 'w-64'} min-h-screen bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300 flex-shrink-0`}>
      {/* Logo */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        {!collapsed && (
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg gradient-brand flex items-center justify-center flex-shrink-0">
              <MapPinned className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-sm truncate">HyperlocalSEO</span>
          </Link>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="p-1 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition-colors ml-auto">
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Business Selector */}
      {!collapsed && businesses.length > 0 && (
        <div className="p-3 border-b border-slate-800">
          <select
            value={activeBusiness?.id || ''}
            onChange={e => {
              const biz = businesses.find(b => b.id === parseInt(e.target.value))
              if (biz) setActiveBusiness(biz)
            }}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {businesses.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          {activeBusiness?.is_demo_data && (
            <p className="text-xs text-amber-400/70 mt-1 px-1">📊 Demo Data</p>
          )}
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 py-3 overflow-y-auto">
        {NAV.map(item => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                active ? 'bg-indigo-500/15 text-indigo-300' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <item.icon className={`w-4.5 h-4.5 flex-shrink-0 ${active ? 'text-indigo-400' : ''}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-slate-800">
        {!collapsed && user && (
          <div className="mb-2 px-2">
            <p className="text-xs font-semibold text-slate-200 truncate">{user.full_name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          title="Sign Out"
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && 'Sign Out'}
        </button>
      </div>
    </aside>
  )
}
