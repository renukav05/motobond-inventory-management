import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { Button, Field, Input, Pagination, paginate, Select, TxBadge } from '@/components/ui'
import type { TxType } from '@/data/types'
import { api } from '@/lib/api'
import { cx, fmtDate, fmtM, fmtTime } from '@/lib/format'
import { useStore } from '@/lib/store'
import { PageTitle } from './Inventory'
import ProductPicker from './ProductPicker'

const RANGES = [
  { id: '7', label: '7 days' },
  { id: '30', label: '30 days' },
  { id: '90', label: '90 days' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' },
]

export default function StockHistory() {
  const { transactions, productById, vendorById, stock } = useStore()
  const [type, setType] = useState<TxType | 'all'>('all')
  const [range, setRange] = useState('30')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [productId, setProductId] = useState('')
  const [page, setPage] = useState(1)

  const rows = useMemo(() => {
    const now = Date.now()
    const min = range === 'custom' ? (from ? new Date(from).getTime() : 0) : range === 'all' ? 0 : now - Number(range) * 86400000
    const max = range === 'custom' && to ? new Date(to).getTime() + 86400000 : Infinity
    return transactions.filter((t) => {
      const at = new Date(t.at).getTime()
      return (type === 'all' || t.type === type) && at >= min && at < max && (!productId || t.productId === productId)
    })
  }, [transactions, type, range, from, to, productId])
  const pg = paginate(rows, page, 20)
  const summary = useMemo(() => {
    let added = 0
    let used = 0
    for (const t of rows) t.lengthDelta > 0 ? (added += t.lengthDelta) : (used -= t.lengthDelta)
    return { added, used }
  }, [rows])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0, receipt: 0, cut: 0, adjustment: 0, damaged: 0 }
    for (const t of transactions) {
      c.all++
      c[t.type]++
    }
    return c
  }, [transactions])
  const r = () => setPage(1)

  return (
    <>
      <PageTitle
        title="Stock history"
        sub="Every receipt, cut and adjustment, recorded per roll."
        actions={<Button variant="secondary" onClick={() => window.open(api.transactions.exportUrl(), '_blank', 'noopener')}><Download size={18} /> Export CSV</Button>}
      />
      <section className="rounded-2xl border border-silver-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-silver-100 px-3 pt-3">
          {(['all', 'receipt', 'cut', 'adjustment', 'damaged'] as const).map((k) => (
            <button key={k} onClick={() => { setType(k); r() }} className={cx('relative flex h-12 shrink-0 items-center gap-2 px-4 text-[15px] font-semibold transition-colors', type === k ? 'text-ink' : 'text-graphite-500 hover:text-ink')}>
              {{ all: 'All activity', receipt: 'Stock received', cut: 'Tape consumed', adjustment: 'Adjustments', damaged: 'Damaged' }[k]}
              <span className="rounded-md bg-paper px-1.5 text-[12.5px]">{counts[k]}</span>
              {type === k && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-red" />}
            </button>
          ))}
        </div>
        <div className="grid gap-4 border-b border-silver-100 p-4 md:p-5 lg:grid-cols-[1fr_auto]">
          <Field label="Product" htmlFor="h-p">
            <div className="flex gap-2">
              <div className="flex-1"><ProductPicker id="h-p" options={stock} value={productId} onChange={(id) => { setProductId(id); r() }} /></div>
              {productId && <Button variant="ghost" onClick={() => setProductId('')}>Clear</Button>}
            </div>
          </Field>
          <Field label="Date range">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-silver-200 bg-paper-50 p-1">
                {RANGES.map((x) => (
                  <button key={x.id} onClick={() => { setRange(x.id); r() }} className={cx('h-10 rounded-md px-3 text-[14px] font-semibold whitespace-nowrap', range === x.id ? 'bg-white text-ink shadow-sm ring-1 ring-silver-200' : 'text-graphite-500 hover:text-ink')}>
                    {x.label}
                  </button>
                ))}
              </div>
              {range === 'custom' && (
                <span className="flex items-center gap-2">
                  <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); r() }} className="w-[160px]" aria-label="From date" />
                  <span className="text-graphite-500">to</span>
                  <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); r() }} className="w-[160px]" aria-label="To date" />
                </span>
              )}
            </div>
          </Field>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-silver-100 bg-paper-50 px-5 py-3.5 text-[15px]">
          <span><span className="text-graphite-500">Transactions</span> <b className="text-ink">{rows.length}</b></span>
          <span><span className="text-graphite-500">Length added</span> <b className="text-ok">+{fmtM(summary.added, 0)}</b></span>
          <span><span className="text-graphite-500">Length consumed</span> <b className="text-ink">−{fmtM(summary.used, 0)}</b></span>
        </div>

        <div className="scrollbar-thin hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1100px] text-[15px]">
            <thead className="text-left text-[14px] text-graphite-500">
              <tr>
                {['Date and time', 'Type', 'Product', 'Roll ID', 'Vendor', 'Length', 'Employee', 'Details'].map((h) => (
                  <th key={h} className={cx('px-4 py-3.5 font-semibold whitespace-nowrap', h === 'Length' && 'text-right')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pg.rows.map((t) => {
                const p = productById.get(t.productId)
                return (
                  <tr key={t.id} className="border-t border-silver-100 hover:bg-paper-50">
                    <td className="px-4 py-3.5 whitespace-nowrap"><span className="font-semibold text-ink">{fmtDate(t.at)}</span> <span className="text-graphite-500">{fmtTime(t.at)}</span></td>
                    <td className="px-4 py-3.5"><TxBadge type={t.type} /></td>
                    <td className="max-w-[260px] px-4 py-3.5"><p className="truncate font-semibold text-ink">{p?.name}</p><p className="font-mono text-[13px] text-graphite-500">{p?.sku}</p></td>
                    <td className="px-4 py-3.5 font-mono text-[14px]">{t.rollCode ?? t.rollId}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">{t.vendorId ? vendorById.get(t.vendorId)?.name : <span className="text-graphite-500">—</span>}</td>
                    <td className={cx('tabular px-4 py-3.5 text-right font-mono font-semibold whitespace-nowrap', t.lengthDelta > 0 ? 'text-ok' : 'text-ink')}>{t.lengthDelta > 0 ? '+' : '−'}{Math.abs(t.lengthDelta).toFixed(1)} m</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">{t.employee}</td>
                    <td className="max-w-[240px] px-4 py-3.5 text-[14px] text-graphite-500"><span className="line-clamp-2">{[t.reference, t.note].filter(Boolean).join(' · ') || '—'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <ul className="divide-y divide-silver-100 md:hidden">
          {pg.rows.map((t) => {
            const p = productById.get(t.productId)
            return (
              <li key={t.id} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <TxBadge type={t.type} />
                  <span className={cx('font-mono text-[16px] font-bold', t.lengthDelta > 0 ? 'text-ok' : 'text-ink')}>{t.lengthDelta > 0 ? '+' : '−'}{Math.abs(t.lengthDelta).toFixed(1)} m</span>
                </div>
                <p className="mt-2 text-[15.5px] font-semibold text-ink">{p?.name}</p>
                <p className="text-[13.5px] text-graphite-500"><span className="font-mono">{t.rollCode ?? t.rollId}</span> · {t.employee} · {fmtDate(t.at)} {fmtTime(t.at)}</p>
              </li>
            )
          })}
        </ul>
        {rows.length === 0 && <p className="px-6 py-16 text-center text-[16px] text-graphite-500">No transactions for these filters.</p>}
        <div className="border-t border-silver-100 p-4">
          <Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={rows.length} pageSize={20} />
        </div>
      </section>
    </>
  )
}
