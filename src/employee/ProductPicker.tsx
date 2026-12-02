import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { categoryById } from '@/data/seed'
import type { ProductStock } from '@/data/types'
import { cx } from '@/lib/format'

/** Searchable product combobox used by receiving and cutting stations. */
export default function ProductPicker({ options, value, onChange, invalid, id }: { options: ProductStock[]; value: string; onChange: (id: string) => void; invalid?: boolean; id?: string }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const sel = options.find((o) => o.product.id === value)
  const list = useMemo(() => {
    const ql = q.toLowerCase()
    return options.filter((o) => !ql || o.product.name.toLowerCase().includes(ql) || o.product.sku.toLowerCase().includes(ql)).slice(0, 50)
  }, [options, q])
  useEffect(() => {
    if (!open) return
    const on = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [open])
  const choose = (pid: string) => {
    onChange(pid)
    setOpen(false)
    setQ('')
  }
  return (
    <div ref={ref} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cx('flex min-h-12 w-full items-center gap-3 rounded-lg border bg-white px-3.5 py-2 text-left transition-colors hover:border-silver', invalid ? 'border-red ring-3 ring-red/15' : 'border-silver-200', open && 'border-red ring-3 ring-red/15')}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {sel ? (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold text-ink">{sel.product.name}</span>
            <span className="font-mono text-[13px] text-graphite-500">{sel.product.sku} · {categoryById[sel.product.category].short}</span>
          </span>
        ) : (
          <span className="flex-1 text-[15px] text-graphite-500/70">Search and select a tape product</span>
        )}
        <ChevronDown size={18} className="shrink-0 text-graphite-500" />
      </button>
      {open && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-silver-200 bg-white shadow-[0_24px_60px_-20px_rgba(17,19,21,0.35)]">
          <div className="relative border-b border-silver-100 p-2">
            <Search size={17} className="absolute top-1/2 left-5 -translate-y-1/2 text-graphite-500" />
            <input
              autoFocus
              value={q}
              onChange={(e) => { setQ(e.target.value); setHi(0) }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(list.length - 1, h + 1)) }
                if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)) }
                if (e.key === 'Enter' && list[hi]) { e.preventDefault(); choose(list[hi].product.id) }
                if (e.key === 'Escape') setOpen(false)
              }}
              placeholder="Type a name or SKU"
              className="h-11 w-full rounded-lg bg-paper-50 pr-3 pl-10 text-[15px] outline-none"
            />
          </div>
          <ul role="listbox" className="scrollbar-thin max-h-[320px] overflow-y-auto p-1.5">
            {list.map((o, i) => (
              <li key={o.product.id}>
                <button type="button" role="option" aria-selected={o.product.id === value} onMouseEnter={() => setHi(i)} onClick={() => choose(o.product.id)} className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left', hi === i && 'bg-paper')}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{o.product.name}</span>
                    <span className="font-mono text-[13px] text-graphite-500">{o.product.sku}</span>
                  </span>
                  <span className="shrink-0 text-right text-[13px] text-graphite-500">{o.availableRollCount} rolls</span>
                  {o.product.id === value && <Check size={16} className="text-red" />}
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-3 py-6 text-center text-[14.5px] text-graphite-500">No matching products</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
