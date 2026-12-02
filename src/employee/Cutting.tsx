import { useEffect, useMemo, useRef, useState } from 'react'
import { Ban, CircleAlert, CircleCheck, History, Minus, Plus, RotateCcw, Scissors, Search } from 'lucide-react'
import { Button, Field, Input, Modal, Select } from '@/components/ui'
import { categoryById, EMPLOYEES } from '@/data/seed'
import type { Roll, Transaction } from '@/data/types'
import { cx, fmtDateTime, fmtM } from '@/lib/format'
import { navigate } from '@/lib/router'
import { remainingOf, useStore } from '@/lib/store'
import CutScene, { type Phase } from './CutScene'

const PHASES: Array<[Phase, number]> = [
  ['approach', 560],
  ['slice', 240],
  ['separate', 900],
  ['settle', 800],
]

function readQuery() {
  const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  return { product: q.get('product'), roll: q.get('roll') }
}

function validateLength(raw: string, available: number): string | null {
  if (raw.trim() === '') return 'Enter the length to cut.'
  const n = Number(raw)
  if (!Number.isFinite(n)) return 'Enter a number, for example 35 or 12.5.'
  if (n <= 0) return 'Cutting length must be greater than zero.'
  if (!/^\d+(\.\d{1,2})?$/.test(raw.trim())) return 'Use up to two decimal places.'
  if (n > available) return `Exceeds the ${fmtM(available, 2)} available on this roll.`
  return null
}

