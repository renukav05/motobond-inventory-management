import { useMemo, useState } from 'react'
import { Download, FileText, Printer } from 'lucide-react'
import { BarChart, DonutChart, HBars } from '@/components/charts'
import { Button, Toast } from '@/components/ui'
import { CATEGORIES } from '@/data/seed'
import { api } from '@/lib/api'
import { cx, fmtINR, fmtM, nf } from '@/lib/format'
import { useStore } from '@/lib/store'
import { AdminTitle, Panel } from './AdminPortal'
import { byCategory, CAT_COLORS, monthBuckets, monthly, vendorTotals } from './analytics'
import { Legend } from './Overview'

const TABS = [
  { id: 'valuation', label: 'Inventory valuation' },
  { id: 'consumption', label: 'Consumption' },
  { id: 'purchases', label: 'Purchase history' },
  { id: 'vendors', label: 'Vendor-wise purchases' },
] as const

export default function Reports() {
  const { stock, transactions, vendors, productById } = useStore()
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('valuation')
  const [toast, setToast] = useState<string | null>(null)
  const cats = useMemo(() => byCategory(stock), [stock])
  const m12 = useMemo(() => monthly(transactions, 12), [transactions])
  const vt = useMemo(() => vendorTotals(transactions, vendors), [transactions, vendors])

  const consumptionByCat = useMemo(() => {
    const b = monthBuckets(6)
    const idx = new Map(b.map((x, i) => [x.key, i]))
    const series = CATEGORIES.map((c, i) => ({ name: c.short, color: CAT_COLORS[i], values: new Array(6).fill(0) as number[] }))
    const ci = new Map(CATEGORIES.map((c, i) => [c.id, i]))
    for (const t of transactions) {
      if (t.type !== 'cut') continue
      const i = idx.get(t.at.slice(0, 7))
      const p = productById.get(t.productId)
      if (i === undefined || !p) continue
      series[ci.get(p.category)!].values[i] += -t.lengthDelta
    }
    return { labels: b.map((x) => x.label), series }
  }, [transactions, productById])

  const topConsumed = useMemo(() => {
    const m = new Map<string, number>()
    const since = Date.now() - 90 * 86400000
    for (const t of transactions) if (t.type === 'cut' && new Date(t.at).getTime() > since) m.set(t.productId, (m.get(t.productId) ?? 0) - t.lengthDelta)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, v]) => ({ label: productById.get(id)?.name ?? id, value: v }))
  }, [transactions, productById])

  const exportIt = (fmt: string) => {
    if (fmt === 'CSV') {
      window.open(tab === 'purchases' || tab === 'vendors' ? api.purchases.exportUrl() : api.transactions.exportUrl(), '_blank', 'noopener')
      setToast('CSV export downloaded from backend')
      return
    }
    window.print()
  }
  const totalValue = cats.reduce((a, c) => a + c.value, 0)

  return (
    <>
      <AdminTitle
        title="Reports"
        sub="Valuation, consumption and purchasing analysis"
        actions={
          <>
            <Button variant="secondary" onClick={() => exportIt('CSV')}><Download size={17} /> CSV</Button>
            <Button variant="secondary" onClick={() => exportIt('PDF')}><FileText size={17} /> PDF</Button>
            <Button variant="ghost" onClick={() => window.print()} aria-label="Print"><Printer size={17} /></Button>
          </>
        }
      />
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-white/[0.06] bg-graphite-700 p-1.5">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cx('h-12 shrink-0 flex-1 rounded-xl px-5 text-[15px] font-semibold whitespace-nowrap transition-colors', tab === t.id ? 'metal text-ink' : 'text-silver hover:text-white')}>{t.label}</button>
        ))}
      </div>

      {tab === 'valuation' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
          <Panel title="Value by category" sub={`Total ${fmtINR(totalValue)} at purchase cost`}>
            <DonutChart data={cats.map((c) => ({ label: c.label, value: c.value, color: c.color }))} centerLabel="Inventory value" centerValue={fmtINR(totalValue, true)} />
          </Panel>
          <Panel title="Valuation detail" pad={false}>
            <div className="scrollbar-thin mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-[15px]">
                <thead className="text-left text-[14px] text-silver"><tr>{['Category', 'Products', 'Rolls', 'Length', 'Value', 'Share'].map((h) => <th key={h} className={cx('px-5 py-3 font-semibold', h !== 'Category' && 'text-right')}>{h}</th>)}</tr></thead>
                <tbody>
                  {cats.map((c) => (
                    <tr key={c.id} className="border-t border-white/[0.05]">
                      <td className="px-5 py-3.5"><span className="flex items-center gap-2.5 font-semibold text-white"><span className="size-2.5 rounded-sm" style={{ background: c.color }} />{c.label}</span></td>
                      <td className="tabular px-5 py-3.5 text-right">{c.products}</td>
                      <td className="tabular px-5 py-3.5 text-right">{nf.format(c.rolls)}</td>
                      <td className="tabular px-5 py-3.5 text-right">{fmtM(c.length, 0)}</td>
                      <td className="tabular px-5 py-3.5 text-right font-semibold text-white">{fmtINR(c.value)}</td>
                      <td className="tabular px-5 py-3.5 text-right">{((c.value / (totalValue || 1)) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                  <tr className="border-t border-white/15 font-bold text-white">
                    <td className="px-5 py-3.5">Total</td>
                    <td className="tabular px-5 py-3.5 text-right">{cats.reduce((a, c) => a + c.products, 0)}</td>
                    <td className="tabular px-5 py-3.5 text-right">{nf.format(cats.reduce((a, c) => a + c.rolls, 0))}</td>
                    <td className="tabular px-5 py-3.5 text-right">{fmtM(cats.reduce((a, c) => a + c.length, 0), 0)}</td>
                    <td className="tabular px-5 py-3.5 text-right">{fmtINR(totalValue)}</td>
                    <td className="px-5 py-3.5 text-right">100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {tab === 'consumption' && (
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Panel title="Metres consumed by category" sub="Last six months" action={<Legend items={consumptionByCat.series.slice(0, 4).map((s) => [s.name, s.color])} />}>
            <BarChart labels={consumptionByCat.labels} series={consumptionByCat.series.slice(0, 4)} format={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)))} height={300} />
          </Panel>
          <Panel title="Most consumed products" sub="Metres cut, last 90 days">
            <HBars rows={topConsumed} format={(v) => fmtM(v, 0)} />
          </Panel>
        </div>
      )}

      {tab === 'purchases' && (
        <Panel title="Purchase history" sub="Monthly purchase value and metres received, last 12 months" action={<Legend items={[['Purchase value', '#C9232D']]} />}>
          <BarChart labels={m12.labels} series={[{ name: 'Purchase value', color: '#C9232D', values: m12.purchases }]} format={(v) => fmtINR(v, true)} height={280} />
          <div className="scrollbar-thin mt-6 overflow-x-auto">
            <table className="w-full min-w-[640px] text-[15px]">
              <thead className="text-left text-[14px] text-silver"><tr>{['Month', 'Purchase value', 'Metres received', 'Consumption value', 'Metres consumed'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {m12.labels.map((l, i) => (
                  <tr key={l + i} className="border-t border-white/[0.05]">
                    <td className="px-4 py-3 font-semibold text-white">{l}</td>
                    <td className="tabular px-4 py-3">{fmtINR(m12.purchases[i])}</td>
                    <td className="tabular px-4 py-3">{fmtM(m12.metresIn[i], 0)}</td>
                    <td className="tabular px-4 py-3">{fmtINR(m12.consumption[i])}</td>
                    <td className="tabular px-4 py-3">{fmtM(m12.metresOut[i], 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === 'vendors' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
          <Panel title="Purchase share by vendor" sub="Top ten by value">
            <HBars rows={vt.slice(0, 10).map((v) => ({ label: v.vendor.name, value: v.value }))} format={(v) => fmtINR(v, true)} />
          </Panel>
          <Panel title="Vendor purchase table" pad={false}>
            <div className="scrollbar-thin mt-4 overflow-x-auto">
              <table className="w-full min-w-[620px] text-[15px]">
                <thead className="text-left text-[14px] text-silver"><tr>{['Vendor', 'Rolls', 'Metres', 'Value', 'Share'].map((h) => <th key={h} className={cx('px-5 py-3 font-semibold', h !== 'Vendor' && 'text-right')}>{h}</th>)}</tr></thead>
                <tbody>
                  {vt.map((v) => {
                    const all = vt.reduce((a, x) => a + x.value, 0) || 1
                    return (
                      <tr key={v.vendor.id} className="border-t border-white/[0.05]">
                        <td className="px-5 py-3 font-semibold text-white">{v.vendor.name}</td>
                        <td className="tabular px-5 py-3 text-right">{v.rolls}</td>
                        <td className="tabular px-5 py-3 text-right">{fmtM(v.metres, 0)}</td>
                        <td className="tabular px-5 py-3 text-right font-semibold text-white">{fmtINR(v.value)}</td>
                        <td className="tabular px-5 py-3 text-right">{((v.value / all) * 100).toFixed(1)}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
