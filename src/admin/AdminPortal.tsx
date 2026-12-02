import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeftRight,
  Boxes,
  ChartColumn,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  Menu,
  PanelLeft,
  Search,
  Settings,
  ShoppingCart,
  Tag,
  TriangleAlert,
  Truck,
  X,
} from 'lucide-react'
import { Logo, LogoMark } from '@/components/brand'
import { cx } from '@/lib/format'
import { Link, navigate } from '@/lib/router'
import { useStore } from '@/lib/store'
import Overview from './Overview'
import { ProductDetail, Products } from './Products'
import { VendorDetail, Vendors } from './Vendors'
import { AdminInventory, LowStock, Movements, Purchases } from './Stock'
import Reports from './Reports'
import SettingsPage from './Settings'

const NAV = [
  { group: 'Command', items: [{ id: '', label: 'Overview', icon: LayoutDashboard }] },
  {
    group: 'Stock',
    items: [
      { id: 'inventory', label: 'Inventory', icon: Boxes },
      { id: 'movements', label: 'Stock Movements', icon: ArrowLeftRight },
      { id: 'alerts', label: 'Low Stock Alerts', icon: TriangleAlert },
    ],
  },
  {
    group: 'Catalogue',
    items: [
      { id: 'products', label: 'Product Management', icon: Tag },
      { id: 'vendors', label: 'Vendor Management', icon: Truck },
      { id: 'purchases', label: 'Purchases', icon: ShoppingCart },
    ],
  },
  { group: 'Insight', items: [{ id: 'reports', label: 'Reports', icon: ChartColumn }] },
  { group: 'System', items: [{ id: 'settings', label: 'Settings', icon: Settings }] },
]
const FLAT = NAV.flatMap((g) => g.items)

export function Panel({ title, sub, action, children, className, pad = true }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('rounded-2xl border border-white/[0.06] bg-graphite-700', className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 md:px-6 md:pt-6">
          <div>
            {title && <h2 className="text-[17px] font-bold text-white md:text-[18px]">{title}</h2>}
            {sub && <p className="mt-1 text-[14px] text-silver">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={pad ? 'p-5 md:p-6' : ''}>{children}</div>
    </section>
  )
}

export function AdminTitle({ title, sub, actions, back }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <div className="mb-7">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1.5 text-[14.5px] font-medium text-silver hover:text-white">
          <ChevronRight size={16} className="rotate-180" /> {back.label}
        </Link>
      )}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-[30px] leading-tight font-extrabold text-white md:text-[40px]">{title}</h1>
          {sub && <p className="mt-1.5 text-[16px] text-silver">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
    </div>
  )
}

