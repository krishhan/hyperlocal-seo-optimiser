'use client'
import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { businessApi } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'

interface BusinessContextType {
  businesses: any[]
  activeBusiness: any | null
  setActiveBusiness: (b: any) => void
  refresh: () => void
  loading: boolean
}

const BusinessContext = createContext<BusinessContextType | null>(null)

export function BusinessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [businesses, setBusinesses] = useState<any[]>([])
  const [activeBusiness, setActiveBusinessState] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)

  const refresh = async () => {
    if (!user) return
    setLoading(true)
    try {
      const list = await businessApi.list()
      setBusinesses(list)
      if (list.length > 0 && !activeBusiness) {
        const savedId = localStorage.getItem('hso_active_business')
        const found = savedId ? list.find((b: any) => b.id === parseInt(savedId)) : null
        setActiveBusinessState(found || list[0])
      } else if (activeBusiness) {
        const updated = list.find((b: any) => b.id === activeBusiness.id)
        if (updated) setActiveBusinessState(updated)
      }
    } catch {}
    setLoading(false)
  }

  const setActiveBusiness = (b: any) => {
    setActiveBusinessState(b)
    if (b) localStorage.setItem('hso_active_business', String(b.id))
  }

  useEffect(() => { refresh() }, [user])

  return (
    <BusinessContext.Provider value={{ businesses, activeBusiness, setActiveBusiness, refresh, loading }}>
      {children}
    </BusinessContext.Provider>
  )
}

export function useBusiness() {
  const ctx = useContext(BusinessContext)
  if (!ctx) throw new Error('useBusiness must be used within BusinessProvider')
  return ctx
}
