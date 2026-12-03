import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { ProductVisual, TapeRoll } from '@/components/brand'
import { Button, Input, Pagination, paginate } from '@/components/ui'
import { CATEGORIES, categoryById } from '@/data/seed'
import type { CategoryId } from '@/data/types'
import { cx } from '@/lib/format'
import { Link } from '@/lib/router'
import { useStore } from '@/lib/store'
import { goToSection, SiteFooter, SiteHeader } from './Chrome'

export default function CategoryPage({ id }: { id: string }) {
  const cat = categoryById[id as CategoryId] ?? CATEGORIES[0]
  const { products } = useStore()
  const [q, setQ] = useState('')
  const [width, setWidth] = useState<number | 'all'>('all')
  const [page, setPage] = useState(1)
  const list = useMemo(() => products.filter((p) => p.active && p.category === cat.id), [products, cat.id])
  const widths = useMemo(() => [...new Set(list.map((p) => p.widthMm))].sort((a, b) => a - b), [list])
  const filtered = list.filter((p) => (width === 'all' || p.widthMm === width) && (p.name + p.sku).toLowerCase().includes(q.toLowerCase()))
  const pg = paginate(filtered, page, 12)
  const idx = CATEGORIES.findIndex((c) => c.id === cat.id)
  const next = CATEGORIES[(idx + 1) % CATEGORIES.length]

  return (
    <div className="bg-ink text-white">
      <SiteHeader solid />
      <section className="metal-dark relative overflow-hidden pt-32 pb-16 md:pt-40">
        <div className="hairline-grid-dark absolute inset-0" />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-5 md:px-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <button onClick={() => goToSection('products')} className="inline-flex items-center gap-2 text-[15px] font-medium text-silver hover:text-white">
              <ArrowLeft size={17} /> All product families
            </button>
            <p className="mt-8 font-mono text-[14px] text-red">{String(idx + 1).padStart(2, '0')} / 08</p>
            <h1 className="font-display mt-3 text-[44px] leading-[1] font-black md:text-[72px]">{cat.name}</h1>
            <p className="mt-6 max-w-[560px] text-[18px] leading-relaxed text-silver-200/90">{cat.description}</p>
            <ul className="mt-8 flex flex-wrap gap-2">
              {cat.applications.map((a) => (
                <li key={a} className="rounded-full border border-white/15 px-4 py-2 text-[14.5px]">{a}</li>
              ))}
            </ul>
          </div>
          <div className="flex justify-center lg:justify-end">
            <TapeRoll tone={cat.tone} size={420} depth={cat.id === 'protective-film' ? 0.9 : cat.id === 'foam' ? 0.5 : 0.3} />
          </div>
        </div>
        <div className="relative mx-auto mt-10 flex max-w-[1440px] gap-2 overflow-x-auto px-5 pb-1 md:px-10">
          {CATEGORIES.map((c) => (
            <Link key={c.id} to={`/products/${c.id}`} className={cx('shrink-0 rounded-full px-4 py-2 text-[14.5px] font-semibold transition-colors', c.id === cat.id ? 'bg-white text-ink' : 'bg-white/5 text-silver-200 hover:bg-white/10')}>
              {c.short}
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-paper py-16 text-ink md:py-20">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-[30px] font-extrabold md:text-[40px]">{list.length} formats available</h2>
              <p className="mt-2 text-[16px] text-graphite-500">Standard rolls. Any of them can be cut to length on request.</p>
            </div>
            <div className="relative w-full md:w-[360px]">
              <Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-graphite-500" />
              <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search name or SKU" className="pl-10" aria-label="Search products" />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {(['all', ...widths] as const).map((w) => (
              <button key={w} onClick={() => { setWidth(w); setPage(1) }} className={cx('h-10 rounded-lg border px-4 text-[14.5px] font-semibold transition-colors', width === w ? 'border-ink bg-ink text-white' : 'border-silver-200 bg-white hover:border-silver')}>
                {w === 'all' ? 'All widths' : `${w} mm`}
              </button>
            ))}
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pg.rows.map((p) => (
              <article key={p.id} className="group rounded-2xl border border-silver-200 bg-white p-5 transition-[border,box-shadow] hover:border-silver hover:shadow-[0_16px_40px_-24px_rgba(17,19,21,0.35)]">
                <div className="brushed-light -mx-1 mb-4 flex h-36 items-center justify-center overflow-hidden rounded-xl">
                  <ProductVisual product={p} fallbackSize={150} fill={0.7 + (p.widthMm % 5) * 0.06} depth={Math.min(0.9, 0.18 + p.widthMm / 120)} />
                </div>
                <p className="font-mono text-[13px] text-graphite-500">{p.sku}</p>
                <h3 className="mt-1 text-[17px] leading-snug font-bold">{p.name}</h3>
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-silver-100 pt-4 text-[14px]">
                  <div><dt className="text-graphite-500">Width</dt><dd className="font-semibold">{p.widthMm} mm</dd></div>
                  <div><dt className="text-graphite-500">Thick.</dt><dd className="font-semibold">{p.thicknessMm} mm</dd></div>
                  <div><dt className="text-graphite-500">Roll</dt><dd className="font-semibold">{p.standardRollLength} m</dd></div>
                </dl>
              </article>
            ))}
          </div>
          {filtered.length === 0 && <p className="py-16 text-center text-[16px] text-graphite-500">No formats match your search.</p>}
          <div className="mt-8">
            <Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={filtered.length} pageSize={12} />
          </div>
          <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink p-8 text-white md:flex-row md:items-center md:p-10">
            <div>
              <p className="font-display text-[26px] font-bold">Need a custom width or length?</p>
              <p className="mt-2 text-[16px] text-silver">We cut to your specification, usually the same day.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => goToSection('contact')}>Request a quote</Button>
              <Link to={`/products/${next.id}`} className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 px-5 text-[15px] font-semibold hover:bg-white/5">
                Next: {next.short} <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  )
}