export default function Cutting() {
  const store = useStore()
  const { stock, stockById, rollById, vendorById, transactions, cutRoll, demoProductId, demoRollId, mutating } = store
  const init = useMemo(readQuery, [])
  const [productId, setProductId] = useState<string>(init.product ?? demoProductId)
  const [rollId, setRollId] = useState<string | null>(init.roll ?? (init.product ? null : demoRollId || null))
  const [raw, setRaw] = useState(init.product && !init.roll ? '' : '35')
  const [touched, setTouched] = useState(false)
  const [q, setQ] = useState('')
  const [operator, setOperator] = useState(EMPLOYEES[0])
  const [job, setJob] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [snapshot, setSnapshot] = useState<{ before: Roll; length: number; tx: Transaction; after: Roll } | null>(null)
  const timers = useRef<number[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => {
    if (!productId && demoProductId) {
      setProductId(demoProductId)
      if (!init.roll && demoRollId) setRollId(demoRollId)
    } else if (productId && !rollId) {
      const s = stockById.get(productId)
      const first = s?.availableRolls.slice().sort((a, b) => remainingOf(a) - remainingOf(b))[0]
      if (first) setRollId(first.id)
    }
  }, [productId, rollId, demoProductId, demoRollId, init.roll, stockById])

  const products = useMemo(() => {
    const ql = q.toLowerCase()
    return stock
      .filter((s) => s.product.active && (!ql || s.product.name.toLowerCase().includes(ql) || s.product.sku.toLowerCase().includes(ql)))
      .sort((a, b) => (a.product.id === productId ? -1 : b.product.id === productId ? 1 : b.availableRollCount - a.availableRollCount))
      .slice(0, 40)
  }, [stock, q, productId])

  const ps = stockById.get(productId)
  const cat = ps ? categoryById[ps.product.category] : null
  const rolls = useMemo(() => (ps ? ps.rolls.filter((r) => r.status !== 'depleted').sort((a, b) => (a.status === b.status ? remainingOf(a) - remainingOf(b) : a.status === 'available' ? -1 : 1)) : []), [ps])
  const depletedCount = ps ? ps.rolls.filter((r) => r.status === 'depleted').length : 0
  const liveRoll = rollId ? rollById.get(rollId) : undefined
  const roll = snapshot && phase !== 'done' ? snapshot.before : liveRoll
  const available = roll ? remainingOf(roll) : 0
  const busy = phase !== 'idle' && phase !== 'done'

  const lenError = roll ? validateLength(raw, available) : null
  const rollError = !roll ? 'Select a roll to cut from.' : roll.status !== 'available' ? 'This roll is not available for cutting.' : null
  const len = Number(raw)
  const valid = !lenError && !rollError
  const after = valid ? Math.round((available - len) * 100) / 100 : available

  const selectProduct = (id: string) => {
    if (busy) return
    setProductId(id)
    const s = stockById.get(id)
    const first = s?.availableRolls.slice().sort((a, b) => remainingOf(a) - remainingOf(b))[0]
    setRollId(first?.id ?? null)
    setPhase('idle')
    setSnapshot(null)
  }
  const selectRoll = (r: Roll) => {
    if (busy || r.status !== 'available') return
    setRollId(r.id)
    setPhase('idle')
    setSnapshot(null)
  }
  const step = (d: number) => {
    const n = Math.max(0, Math.min(available, Math.round(((Number(raw) || 0) + d) * 100) / 100))
    setRaw(String(n))
    setTouched(true)
  }

  const runCut = async () => {
    setConfirm(false)
    if (!roll || !valid || mutating) return
    setError(null)
    const before = roll
    const res = await cutRoll({ rollId: roll.id, length: len, employee: operator, reference: job.trim() || undefined, note: 'Cut at station 1' })
    if (!res.ok) return setError(res.error)
    setSnapshot({ before, length: len, tx: res.data.tx, after: res.data.roll })
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return setPhase('done')
    let t = 0
    for (const [p, d] of PHASES) {
      timers.current.push(window.setTimeout(() => setPhase(p), t))
      t += d
    }
    timers.current.push(window.setTimeout(() => setPhase('done'), t))
  }

  const again = () => {
    setPhase('idle')
    setSnapshot(null)
    setTouched(false)
    const rem = liveRoll ? remainingOf(liveRoll) : 0
    setRaw(rem > 0 ? String(Math.min(rem, snapshot?.length ?? 10)) : '')
    if (liveRoll && liveRoll.status !== 'available') setRollId(null)
  }

  const ledger = useMemo(() => (rollId ? transactions.filter((t) => t.rollId === rollId).slice(0, 6) : []), [transactions, rollId])
  const sceneAvailable = snapshot && phase !== 'done' ? remainingOf(snapshot.before) : available
  const sceneAfter = snapshot ? remainingOf(snapshot.after) : after

  return (
    <>
      <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="flex items-center gap-2 text-[14.5px] font-semibold text-graphite-500"><span className="size-2 rounded-full bg-ok" /> Station 1 · Ready</p>
          <h1 className="font-display mt-1 text-[30px] leading-tight font-extrabold text-ink md:text-[38px]">Tape cutting workspace</h1>
        </div>
        <p className="max-w-[460px] text-[15px] text-graphite-500">Choose a product and roll, enter the length and preview the cut. Only the selected roll is reduced. The rest of it stays in inventory.</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[320px_1fr_360px]">
        {/* LEFT: product + roll selection */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-silver-200 bg-white xl:max-h-[calc(100vh-200px)]">
          <div className="border-b border-silver-100 p-4">
            <p className="mb-3 text-[14px] font-bold text-ink"><span className="mr-2 font-mono text-red">1</span>Product</p>
            <div className="relative">
              <Search size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-graphite-500" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or SKU" className="h-11 pl-10" aria-label="Search products" />
            </div>
          </div>
          <ul className="scrollbar-thin max-h-[240px] overflow-y-auto p-2 xl:max-h-none xl:flex-[1_1_40%]">
            {products.map((s) => (
              <li key={s.product.id}>
                <button onClick={() => selectProduct(s.product.id)} disabled={busy} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors', s.product.id === productId ? 'bg-ink text-white' : 'hover:bg-paper')}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">{s.product.name}</span>
                    <span className={cx('font-mono text-[12.5px]', s.product.id === productId ? 'text-silver' : 'text-graphite-500')}>{s.product.sku}</span>
                  </span>
                  <span className={cx('shrink-0 rounded-md px-2 py-0.5 text-[12.5px] font-semibold', s.availableRollCount === 0 ? 'bg-red/10 text-red' : s.product.id === productId ? 'bg-white/10' : 'bg-paper')}>{s.availableRollCount}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-silver-100 p-4 xl:flex-[1_1_60%] xl:overflow-y-auto">
            <p className="mb-3 flex items-center justify-between text-[14px] font-bold text-ink">
              <span><span className="mr-2 font-mono text-red">2</span>Roll</span>
              <span className="font-normal text-graphite-500">{ps?.availableRollCount ?? 0} available</span>
            </p>
            <ul className="space-y-2">
              {rolls.map((r) => {
                const rem = remainingOf(r)
                const ok = r.status === 'available'
                const selected = r.id === rollId
                return (
                  <li key={r.id}>
                    <button
                      onClick={() => selectRoll(r)}
                      disabled={!ok || busy}
                      aria-pressed={selected}
                      className={cx('w-full rounded-xl border p-3 text-left transition-colors', selected ? 'border-red bg-red/[0.04] ring-3 ring-red/12' : ok ? 'border-silver-200 hover:border-silver' : 'cursor-not-allowed border-dashed border-silver-200 bg-paper-50')}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className={cx('font-mono text-[14px] font-semibold', ok ? 'text-ink' : 'text-graphite-500 line-through')}>{r.rollId ?? r.id}</span>
                        {ok ? <span className="tabular text-[14px] font-semibold text-ink">{fmtM(rem)}</span> : <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-red"><Ban size={13} /> Damaged</span>}
                      </span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-silver-100">
                        <span className={cx('block h-full rounded-full', ok ? (selected ? 'bg-red' : 'bg-graphite') : 'bg-red/40')} style={{ width: `${(rem / r.originalLength) * 100}%` }} />
                      </span>
                      <span className="mt-1.5 block text-[12.5px] text-graphite-500">{ok ? `${r.location} · ${vendorById.get(r.vendorId)?.name}` : 'Not available for cutting'}</span>
                    </button>
                  </li>
                )
              })}
              {rolls.length === 0 && <li className="rounded-xl bg-paper-50 p-4 text-[14px] text-graphite-500">No rolls in stock. <button className="font-semibold text-red" onClick={() => navigate('/employee/add-stock')}>Receive stock</button></li>}
              {depletedCount > 0 && <li className="px-1 pt-1 text-[13px] text-graphite-500">{depletedCount} depleted roll{depletedCount > 1 ? 's' : ''} hidden</li>}
            </ul>
          </div>
        </section>

        {/* CENTRE: machine */}
        <section className="flex min-w-0 flex-col gap-4">
          <div className="relative overflow-hidden rounded-2xl bg-graphite-700 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3 pb-1 text-white">
              <div className="min-w-0">
                <p className="truncate text-[17px] font-bold">{ps?.product.name ?? 'No product selected'}</p>
                <p className="font-mono text-[13.5px] text-silver">{ps?.product.sku} {roll && <>· <span className="text-white">{roll.rollId ?? roll.id}</span></>}</p>
              </div>
              <div className="flex items-center gap-5 text-right">
                <div>
                  <p className="text-[12.5px] text-silver">On roll</p>
                  <p className="tabular font-mono text-[18px] font-semibold">{fmtM(sceneAvailable, 2)}</p>
                </div>
                <div>
                  <p className="text-[12.5px] text-silver">After cut</p>
                  <p className={cx('tabular font-mono text-[18px] font-semibold', valid || snapshot ? 'text-[#ff6b73]' : 'text-silver')}>{valid || snapshot ? fmtM(sceneAfter, 2) : '—'}</p>
                </div>
              </div>
            </div>
            <CutScene tone={cat?.tone ?? null} original={roll?.originalLength ?? 100} available={sceneAvailable} cutLength={snapshot && phase !== 'done' ? snapshot.length : len} phase={phase} valid={!!snapshot || valid} rollId={(roll?.rollId ?? roll?.id) || null} afterRemaining={sceneAfter} />

            {phase === 'done' && snapshot && (
              <div className="absolute inset-0 grid place-items-center bg-graphite-700/75 p-6 backdrop-blur-[2px]" role="status">
                <div className="text-center text-white">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-ok"><CircleCheck size={30} /></span>
                  <p className="mt-4 text-[16px] text-silver-200">Cut {fmtM(snapshot.length, 2)} · remaining on {snapshot.after.rollId ?? snapshot.after.id}</p>
                  <p className="font-display tabular mt-1 text-[56px] leading-none font-black md:text-[84px]">
                    {remainingOf(snapshot.after).toFixed(remainingOf(snapshot.after) % 1 ? 2 : 1)}
                    <span className="ml-2 text-[28px] text-silver md:text-[36px]">m</span>
                  </p>
                  <p className="mt-3 text-[14.5px] text-silver">{snapshot.after.status === 'depleted' ? 'Roll fully consumed and marked depleted.' : 'Roll returned to inventory.'}</p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-silver-200 bg-white p-4 md:p-5">
            <p className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><History size={17} /> Roll ledger</p>
            {ledger.length === 0 ? (
              <p className="text-[14.5px] text-graphite-500">Select a roll to see its transaction history.</p>
            ) : (
              <ul className="divide-y divide-silver-100">
                {ledger.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-[14.5px]">
                    <span className="flex items-center gap-3">
                      <span className={cx('size-2 rounded-full', t.type === 'receipt' ? 'bg-ok' : t.type === 'cut' ? 'bg-graphite' : t.type === 'damaged' ? 'bg-red' : 'bg-warn')} />
                      <span className="font-semibold text-ink">{t.type === 'receipt' ? 'Received' : t.type === 'cut' ? 'Cut' : t.type === 'damaged' ? 'Damaged' : 'Adjusted'}</span>
                      <span className="text-graphite-500">{t.employee}{t.reference ? ` · ${t.reference}` : ''}</span>
                    </span>
                    <span className="flex items-center gap-4">
                      <span className={cx('tabular font-mono font-semibold', t.lengthDelta > 0 ? 'text-ok' : 'text-ink')}>{t.lengthDelta > 0 ? '+' : ''}{t.lengthDelta.toFixed(1)} m</span>
                      <span className="text-[13.5px] text-graphite-500">{fmtDateTime(t.at)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* RIGHT: specification + calculation */}
        <section className="flex flex-col gap-4">
          <div className="rounded-2xl border border-silver-200 bg-white p-5">
            <p className="mb-4 text-[14px] font-bold text-ink"><span className="mr-2 font-mono text-red">3</span>Cutting specification</p>
            <dl className="grid grid-cols-2 gap-3">
              {[
                ['Roll ID', roll?.rollId ?? roll?.id ?? '—', true],
                ['Original length', roll ? fmtM(roll.originalLength, 2) : '—'],
                ['Previously consumed', roll ? fmtM(roll.consumedLength, 2) : '—'],
                ['Currently available', roll ? fmtM(available, 2) : '—'],
              ].map(([k, v, mono]) => (
                <div key={k as string} className="rounded-xl bg-paper-50 p-3 ring-1 ring-silver-100">
                  <dt className="text-[13px] text-graphite-500">{k}</dt>
                  <dd className={cx('mt-0.5 truncate text-[16px] font-bold text-ink', mono && 'font-mono text-[14.5px]')}>{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5">
              <Field label="Requested cutting length (m)" htmlFor="cut-len" error={touched || raw ? lenError : null}>
                <div className="flex items-stretch gap-2">
                  <button type="button" onClick={() => step(-1)} disabled={busy || !roll} className="grid w-12 shrink-0 place-items-center rounded-lg border border-silver-200 bg-white hover:border-silver disabled:opacity-40" aria-label="Decrease by 1 metre"><Minus size={18} /></button>
                  <Input
                    id="cut-len"
                    inputMode="decimal"
                    value={raw}
                    disabled={busy || !roll}
                    onChange={(e) => { setRaw(e.target.value.replace(',', '.')); setTouched(true) }}
                    onBlur={() => setTouched(true)}
                    invalid={!!(touched && lenError)}
                    className="tabular h-14 text-center font-mono text-[24px] font-bold"
                  />
                  <button type="button" onClick={() => step(1)} disabled={busy || !roll} className="grid w-12 shrink-0 place-items-center rounded-lg border border-silver-200 bg-white hover:border-silver disabled:opacity-40" aria-label="Increase by 1 metre"><Plus size={18} /></button>
                </div>
              </Field>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[5, 10, 25, 35, 50].map((v) => (
                  <button key={v} type="button" disabled={busy || !roll || v > available} onClick={() => { setRaw(String(v)); setTouched(true) }} className={cx('h-9 rounded-lg border px-3 text-[14px] font-semibold transition-colors disabled:opacity-35', Number(raw) === v ? 'border-ink bg-ink text-white' : 'border-silver-200 hover:border-silver')}>
                    {v} m
                  </button>
                ))}
                <button type="button" disabled={busy || !roll || available <= 0} onClick={() => { setRaw(String(available)); setTouched(true) }} className="h-9 rounded-lg border border-silver-200 px-3 text-[14px] font-semibold hover:border-silver disabled:opacity-35">Full roll</button>
              </div>
            </div>

            <div className="metal-dark mt-5 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between text-[14.5px] text-silver">
                <span>{fmtM(available, 2)} available</span>
                <span>− {valid ? fmtM(len, 2) : '—'}</span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="flex h-full">
                  <div className="h-full bg-silver transition-[width] duration-300" style={{ width: `${roll && valid ? (after / roll.originalLength) * 100 : roll ? (available / roll.originalLength) * 100 : 0}%` }} />
                  <div className="h-full bg-red transition-[width] duration-300" style={{ width: `${roll && valid ? (len / roll.originalLength) * 100 : 0}%` }} />
                </div>
              </div>
              <p className="mt-4 text-[13.5px] text-silver">Remaining length after cutting</p>
              <p className="font-display tabular text-[40px] leading-none font-extrabold">
                {valid ? after.toFixed(after % 1 ? 2 : 1) : '—'}
                <span className="ml-1.5 text-[20px] text-silver">m</span>
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Field label="Operator" htmlFor="cut-op">
                <Select id="cut-op" value={operator} onChange={(e) => setOperator(e.target.value)} disabled={busy}>
                  {EMPLOYEES.map((e) => <option key={e}>{e}</option>)}
                </Select>
              </Field>
              <Field label="Job reference" htmlFor="cut-job">
                <Input id="cut-job" value={job} onChange={(e) => setJob(e.target.value)} placeholder="JOB-4821" disabled={busy} />
              </Field>
            </div>

            {(rollError && roll) && <p className="mt-4 flex items-center gap-2 text-[14px] font-medium text-red"><CircleAlert size={16} /> {rollError}</p>}
            {error && <p className="mt-4 flex items-center gap-2 text-[14px] font-medium text-red"><CircleAlert size={16} /> {error}</p>}

            {phase === 'done' ? (
              <div className="mt-5 space-y-3">
                <div className="rounded-xl border border-ok/30 bg-ok/5 p-4">
                  <p className="flex items-center gap-2 text-[15px] font-bold text-ok"><CircleCheck size={18} /> Transaction recorded</p>
                  <p className="mt-1 text-[14px] text-graphite">
                    <span className="font-mono">{snapshot?.tx.transactionId ?? snapshot?.tx.id}</span> · {snapshot?.tx.employee} · {snapshot && fmtDateTime(snapshot.tx.at)}
                  </p>
                </div>
                <Button size="lg" className="w-full" onClick={again}>
                  <RotateCcw size={18} /> {liveRoll?.status === 'available' ? 'Cut again from this roll' : 'Select another roll'}
                </Button>
                <Button variant="secondary" className="w-full" onClick={() => navigate('/employee/history')}>View stock history</Button>
              </div>
            ) : (
              <button
                onClick={() => { setTouched(true); setError(null); if (valid) setConfirm(true) }}
                disabled={busy || mutating || !roll}
                className={cx(
                  'group relative mt-5 flex h-16 w-full items-center justify-center gap-3 overflow-hidden rounded-xl text-[18px] font-extrabold tracking-[0.06em] text-white transition-all',
                  valid && !busy && !mutating ? 'bg-red shadow-[0_10px_30px_-10px_rgba(201,35,45,0.8),inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-red-600 active:translate-y-px' : 'bg-graphite-500/40',
                )}
              >
                <Scissors size={22} className={cx('transition-transform', valid && 'group-hover:-rotate-12')} />
                {busy || mutating ? 'CUTTING…' : 'CUT TAPE'}
              </button>
            )}
          </div>
        </section>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Confirm tape cut"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button onClick={runCut}><Scissors size={18} /> Confirm and cut</Button>
          </>
        }
      >
        {roll && ps && (
          <div className="space-y-4">
            <p className="text-[15.5px] text-graphite">
              This reduces only roll <b className="font-mono">{roll.rollId ?? roll.id}</b>. The rest of the roll stays in inventory.
            </p>
            <dl className="divide-y divide-silver-100 rounded-xl border border-silver-200 text-[15px]">
              {[
                ['Product', `${ps.product.name}`],
                ['SKU', ps.product.sku],
                ['Currently available', fmtM(available, 2)],
                ['Cutting length', fmtM(len, 2)],
                ['Remaining after cut', fmtM(after, 2)],
                ['Operator', operator],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-graphite-500">{k}</dt>
                  <dd className={cx('text-right font-semibold text-ink', k === 'Remaining after cut' && 'text-red')}>{v}</dd>
                </div>
              ))}
            </dl>
            {after === 0 && <p className="rounded-lg bg-warn/10 px-4 py-3 text-[14.5px] text-[#8a5d05]">This uses the whole roll. It will be marked as depleted.</p>}
          </div>
        )}
      </Modal>
    </>
  )
}
