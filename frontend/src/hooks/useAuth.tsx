'use client'
import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { authApi } from '@/services/api'

interface User {
  id: number
  email: string
  full_name: string
  company_name: string
  role: string
  is_demo: boolean
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (token: string, user: User) => void
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('hso_token')
    if (storedToken) {
      setToken(storedToken)
      authApi.me()
        .then(u => setUser(u))
        .catch(() => {
          localStorage.removeItem('hso_token')
          setToken(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = (tok: string, u: User) => {
    localStorage.setItem('hso_token', tok)
    setToken(tok)
    setUser(u)
  }

  const logout = () => {
    localStorage.removeItem('hso_token')
    localStorage.removeItem('hso_active_business')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
