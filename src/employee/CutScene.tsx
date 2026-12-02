import { useId, type CSSProperties } from 'react'
import type { Category } from '@/data/types'
import { cx } from '@/lib/format'

export type Phase = 'idle' | 'approach' | 'slice' | 'separate' | 'settle' | 'done'

/**
 * Side-on, three-quarter view of the cutting station:
 * roll on a spindle → guide roller → guillotine blade → measuring bed.
 * All motion is CSS transitions on SVG groups, driven by `phase`.
 */

const C = { x: 190, y: 196 }
const RMAX = 118
const CORE = 36
const D = { x: 44, y: -30 } // depth vector (tape width receding)
const Y = C.y + RMAX + 4 // bed surface
const GX = 338 // guide roller
const BX = 384 // blade line
const BED_END = 960
const RULER = BED_END - BX - 30

export const rollRadius = (remaining: number, original: number) => CORE + 10 + (RMAX - CORE - 10) * Math.sqrt(Math.max(0, Math.min(1, remaining / Math.max(1, original))))

/** Sets both the attribute and the CSS `d` so browsers that support it can morph paths. */
function morph(d: string, transition: string): { d: string; style: CSSProperties } {
  return { d, style: { d: `path("${d}")`, transition } as CSSProperties }
}

function band(x0: number, x1: number, y: number) {
  return `M${x0},${y} L${x1},${y} L${x1 + D.x},${y + D.y} L${x0 + D.x},${y + D.y} Z`
}

