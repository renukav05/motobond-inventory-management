import { useId, useState } from 'react'
import { categoryById, getProductImageUrl } from '@/data/seed'
import type { Category, Product, Vendor } from '@/data/types'
import { cx } from '@/lib/format'

/** MOTOBOND logo: a tape roll seen edge-on, cut by a red bond line. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f5f6" />
          <stop offset="0.48" stopColor="#c3c8ce" />
          <stop offset="0.52" stopColor="#9aa1a9" />
          <stop offset="1" stopColor="#dfe2e5" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill={`url(#${id}m)`} />
      <circle cx="20" cy="20" r="12.5" fill="#1b1e21" />
      <circle cx="20" cy="20" r="7" fill="none" stroke="#5b6168" strokeWidth="1.2" />
      <path d="M4 27.5 L36 12.5 L36 17.5 L4 32.5 Z" fill="#C9232D" />
      <circle cx="20" cy="20" r="3" fill="#f1f1ef" />
    </svg>
  )
}

export function Logo({ tone = 'dark', compact = false, className }: { tone?: 'dark' | 'light'; compact?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-3', className)}>
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={cx('font-display text-[19px] font-extrabold tracking-[0.02em]', tone === 'dark' ? 'text-white' : 'text-ink')}>
            MOTOBOND
          </span>
          <span className={cx('mt-1 text-[11px] font-semibold tracking-[0.32em]', tone === 'dark' ? 'text-silver' : 'text-graphite-500')}>
            INDUSTRIES
          </span>
        </span>
      )}
    </span>
  )
}

/**
 * Rendered adhesive tape roll. Pure SVG so it scales crisply and can be
 * driven by data (fill = remaining length ratio).
 */
export function TapeRoll({
  tone,
  size = 200,
  fill = 1,
  depth = 0.28,
  tail = true,
  className,
  rotate = 0,
}: {
  tone: Category['tone']
  size?: number
  fill?: number
  depth?: number
  tail?: boolean
  className?: string
  rotate?: number
}) {
  const id = useId().replace(/:/g, '')
  const R = 46
  const core = 17
  const r = core + 3 + (R - core - 3) * Math.sqrt(Math.max(0.02, Math.min(1, fill)))
  const d = 100 * depth * 0.5
  const rings = Math.max(3, Math.round((r - core) / 2.2))
  return (
    <svg viewBox="0 0 140 120" width={size} height={(size * 120) / 140} className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}f`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor={tone.face} stopOpacity="1" />
          <stop offset="1" stopColor={tone.face} stopOpacity="0.82" />
        </radialGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
        </linearGradient>
        <filter id={`${id}sh`} x="-20%" y="-20%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse cx={70 + d / 2} cy={60 + r + 6} rx={r + d / 2} ry="5" fill="#000" opacity="0.28" filter={`url(#${id}sh)`} />
      <g transform={`rotate(${rotate} ${58} 60)`}>
        {/* side wall */}
        <path d={`M58 ${60 - r} L${58 + d} ${60 - r} A ${r} ${r} 0 0 1 ${58 + d} ${60 + r} L58 ${60 + r} Z`} fill={tone.edge} />
        <path d={`M58 ${60 - r} L${58 + d} ${60 - r} A ${r} ${r} 0 0 1 ${58 + d} ${60 + r} L58 ${60 + r} Z`} fill={`url(#${id}s)`} />
        <circle cx={58 + d} cy={60} r={r} fill={tone.edge} />
        <circle cx={58 + d} cy={60} r={r} fill={`url(#${id}s)`} opacity="0.6" />
        {/* face */}
        <circle cx="58" cy="60" r={r} fill={`url(#${id}f)`} />
        {Array.from({ length: rings }).map((_, i) => (
          <circle key={i} cx="58" cy="60" r={core + 2 + ((r - core - 2) * (i + 1)) / (rings + 1)} fill="none" stroke="#000" strokeOpacity={0.06 + (i % 3) * 0.02} strokeWidth="0.6" />
        ))}
        {tone.liner && <circle cx="58" cy="60" r={r - 0.8} fill="none" stroke={tone.liner} strokeWidth="1.6" />}
        <circle cx="58" cy="60" r={r} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="0.8" />
        {/* core */}
        <circle cx="58" cy="60" r={core} fill={tone.core} />
        <circle cx="58" cy="60" r={core - 3} fill="#0f1012" />
        <circle cx={58 - 1.5} cy={60 - 1.5} r={core - 3} fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="2" />
        {/* highlight */}
        <path d={`M ${58 - r * 0.72} ${60 - r * 0.5} A ${r} ${r} 0 0 1 ${58 + r * 0.2} ${60 - r * 0.97}`} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {tail && (
        <path
          d={`M ${58 + d} ${60 + r - 1} C ${92 + d} ${60 + r + 2}, ${110} ${86}, ${128} ${80 + (r < 30 ? 12 : 6)}`}
          fill="none"
          stroke={tone.edge}
          strokeWidth="7"
          strokeLinecap="butt"
          opacity="0.95"
        />
      )}
    </svg>
  )
}

