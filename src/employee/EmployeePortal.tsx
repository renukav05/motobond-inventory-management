import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Bell, Boxes, History, PackagePlus, Scissors } from 'lucide-react'
import { Logo } from '@/components/brand'
import { cx, fmtM } from '@/lib/format'
import { Link, navigate } from '@/lib/router'
import { useStore } from '@/lib/store'
import Inventory from './Inventory'
import AddStock from './AddStock'
import Cutting from './Cutting'
import StockHistory from './StockHistory'

const TABS = [
  { id: '', label: 'Inventory', icon: Boxes },
  { id: 'add-stock', label: 'Add Stock', icon: PackagePlus },
  { id: 'cutting', label: 'Tape Cutting', icon: Scissors },
  { id: 'history', label: 'Stock History', icon: History },
]

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

export default function EmployeePortal({ segments }: { segments: string[] }) {
  const tab = segments[0] ?? ''
  const now = useNow()
  const { loading, error, refresh } = useStore()

  // Alt+1…4 jumps between stations for fast keyboard operation
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!e.altKey) return
      const i = Number(e.key) - 1
      if (i >= 0 && i < TABS.length) {
        e.preventDefault()
        navigate(`/employee${TABS[i].id ? '/' + TABS[i].id : ''}`)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  return (
    <div className="min-h-screen bg-paper text-graphite">
      <header className="sticky top-0 z-40 border-b border-silver-200 bg-paper-50/92 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1560px] items-center gap-4 px-4 md:px-8">
          <Link to="/" aria-label="Back to website" className="shrink-0">
            <Logo tone="light" className="max-sm:hidden" />
            <Logo tone="light" compact className="sm:hidden" />
          </Link>
          <span className="mx-1 hidden h-8 w-px bg-silver-200 md:block" />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-bold text-ink md:text-[18px]">Employee Workspace</p>
            <p className="hidden text-[13.5px] text-graphite-500 md:block">Stores and cutting · Chakan plant</p>
          </div>
          <div className="ml-auto flex items-center gap-2 md:gap-3">
            <div className="hidden text-right lg:block">
              <p className="tabular font-mono text-[17px] font-semibold text-ink">{now.toLocaleTimeString('en-GB')}</p>
              <p className="text-[13.5px] text-graphite-500">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <span className="mx-1 hidden h-8 w-px bg-silver-200 lg:block" />
            <Notifications />
            <div className="hidden items-center gap-3 rounded-xl border border-silver-200 bg-white py-1.5 pr-4 pl-1.5 sm:flex">
              <span className="metal grid size-9 place-items-center rounded-lg text-[14px] font-bold text-ink">RK</span>
              <span className="leading-tight">
                <span className="block text-[14.5px] font-semibold text-ink">Ravi Kumar</span>
                <span className="text-[13px] text-graphite-500">Stores operator</span>
              </span>
            </div>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-[1560px] items-center gap-1 px-4 md:flex md:px-8" aria-label="Workspace">
          {TABS.map((t, i) => {
            const active = tab === t.id
            return (
              <Link
                key={t.id}
                to={`/employee${t.id ? '/' + t.id : ''}`}
                className={cx(
                  'group relative flex h-13 items-center gap-2.5 px-4 text-[15.5px] font-semibold whitespace-nowrap transition-colors',
                  active ? 'text-ink' : 'text-graphite-500 hover:text-ink',
                )}
              >
                <t.icon size={19} className={active ? 'text-red' : ''} />
                {t.label}
                <kbd className="hidden rounded border border-silver-200 bg-white px-1.5 font-mono text-[11.5px] text-graphite-500 lg:inline">Alt {i + 1}</kbd>
                <span className={cx('absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-red transition-transform', active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50')} />
              </Link>
            )
          })}
          <Link to="/" className="ml-auto flex items-center gap-2 text-[14.5px] font-medium text-graphite-500 hover:text-ink">
            <ArrowLeft size={16} /> Website
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1560px] px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-16">
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red/30 bg-red/5 px-4 py-3 text-[14.5px] text-red">
            <span>Unable to sync with backend API: {error}</span>
            <button type="button" onClick={() => void refresh()} className="rounded-lg bg-red px-3 py-1.5 text-[13.5px] font-semibold text-white hover:bg-red-600">Retry</button>
          </div>
        )}
        {loading ? (
          <div className="rounded-2xl border border-silver-200 bg-white p-10 text-center text-[15.5px] text-graphite-500">Loading inventory from MongoDB…</div>
        ) : (
          <>
            {tab === '' && <Inventory />}
            {tab === 'add-stock' && <AddStock />}
            {tab === 'cutting' && <Cutting />}
            {tab === 'history' && <StockHistory />}
          </>
        )}
      </main>

      {/* mobile station bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-silver-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Workspace">
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <Link key={t.id} to={`/employee${t.id ? '/' + t.id : ''}`} className={cx('flex flex-col items-center gap-1 py-2.5 text-[12.5px] font-semibold', active ? 'text-red' : 'text-graphite-500')}>
              <t.icon size={22} />
              {t.label.replace('Tape ', '').replace('Stock ', '')}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

function Notifications() {
  const { stock } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const alerts = stock.filter((s) => s.product.active && s.status !== 'in-stock').sort((a, b) => a.availableRollCount - b.availableRollCount)
  useEffect(() => {
    if (!open) return
    const on = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [open])
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="relative grid size-11 place-items-center rounded-xl border border-silver-200 bg-white text-graphite transition-colors hover:border-silver" aria-label={`${alerts.length} stock alerts`}>
        <Bell size={20} />
        {alerts.length > 0 && <span className="absolute -top-1.5 -right-1.5 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-red px-1 text-[12px] font-bold text-white ring-2 ring-paper-50">{alerts.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-silver-200 bg-white shadow-[0_24px_60px_-20px_rgba(17,19,21,0.35)]">
          <div className="flex items-center justify-between border-b border-silver-100 px-5 py-4">
            <p className="text-[16px] font-bold text-ink">Stock alerts</p>
            <span className="text-[13.5px] text-graphite-500">{alerts.length} products</span>
          </div>
          <ul className="scrollbar-thin max-h-[360px] overflow-y-auto">
            {alerts.slice(0, 8).map((a) => (
              <li key={a.product.id} className="flex items-start gap-3 border-b border-silver-100 px-5 py-3.5 last:border-0">
                <span className={cx('mt-1.5 size-2.5 shrink-0 rounded-full', a.status === 'out' ? 'bg-red' : 'bg-warn')} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-ink">{a.product.name}</p>
                  <p className="text-[13.5px] text-graphite-500">
                    {a.product.sku} · {a.availableRollCount} of {a.product.minStockRolls} min rolls · {fmtM(a.availableLength, 0)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/employee/add-stock" onClick={() => setOpen(false)} className="block bg-paper-50 px-5 py-3.5 text-center text-[14.5px] font-semibold text-red hover:bg-paper">
            Receive new stock
          </Link>
        </div>
      )}
    </div>
  )
}