export default function CutScene({
  tone,
  original,
  available,
  cutLength,
  phase,
  valid,
  rollId,
  afterRemaining,
}: {
  tone: Category['tone'] | null
  original: number
  available: number
  cutLength: number
  phase: Phase
  valid: boolean
  rollId: string | null
  afterRemaining: number
}) {
  const uid = useId().replace(/:/g, '')
  const t = tone ?? { face: '#d9dce0', edge: '#AEB4BC', core: '#a8957a' }
  const r = rollRadius(available, original)
  const rAfter = rollRadius(afterRemaining, original)
  const pxPerM = available > 0 ? RULER / available : 0
  const showLen = valid ? cutLength : 0
  const w = showLen > 0 ? Math.max(18, showLen * pxPerM) : 0
  const animating = phase !== 'idle' && phase !== 'done'
  const cutDone = phase === 'separate' || phase === 'settle' || phase === 'done'
  const settled = phase === 'settle' || phase === 'done'
  const bladeDown = phase === 'approach' ? Y - 8 : phase === 'slice' ? Y + 8 : phase === 'separate' ? Y + 8 : Y - 96
  const rollScale = settled ? rAfter / r : 1
  const ticks = 10
  const ease = 'cubic-bezier(.2,.8,.2,1)'

  // tape path from roll underside to guide roller (front edge)
  const rr = phase === 'done' ? r : settled ? rAfter : r
  const leave = { x: C.x + rr * 0.2, y: C.y + rr * 0.98 }

  return (
    <svg viewBox="0 12 1040 388" className="h-auto w-full select-none" role="img" aria-label={rollId ? `Roll ${rollId} on cutting bed` : 'Cutting bed'}>
      <defs>
        <linearGradient id={`${uid}steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2f3f4" />
          <stop offset="0.45" stopColor="#c3c8ce" />
          <stop offset="0.55" stopColor="#9aa1a9" />
          <stop offset="1" stopColor="#d0d4d8" />
        </linearGradient>
        <linearGradient id={`${uid}bed`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a3f45" />
          <stop offset="1" stopColor="#2a2e33" />
        </linearGradient>
        <linearGradient id={`${uid}blade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d949c" />
          <stop offset="0.75" stopColor="#e9ebee" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id={`${uid}face`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor={t.face} />
          <stop offset="1" stopColor={t.face} stopOpacity="0.8" />
        </radialGradient>
        <linearGradient id={`${uid}tape`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.face} stopOpacity="0.85" />
          <stop offset="1" stopColor={t.face} />
        </linearGradient>
        <pattern id={`${uid}tex`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="skewX(-50)">
          <rect width="6" height="6" fill="transparent" />
          <rect width="1" height="6" fill="#000" opacity="0.05" />
        </pattern>
        <filter id={`${uid}soft`}><feGaussianBlur stdDeviation="5" /></filter>
      </defs>

      {/* machine frame */}
      <rect x="20" y="14" width="1000" height="378" rx="18" fill="#1e2125" />
      <g opacity="0.5">
        {Array.from({ length: 24 }).map((_, i) => (
          <line key={i} x1={40 + i * 42} x2={40 + i * 42} y1="34" y2="436" stroke="#ffffff" strokeOpacity="0.025" />
        ))}
      </g>

      {/* bed */}
      <path d={`M${GX - 40},${Y + 2} L${BED_END},${Y + 2} L${BED_END + D.x},${Y + 2 + D.y} L${GX - 40 + D.x},${Y + 2 + D.y} Z`} fill={`url(#${uid}bed)`} />
      <rect x={GX - 40} y={Y + 2} width={BED_END - GX + 40} height="30" fill={`url(#${uid}steel)`} />
      <path d={`M${BED_END},${Y + 2} L${BED_END + D.x},${Y + 2 + D.y} L${BED_END + D.x},${Y + 32 + D.y} L${BED_END},${Y + 32} Z`} fill="#8d949c" />
      {/* ruler on bed front */}
      {Array.from({ length: ticks * 5 + 1 }).map((_, i) => {
        const x = BX + (RULER * i) / (ticks * 5)
        const major = i % 5 === 0
        return <line key={i} x1={x} x2={x} y1={Y + 2} y2={Y + (major ? 16 : 9)} stroke="#292d32" strokeWidth={major ? 1.4 : 0.8} />
      })}
      {Array.from({ length: ticks + 1 }).map((_, i) => (
        <text key={i} x={BX + (RULER * i) / ticks} y={Y + 28} fontSize="11" textAnchor="middle" fill="#292d32" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          {available > 0 ? Math.round((available * i) / ticks * 10) / 10 : 0}
        </text>
      ))}
      <text x={BED_END - 6} y={Y - 6 + D.y} fontSize="12" textAnchor="end" fill="#AEB4BC" fontFamily="JetBrains Mono, monospace">metres from blade</text>

      {/* roll stand */}
      <path d={`M${C.x - 18},${C.y} L${C.x - 46},${Y + 32} L${C.x + 46},${Y + 32} L${C.x + 18},${C.y} Z`} fill="#34393f" />
      <rect x={C.x - 70} y={Y + 32} width="140" height="14" rx="3" fill="#4a5058" />

      {/* roll */}
      <g style={{ transform: `translate(${C.x}px, ${C.y}px)` }}>
        <g
          style={{
            transform: `scale(${rollScale}) rotate(${settled ? -14 : animating ? 4 : 0}deg)`,
            transition: `transform ${settled ? 750 : 400}ms ${settled ? 'cubic-bezier(.34,1.45,.5,1)' : ease}`,
          }}
        >
          {/* side wall (depth) */}
          <path d={`M0,${-r} L${D.x},${-r + D.y} A${r},${r} 0 0 1 ${D.x},${r + D.y} L0,${r} Z`} fill={t.edge} />
          <circle cx={D.x} cy={D.y} r={r} fill={t.edge} />
          <circle cx={D.x} cy={D.y} r={r} fill="#000" opacity="0.18" />
          <circle r={r} fill={`url(#${uid}face)`} />
          {Array.from({ length: Math.max(4, Math.round((r - CORE) / 5)) }).map((_, i, a) => (
            <circle key={i} r={CORE + 4 + ((r - CORE - 4) * (i + 1)) / (a.length + 1)} fill="none" stroke="#000" strokeOpacity={0.05 + (i % 3) * 0.025} />
          ))}
          {t.liner && <circle r={r - 1.5} fill="none" stroke={t.liner} strokeWidth="3" />}
          <circle r={r} fill="none" stroke="#000" strokeOpacity="0.3" />
          <circle r={CORE} fill={t.core} />
          <circle r={CORE - 7} fill="#0f1012" />
          <circle r="9" fill={`url(#${uid}steel)`} />
          <path d={`M${-r * 0.75},${-r * 0.45} A${r},${r} 0 0 1 ${r * 0.15},${-r * 0.98}`} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </g>

      {/* tape from roll to guide roller */}
      <path
        {...morph(`M${leave.x},${leave.y} L${GX},${Y - 4} L${GX + D.x},${Y - 4 + D.y} L${leave.x + D.x},${leave.y + D.y} Z`, 'd 750ms cubic-bezier(.34,1.45,.5,1)')}
        fill={t.face}
      />
      <path {...morph(`M${leave.x},${leave.y} L${GX},${Y - 4}`, 'd 750ms cubic-bezier(.34,1.45,.5,1)')} stroke="#000" strokeOpacity="0.3" strokeWidth="2" />
      <circle cx={GX} cy={Y - 14} r="12" fill={`url(#${uid}steel)`} stroke="#4a5058" />

      {/* stub between guide and blade (stays with roll) */}
      <g className={cx(phase === 'separate' && 'cut-flutter')}>
        <path d={band(GX, BX, Y - 4)} fill={`url(#${uid}tape)`} />
        <rect x={GX} y={Y - 4} width={BX - GX} height="5" fill={t.edge} />
      </g>

      {/* measured / cut piece */}
      {w > 0 && (
        <g
          style={{
            transform: cutDone ? (phase === 'separate' ? 'translate(190px, 6px) rotate(1.5deg)' : 'translate(380px, 40px) rotate(5deg)') : phase === 'slice' ? 'translate(3px,0)' : 'translate(0,0)',
            opacity: phase === 'settle' || phase === 'done' ? 0 : 1,
            transformOrigin: `${BX}px ${Y}px`,
            transition: `transform ${phase === 'separate' ? 900 : 700}ms ${phase === 'separate' ? 'cubic-bezier(.3,.7,.3,1)' : 'ease-in'}, opacity 600ms ease`,
          }}
        >
          <path {...morph(band(BX, BX + w, Y - 4), `d 300ms ${ease}`)} fill={`url(#${uid}tape)`} />
          <path {...morph(band(BX, BX + w, Y - 4), `d 300ms ${ease}`)} fill={`url(#${uid}tex)`} />
          <rect x={BX} y={Y - 4} width={w} height="5" fill={t.edge} style={{ transition: `width 300ms ${ease}` }} />
          {t.liner && <rect x={BX} y={Y - 5} width={w} height="2" fill={t.liner} style={{ transition: `width 300ms ${ease}` }} />}
          {/* free-end lift */}
          <path {...morph(`M${BX + w},${Y - 4} L${BX + w + D.x},${Y - 4 + D.y}`, `d 300ms ${ease}`)} stroke="#000" strokeOpacity="0.35" strokeWidth="1.5" />
          {/* dimension */}
          <g style={{ opacity: phase === 'idle' || phase === 'approach' ? 1 : 0.0, transition: 'opacity 300ms' }}>
            <line x1={BX} x2={BX + w} y1={Y - 74} y2={Y - 74} stroke="#C9232D" strokeWidth="2" style={{ transition: `x2 300ms ${ease}` }} />
            <line x1={BX} x2={BX} y1={Y - 84} y2={Y - 40} stroke="#C9232D" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1={BX + w} x2={BX + w} y1={Y - 84} y2={Y - 40} stroke="#C9232D" strokeWidth="1.5" strokeDasharray="3 3" style={{ transition: `x1 300ms ${ease}, x2 300ms ${ease}` }} />
            <g style={{ transform: `translateX(${BX + w / 2}px)`, transition: `transform 300ms ${ease}` }}>
              <rect x="-52" y={Y - 104} width="104" height="28" rx="6" fill="#C9232D" />
              <text x="0" y={Y - 85} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily="JetBrains Mono, monospace">
                {showLen.toFixed(showLen % 1 ? 2 : 1)} m
              </text>
            </g>
          </g>
        </g>
      )}

      {/* cut-line preview */}
      {phase === 'idle' && w > 0 && <line x1={BX} x2={BX + D.x} y1={Y - 4} y2={Y - 4 + D.y} stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />}

      {/* sparks / cut flash */}
      <g style={{ opacity: phase === 'slice' ? 1 : 0, transition: `opacity ${phase === 'slice' ? 60 : 500}ms` }}>
        {[-60, -35, -15, 15, 40].map((a, i) => (
          <line key={i} x1={BX + D.x / 2} y1={Y - 4 + D.y / 2} x2={BX + D.x / 2 + Math.cos((a * Math.PI) / 180) * 26} y2={Y - 4 + D.y / 2 - Math.abs(Math.sin((a * Math.PI) / 180)) * 22} stroke="#ffd2a6" strokeWidth="1.6" strokeLinecap="round" />
        ))}
        <line x1={BX} x2={BX + D.x} y1={Y - 4} y2={Y - 4 + D.y} stroke="#fff" strokeWidth="3" />
      </g>

      {/* guillotine */}
      <g>
        <rect x={BX - 22} y="54" width="12" height={Y - 50} fill="#4a5058" />
        <rect x={BX - 22 + D.x} y={54 + D.y} width="12" height={Y - 50} fill="#3a3f45" />
        <path d={`M${BX - 30},52 L${BX + 30},52 L${BX + 30 + D.x},${52 + D.y} L${BX - 30 + D.x},${52 + D.y} Z`} fill="#5b6168" />
        <rect x={BX - 30} y="52" width="60" height="18" fill={`url(#${uid}steel)`} />
        <circle cx={BX + 18} cy="61" r="4" fill={animating ? '#ff4b55' : '#2f8f5b'} />
        <g style={{ transform: `translateY(${bladeDown}px)`, transition: `transform ${phase === 'approach' ? 520 : phase === 'slice' ? 200 : 600}ms ${phase === 'slice' ? 'cubic-bezier(.6,0,.9,.4)' : ease}` }}>
          {/* blade plane (bottom edge at 0) */}
          <path d={`M${BX - 2},-70 L${BX + 2},-70 L${BX + 2 + D.x},${-70 + D.y} L${BX - 2 + D.x},${-70 + D.y} Z`} fill="#5b6168" />
          <path d={`M${BX},-70 L${BX},0 L${BX + D.x},${D.y - 6} L${BX + D.x},${-70 + D.y} Z`} fill={`url(#${uid}blade)`} stroke="#5b6168" strokeWidth="0.8" />
          <path d={`M${BX},0 L${BX + D.x},${D.y - 6}`} stroke="#C9232D" strokeWidth="2.5" />
        </g>
      </g>

      {/* shadow under piece when lifted */}
      <ellipse cx={BX + 200} cy={Y + 52} rx="120" ry="6" fill="#000" opacity={phase === 'separate' ? 0.25 : 0} filter={`url(#${uid}soft)`} style={{ transition: 'opacity 400ms' }} />
    </svg>
  )
}
