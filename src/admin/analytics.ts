import { CATEGORIES } from '@/data/seed'
import type { ProductStock, Transaction, Vendor } from '@/data/types'

export const CAT_COLORS = ['#C9232D', '#e7e8ea', '#8d949c', '#e2c66a', '#5b6168', '#9fb0bd', '#ff8a8f', '#3a3f45']

export function monthBuckets(n: number) {
  const out: { key: string; label: string }[] = []
  const d = new Date()
  d.setDate(1)
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1)
    out.push({ key: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`, label: x.toLocaleDateString('en-GB', { month: 'short' }) })
  }
  return out
}

export function monthly(transactions: Transaction[], n = 6) {
  const b = monthBuckets(n)
  const idx = new Map(b.map((x, i) => [x.key, i]))
  const purchases = new Array(n).fill(0)
  const consumption = new Array(n).fill(0)
  const metresIn = new Array(n).fill(0)
  const metresOut = new Array(n).fill(0)
  for (const t of transactions) {
    const i = idx.get(t.at.slice(0, 7))
    if (i === undefined) continue
    if (t.type === 'receipt') {
      purchases[i] += t.value
      metresIn[i] += t.lengthDelta
    } else if (t.type === 'cut') {
      consumption[i] += -t.value
      metresOut[i] += -t.lengthDelta
    }
  }
  return { labels: b.map((x) => x.label), purchases, consumption, metresIn, metresOut }
}

export function weekly(transactions: Transaction[], n = 12) {
  const now = Date.now()
  const week = 7 * 86400000
  const inM = new Array(n).fill(0)
  const outM = new Array(n).fill(0)
  for (const t of transactions) {
    const i = n - 1 - Math.floor((now - new Date(t.at).getTime()) / week)
    if (i < 0 || i >= n) continue
    if (t.lengthDelta > 0) inM[i] += t.lengthDelta
    else outM[i] += -t.lengthDelta
  }
  const labels = Array.from({ length: n }, (_, i) => {
    const d = new Date(now - (n - 1 - i) * week)
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  })
  return { labels, inM, outM }
}

export function byCategory(stock: ProductStock[]) {
  return CATEGORIES.map((c, i) => {
    const s = stock.filter((x) => x.product.category === c.id && x.product.active)
    return {
      id: c.id,
      label: c.short,
      color: CAT_COLORS[i],
      products: s.length,
      rolls: s.reduce((a, x) => a + x.availableRollCount, 0),
      length: s.reduce((a, x) => a + x.availableLength, 0),
      value: s.reduce((a, x) => a + x.value, 0),
    }
  })
}

export function vendorTotals(transactions: Transaction[], vendors: Vendor[]) {
  const m = new Map<string, { value: number; rolls: number; metres: number; last: string }>()
  for (const t of transactions) {
    if (t.type !== 'receipt' || !t.vendorId) continue
    const v = m.get(t.vendorId) ?? { value: 0, rolls: 0, metres: 0, last: '' }
    v.value += t.value
    v.rolls += 1
    v.metres += t.lengthDelta
    if (t.at > v.last) v.last = t.at
    m.set(t.vendorId, v)
  }
  return vendors.map((v) => ({ vendor: v, ...(m.get(v.id) ?? { value: 0, rolls: 0, metres: 0, last: '' }) })).sort((a, b) => b.value - a.value)
}

/** Group receipt transactions into purchase orders by invoice reference. */
export function purchases(transactions: Transaction[]) {
  const m = new Map<string, { ref: string; vendorId: string; productId: string; rolls: number; metres: number; value: number; at: string; employee: string }>()
  for (const t of transactions) {
    if (t.type !== 'receipt') continue
    const key = `${t.reference}|${t.productId}`
    const p = m.get(key)
    if (p) {
      p.rolls++
      p.metres += t.lengthDelta
      p.value += t.value
    } else m.set(key, { ref: t.reference ?? '—', vendorId: t.vendorId ?? '', productId: t.productId, rolls: 1, metres: t.lengthDelta, value: t.value, at: t.at, employee: t.employee })
  }
  return [...m.values()].sort((a, b) => b.at.localeCompare(a.at))
}
