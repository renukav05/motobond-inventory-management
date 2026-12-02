import { useEffect, useMemo, useRef, useState } from 'react'
import { LogoMark } from '@/components/brand'

/**
 * Signature scroll sequence: a length of adhesive tape unrolls from a roll at
 * the top of the viewport and falls under gravity as the visitor scrolls.
 *
 * The ribbon is generated procedurally each frame from a centre line:
 *  - arc length grows with scroll progress (spring-smoothed for weight)
 *  - lateral sway grows towards the free end (pendulum-like)
 *  - a slow twist along the length flips between the red printed face and
 *    the silver adhesive liner, narrowing the ribbon to its edge thickness
 *  - scroll velocity adds a lagging lean so the tape trails the motion
 */

const SEGMENTS = 110
const TAPE_W = 64

type Frame = { p: number; lean: number }

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t))
}

export default function TapeFall() {
  const sectionRef = useRef<HTMLElement>(null)
  const [size, setSize] = useState({ w: 1200, h: 800 })
  const [frame, setFrame] = useState<Frame>({ p: 0, lean: 0 })
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  useEffect(() => {
    if (reduced) {
      setFrame({ p: 1, lean: 0 })
      return
    }
    let raf = 0
    let cur = 0
    let vel = 0
    let lean = 0
    const target = () => {
      const el = sectionRef.current
      if (!el) return 0
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight
      return Math.min(1, Math.max(0, -r.top / total))
    }
    const tick = () => {
      const t = target()
      // critically-damped-ish spring: the tape carries a little weight
      const force = (t - cur) * 0.09
      vel = vel * 0.78 + force
      cur += vel
      lean += (vel * 60 - lean) * 0.08
      setFrame((f) => (Math.abs(f.p - cur) < 0.0002 && Math.abs(f.lean - lean) < 0.002 ? f : { p: cur, lean }))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced])

  const { w, h } = size
  const mobile = w < 768
  const tapeW = mobile ? TAPE_W * 0.7 : TAPE_W
  const rollX = mobile ? w * 0.72 : w * 0.64
  const rollY = mobile ? 120 : 160
  const rollR = (mobile ? 54 : 78) * (1 - frame.p * 0.16)

  const geometry = useMemo(() => {
    const p = frame.p
    // Ease the extension: slow start as the tape peels, then gravity takes over
    const ext = p < 0.02 ? 0 : Math.pow((p - 0.02) / 0.98, 0.85)
    const L = ext * h * 1.22
    const x0 = rollX - rollR * 0.98
    const y0 = rollY + 6
    const pts: { x: number; y: number; th: number }[] = []
    for (let i = 0; i <= SEGMENTS; i++) {
      const s = (i / SEGMENTS) * L
      const u = s / h // 0..1.2 along screen height
      const free = L > 0 ? s / L : 0 // 0 at roll, 1 at free end
      const amp = (mobile ? 34 : 70) * Math.pow(u, 1.25)
      const sway = amp * Math.sin(u * Math.PI * 2.1 + p * 2.6) + (mobile ? 10 : 22) * Math.sin(u * Math.PI * 5.2 - p * 4) * u
      const leanOff = frame.lean * Math.pow(free, 2) * (mobile ? 60 : 120)
      // the tape first wraps away from the roll, then hangs
      const peel = -Math.exp(-s / 40) * 18
      pts.push({ x: x0 + sway + leanOff + peel - u * 30, y: y0 + s * 0.985, th: u * Math.PI * 2.4 + p * 1.8 + 0.25 })
    }
    const front = [201, 35, 45]
    const frontLit = [236, 74, 82]
    const back = [214, 217, 221]
    const backLit = [250, 251, 252]
    const polys: { d: string; fill: string }[] = []
    const left: string[] = []
    const right: string[] = []
    const edges: { x: number; y: number; nx: number; ny: number; hw: number }[] = []
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      let tx = b.x - a.x
      let ty = b.y - a.y
      const len = Math.hypot(tx, ty) || 1
      tx /= len
      ty /= len
      const c = Math.cos(pts[i].th)
      const hw = (tapeW / 2) * Math.max(0.09, Math.abs(c))
      edges.push({ x: pts[i].x, y: pts[i].y, nx: -ty, ny: tx, hw })
      left.push(`${pts[i].x - ty * hw},${pts[i].y + tx * hw}`)
      right.push(`${pts[i].x + ty * hw},${pts[i].y - tx * hw}`)
    }
    for (let i = 0; i < edges.length - 1; i++) {
      const e0 = edges[i]
      const e1 = edges[i + 1]
      const c = Math.cos((pts[i].th + pts[i + 1].th) / 2)
      const isFront = c >= 0
      const ac = Math.abs(c)
      // diffuse + a soft specular band where the surface faces the key light
      const spec = Math.pow(Math.max(0, 1 - Math.abs(ac - 0.78) * 4), 2) * 0.55
      const diffuse = 0.35 + 0.65 * ac
      const base = isFront ? mix([60, 10, 14], front, diffuse) : mix([92, 96, 102], back, diffuse)
      const col = mix(base, isFront ? frontLit : backLit, spec)
      polys.push({
        d: `M${e0.x + e0.nx * e0.hw},${e0.y + e0.ny * e0.hw} L${e1.x + e1.nx * e1.hw},${e1.y + e1.ny * e1.hw} L${e1.x - e1.nx * e1.hw},${e1.y - e1.ny * e1.hw} L${e0.x - e0.nx * e0.hw},${e0.y - e0.ny * e0.hw} Z`,
        fill: `rgb(${col.join(',')})`,
      })
    }
    const center = pts.map((q) => `${q.x},${q.y}`).join(' ')
    const end = pts[pts.length - 1]
    return { polys, center, left: left.join(' '), right: right.join(' '), L, end }
  }, [frame, h, rollX, rollY, rollR, tapeW, mobile])

  const metres = Math.round(frame.p * 35 * 10) / 10
  const stage = frame.p < 0.36 ? 0 : frame.p < 0.7 ? 1 : 2
  const stages = [
    { k: '01', t: 'Every roll starts as a promise of length.', d: 'We buy around 200 tape formats from specialist mills, and every roll gets its own identity as soon as it reaches our dock.' },
    { k: '02', t: 'Unrolled, measured, cut to the metre.', d: 'Each length is cut to your specification on calibrated equipment, so your line receives exactly what it needs.' },
    { k: '03', t: 'The rest of the roll is never lost.', d: 'The remaining length goes back into inventory under the same Roll ID, with every metre accounted for.' },
  ]

  return (
    <section ref={sectionRef} aria-label="From roll to precise length" className="relative h-[280vh] bg-ink">
      <div className="sticky top-0 h-screen overflow-hidden">
        <div className="hairline-grid-dark absolute inset-0 opacity-60" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink to-transparent" />

        {/* ribbon */}
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <defs>
            <filter id="tf-shadow" x="-50%" y="-10%" width="200%" height="130%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <radialGradient id="tf-roll" cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#ef5058" />
              <stop offset="0.6" stopColor="#C9232D" />
              <stop offset="1" stopColor="#7a1218" />
            </radialGradient>
            <linearGradient id="tf-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6f7f8" />
              <stop offset="0.45" stopColor="#c3c8ce" />
              <stop offset="0.55" stopColor="#8f969e" />
              <stop offset="1" stopColor="#d9dce0" />
            </linearGradient>
          </defs>

          {geometry.L > 2 && (
            <>
              <polyline points={geometry.center} fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth={tapeW * 0.75} transform={`translate(${mobile ? 14 : 34} ${mobile ? 10 : 22})`} filter="url(#tf-shadow)" strokeLinecap="round" />
              <g>
                {geometry.polys.map((q, i) => (
                  <path key={i} d={q.d} fill={q.fill} stroke={q.fill} strokeWidth="0.8" strokeLinejoin="round" />
                ))}
              </g>
              {/* edge thickness lines */}
              <polyline points={geometry.left} fill="none" stroke="#2a0507" strokeOpacity="0.55" strokeWidth="1.4" />
              <polyline points={geometry.right} fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1" />
            </>
          )}

          {/* the roll, seen face-on, rotating as tape pays off */}
          <g transform={`translate(${rollX} ${rollY})`}>
            <ellipse cx={mobile ? 10 : 18} cy={rollR + 26} rx={rollR * 1.1} ry="10" fill="#000" opacity="0.5" filter="url(#tf-shadow)" />
            <circle r={rollR + 4} fill="url(#tf-side)" />
            <g transform={`rotate(${-geometry.L * 0.9})`}>
              <circle r={rollR} fill="url(#tf-roll)" />
              {Array.from({ length: 9 }).map((_, i) => (
                <circle key={i} r={rollR * (0.42 + i * 0.065)} fill="none" stroke="#000" strokeOpacity={0.08 + (i % 2) * 0.05} strokeWidth="1" />
              ))}
              <circle r={rollR * 0.38} fill="#b7a17a" />
              <circle r={rollR * 0.3} fill="#0b0c0e" />
              <g transform={`translate(${-rollR * 0.62} ${-rollR * 0.1})`} opacity="0.85">
                <rect x="-3" y="-1.5" width="6" height="3" fill="#f1f1ef" />
              </g>
            </g>
            <path d={`M ${-rollR * 0.8} ${-rollR * 0.45} A ${rollR} ${rollR} 0 0 1 ${rollR * 0.1} ${-rollR * 0.98}`} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
            <foreignObject x={-14} y={-14} width={28} height={28}>
              <LogoMark size={28} />
            </foreignObject>
          </g>
        </svg>

        {/* narrative */}
        <div className="relative mx-auto flex h-full max-w-[1320px] items-center px-6 md:px-10">
          <div className="max-w-[min(560px,58vw)] max-md:mt-auto max-md:mb-16 max-md:max-w-[80vw]">
            <p className="mb-6 flex items-center gap-3 text-[15px] font-semibold text-silver">
              <span className="h-px w-10 bg-red" /> From roll to precise length
            </p>
            <div className="relative min-h-[330px] md:min-h-[360px]">
              {stages.map((s, i) => (
                <div
                  key={s.k}
                  className="absolute inset-0 transition-[opacity,transform] duration-700 ease-out"
                  style={{ opacity: stage === i ? 1 : 0, transform: `translateY(${(i - stage) * 28}px)` }}
                  aria-hidden={stage !== i}
                >
                  <span className="font-mono text-[15px] text-red">{s.k} / 03</span>
                  <h2 className="font-display mt-3 text-[32px] leading-[1.05] font-extrabold text-white md:text-[46px]">{s.t}</h2>
                  <p className="mt-5 max-w-[460px] text-[17px] leading-relaxed text-silver-200/85">{s.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-end gap-8">
              <div>
                <p className="text-[14px] text-silver">Unrolled</p>
                <p className="font-display tabular text-[40px] font-bold text-white md:text-[56px]">
                  {metres.toFixed(1)}
                  <span className="ml-1 text-[22px] text-silver">m</span>
                </p>
              </div>
              <div className="mb-3 hidden h-1.5 w-40 overflow-hidden rounded-full bg-white/10 md:block">
                <div className="h-full bg-red" style={{ width: `${frame.p * 100}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink to-transparent" />
      </div>
    </section>
  )
}
