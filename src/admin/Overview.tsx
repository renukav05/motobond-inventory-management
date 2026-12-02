import { useMemo } from 'react'
import { ArrowUpRight, Boxes, IndianRupee, Layers, Ruler, TriangleAlert } from 'lucide-react'
import { AreaChart, BarChart, DonutChart, HBars, Sparkline } from '@/components/charts'
import { txMeta } from '@/components/ui'
import { cx, fmtINR, fmtM, nf, timeAgo } from '@/lib/format'
import { Link } from '@/lib/router'
import { useStore } from '@/lib/store'
import { AdminTitle, Panel } from './AdminPortal'
import { byCategory, monthly, vendorTotals, weekly } from './analytics'

export default function Overview() {
  const { stock, transactions, vendors, productById } = useStore()
  const active = useMemo(() => stock.filter((s) => s.product.active), [stock])
  const k = useMemo(() => {
    return {
      products: active.length,
      rolls: active.reduce((a, s) => a + s.availableRollCount, 0),
      length: active.reduce((a, s) => a + s.availableLength, 0),
      value: active.reduce((a, s) => a + s.value, 0),
      low: active.filter((s) => s.status === 'low').length,
      out: active.filter((s) => s.status === 'out').length,
    }
  }, [active])
  const w = useMemo(() => weekly(transactions, 12), [transactions])
  const m = useMemo(() => monthly(transactions, 6), [transactions])
  const cats = useMemo(() => byCategory(stock), [stock])
  const vt = useMemo(() => vendorTotals(transactions, vendors).slice(0, 7), [transactions, vendors])
  const lows = useMemo(() => active.filter((s) => s.status !== 'in-stock').sort((a, b) => a.availableRollCount / (a.product.minStockRolls || 1) - b.availableRollCount / (b.product.minStockRolls || 1)).slice(0, 6), [active])
  const recent = transactions.slice(0, 8)

  const now = new Date()
  return (
    <>
      <AdminTitle
        title="Executive overview"
        sub={`Inventory position as of ${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`}
        actions={
          <Link to="/admin/reports" className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/10 bg-graphite-600 px-5 text-[15px] font-semibold text-white hover:bg-graphite-500">
            Open reports <ArrowUpRight size={17} />
          </Link>
        }
      />

      {/* KPI band */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.06] md:grid-cols-3 xl:grid-cols-5">
        <Kpi icon={Layers} label="Total products" value={nf.format(k.products)} spark={w.inM.map((_, i) => k.products - (11 - i) * 0.3)} />
        <Kpi icon={Boxes} label="Available rolls" value={nf.format(k.rolls)} spark={w.inM} />
        <Kpi icon={Ruler} label="Available length" value={nf.format(Math.round(k.length))} unit="m" spark={w.inM.map((v, i) => v - w.outM[i])} />
        <Kpi icon={IndianRupee} label="Inventory value" value={fmtINR(k.value, true)} spark={m.purchases} hero />
        <Kpi icon={TriangleAlert} label="Low stock products" value={String(k.low + k.out)} sub={`${k.out} out of stock`} alert to="/admin/alerts" className="col-span-2 xl:col-span-1" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Stock movement trend"
          sub="Metres received versus consumed, last 12 weeks"
          action={<Legend items={[['Received', '#AEB4BC'], ['Consumed', '#C9232D']]} />}
        >
          <AreaChart labels={w.labels} series={[{ name: 'Received', color: '#AEB4BC', values: w.inM }, { name: 'Consumed', color: '#C9232D', values: w.outM }]} format={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)))} />
        </Panel>
        <Panel title="Inventory distribution" sub="Share of inventory value by tape category">
          <DonutChart data={cats.map((c) => ({ label: c.label, value: c.value, color: c.color }))} centerLabel="Total value" centerValue={fmtINR(k.value, true)} size={200} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Panel title="Monthly purchases and consumption" sub="Value in ₹, last six months" action={<Legend items={[['Purchases', '#e7e8ea'], ['Consumption', '#C9232D']]} />}>
          <BarChart labels={m.labels} series={[{ name: 'Purchases', color: '#e7e8ea', values: m.purchases }, { name: 'Consumption', color: '#C9232D', values: m.consumption }]} format={(v) => fmtINR(v, true)} />
        </Panel>
        <Panel title="Vendor-wise purchases" sub="Top vendors by purchase value" action={<Link to="/admin/vendors" className="text-[14.5px] font-semibold text-silver hover:text-white">All vendors</Link>}>
          <HBars rows={vt.map((v) => ({ label: v.vendor.name, value: v.value }))} format={(v) => fmtINR(v, true)} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.25fr]">
        <Panel title="Low-stock overview" sub="Lowest coverage against minimum level" action={<Link to="/admin/alerts" className="text-[14.5px] font-semibold text-[#ff6b73] hover:text-white">View all alerts</Link>}>
          <ul className="flex flex-col gap-4">
            {lows.map((s) => {
              const pct = Math.min(1, s.availableRollCount / s.product.minStockRolls)
              return (
                <li key={s.product.id}>
                  <Link to={`/admin/products/${s.product.id}`} className="group block">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-[15px] font-semibold text-white group-hover:underline">{s.product.name}</span>
                      <span className={cx('tabular shrink-0 text-[14px] font-semibold', s.status === 'out' ? 'text-[#ff6b73]' : 'text-[#f0b648]')}>{s.availableRollCount} / {s.product.minStockRolls} rolls</span>
                    </div>
                    <div className="mt-2 flex gap-1">
                      {Array.from({ length: s.product.minStockRolls }).map((_, i) => (
                        <span key={i} className={cx('h-2 flex-1 rounded-sm', i < s.availableRollCount ? (s.status === 'out' ? 'bg-red' : 'bg-[#f0b648]') : 'bg-white/[0.07]')} />
                      ))}
                    </div>
                    <p className="mt-1.5 text-[13.5px] text-silver">{s.product.sku} · {fmtM(s.availableLength, 0)} available · {Math.round(pct * 100)}% of minimum</p>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
        <Panel title="Recent stock movements" action={<Link to="/admin/movements" className="text-[14.5px] font-semibold text-silver hover:text-white">Full timeline</Link>}>
          <ol className="relative">
            {recent.map((t, i) => {
              const p = productById.get(t.productId)
              return (
                <li key={t.id} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < recent.length - 1 && <span className="absolute top-4 bottom-0 left-[7px] w-px bg-white/[0.08]" />}
                  <span className="relative mt-1.5 size-[15px] shrink-0 rounded-full border-[3px] border-graphite-700" style={{ background: txMeta[t.type].dot }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="truncate text-[15px] font-semibold text-white">{txMeta[t.type].label} · {p?.name}</p>
                      <span className={cx('tabular font-mono text-[14px] font-semibold', t.lengthDelta > 0 ? 'text-[#6fd39d]' : 'text-silver-100')}>{t.lengthDelta > 0 ? '+' : '−'}{Math.abs(t.lengthDelta).toFixed(1)} m</span>
                    </div>
                    <p className="text-[13.5px] text-silver">{t.rollCode ?? t.rollId} · {t.employee} · {timeAgo(t.at)}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </Panel>
      </div>
    </>
  )
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="flex flex-wrap gap-4 text-[13.5px] text-silver">
      {items.map(([l, c]) => (
        <span key={l} className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: c }} />
          {l}
        </span>
      ))}
    </div>
  )
}

function Kpi({ icon: Icon, label, value, unit, sub, spark, alert, hero, to, className }: { icon: typeof Boxes; label: string; value: string; unit?: string; sub?: string; spark?: number[]; alert?: boolean; hero?: boolean; to?: string; className?: string }) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[14.5px] font-medium text-silver">{label}</span>
        <Icon size={19} className={alert ? 'text-[#ff6b73]' : hero ? 'text-ink' : 'text-silver/70'} />
      </div>
      <p className={cx('font-display tabular mt-4 text-[30px] leading-none font-extrabold md:text-[36px]', alert ? 'text-[#ff6b73]' : hero ? 'text-ink' : 'text-white')}>
        {value}
        {unit && <span className={cx('ml-1 text-[17px]', hero ? 'text-graphite' : 'text-silver')}>{unit}</span>}
      </p>
      {sub ? <p className="mt-3 text-[14px] text-silver">{sub}</p> : spark ? <Sparkline values={spark} color={hero ? '#292d32' : alert ? '#ff6b73' : '#AEB4BC'} className="mt-3" /> : null}
    </>
  )
  const cls = cx('block p-5 md:p-6', hero ? 'metal' : alert ? 'bg-gradient-to-br from-red/25 to-graphite-700' : 'bg-graphite-700', hero && '[&_span]:text-graphite', to && 'transition-[filter] hover:brightness-125', className)
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>
}
