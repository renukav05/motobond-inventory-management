import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Boxes, Layers, PackagePlus, Ruler, Scissors, Search, TriangleAlert, X } from 'lucide-react'
import { TapeRoll } from '@/components/brand'
import { Button, Input, Pagination, paginate, Select, StatusPill } from '@/components/ui'
import { CATEGORIES, categoryById } from '@/data/seed'
import type { CategoryId, ProductStock, StockStatus } from '@/data/types'
import { cx, fmtDate, fmtM, nf } from '@/lib/format'
import { Link, navigate } from '@/lib/router'
import { remainingOf, useStore } from '@/lib/store'

type SortKey = 'name' | 'sku' | 'width' | 'rolls' | 'length' | 'status'

export function PageTitle({ title, sub, actions }: { title: string; sub: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <h1 className="font-display text-[30px] leading-tight font-extrabold text-ink md:text-[38px]">{title}</h1>
        <p className="mt-1.5 text-[16px] text-graphite-500">{sub}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  )
}

export default function Inventory() {
  const { stock } = useStore()
  const active = useMemo(() => stock.filter((s) => s.product.active), [stock])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const [status, setStatus] = useState<StockStatus | 'all'>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string | null>(null)

  const totals = useMemo(
    () => ({
      products: active.length,
      rolls: active.reduce((a, s) => a + s.availableRollCount, 0),
      length: active.reduce((a, s) => a + s.availableLength, 0),
      low: active.filter((s) => s.status !== 'in-stock').length,
    }),
    [active],
  )

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase()
    const order = { out: 0, low: 1, 'in-stock': 2 }
    const val = (s: ProductStock): string | number =>
      ({ name: s.product.name, sku: s.product.sku, width: s.product.widthMm, rolls: s.availableRollCount, length: s.availableLength, status: order[s.status] })[sort.key]
    return active
      .filter((s) => (cat === 'all' || s.product.category === cat) && (status === 'all' || s.status === status) && (!ql || s.product.name.toLowerCase().includes(ql) || s.product.sku.toLowerCase().includes(ql)))
      .sort((a, b) => {
        const x = val(a)
        const y = val(b)
        return (typeof x === 'number' ? x - (y as number) : x.localeCompare(y as string)) * sort.dir
      })
  }, [active, q, cat, status, sort])
  const pg = paginate(rows, page, 15)

  const reset = () => setPage(1)
  const th = (key: SortKey, label: string, cls = '') => (
    <th className={cx('px-4 py-3.5 text-left font-semibold whitespace-nowrap', cls)}>
      <button onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : 1 }))} className="inline-flex items-center gap-1.5 hover:text-ink">
        {label}
        {sort.key === key ? sort.dir === 1 ? <ArrowUp size={14} className="text-red" /> : <ArrowDown size={14} className="text-red" /> : <ArrowUpDown size={14} className="opacity-40" />}
      </button>
    </th>
  )

  return (
    <>
      <PageTitle
        title="Inventory"
        sub="Live stock by product and individual roll."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/employee/add-stock')}>
              <PackagePlus size={18} /> Add stock
            </Button>
            <Button onClick={() => navigate('/employee/cutting')}>
              <Scissors size={18} /> Open cutting station
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat icon={Layers} label="Total tape products" value={nf.format(totals.products)} sub="Active SKUs in catalogue" />
        <Stat icon={Boxes} label="Available rolls" value={nf.format(totals.rolls)} sub="Ready to cut" />
        <Stat icon={Ruler} label="Total available length" value={nf.format(Math.round(totals.length))} unit="m" sub="Across all available rolls" />
        <Stat icon={TriangleAlert} label="Low stock products" value={String(totals.low)} sub="Below minimum roll level" alert onClick={() => { setStatus('low'); reset() }} />
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-silver-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-silver-100 p-4 md:p-5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-graphite-500" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); reset() }} placeholder="Search by product name or SKU" className="pl-10" aria-label="Search inventory" />
            {q && (
              <button onClick={() => setQ('')} className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-graphite-500 hover:text-ink" aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 lg:flex">
            <Select value={cat} onChange={(e) => { setCat(e.target.value as CategoryId | 'all'); reset() }} className="lg:w-56" aria-label="Category filter">
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.short}</option>
              ))}
            </Select>
            <div className="col-span-2 flex rounded-lg border border-silver-200 bg-paper-50 p-1 lg:col-span-1">
              {(['all', 'in-stock', 'low', 'out'] as const).map((s) => (
                <button key={s} onClick={() => { setStatus(s); reset() }} className={cx('h-10 flex-1 rounded-md px-3.5 text-[14px] font-semibold whitespace-nowrap transition-colors', status === s ? 'bg-white text-ink shadow-sm ring-1 ring-silver-200' : 'text-graphite-500 hover:text-ink')}>
                  {{ all: 'All', 'in-stock': 'In stock', low: 'Low', out: 'Out' }[s]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* desktop / tablet table */}
        <div className="scrollbar-thin hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1040px] text-[15px]">
            <thead className="bg-paper-50 text-[14px] text-graphite-500">
              <tr>
                {th('name', 'Product name')}
                {th('sku', 'SKU')}
                <th className="px-4 py-3.5 text-left font-semibold">Category</th>
                {th('width', 'Width')}
                <th className="px-4 py-3.5 text-left font-semibold">Thickness</th>
                {th('rolls', 'Rolls', 'text-right')}
                {th('length', 'Available length', 'text-right')}
                {th('status', 'Status')}
                <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pg.rows.map((s) => (
                <tr key={s.product.id} onClick={() => setSelected(s.product.id)} className={cx('cursor-pointer border-t border-silver-100 transition-colors hover:bg-paper-50', selected === s.product.id && 'bg-red/[0.03]')}>
                  <td className="px-4 py-3.5 font-semibold text-ink">{s.product.name}</td>
                  <td className="px-4 py-3.5 font-mono text-[14px] text-graphite">{s.product.sku}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{categoryById[s.product.category].short}</td>
                  <td className="tabular px-4 py-3.5 whitespace-nowrap">{s.product.widthMm} mm</td>
                  <td className="tabular px-4 py-3.5 whitespace-nowrap">{s.product.thicknessMm} mm</td>
                  <td className="tabular px-4 py-3.5 text-right font-semibold text-ink">{s.availableRollCount}</td>
                  <td className="tabular px-4 py-3.5 text-right whitespace-nowrap">{fmtM(s.availableLength)}</td>
                  <td className="px-4 py-3.5"><StatusPill status={s.status} /></td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" variant="secondary" onClick={() => setSelected(s.product.id)}>Rolls</Button>
                      <Button size="sm" variant="ghost" disabled={s.availableRollCount === 0} onClick={() => navigate(`/employee/cutting?product=${s.product.id}`)} aria-label={`Cut ${s.product.name}`}>
                        <Scissors size={16} /> Cut
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* mobile cards */}
        <ul className="divide-y divide-silver-100 md:hidden">
          {pg.rows.map((s) => (
            <li key={s.product.id}>
              <button onClick={() => setSelected(s.product.id)} className="flex w-full flex-col gap-3 p-4 text-left">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[16px] font-semibold text-ink">{s.product.name}</p>
                    <p className="font-mono text-[13.5px] text-graphite-500">{s.product.sku}</p>
                  </div>
                  <StatusPill status={s.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-[14px]">
                  <span><span className="block text-graphite-500">Size</span>{s.product.widthMm} × {s.product.thicknessMm} mm</span>
                  <span><span className="block text-graphite-500">Rolls</span><b className="text-ink">{s.availableRollCount}</b></span>
                  <span><span className="block text-graphite-500">Length</span>{fmtM(s.availableLength, 0)}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className="px-6 py-16 text-center text-[16px] text-graphite-500">No products match these filters.</p>}
        <div className="border-t border-silver-100 p-4">
          <Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={rows.length} pageSize={15} />
        </div>
      </section>

      {selected && <RollDrawer productId={selected} onClose={() => setSelected(null)} />}
    </>
  )
}

function Stat({ icon: Icon, label, value, unit, sub, alert, onClick }: { icon: typeof Boxes; label: string; value: string; unit?: string; sub: string; alert?: boolean; onClick?: () => void }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick} className={cx('relative overflow-hidden rounded-2xl border bg-white p-5 text-left md:p-6', alert ? 'border-red/25 transition-colors hover:border-red/50' : 'border-silver-200')}>
      <div className="flex items-center justify-between">
        <p className="text-[14.5px] font-semibold text-graphite-500">{label}</p>
        <span className={cx('grid size-10 place-items-center rounded-xl', alert ? 'bg-red text-white' : 'metal text-ink')}>
          <Icon size={19} />
        </span>
      </div>
      <p className={cx('font-display tabular mt-4 text-[32px] leading-none font-extrabold md:text-[40px]', alert ? 'text-red' : 'text-ink')}>
        {value}
        {unit && <span className="ml-1.5 text-[18px] font-bold text-graphite-500">{unit}</span>}
      </p>
      <p className="mt-2 text-[14px] text-graphite-500">{sub}</p>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-silver-200 to-transparent" />
    </Comp>
  )
}

export function RollDrawer({ productId, onClose }: { productId: string; onClose: () => void }) {
  const { stockById, vendorById, markDamaged, mutating } = useStore()
  const s = stockById.get(productId)
  const [confirmDamage, setConfirmDamage] = useState<string | null>(null)
  const [damageErr, setDamageErr] = useState<string | null>(null)
  if (!s) return null
  const cat = categoryById[s.product.category]
  const rolls = [...s.rolls].sort((a, b) => (a.status === b.status ? remainingOf(b) - remainingOf(a) : a.status === 'available' ? -1 : 1))
  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={`Rolls for ${s.product.name}`}>
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col bg-paper-50 shadow-2xl">
        <div className="brushed-light border-b border-silver-200 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[14px] text-graphite-500">{s.product.sku}</p>
              <h2 className="mt-1 text-[22px] leading-snug font-bold text-ink">{s.product.name}</h2>
              <p className="mt-1 text-[15px] text-graphite-500">{cat.short} · {s.product.widthMm} mm × {s.product.thicknessMm} mm · {s.product.brand}</p>
            </div>
            <button onClick={onClose} className="rounded-lg p-2 text-graphite-500 hover:bg-black/5" aria-label="Close"><X size={20} /></button>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-white p-3.5 ring-1 ring-silver-200"><p className="text-[13.5px] text-graphite-500">Available rolls</p><p className="text-[22px] font-bold text-ink">{s.availableRollCount}</p></div>
            <div className="rounded-xl bg-white p-3.5 ring-1 ring-silver-200"><p className="text-[13.5px] text-graphite-500">Length</p><p className="text-[22px] font-bold text-ink">{fmtM(s.availableLength, 0)}</p></div>
            <div className="rounded-xl bg-white p-3.5 ring-1 ring-silver-200"><p className="text-[13.5px] text-graphite-500">Min level</p><p className="text-[22px] font-bold text-ink">{s.product.minStockRolls}</p></div>
          </div>
        </div>
        <ul className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-5">
          {rolls.map((r) => {
            const rem = remainingOf(r)
            const usable = r.status === 'available' && rem > 0
            return (
              <li key={r.id} className={cx('rounded-2xl border bg-white p-4', usable ? 'border-silver-200' : 'border-dashed border-silver-200 opacity-70')}>
                <div className="flex items-center gap-4">
                  <TapeRoll tone={cat.tone} size={74} fill={rem / r.originalLength} tail={false} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[15px] font-semibold text-ink">{r.rollId ?? r.id}</p>
                      <span className={cx('rounded-md px-2 py-0.5 text-[12.5px] font-semibold', r.status === 'available' ? 'bg-ok/10 text-ok' : r.status === 'damaged' ? 'bg-red/10 text-red' : 'bg-graphite/8 text-graphite-500')}>
                        {r.status === 'available' ? (r.consumedLength > 0 ? 'Partially used' : 'Full roll') : r.status === 'damaged' ? 'Damaged' : 'Depleted'}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-silver-100">
                      <div className={cx('h-full rounded-full', r.status === 'damaged' ? 'bg-red/50' : 'bg-graphite')} style={{ width: `${(rem / r.originalLength) * 100}%` }} />
                    </div>
                    <p className="mt-1.5 text-[14px] text-graphite-500">
                      <b className="text-ink">{fmtM(rem)}</b> of {fmtM(r.originalLength, 0)} · {vendorById.get(r.vendorId)?.name}
                    </p>
                    <p className="text-[13.5px] text-graphite-500">{r.location} · Received {fmtDate(r.receivedAt)}</p>
                  </div>
                </div>
                {usable && (
                  <div className="mt-3 flex gap-2 border-t border-silver-100 pt-3">
                    <Link to={`/employee/cutting?product=${s.product.id}&roll=${r.id}`} onClick={onClose} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red px-3.5 text-[14px] font-semibold text-white hover:bg-red-600">
                      <Scissors size={15} /> Cut from roll
                    </Link>
                    {confirmDamage === r.id ? (
                      <span className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={mutating}
                          onClick={async () => {
                            setDamageErr(null)
                            const res = await markDamaged(r.id, 'Reported damaged from inventory')
                            if (!res.ok) setDamageErr(res.error)
                            else setConfirmDamage(null)
                          }}
                        >
                          {mutating ? 'Saving…' : 'Confirm damaged'}
                        </Button>
                        <Button size="sm" variant="ghost" disabled={mutating} onClick={() => setConfirmDamage(null)}>Cancel</Button>
                      </span>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => { setDamageErr(null); setConfirmDamage(r.id) }}>Report damage</Button>
                    )}
                  </div>
                )}
                {confirmDamage === r.id && damageErr && <p className="mt-2 text-[13px] font-medium text-red">{damageErr}</p>}
              </li>
            )
          })}
          {rolls.length === 0 && <p className="py-10 text-center text-[15px] text-graphite-500">No rolls recorded for this product yet.</p>}
        </ul>
      </aside>
    </div>
  )
}
