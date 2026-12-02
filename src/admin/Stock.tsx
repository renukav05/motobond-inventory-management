import { Fragment, useMemo, useState } from 'react'
import { ArrowUpRight, ChevronDown, Download, Search, ShoppingCart, TriangleAlert } from 'lucide-react'
import { Button, Input, Pagination, paginate, Select, StatusPill, Toast, txMeta, TxBadge } from '@/components/ui'
import { CATEGORIES, categoryById } from '@/data/seed'
import type { CategoryId, StockStatus, TxType } from '@/data/types'
import { api } from '@/lib/api'
import { cx, fmtDate, fmtINR, fmtM, fmtTime } from '@/lib/format'
import { Link } from '@/lib/router'
import { remainingOf, useStore } from '@/lib/store'
import { AdminTitle, Panel } from './AdminPortal'
import { purchases } from './analytics'

export function AdminInventory() {
  const { stock, vendorById } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const [status, setStatus] = useState<StockStatus | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const rows = useMemo(() => {
    const ql = q.toLowerCase()
    return stock
      .filter((s) => s.product.active && (cat === 'all' || s.product.category === cat) && (status === 'all' || s.status === status) && (!ql || (s.product.name + s.product.sku).toLowerCase().includes(ql)))
      .sort((a, b) => b.value - a.value)
  }, [stock, q, cat, status])
  const pg = paginate(rows, page, 20)
  const totalValue = rows.reduce((a, s) => a + s.value, 0)
  return (
    <>
      <AdminTitle title="Inventory" sub={`${rows.length} products · ${fmtINR(totalValue)} at purchase cost`} />
      <Panel pad={false}>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 md:p-5 lg:flex-row">
          <div className="relative flex-1"><Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-silver" /><Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search product or SKU" className="pl-10" aria-label="Search" /></div>
          <Select value={cat} onChange={(e) => { setCat(e.target.value as CategoryId | 'all'); setPage(1) }} className="lg:w-56" aria-label="Category"><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value as StockStatus | 'all'); setPage(1) }} className="lg:w-48" aria-label="Status"><option value="all">All statuses</option><option value="in-stock">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></Select>
        </div>
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[1000px] text-[15px]">
            <thead className="text-left text-[14px] text-silver"><tr>{['', 'Product', 'Category', 'Rolls', 'Available length', 'Value', 'Status'].map((h, i) => <th key={i} className="px-4 py-3.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {pg.rows.map((s) => (
                <Fragment key={s.product.id}>
                  <tr className="cursor-pointer border-t border-white/[0.05] hover:bg-white/[0.025]" onClick={() => setOpen(open === s.product.id ? null : s.product.id)}>
                    <td className="w-10 pl-4"><ChevronDown size={18} className={cx('text-silver transition-transform', open === s.product.id && 'rotate-180')} /></td>
                    <td className="px-4 py-3.5"><p className="font-semibold text-white">{s.product.name}</p><p className="font-mono text-[13px] text-silver">{s.product.sku}</p></td>
                    <td className="px-4 py-3.5">{categoryById[s.product.category].short}</td>
                    <td className="tabular px-4 py-3.5 font-semibold text-white">{s.availableRollCount}</td>
                    <td className="tabular px-4 py-3.5">{fmtM(s.availableLength)}</td>
                    <td className="tabular px-4 py-3.5 font-semibold text-white">{fmtINR(s.value)}</td>
                    <td className="px-4 py-3.5"><StatusPill status={s.status} /></td>
                  </tr>
                  {open === s.product.id && (
                    <tr className="bg-ink/50">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                          {s.rolls.filter((r) => r.status !== 'depleted').map((r) => (
                            <div key={r.id} className="rounded-xl border border-white/[0.06] bg-graphite-700 p-3.5">
                              <div className="flex justify-between gap-2"><span className="font-mono text-[14px] text-white">{r.rollId ?? r.id}</span><span className={cx('text-[13px] font-semibold', r.status === 'damaged' ? 'text-[#ff6b73]' : 'text-[#6fd39d]')}>{r.status}</span></div>
                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full bg-silver" style={{ width: `${(remainingOf(r) / r.originalLength) * 100}%` }} /></div>
                              <p className="mt-1.5 text-[13.5px] text-silver">{fmtM(remainingOf(r))} / {r.originalLength} m · {vendorById.get(r.vendorId)?.name}</p>
                            </div>
                          ))}
                          {s.rolls.filter((r) => r.status !== 'depleted').length === 0 && <p className="text-[14.5px] text-silver">No rolls in stock.</p>}
                        </div>
                        <Link to={`/admin/products/${s.product.id}`} className="mt-3 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-white hover:underline">Open product <ArrowUpRight size={15} /></Link>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-white/[0.06] p-4"><Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={rows.length} pageSize={20} /></div>
      </Panel>
    </>
  )
}

export function Purchases() {
  const { transactions, vendorById, productById, vendors } = useStore()
  const [vendor, setVendor] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const all = useMemo(() => purchases(transactions), [transactions])
  const rows = all.filter((p) => (vendor === 'all' || p.vendorId === vendor) && (!q || (p.ref + (productById.get(p.productId)?.name ?? '')).toLowerCase().includes(q.toLowerCase())))
  const pg = paginate(rows, page, 20)
  const total = rows.reduce((a, p) => a + p.value, 0)
  return (
    <>
      <AdminTitle title="Purchases" sub={`${rows.length} receipts · ${fmtINR(total)}`} actions={<Button variant="secondary" onClick={() => window.open(api.purchases.exportUrl(), '_blank', 'noopener')}><Download size={17} /> Export</Button>} />
      <Panel pad={false}>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 md:p-5 lg:flex-row">
          <div className="relative flex-1"><Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-silver" /><Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search invoice or product" className="pl-10" aria-label="Search purchases" /></div>
          <Select value={vendor} onChange={(e) => { setVendor(e.target.value); setPage(1) }} className="lg:w-72" aria-label="Vendor"><option value="all">All vendors</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select>
        </div>
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[980px] text-[15px]">
            <thead className="text-left text-[14px] text-silver"><tr>{['Date', 'Invoice', 'Vendor', 'Product', 'Rolls', 'Metres', 'Value', 'Received by'].map((h) => <th key={h} className="px-4 py-3.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {pg.rows.map((p) => (
                <tr key={p.ref + p.productId + p.at} className="border-t border-white/[0.05] hover:bg-white/[0.025]">
                  <td className="px-4 py-3.5 whitespace-nowrap">{fmtDate(p.at)}</td>
                  <td className="px-4 py-3.5 font-mono text-[14px] text-white">{p.ref}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><Link to={`/admin/vendors/${p.vendorId}`} className="hover:text-white hover:underline">{vendorById.get(p.vendorId)?.name}</Link></td>
                  <td className="max-w-[280px] truncate px-4 py-3.5"><Link to={`/admin/products/${p.productId}`} className="hover:text-white hover:underline">{productById.get(p.productId)?.name}</Link></td>
                  <td className="tabular px-4 py-3.5">{p.rolls}</td>
                  <td className="tabular px-4 py-3.5">{fmtM(p.metres, 0)}</td>
                  <td className="tabular px-4 py-3.5 font-semibold text-white">{fmtINR(p.value)}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{p.employee}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-white/[0.06] p-4"><Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={rows.length} pageSize={20} /></div>
      </Panel>
    </>
  )
}

export function Movements() {
  const { transactions, productById, vendorById, vendors, rollById } = useStore()
  const [type, setType] = useState<TxType | 'all'>('all')
  const [vendor, setVendor] = useState('all')
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [limit, setLimit] = useState(60)
  const rows = useMemo(() => {
    const ql = q.toLowerCase()
    return transactions.filter((t) => {
      const p = productById.get(t.productId)
      const v = t.vendorId ?? rollById.get(t.rollId)?.vendorId
      return (type === 'all' || t.type === type) && (vendor === 'all' || v === vendor) && (!ql || (p?.name + ' ' + p?.sku + ' ' + t.rollId).toLowerCase().includes(ql)) && (!from || t.at.slice(0, 10) >= from) && (!to || t.at.slice(0, 10) <= to)
    })
  }, [transactions, type, vendor, q, from, to, productById, rollById])
  const groups = useMemo(() => {
    const g: { day: string; items: typeof rows }[] = []
    for (const t of rows.slice(0, limit)) {
      const day = t.at.slice(0, 10)
      const last = g[g.length - 1]
      last && last.day === day ? last.items.push(t) : g.push({ day, items: [t] })
    }
    return g
  }, [rows, limit])
  return (
    <>
      <AdminTitle title="Stock movements" sub="Chronological activity across every roll" />
      <div className="mb-6 flex flex-wrap gap-2">
        {(['all', 'receipt', 'cut', 'adjustment', 'damaged'] as const).map((k) => (
          <button key={k} onClick={() => setType(k)} className={cx('flex h-11 items-center gap-2 rounded-xl border px-4 text-[14.5px] font-semibold transition-colors', type === k ? 'border-white/30 bg-white/[0.08] text-white' : 'border-white/[0.06] text-silver hover:text-white')}>
            {k !== 'all' && <span className="size-2.5 rounded-full" style={{ background: txMeta[k].dot }} />}
            {k === 'all' ? 'All types' : k === 'cut' ? 'Tape cuts' : k === 'receipt' ? 'Receipts' : k === 'adjustment' ? 'Adjustments' : 'Damaged stock'}
          </button>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Panel>
          <ol>
            {groups.map((g) => (
              <li key={g.day} className="mb-8 last:mb-0">
                <p className="sticky top-[76px] z-10 -mx-2 mb-3 bg-graphite-700/95 px-2 py-2 text-[15px] font-bold text-white backdrop-blur">{new Date(g.day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <ol className="relative ml-2 border-l border-white/[0.08]">
                  {g.items.map((t) => {
                    const p = productById.get(t.productId)
                    const v = vendorById.get(t.vendorId ?? rollById.get(t.rollId)?.vendorId ?? '')
                    return (
                      <li key={t.id} className="relative pb-5 pl-7 last:pb-1">
                        <span className="absolute top-1.5 -left-[7px] size-[13px] rounded-full border-[3px] border-graphite-700" style={{ background: txMeta[t.type].dot }} />
                        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2"><TxBadge type={t.type} /><Link to={`/admin/products/${t.productId}`} className="truncate text-[15.5px] font-semibold text-white hover:underline">{p?.name}</Link></p>
                            <p className="mt-1 text-[14px] text-silver"><span className="font-mono">{t.rollCode ?? t.rollId}</span> · {p?.sku}{v && <> · <Link to={`/admin/vendors/${v.id}`} className="hover:text-white hover:underline">{v.name}</Link></>}</p>
                            <p className="text-[14px] text-silver">{t.employee} at {fmtTime(t.at)}{t.note ? ` · ${t.note}` : ''}{t.reference ? ` · ${t.reference}` : ''}</p>
                          </div>
                          <span className={cx('tabular font-mono text-[16px] font-bold', t.lengthDelta > 0 ? 'text-[#6fd39d]' : t.type === 'damaged' ? 'text-[#ff6b73]' : 'text-white')}>{t.lengthDelta > 0 ? '+' : '−'}{Math.abs(t.lengthDelta).toFixed(1)} m</span>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </li>
            ))}
          </ol>
          {rows.length === 0 && <p className="py-12 text-center text-[16px] text-silver">No movements match these filters.</p>}
          {rows.length > limit && <div className="mt-4 text-center"><Button variant="secondary" onClick={() => setLimit((l) => l + 60)}>Load more ({rows.length - limit} remaining)</Button></div>}
        </Panel>
        <aside className="space-y-4 xl:sticky xl:top-[100px] xl:self-start">
          <Panel title="Filters">
            <div className="space-y-4">
              <div className="relative"><Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-silver" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product, SKU or roll" className="pl-10" aria-label="Product filter" /></div>
              <Select value={vendor} onChange={(e) => setVendor(e.target.value)} aria-label="Vendor"><option value="all">All vendors</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select>
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
              </div>
              <Button variant="ghost" className="w-full" onClick={() => { setQ(''); setVendor('all'); setFrom(''); setTo(''); setType('all') }}>Reset filters</Button>
            </div>
          </Panel>
          <Panel title="In this view">
            <dl className="space-y-3 text-[15px]">
              {(['receipt', 'cut', 'adjustment', 'damaged'] as const).map((k) => {
                const list = rows.filter((t) => t.type === k)
                return <div key={k} className="flex justify-between"><dt className="flex items-center gap-2 text-silver"><span className="size-2.5 rounded-full" style={{ background: txMeta[k].dot }} />{txMeta[k].label}</dt><dd className="tabular font-semibold text-white">{list.length} · {fmtM(Math.abs(list.reduce((a, t) => a + t.lengthDelta, 0)), 0)}</dd></div>
              })}
            </dl>
          </Panel>
        </aside>
      </div>
    </>
  )
}

export function LowStock() {
  const { stock, transactions, vendorById } = useStore()
  const [toast, setToast] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'out' | 'low'>('all')
  const alerts = useMemo(
    () => stock.filter((s) => s.product.active && s.status !== 'in-stock').sort((a, b) => a.availableRollCount / (a.product.minStockRolls || 1) - b.availableRollCount / (b.product.minStockRolls || 1)),
    [stock],
  )
  const lastVendor = useMemo(() => {
    const m = new Map<string, string>()
    for (const t of transactions) if (t.type === 'receipt' && t.vendorId && !m.has(t.productId)) m.set(t.productId, t.vendorId)
    return m
  }, [transactions])
  const list = alerts.filter((a) => filter === 'all' || a.status === filter)
  const out = alerts.filter((a) => a.status === 'out').length
  return (
    <>
      <AdminTitle title="Low stock alerts" sub="Products where available rolls are below the minimum stock level" />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-red/40 bg-gradient-to-br from-red/25 to-graphite-700 p-6"><p className="flex items-center gap-2 text-[15px] font-semibold text-[#ff8a8f]"><TriangleAlert size={18} /> Products below threshold</p><p className="font-display mt-2 text-[44px] font-black text-white">{alerts.length}</p></div>
        <div className="rounded-2xl border border-white/[0.06] bg-graphite-700 p-6"><p className="text-[15px] text-silver">Out of stock</p><p className="font-display mt-2 text-[44px] font-black text-[#ff6b73]">{out}</p></div>
        <div className="rounded-2xl border border-white/[0.06] bg-graphite-700 p-6"><p className="text-[15px] text-silver">Rolls needed to reach minimum</p><p className="font-display mt-2 text-[44px] font-black text-white">{alerts.reduce((a, s) => a + Math.max(0, s.product.minStockRolls - s.availableRollCount), 0)}</p></div>
      </div>
      <div className="mb-4 flex gap-2">
        {(['all', 'out', 'low'] as const).map((f) => <button key={f} onClick={() => setFilter(f)} className={cx('h-10 rounded-lg border px-4 text-[14.5px] font-semibold', filter === f ? 'border-white/30 bg-white/[0.08] text-white' : 'border-white/[0.06] text-silver')}>{f === 'all' ? 'All alerts' : f === 'out' ? 'Out of stock' : 'Low stock'}</button>)}
      </div>
      <ul className="space-y-3">
        {list.map((s) => {
          const vid = lastVendor.get(s.product.id)
          const v = vid ? vendorById.get(vid) : undefined
          const need = Math.max(0, s.product.minStockRolls - s.availableRollCount)
          return (
            <li key={s.product.id} className={cx('grid gap-5 rounded-2xl border bg-graphite-700 p-5 md:p-6 lg:grid-cols-[1.4fr_1fr_auto] lg:items-center', s.status === 'out' ? 'border-red/45' : 'border-white/[0.06]')}>
              <div className="flex items-start gap-4">
                <span className={cx('mt-1 grid size-11 shrink-0 place-items-center rounded-xl', s.status === 'out' ? 'bg-red text-white' : 'bg-[#f0b648]/15 text-[#f0b648]')}><TriangleAlert size={20} /></span>
                <div className="min-w-0">
                  <Link to={`/admin/products/${s.product.id}`} className="text-[17px] font-bold text-white hover:underline">{s.product.name}</Link>
                  <p className="mt-0.5 text-[14px] text-silver"><span className="font-mono">{s.product.sku}</span> · {categoryById[s.product.category].short}</p>
                  {v && <p className="mt-1 text-[14px] text-silver">Last supplied by <Link to={`/admin/vendors/${v.id}`} className="font-semibold text-silver-100 hover:text-white hover:underline">{v.name}</Link></p>}
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[14.5px]"><span className="text-silver">Available / minimum</span><span className="tabular font-semibold text-white">{s.availableRollCount} / {s.product.minStockRolls} rolls</span></div>
                <div className="mt-2 flex gap-1">{Array.from({ length: s.product.minStockRolls }).map((_, i) => <span key={i} className={cx('h-2.5 flex-1 rounded-sm', i < s.availableRollCount ? 'bg-[#f0b648]' : 'bg-red/35')} />)}</div>
                <p className="mt-2 text-[14px] text-silver">{fmtM(s.availableLength)} available · reorder {need} roll{need === 1 ? '' : 's'}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                {v && <Link to={`/admin/vendors/${v.id}`} className="inline-flex h-10 items-center rounded-lg border border-white/10 px-4 text-[14.5px] font-semibold text-white hover:bg-white/[0.05]">Vendor</Link>}
                <Button size="sm" className="h-10" onClick={() => setToast(`Purchase request drafted for ${need} rolls of ${s.product.sku}`)}><ShoppingCart size={16} /> Request {need}</Button>
              </div>
            </li>
          )
        })}
      </ul>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
