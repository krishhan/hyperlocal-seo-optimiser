// API client for Hyperlocal SEO Optimiser

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('hso_token')
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try {
      const json = await res.json()
      detail = json.detail || detail
    } catch {}
    throw new ApiError(res.status, detail)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

// --- Auth ---
export const authApi = {
  signup: (data: { email: string; full_name: string; company_name?: string; password: string }) =>
    request<{ access_token: string; user: any }>('/auth/signup', { method: 'POST', body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<{ access_token: string; user: any }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  me: () => request<any>('/auth/me'),

  updateProfile: (data: { full_name?: string; company_name?: string }) =>
    request<any>('/auth/me', { method: 'PATCH', body: JSON.stringify(data) }),

  forgotPassword: (email: string) =>
    request<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
}

// --- Businesses ---
export const businessApi = {
  list: () => request<any[]>('/businesses'),
  create: (data: any) => request<any>('/businesses', { method: 'POST', body: JSON.stringify(data) }),
  get: (id: number) => request<any>(`/businesses/${id}`),
  update: (id: number, data: any) => request<any>(`/businesses/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: number) => request<void>(`/businesses/${id}`, { method: 'DELETE' }),
  addLocation: (id: number, data: any) => request<any>(`/businesses/${id}/locations`, { method: 'POST', body: JSON.stringify(data) }),
  listLocations: (id: number) => request<any[]>(`/businesses/${id}/locations`),
}

// --- Audits ---
export const auditApi = {
  run: (businessId: number, data?: any) =>
    request<any>(`/audits/${businessId}/run`, { method: 'POST', body: JSON.stringify(data || {}) }),
  list: (businessId: number) => request<any[]>(`/audits/${businessId}`),
  latest: (businessId: number) => request<any>(`/audits/${businessId}/latest`),
}

// --- Geo-Grid ---
export const geogridApi = {
  scan: (businessId: number, data: { keyword: string; radius_km?: number; grid_size?: number; center_lat?: number; center_lng?: number }) =>
    request<any>(`/geogrid/${businessId}/scan`, { method: 'POST', body: JSON.stringify(data) }),
  history: (businessId: number, keyword?: string) =>
    request<any[]>(`/geogrid/${businessId}/history${keyword ? `?keyword=${encodeURIComponent(keyword)}` : ''}`),
  latest: (businessId: number, keyword?: string) =>
    request<any>(`/geogrid/${businessId}/latest${keyword ? `?keyword=${encodeURIComponent(keyword)}` : ''}`),
}

// --- Keywords ---
export const keywordApi = {
  generate: (businessId: number, data: { category: string; city: string; neighbourhoods?: string[]; seed_keywords?: string[]; use_ai?: boolean }) =>
    request<any>(`/keywords/${businessId}/generate`, { method: 'POST', body: JSON.stringify(data) }),
  list: (businessId: number, params?: { locality?: string; intent?: string; min_opportunity?: number; competition?: string; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.locality) qs.set('locality', params.locality)
    if (params?.intent) qs.set('intent', params.intent)
    if (params?.min_opportunity !== undefined) qs.set('min_opportunity', String(params.min_opportunity))
    if (params?.competition) qs.set('competition', params.competition)
    if (params?.limit) qs.set('limit', String(params.limit))
    return request<any[]>(`/keywords/${businessId}?${qs.toString()}`)
  },
  clusters: (businessId: number) => request<any[]>(`/keywords/${businessId}/clusters`),
}

// --- Recommendations ---
export const recommendationApi = {
  generate: (businessId: number) =>
    request<any[]>(`/recommendations/${businessId}/generate`, { method: 'POST' }),
  list: (businessId: number, includeCompleted = false) =>
    request<any[]>(`/recommendations/${businessId}?include_completed=${includeCompleted}`),
  toggle: (businessId: number, recId: number, is_completed: boolean) =>
    request<any>(`/recommendations/${businessId}/${recId}/toggle`, { method: 'PATCH', body: JSON.stringify({ is_completed }) }),
  tasks: (businessId: number, status?: string) =>
    request<any[]>(`/recommendations/${businessId}/tasks${status ? `?status=${status}` : ''}`),
  updateTask: (businessId: number, taskId: number, data: { status?: string; priority?: string }) =>
    request<any>(`/recommendations/${businessId}/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) }),
}

// --- Competitors ---
export const competitorApi = {
  add: (businessId: number, data: any) =>
    request<any>(`/competitors/${businessId}`, { method: 'POST', body: JSON.stringify(data) }),
  list: (businessId: number) => request<any[]>(`/competitors/${businessId}`),
  delete: (businessId: number, compId: number) =>
    request<void>(`/competitors/${businessId}/${compId}`, { method: 'DELETE' }),
  comparison: (businessId: number) => request<any>(`/competitors/${businessId}/comparison`),
}

// --- GBP ---
export const gbpApi = {
  generate: (businessId: number, data: { action: string; tone?: string; review_text?: string; reviewer_name?: string; rating?: number; post_topic?: string }) =>
    request<any>(`/gbp/${businessId}/generate`, { method: 'POST', body: JSON.stringify(data) }),
}

// --- AI Assistant ---
export const assistantApi = {
  chat: (businessId: number, message: string) =>
    request<any>(`/assistant/${businessId}/chat`, { method: 'POST', body: JSON.stringify({ message }) }),
  history: (businessId: number) => request<any[]>(`/assistant/${businessId}/history`),
  clearHistory: (businessId: number) =>
    request<void>(`/assistant/${businessId}/history`, { method: 'DELETE' }),
}

// --- Content Generator ---
export const contentApi = {
  generate: (businessId: number, data: { content_type: string; target_locality?: string; primary_keyword?: string; tone?: string }) =>
    request<any>(`/content/${businessId}/generate`, { method: 'POST', body: JSON.stringify(data) }),
}

// --- Reports ---
export const reportApi = {
  create: (businessId: number, data?: { title?: string; report_type?: string }) =>
    request<any>(`/reports/${businessId}`, { method: 'POST', body: JSON.stringify(data || {}) }),
  list: (businessId: number) => request<any[]>(`/reports/${businessId}`),
  pdfUrl: (businessId: number, reportId: number) =>
    `${API_BASE}/reports/${businessId}/${reportId}/pdf`,
}

// --- Demo & Dashboard ---
export const demoApi = {
  health: () => request<any>('/demo/health'),
  seed: () => request<any>('/demo/seed', { method: 'POST' }),
  dashboard: (businessId: number) => request<any>(`/demo/dashboard/${businessId}`),
}
