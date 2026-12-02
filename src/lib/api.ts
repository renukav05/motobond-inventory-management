import type {
  HealthStatus,
  OrgSettings,
  Product,
  Purchase,
  Roll,
  Transaction,
  Vendor,
} from '@/data/types'

const RAW_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').trim().replace(/\/+$/, '')
export const API_BASE = RAW_BASE ? (RAW_BASE.endsWith('/api') ? RAW_BASE : `${RAW_BASE}/api`) : '/api'

interface ApiEnvelope<T> {
  ok?: boolean
  data?: T
  message?: string
  code?: string
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    })
  } catch (err) {
    throw new Error(err instanceof Error ? `Network error: ${err.message}` : 'Unable to reach backend API.')
  }

  const payload = (await res.json().catch(() => null)) as ApiEnvelope<T> | null
  if (!res.ok) {
    throw new Error(payload?.message ?? (res.statusText || `Request failed (${res.status})`))
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data as T
  }
  return payload as unknown as T
}

export const api = {
  health: () =>
    fetch(`${API_BASE}/health`)
      .then(async (r) => (await r.json()) as HealthStatus)
      .catch(() => null),

  products: {
    list: (q?: string) => request<Product[]>(`/products${q ? `?${q}` : '?limit=1000'}`),
    get: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
    create: (body: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) =>
      request<Product>('/products', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<Product>) =>
      request<Product>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
    setStatus: (id: string, active: boolean) =>
      request<Product>(`/products/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      }),
    remove: (id: string) => request<{ id: string }>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },

  rolls: {
    list: (q?: string) => request<Roll[]>(`/rolls${q ? `?${q}` : '?limit=5000'}`),
    get: (id: string) => request<Roll>(`/rolls/${encodeURIComponent(id)}`),
    byProduct: (productId: string) => request<Roll[]>(`/products/${encodeURIComponent(productId)}/rolls`),
    receive: (body: {
      productId: string
      vendorId: string
      rolls: number
      lengthPerRoll: number
      invoiceRef: string
      purchaseDate: string
      unitPrice?: number
      notes?: string
      employee?: string
      location?: string
    }) =>
      request<{ purchase: Purchase; rolls: Roll[]; transactions: Transaction[] }>('/rolls/receive', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    cut: (rollId: string, body: { length: number; employee: string; reference?: string; note?: string }) =>
      request<{ roll: Roll; transaction: Transaction }>(`/rolls/${encodeURIComponent(rollId)}/cut`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    markDamaged: (rollId: string, note: string, employee?: string) =>
      request<{ roll: Roll; transaction: Transaction }>(`/rolls/${encodeURIComponent(rollId)}/damage`, {
        method: 'POST',
        body: JSON.stringify({ note, employee }),
      }),
    adjust: (rollId: string, body: { delta: number; note: string; employee?: string }) =>
      request<{ roll: Roll; transaction: Transaction }>(`/rolls/${encodeURIComponent(rollId)}/adjust`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },

  vendors: {
    list: (q?: string) => request<Vendor[]>(`/vendors${q ? `?${q}` : '?limit=500'}`),
    get: (id: string) => request<Vendor>(`/vendors/${encodeURIComponent(id)}`),
    create: (body: Omit<Vendor, 'id' | 'vendorCode'>) =>
      request<Vendor>('/vendors', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<Vendor>) =>
      request<Vendor>(`/vendors/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
    setStatus: (id: string, active: boolean) =>
      request<Vendor>(`/vendors/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      }),
  },

  transactions: {
    list: (q?: string) => request<Transaction[]>(`/transactions${q ? `?${q}` : '?limit=5000'}`),
    byProduct: (productId: string) => request<Transaction[]>(`/products/${encodeURIComponent(productId)}/transactions`),
    exportUrl: () => `${API_BASE}/transactions/export`,
  },

  purchases: {
    list: (q?: string) => request<Purchase[]>(`/purchases${q ? `?${q}` : '?limit=2000'}`),
    create: (body: {
      vendorId: string
      invoiceNumber: string
      purchaseDate: string
      items: Array<{ productId: string; rolls: number; lengthPerRoll: number; unitPrice?: number }>
      receivedBy?: string
      notes?: string
    }) =>
      request<{ purchase: Purchase; rolls: Roll[]; transactions: Transaction[] }>('/purchases', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    exportUrl: () => `${API_BASE}/purchases/export`,
  },

  dashboard: {
    summary: () => request<Record<string, unknown>>('/dashboard/summary'),
    recentMovements: (limit = 25) => request<Transaction[]>(`/dashboard/recent-movements?limit=${limit}`),
    lowStock: () => request<Array<Record<string, unknown>>>('/dashboard/low-stock'),
  },

  settings: {
    get: () => request<OrgSettings>('/settings'),
    update: (body: Partial<OrgSettings>) =>
      request<OrgSettings>('/settings', { method: 'PATCH', body: JSON.stringify(body) }),
    resetDemo: () => request<{ products: number; vendors: number; rolls: number }>('/settings/reset-demo', { method: 'POST' }),
  },
}
