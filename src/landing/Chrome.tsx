import { useEffect, useState } from 'react'
import { ArrowUpRight, Mail, MapPin, Menu, Phone, X } from 'lucide-react'
import { Logo, SocialIcon } from '@/components/brand'
import { CATEGORIES } from '@/data/seed'
import { cx } from '@/lib/format'
import { currentPath, Link, navigate } from '@/lib/router'

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'products', label: 'Products' },
  { id: 'industries', label: 'Industries' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'partners', label: 'Partners' },
  { id: 'contact', label: 'Contact' },
]

const PENDING = 'motobond.pendingSection'

/** Scroll to a landing section, navigating home first when on another page. */
export function goToSection(id: string) {
  if (currentPath() !== '/') {
    sessionStorage.setItem(PENDING, id)
    navigate('/')
    return
  }
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function consumePendingSection() {
  const id = sessionStorage.getItem(PENDING)
  if (!id) return
  sessionStorage.removeItem(PENDING)
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
}

export function SiteHeader({ solid = false }: { solid?: boolean }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24)
      if (currentPath() !== '/') return
      let cur = 'home'
      for (const n of NAV) {
        const el = document.getElementById(n.id)
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = n.id
      }
      setActive(cur)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const filled = solid || scrolled
  return (
    <header className={cx('fixed inset-x-0 top-0 z-50 transition-[background,border,backdrop-filter] duration-500', filled ? 'border-b border-white/8 bg-ink/88 backdrop-blur-md' : 'border-b border-transparent bg-transparent')}>
      <div className={cx('mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 transition-[height] duration-500 md:px-10', filled ? 'h-[72px]' : 'h-[88px]')}>
        <button onClick={() => goToSection('home')} aria-label="Motobond Industries home">
          <Logo />
        </button>
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Main">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => goToSection(n.id)}
              className={cx('relative rounded-md px-3.5 py-2 text-[15px] font-medium transition-colors', active === n.id && !solid ? 'text-white' : 'text-silver-200/80 hover:text-white')}
            >
              {n.label}
              <span className={cx('absolute inset-x-3.5 -bottom-0.5 h-0.5 origin-left bg-red transition-transform duration-300', active === n.id && !solid ? 'scale-x-100' : 'scale-x-0')} />
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-2.5 md:flex">
          <Link to="/employee" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 px-4 text-[14.5px] font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/5">
            Employee Portal
          </Link>
          <Link to="/admin" className="metal inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[14.5px] font-semibold text-ink transition hover:brightness-105">
            Admin Portal <ArrowUpRight size={16} />
          </Link>
          <button className="ml-1 rounded-lg p-2 text-white xl:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu />
          </button>
        </div>
        <button className="rounded-lg p-2 text-white md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-ink px-6 py-5 xl:hidden">
          <div className="flex items-center justify-between">
            <Logo />
            <button className="rounded-lg p-2 text-white" onClick={() => setOpen(false)} aria-label="Close menu">
              <X />
            </button>
          </div>
          <nav className="mt-10 flex flex-col">
            {NAV.map((n, i) => (
              <button
                key={n.id}
                onClick={() => {
                  setOpen(false)
                  goToSection(n.id)
                }}
                className="flex items-baseline gap-4 border-b border-white/8 py-4 text-left"
              >
                <span className="font-mono text-[13px] text-red">0{i + 1}</span>
                <span className="font-display text-[28px] font-bold text-white">{n.label}</span>
              </button>
            ))}
          </nav>
          <div className="mt-auto grid grid-cols-2 gap-3">
            <Link to="/employee" className="flex h-13 items-center justify-center rounded-xl border border-white/15 font-semibold text-white">
              Employee Portal
            </Link>
            <Link to="/admin" className="metal flex h-13 items-center justify-center rounded-xl font-semibold text-ink">
              Admin Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="metal-dark relative overflow-hidden text-silver-200">
      <div className="h-1 w-full bg-gradient-to-r from-red via-red to-transparent" />
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 md:px-10 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-6 max-w-sm text-[15.5px] leading-relaxed text-silver">
            Automotive and industrial adhesive tape solutions, stocked and precision-cut to the metre.
          </p>
          <div className="mt-6 flex gap-2">
            {(['linkedin', 'instagram', 'youtube', 'x'] as const).map((s) => (
              <a key={s} href="#" onClick={(e) => e.preventDefault()} aria-label={s} className="grid size-11 place-items-center rounded-lg border border-white/10 text-silver transition-colors hover:border-red hover:text-white">
                <SocialIcon name={s} />
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[15px] font-semibold text-white">Company</p>
          <ul className="mt-4 flex flex-col gap-3 text-[15px]">
            {NAV.map((n) => (
              <li key={n.id}>
                <button onClick={() => goToSection(n.id)} className="text-silver transition-colors hover:text-white">
                  {n.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[15px] font-semibold text-white">Products</p>
          <ul className="mt-4 flex flex-col gap-3 text-[15px]">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link to={`/products/${c.id}`} className="text-silver transition-colors hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[15px] font-semibold text-white">Portals</p>
          <div className="mt-4 flex flex-col gap-3">
            <Link to="/employee" className="group flex items-center justify-between rounded-xl border border-white/10 px-4 py-3.5 transition-colors hover:border-white/30">
              <span>
                <span className="block font-semibold text-white">Employee Portal</span>
                <span className="text-[14px] text-silver">Inventory and tape cutting</span>
              </span>
              <ArrowUpRight size={18} className="text-silver transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link to="/admin" className="group flex items-center justify-between rounded-xl border border-white/10 px-4 py-3.5 transition-colors hover:border-red">
              <span>
                <span className="block font-semibold text-white">Admin Portal</span>
                <span className="text-[14px] text-silver">Control centre and reports</span>
              </span>
              <ArrowUpRight size={18} className="text-silver transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <ul className="mt-6 flex flex-col gap-2.5 text-[14.5px] text-silver">
            <li className="flex gap-2.5"><MapPin size={17} className="mt-0.5 shrink-0 text-red" /> Plot 42, MIDC Chakan, Pune 410501</li>
            <li className="flex gap-2.5"><Mail size={17} className="mt-0.5 shrink-0 text-red" /> sales@motobond.example</li>
            <li className="flex gap-2.5"><Phone size={17} className="mt-0.5 shrink-0 text-red" /> +91 20 0000 0000</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/8">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 px-5 py-6 text-[14px] text-silver md:flex-row md:px-10">
          <p>© {new Date().getFullYear()} Motobond Industries. All rights reserved.</p>
          <p>Contact details shown are placeholders.</p>
        </div>
      </div>
    </footer>
  )
}
