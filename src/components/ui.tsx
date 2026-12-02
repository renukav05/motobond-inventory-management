import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { StockStatus, TxType } from '@/data/types'
import { cx } from '@/lib/format'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'metal'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-red text-white hover:bg-red-600 active:bg-red-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
  secondary:
    'bg-white text-ink border border-silver-200 hover:border-silver hover:bg-paper-50 dark:bg-graphite-600 dark:text-white dark:border-white/10 dark:hover:bg-graphite-500',
  ghost: 'text-graphite hover:bg-black/5 dark:text-silver-200 dark:hover:bg-white/5',
  danger: 'bg-transparent text-red border border-red/40 hover:bg-red hover:text-white',
  metal: 'metal text-ink border border-white/40 hover:brightness-105',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[14px] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-[15px] gap-2 rounded-lg',
  lg: 'h-14 px-7 text-[16px] gap-2.5 rounded-xl',
}

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: { variant?: Variant; size?: Size } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap transition-[background,color,border,filter,transform] duration-200 disabled:cursor-not-allowed disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function StatusPill({ status }: { status: StockStatus }) {
  const map = {
    'in-stock': { label: 'In stock', cls: 'bg-ok/10 text-ok dark:bg-ok/15 dark:text-[#6fd39d]', dot: 'bg-ok' },
    low: { label: 'Low stock', cls: 'bg-warn/12 text-[#9a6908] dark:bg-warn/15 dark:text-[#f0b648]', dot: 'bg-warn' },
    out: { label: 'Out of stock', cls: 'bg-red/10 text-red dark:bg-red/20 dark:text-[#ff6b73]', dot: 'bg-red' },
  }[status]
  return (
    <span className={cx('inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap', map.cls)}>
      <span className={cx('size-2 rounded-full', map.dot)} />
      {map.label}
    </span>
  )
}

export const txMeta: Record<TxType, { label: string; cls: string; dot: string }> = {
  receipt: { label: 'Stock received', cls: 'bg-ok/10 text-ok dark:text-[#6fd39d]', dot: '#2f8f5b' },
  cut: { label: 'Tape cut', cls: 'bg-graphite/8 text-graphite dark:bg-white/8 dark:text-silver-100', dot: '#AEB4BC' },
  adjustment: { label: 'Adjustment', cls: 'bg-warn/12 text-[#9a6908] dark:text-[#f0b648]', dot: '#c98a12' },
  damaged: { label: 'Damaged', cls: 'bg-red/10 text-red dark:text-[#ff6b73]', dot: '#C9232D' },
}

export function TxBadge({ type }: { type: TxType }) {
  const m = txMeta[type]
  return <span className={cx('inline-flex items-center rounded-md px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap', m.cls)}>{m.label}</span>
}

const fieldBase =
  'w-full h-12 rounded-lg border bg-white px-3.5 text-[15px] text-ink placeholder:text-graphite-500/60 transition-colors outline-none border-silver-200 hover:border-silver focus:border-red focus:ring-3 focus:ring-red/15 dark:bg-ink dark:text-white dark:border-white/10 dark:hover:border-white/25 dark:placeholder:text-silver/40'

export function Field({ label, hint, error, children, className, htmlFor }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <label htmlFor={htmlFor} className="text-[14px] font-semibold text-graphite dark:text-silver-200">
        {label}
      </label>
      {children}
      {error ? <p className="text-[13.5px] font-medium text-red dark:text-[#ff6b73]">{error}</p> : hint ? <p className="text-[13.5px] text-graphite-500 dark:text-silver/70">{hint}</p> : null}
    </div>
  )
}

export function Input({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...rest} className={cx(fieldBase, invalid && 'border-red! ring-3 ring-red/15', className)} />
}
export function Select({ className, children, invalid, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select {...rest} className={cx(fieldBase, 'cursor-pointer appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 stroke=%27%23787e86%27 stroke-width=%272%27%3E%3Cpath d=%27m4 6 4 4 4-4%27/%3E%3C/svg%3E")] bg-[position:right_14px_center] bg-no-repeat pr-10', invalid && 'border-red!', className)}>
      {children}
    </select>
  )
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(fieldBase, 'h-auto min-h-28 py-3', className)} />
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', on)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:bg-graphite dark:text-white', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-start justify-between gap-4 border-b border-silver-100 px-6 py-5 dark:border-white/8">
          <h2 className="text-[20px] font-bold text-ink dark:text-white">{title}</h2>
          <button onClick={onClose} className="-mr-2 rounded-lg p-2 text-graphite-500 hover:bg-black/5 dark:text-silver dark:hover:bg-white/5" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="scrollbar-thin overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-silver-100 px-6 py-4 dark:border-white/8">{footer}</div>}
      </div>
    </div>
  )
}

export function Pagination({ page, pageCount, onPage, total, pageSize }: { page: number; pageCount: number; onPage: (p: number) => void; total: number; pageSize: number }) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  const pages: (number | '…')[] = []
  for (let i = 1; i <= pageCount; i++) {
    if (i === 1 || i === pageCount || Math.abs(i - page) <= 1) pages.push(i)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  const btn = 'grid h-10 min-w-10 place-items-center rounded-lg px-2 text-[14px] font-semibold transition-colors'
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-[14px] text-graphite-500 dark:text-silver">
        Showing <span className="font-semibold text-ink dark:text-white">{from}–{to}</span> of {total}
      </p>
      <div className="flex items-center gap-1">
        <button className={cx(btn, 'hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/5')} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft size={18} />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="px-1 text-graphite-500">…</span>
          ) : (
            <button key={p} onClick={() => onPage(p)} className={cx(btn, p === page ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'hover:bg-black/5 dark:hover:bg-white/5')}>
              {p}
            </button>
          ),
        )}
        <button className={cx(btn, 'hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/5')} disabled={page >= pageCount} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  )
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, 3800)
    return () => clearTimeout(t)
  }, [message, onDone])
  if (!message) return null
  return (
    <div className="fixed bottom-24 left-1/2 z-[120] -translate-x-1/2 rounded-xl bg-ink px-5 py-3.5 text-[15px] font-medium text-white shadow-2xl ring-1 ring-white/10 md:bottom-8" role="status">
      <span className="mr-2 inline-block size-2 rounded-full bg-[#6fd39d] align-middle" />
      {message}
    </div>
  )
}

/** Small helper to paginate arrays */
export function paginate<T>(rows: T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(rows.length / size))
  const p = Math.min(page, pageCount)
  return { rows: rows.slice((p - 1) * size, p * size), pageCount, page: p }
}
