import { useState } from 'react'
import { cx } from '@/lib/format'

/**
 * Lightweight, dependency-free SVG charts tuned for the dark control centre.
 * Each chart is responsive through its viewBox and exposes hover readouts.
 */

export function DonutChart({ data, size = 220, centerLabel, centerValue }: { data: { label: string; value: number; color: string }[]; size?: number; centerLabel: string; centerValue: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const total = data.reduce((a, d) => a + d.value, 0) || 1
  const R = 80
  const C = 2 * Math.PI * R
  let acc = 0
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <svg viewBox="0 0 200 200" width={size} height={size} className="shrink-0 -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="22" />
        {data.map((d, i) => {
          const len = (d.value / total) * C
          const el = (
            <circle
              key={d.label}
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke={d.color}
              strokeWidth={hover === i ? 28 : 22}
              strokeDasharray={`${Math.max(0, len - 2)} ${C}`}
              strokeDashoffset={-acc}
              className="cursor-pointer transition-[stroke-width] duration-200"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          )
          acc += len
          return el
        })}
        <g className="rotate-90 [transform-origin:100px_100px]">
          <text x="100" y="94" textAnchor="middle" className="fill-silver text-[12px]">
            {hover !== null ? data[hover].label : centerLabel}
          </text>
          <text x="100" y="120" textAnchor="middle" className="fill-white text-[22px] font-bold">
            {hover !== null ? `${Math.round((data[hover].value / total) * 100)}%` : centerValue}
          </text>
        </g>
      </svg>
      <ul className="grid w-full grid-cols-1 gap-x-6 gap-y-2.5 text-[14px] sm:grid-cols-1">
        {data.map((d, i) => (
          <li key={d.label} className={cx('flex items-center justify-between gap-3 rounded-md px-2 py-1 transition-colors', hover === i && 'bg-white/5')} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="flex items-center gap-2.5 text-silver-200">
              <span className="size-2.5 rounded-sm" style={{ background: d.color }} />
              {d.label}
            </span>
            <span className="tabular font-semibold text-white">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BarChart({
  labels,
  series,
  height = 260,
  format = (v: number) => String(Math.round(v)),
  theme = 'dark',
}: {
  labels: string[]
  series: { name: string; color: string; values: number[] }[]
  height?: number
  format?: (v: number) => string
  theme?: 'dark' | 'light'
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = height
  const pad = { l: 56, r: 12, t: 16, b: 34 }
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)))
  const gw = (W - pad.l - pad.r) / labels.length
  const bw = Math.min(26, (gw * 0.62) / series.length)
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  const grid = theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(17,19,21,0.08)'
  const txt = theme === 'dark' ? '#AEB4BC' : '#4a5058'
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} stroke={grid} />
            <text x={pad.l - 10} y={y(max * t) + 4} textAnchor="end" fontSize="12" fill={txt}>
              {format(max * t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) => {
          const gx = pad.l + gw * i + (gw - bw * series.length - 4 * (series.length - 1)) / 2
          return (
            <g key={l} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + gw * i} y={pad.t} width={gw} height={H - pad.t - pad.b} fill={hover === i ? (theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)') : 'transparent'} />
              {series.map((s, k) => (
                <rect key={s.name} x={gx + k * (bw + 4)} y={y(s.values[i])} width={bw} height={Math.max(0, H - pad.b - y(s.values[i]))} rx="3" fill={s.color} opacity={hover === null || hover === i ? 1 : 0.45} className="transition-opacity" />
              ))}
              <text x={pad.l + gw * i + gw / 2} y={H - 10} textAnchor="middle" fontSize="12.5" fill={txt}>
                {l}
              </text>
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div
          className={cx('pointer-events-none absolute top-2 rounded-lg px-3 py-2 text-[13px] shadow-xl ring-1', theme === 'dark' ? 'bg-ink text-white ring-white/10' : 'bg-white text-ink ring-black/10')}
          style={{ left: `${((pad.l + gw * hover + gw / 2) / W) * 100}%`, transform: 'translateX(-50%)' }}
        >
          <p className="mb-1 font-semibold">{labels[hover]}</p>
          {series.map((s) => (
            <p key={s.name} className="flex items-center gap-2 whitespace-nowrap">
              <span className="size-2 rounded-sm" style={{ background: s.color }} />
              {s.name}: <span className="tabular font-semibold">{format(s.values[hover])}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function AreaChart({ labels, series, height = 240, format = (v: number) => String(Math.round(v)) }: { labels: string[]; series: { name: string; color: string; values: number[] }[]; height?: number; format?: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = height
  const pad = { l: 56, r: 16, t: 16, b: 34 }
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)))
  const x = (i: number) => pad.l + ((W - pad.l - pad.r) * i) / Math.max(1, labels.length - 1)
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.name} id={`ag${i}${s.color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={s.color} stopOpacity="0.32" />
              <stop offset="1" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} stroke="rgba(255,255,255,0.07)" />
            <text x={pad.l - 10} y={y(max * t) + 4} textAnchor="end" fontSize="12" fill="#AEB4BC">
              {format(max * t)}
            </text>
          </g>
        ))}
        {series.map((s, i) => (
          <g key={s.name}>
            <path d={`${path(s.values)} L${x(s.values.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`} fill={`url(#ag${i}${s.color.slice(1)})`} />
            <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        ))}
        {labels.map((l, i) => (
          <g key={l + i}>
            <rect x={x(i) - (W - pad.l - pad.r) / labels.length / 2} y={pad.t} width={(W - pad.l - pad.r) / labels.length} height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} />
            {(labels.length <= 12 || i % Math.ceil(labels.length / 8) === 0) && (
              <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="12.5" fill="#AEB4BC">
                {l}
              </text>
            )}
          </g>
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" />
            {series.map((s) => (
              <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill="#111315" stroke={s.color} strokeWidth="2.5" />
            ))}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-2 rounded-lg bg-ink px-3 py-2 text-[13px] text-white shadow-xl ring-1 ring-white/10" style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > labels.length / 2 ? '-105%' : '5%'})` }}>
          <p className="mb-1 font-semibold">{labels[hover]}</p>
          {series.map((s) => (
            <p key={s.name} className="flex items-center gap-2 whitespace-nowrap">
              <span className="size-2 rounded-sm" style={{ background: s.color }} />
              {s.name}: <span className="tabular font-semibold">{format(s.values[hover])}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function HBars({ rows, format = (v: number) => String(v), color = '#C9232D', theme = 'dark' }: { rows: { label: string; value: number; sub?: string }[]; format?: (v: number) => string; color?: string; theme?: 'dark' | 'light' }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14.5px]">
            <span className={cx('min-w-0 truncate font-medium', theme === 'dark' ? 'text-silver-100' : 'text-ink')}>{r.label}</span>
            <span className={cx('tabular shrink-0 font-semibold', theme === 'dark' ? 'text-white' : 'text-ink')}>{format(r.value)}</span>
          </div>
          <div className={cx('h-2.5 overflow-hidden rounded-full', theme === 'dark' ? 'bg-white/6' : 'bg-black/6')}>
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: i === 0 ? color : theme === 'dark' ? `linear-gradient(90deg,#7d848c,#AEB4BC)` : '#4a5058' }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Sparkline({ values, color = '#C9232D', className }: { values: number[]; color?: string; className?: string }) {
  const max = Math.max(1, ...values)
  const min = Math.min(...values)
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${28 - ((v - min) / Math.max(1, max - min)) * 24}`).join(' ')
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cx('h-8 w-full', className)}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