/** Placeholder vendor logo: distinct geometric mark + typographic wordmark per vendor. */
export function VendorMark({ vendor, tone = 'light', size = 'md' }: { vendor: Vendor; tone?: 'light' | 'dark'; size?: 'sm' | 'md' }) {
  const { shape, initials, style } = vendor.mark
  const fg = tone === 'dark' ? '#e7e8ea' : '#292d32'
  const accent = '#C9232D'
  const s = size === 'sm' ? 30 : 40
  const shapeEl = {
    hex: <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="none" stroke={fg} strokeWidth="2.5" />,
    circle: <circle cx="20" cy="20" r="17" fill={fg} />,
    slash: <path d="M6 34 L22 6 L34 6 L18 34 Z" fill={fg} />,
    diamond: <rect x="8" y="8" width="24" height="24" transform="rotate(45 20 20)" fill="none" stroke={fg} strokeWidth="2.5" />,
    stack: (
      <g fill={fg}>
        <rect x="5" y="7" width="30" height="6" rx="1" />
        <rect x="5" y="17" width="30" height="6" rx="1" opacity="0.7" />
        <rect x="5" y="27" width="30" height="6" rx="1" opacity="0.45" />
      </g>
    ),
    ring: (
      <g>
        <circle cx="20" cy="20" r="16" fill="none" stroke={fg} strokeWidth="5" />
        <circle cx="20" cy="20" r="5" fill={accent} />
      </g>
    ),
    chevron: <path d="M4 10 L20 22 L36 10 L36 20 L20 32 L4 20 Z" fill={fg} />,
    square: <rect x="5" y="5" width="30" height="30" rx="7" fill="none" stroke={fg} strokeWidth="2.5" />,
  }[shape]
  const fillsShape = shape === 'circle'
  const textCls = {
    serif: 'font-serif font-semibold tracking-tight',
    wide: 'font-display font-extrabold tracking-[0.06em] uppercase',
    mono: 'font-mono font-semibold tracking-tight',
    condensed: 'font-bold uppercase tracking-[0.04em] [font-stretch:72%]',
    italic: 'font-bold italic tracking-tight',
  }[style]
  const [first, ...rest] = vendor.name.split(' ')
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap" title={`${vendor.name} — logo placeholder`}>
      <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
        {shapeEl}
        {shape !== 'stack' && shape !== 'slash' && shape !== 'chevron' && (
          <text x="20" y="24.5" textAnchor="middle" fontSize="11" fontWeight="800" fill={fillsShape ? (tone === 'dark' ? '#111315' : '#f1f1ef') : fg} fontFamily="Archivo, sans-serif">
            {initials}
          </text>
        )}
      </svg>
      <span className={cx('leading-none', size === 'sm' ? 'text-[15px]' : 'text-[19px]', textCls)} style={{ color: fg }}>
        {first}
        <span className="font-normal opacity-60"> {rest.join(' ')}</span>
      </span>
    </span>
  )
}

export function SocialIcon({ name }: { name: 'linkedin' | 'instagram' | 'youtube' | 'x' }) {
  const p = {
    linkedin: <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm7 0h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.8-1.7-2.8-1.71 0-1.97 1.33-1.97 2.7V21H10V9.5Z" />,
    instagram: (
      <path d="M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6Zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2ZM17.2 5.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM12 3c-2.4 0-2.7 0-3.7.06C5.6 3.2 3.2 5.5 3.06 8.3 3 9.3 3 9.6 3 12s0 2.7.06 3.7c.14 2.8 2.5 5.1 5.3 5.24 1 .06 1.3.06 3.7.06s2.7 0 3.7-.06c2.8-.14 5.1-2.5 5.24-5.3.06-1 .06-1.3.06-3.7s0-2.7-.06-3.7C20.8 5.5 18.5 3.2 15.7 3.06 14.7 3 14.4 3 12 3Zm0 1.6c2.4 0 2.6 0 3.6.06 2 .1 3.6 1.6 3.7 3.7.06.9.06 1.2.06 3.6s0 2.7-.06 3.6c-.1 2-1.6 3.6-3.7 3.7-.9.06-1.2.06-3.6.06s-2.7 0-3.6-.06c-2-.1-3.6-1.6-3.7-3.7C4.6 14.7 4.6 14.4 4.6 12s0-2.7.06-3.6c.1-2 1.6-3.6 3.7-3.7.9-.06 1.2-.06 3.6-.06Z" />
    ),
    youtube: <path d="M21.6 7.2a2.5 2.5 0 0 0-1.77-1.77C18.27 5 12 5 12 5s-6.27 0-7.83.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.77 1.77C5.73 19 12 19 12 19s6.27 0 7.83-.43a2.5 2.5 0 0 0 1.77-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" />,
    x: <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z" />,
  }[name]
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
      {p}
    </svg>
  )
}

function resolvePublicAsset(url: string): string {
  if (/^(https?:|data:|blob:)/i.test(url)) return url
  const base = import.meta.env.BASE_URL || '/'
  return `${base.replace(/\/$/, '')}/${url.replace(/^\//, '')}`
}

/**
 * Renders a product's image (API `imageUrl` or local category asset) and falls
 * back to the crisp SVG `TapeRoll` graphic if an image fails to load.
 */
export function ProductVisual({
  product,
  fallbackSize = 150,
  fill = 0.85,
  depth = 0.28,
  className,
}: {
  product: Pick<Product, 'name' | 'category' | 'imageUrl'>
  fallbackSize?: number
  fill?: number
  depth?: number
  className?: string
}) {
  const [broken, setBroken] = useState(false)
  const cat = categoryById[product.category]
  const src = resolvePublicAsset(getProductImageUrl(product))

  if (broken) {
    return <TapeRoll tone={cat.tone} size={fallbackSize} fill={fill} depth={depth} tail={false} />
  }

  return (
    <img
      src={src}
      alt={product.name}
      loading="lazy"
      onError={() => setBroken(true)}
      className={cx('h-full w-full object-cover', className)}
    />
  )
}