export default function AdminPortal({ segments }: { segments: string[] }) {
  const [section = '', id] = segments
  const { stock, loading, error, refresh } = useStore()
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [palette, setPalette] = useState(false)
  const alertCount = useMemo(() => stock.filter((s) => s.product.active && s.status !== 'in-stock').length, [stock])
  const current = FLAT.find((n) => n.id === section) ?? FLAT[0]

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  useEffect(() => setMobile(false), [section, id])

  const sidebar = (isMobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cx('flex h-[76px] items-center border-b border-white/[0.06]', collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-5')}>
        <Link to="/" aria-label="Website">{collapsed && !isMobile ? <LogoMark /> : <Logo />}</Link>
        {isMobile && <button onClick={() => setMobile(false)} className="rounded-lg p-2 text-silver" aria-label="Close menu"><X /></button>}
      </div>
      {(!collapsed || isMobile) && (
        <div className="mx-4 mt-5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3">
          <p className="text-[13px] text-silver">Control centre</p>
          <p className="text-[15px] font-semibold text-white">Chakan plant · Main stores</p>
        </div>
      )}
      <nav className="scrollbar-thin mt-4 flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin">
        {NAV.map((g) => (
          <div key={g.group} className="mt-3 first:mt-0">
            {(!collapsed || isMobile) && <p className="px-3 pt-2 pb-1.5 text-[13px] font-semibold text-silver/55">{g.group}</p>}
            {g.items.map((n) => {
              const active = n.id === section
              return (
                <Link
                  key={n.id}
                  to={`/admin${n.id ? '/' + n.id : ''}`}
                  title={n.label}
                  className={cx(
                    'group relative mb-0.5 flex h-12 items-center gap-3 rounded-xl text-[15px] font-medium transition-colors',
                    collapsed && !isMobile ? 'justify-center px-0' : 'px-3',
                    active ? 'bg-gradient-to-r from-white/[0.10] to-white/[0.02] text-white' : 'text-silver hover:bg-white/[0.04] hover:text-white',
                  )}
                >
                  {active && <span className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r bg-red" />}
                  <n.icon size={20} className={active ? 'text-red' : ''} />
                  {(!collapsed || isMobile) && <span className="flex-1">{n.label}</span>}
                  {n.id === 'alerts' && alertCount > 0 && (
                    <span className={cx('grid h-6 min-w-6 place-items-center rounded-full bg-red px-1.5 text-[12px] font-bold text-white', collapsed && !isMobile && 'absolute top-1 right-1 h-5 min-w-5 text-[11px]')}>{alertCount}</span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-white/[0.06] p-3">
        <Link to="/employee" className={cx('flex h-11 items-center gap-3 rounded-xl text-[14.5px] text-silver hover:bg-white/[0.04] hover:text-white', collapsed && !isMobile ? 'justify-center' : 'px-3')} title="Employee Portal">
          <ExternalLink size={18} />
          {(!collapsed || isMobile) && 'Employee Portal'}
        </Link>
        {!isMobile && (
          <button onClick={() => setCollapsed((c) => !c)} className={cx('flex h-11 w-full items-center gap-3 rounded-xl text-[14.5px] text-silver hover:bg-white/[0.04] hover:text-white', collapsed ? 'justify-center' : 'px-3')} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <PanelLeft size={18} />
            {!collapsed && 'Collapse'}
          </button>
        )}
      </div>
    </div>
  )

  let page: ReactNode
  if (section === '') page = <Overview />
  else if (section === 'inventory') page = <AdminInventory />
  else if (section === 'products') page = id ? <ProductDetail id={id} /> : <Products />
  else if (section === 'vendors') page = id ? <VendorDetail id={id} /> : <Vendors />
  else if (section === 'purchases') page = <Purchases />
  else if (section === 'movements') page = <Movements />
  else if (section === 'alerts') page = <LowStock />
  else if (section === 'reports') page = <Reports />
  else page = <SettingsPage />

  return (
    <div className="dark min-h-screen bg-ink text-silver-100">
      <aside className={cx('metal-dark fixed inset-y-0 left-0 z-40 hidden border-r border-white/[0.06] transition-[width] duration-300 lg:block', collapsed ? 'w-[84px]' : 'w-[280px]')}>{sidebar(false)}</aside>
      {mobile && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobile(false)} />
          <aside className="metal-dark absolute inset-y-0 left-0 w-[300px] max-w-[85vw]">{sidebar(true)}</aside>
        </div>
      )}
      <div className={cx('transition-[padding] duration-300', collapsed ? 'lg:pl-[84px]' : 'lg:pl-[280px]')}>
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink/85 backdrop-blur-md">
          <div className="flex h-[76px] items-center gap-3 px-4 md:px-8">
            <button onClick={() => setMobile(true)} className="rounded-lg p-2 text-silver lg:hidden" aria-label="Open menu"><Menu /></button>
            <nav className="hidden min-w-0 items-center gap-2 text-[14.5px] md:flex" aria-label="Breadcrumb">
              <Link to="/admin" className="text-silver hover:text-white">Admin</Link>
              <ChevronRight size={15} className="text-silver/50" />
              <Link to={`/admin/${current.id}`} className={cx(id ? 'text-silver hover:text-white' : 'font-semibold text-white')}>{current.label}</Link>
              {id && (<><ChevronRight size={15} className="text-silver/50" /><span className="truncate font-semibold text-white">{id}</span></>)}
            </nav>
            <button onClick={() => setPalette(true)} className="ml-auto flex h-11 w-full max-w-[380px] items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 text-left text-[15px] text-silver transition-colors hover:border-white/20">
              <Search size={18} />
              <span className="flex-1 truncate">Search products, SKUs, vendors</span>
              <kbd className="hidden rounded-md border border-white/10 px-1.5 font-mono text-[12px] sm:inline">Ctrl K</kbd>
            </button>
            <div className="hidden items-center gap-3 pl-2 md:flex">
              <span className="metal grid size-10 place-items-center rounded-xl text-[14px] font-bold text-ink">MP</span>
              <span className="hidden leading-tight xl:block">
                <span className="block text-[14.5px] font-semibold text-white">Meera Pillai</span>
                <span className="text-[13px] text-silver">Operations admin</span>
              </span>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-4 py-7 md:px-8 md:py-9">
          {error && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red/40 bg-red/15 px-4 py-3 text-[14.5px] text-[#ff8a8f]">
              <span>Unable to sync with backend API: {error}</span>
              <button type="button" onClick={() => void refresh()} className="rounded-lg bg-red px-3 py-1.5 text-[13.5px] font-semibold text-white hover:bg-red-600">Retry</button>
            </div>
          )}
          {loading ? (
            <div className="rounded-2xl border border-white/[0.06] bg-graphite-700 p-10 text-center text-[15.5px] text-silver">Loading inventory from MongoDB…</div>
          ) : (
            page
          )}
        </main>
      </div>
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
    </div>
  )
}

function CommandPalette({ onClose }: { onClose: () => void }) {
  const { products, vendors } = useStore()
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const results = useMemo(() => {
    const ql = q.toLowerCase().trim()
    const pages = FLAT.filter((n) => !ql || n.label.toLowerCase().includes(ql)).map((n) => ({ key: 'n' + n.id, label: n.label, sub: 'Go to page', to: `/admin${n.id ? '/' + n.id : ''}` }))
    if (!ql) return pages
    const ps = products.filter((p) => p.name.toLowerCase().includes(ql) || p.sku.toLowerCase().includes(ql)).slice(0, 6).map((p) => ({ key: p.id, label: p.name, sub: `Product · ${p.sku}`, to: `/admin/products/${p.id}` }))
    const vs = vendors.filter((v) => v.name.toLowerCase().includes(ql) || v.id.toLowerCase().includes(ql)).slice(0, 4).map((v) => ({ key: v.id, label: v.name, sub: `Vendor · ${v.id}`, to: `/admin/vendors/${v.id}` }))
    return [...pages, ...ps, ...vs]
  }, [q, products, vendors])
  const go = (to: string) => {
    navigate(to)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-[2px]" onClick={onClose}>
      <div className="w-full max-w-[620px] overflow-hidden rounded-2xl border border-white/10 bg-graphite shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-5">
          <Search size={20} className="text-silver" />
          <input
            ref={ref}
            value={q}
            onChange={(e) => { setQ(e.target.value); setHi(0) }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(results.length - 1, h + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)) }
              if (e.key === 'Enter' && results[hi]) go(results[hi].to)
            }}
            placeholder="Search products, SKUs, vendors or pages"
            className="h-16 flex-1 bg-transparent text-[17px] text-white outline-none placeholder:text-silver/60"
          />
          <kbd className="rounded-md border border-white/10 px-1.5 font-mono text-[12px] text-silver">Esc</kbd>
        </div>
        <ul className="scrollbar-thin max-h-[50vh] overflow-y-auto p-2">
          {results.map((r, i) => (
            <li key={r.key}>
              <button onMouseEnter={() => setHi(i)} onClick={() => go(r.to)} className={cx('flex w-full items-center justify-between gap-4 rounded-xl px-4 py-3 text-left', hi === i && 'bg-white/[0.06]')}>
                <span className="min-w-0">
                  <span className="block truncate text-[15.5px] font-semibold text-white">{r.label}</span>
                  <span className="text-[13.5px] text-silver">{r.sub}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-silver" />
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-4 py-8 text-center text-[15px] text-silver">No results for “{q}”</li>}
        </ul>
      </div>
    </div>
  )
}
