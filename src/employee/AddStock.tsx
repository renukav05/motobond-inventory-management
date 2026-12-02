import { useMemo, useState, type FormEvent } from 'react'
import { ArrowRight, CircleCheck, CircleAlert, PackagePlus } from 'lucide-react'
import { TapeRoll } from '@/components/brand'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import { categoryById, EMPLOYEES } from '@/data/seed'
import type { Roll } from '@/data/types'
import { cx, fmtDate, fmtINR, fmtM, nf } from '@/lib/format'
import { navigate } from '@/lib/router'
import { useStore } from '@/lib/store'
import { PageTitle } from './Inventory'
import ProductPicker from './ProductPicker'

const today = () => new Date().toISOString().slice(0, 10)

export default function AddStock() {
  const { stock, vendors, stockById, receiveStock, mutating } = useStore()
  const options = useMemo(() => stock.filter((s) => s.product.active), [stock])
  const [f, setF] = useState({ productId: '', rolls: '', length: '', vendorId: '', invoice: '', date: today(), unitPrice: '', notes: '', employee: EMPLOYEES[0] })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)
  const [done, setDone] = useState<Roll[] | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const sel = f.productId ? stockById.get(f.productId) : undefined
  const cat = sel ? categoryById[sel.product.category] : null
  const vendorOptions = useMemo(() => {
    if (!sel) return vendors.filter((v) => v.active)
    const pref = vendors.filter((v) => v.active && v.categories.includes(sel.product.category))
    return [...pref, ...vendors.filter((v) => v.active && !pref.includes(v))]
  }, [vendors, sel])

  const rolls = Number(f.rolls)
  const length = Number(f.length)
  const price = Number(f.unitPrice)
  const errors = {
    productId: !f.productId ? 'Select the product you received.' : null,
    rolls: !f.rolls ? 'Enter how many rolls arrived.' : !Number.isInteger(rolls) || rolls < 1 ? 'Use a whole number of 1 or more.' : rolls > 500 ? 'Maximum 500 rolls per receipt.' : null,
    length: !f.length ? 'Enter the length of each roll.' : !(length > 0) ? 'Length must be greater than 0 m.' : length > 5000 ? 'Check the length (max 5,000 m).' : null,
    vendorId: !f.vendorId ? 'Select the supplying vendor.' : null,
    invoice: !f.invoice.trim() ? 'Enter the invoice or purchase reference.' : null,
    date: !f.date ? 'Select the purchase date.' : f.date > today() ? 'Purchase date cannot be in the future.' : null,
    unitPrice: f.unitPrice && !(price >= 0) ? 'Enter a valid price.' : null,
  }
  const show = (k: keyof typeof errors) => (touched[k] || submitted ? errors[k] : null)
  const valid = Object.values(errors).every((e) => !e)

  const pickProduct = (id: string) => {
    const p = stockById.get(id)!.product
    setF((x) => ({ ...x, productId: id, length: x.length || String(p.standardRollLength), unitPrice: String(p.purchasePrice) }))
    setTouched((t) => ({ ...t, productId: true }))
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    setServerError(null)
    if (!valid || mutating) return
    const res = await receiveStock({ productId: f.productId, vendorId: f.vendorId, rolls, lengthPerRoll: length, invoiceRef: f.invoice, purchaseDate: f.date, unitPrice: price || 0, notes: f.notes, employee: f.employee })
    if (!res.ok) return setServerError(res.error)
    setDone(res.data)
  }

  if (done && sel) {
    return (
      <div className="mx-auto max-w-[820px] py-6">
        <div className="overflow-hidden rounded-3xl border border-silver-200 bg-white">
          <div className="brushed-light flex flex-col items-center gap-4 border-b border-silver-200 px-6 py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-ok text-white"><CircleCheck size={32} /></span>
            <h1 className="font-display text-[30px] font-extrabold text-ink">Stock received</h1>
            <p className="max-w-md text-[16px] text-graphite">
              {done.length} roll{done.length > 1 ? 's' : ''} of <b>{sel.product.name}</b> have been added to inventory with unique Roll IDs.
            </p>
          </div>
          <div className="p-6 md:p-8">
            <p className="text-[14.5px] font-semibold text-graphite-500">New Roll IDs</p>
            <ul className="mt-3 flex max-h-56 flex-wrap gap-2 overflow-y-auto">
              {done.map((r) => (
                <li key={r.id} className="rounded-lg bg-paper px-3 py-1.5 font-mono text-[14px] font-semibold text-ink">{r.rollId ?? r.id}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => { setDone(null); setSubmitted(false); setTouched({}); setF({ productId: '', rolls: '', length: '', vendorId: '', invoice: '', date: today(), unitPrice: '', notes: '', employee: f.employee }) }}>
                <PackagePlus size={18} /> Receive another delivery
              </Button>
              <Button variant="secondary" onClick={() => navigate('/employee')}>View inventory</Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const total = valid ? rolls * length : (rolls > 0 ? rolls : 0) * (length > 0 ? length : 0)
  return (
    <>
      <PageTitle title="Add new stock" sub="Record a delivery. Each roll gets its own Roll ID." />
      <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-silver-200 bg-white p-5 md:p-7">
            <h2 className="flex items-center gap-3 text-[18px] font-bold text-ink"><span className="grid size-8 place-items-center rounded-lg bg-ink font-mono text-[13px] text-white">1</span>Product and quantity</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <Field label="Tape product" htmlFor="as-p" error={show('productId')} className="md:col-span-2">
                <ProductPicker id="as-p" options={options} value={f.productId} onChange={pickProduct} invalid={!!show('productId')} />
              </Field>
              <Field label="Number of rolls received" htmlFor="as-r" error={show('rolls')} hint="Whole rolls only">
                <Input id="as-r" type="number" inputMode="numeric" min={1} step={1} value={f.rolls} onChange={set('rolls')} onBlur={blur('rolls')} invalid={!!show('rolls')} placeholder="e.g. 12" />
              </Field>
              <Field label="Length per roll (m)" htmlFor="as-l" error={show('length')} hint={sel ? `Standard roll: ${sel.product.standardRollLength} m` : 'Metres per roll'}>
                <Input id="as-l" type="number" inputMode="decimal" min={0.1} step={0.1} value={f.length} onChange={set('length')} onBlur={blur('length')} invalid={!!show('length')} placeholder="e.g. 50" />
              </Field>
            </div>
          </section>

          <section className="rounded-2xl border border-silver-200 bg-white p-5 md:p-7">
            <h2 className="flex items-center gap-3 text-[18px] font-bold text-ink"><span className="grid size-8 place-items-center rounded-lg bg-ink font-mono text-[13px] text-white">2</span>Purchase details</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <Field label="Vendor" htmlFor="as-v" error={show('vendorId')} hint={sel ? 'Vendors listed first supply this category' : undefined}>
                <Select id="as-v" value={f.vendorId} onChange={set('vendorId')} onBlur={blur('vendorId')} invalid={!!show('vendorId')}>
                  <option value="">Select vendor</option>
                  {vendorOptions.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Invoice / purchase reference" htmlFor="as-i" error={show('invoice')}>
                <Input id="as-i" value={f.invoice} onChange={set('invoice')} onBlur={blur('invoice')} invalid={!!show('invoice')} placeholder="INV/104/5521" />
              </Field>
              <Field label="Purchase date" htmlFor="as-d" error={show('date')}>
                <Input id="as-d" type="date" max={today()} value={f.date} onChange={set('date')} onBlur={blur('date')} invalid={!!show('date')} />
              </Field>
              <Field label="Price per roll (₹)" htmlFor="as-pr" error={show('unitPrice')} hint="Defaults to the catalogue purchase price">
                <Input id="as-pr" type="number" min={0} step={1} value={f.unitPrice} onChange={set('unitPrice')} onBlur={blur('unitPrice')} placeholder="0" />
              </Field>
              <Field label="Received by" htmlFor="as-e">
                <Select id="as-e" value={f.employee} onChange={set('employee')}>
                  {EMPLOYEES.map((e) => <option key={e}>{e}</option>)}
                </Select>
              </Field>
              <Field label="Purchase details" htmlFor="as-n" className="md:col-span-2">
                <Textarea id="as-n" value={f.notes} onChange={set('notes')} rows={3} placeholder="Batch number, delivery condition, PO number…" />
              </Field>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-[150px]">
          <div className="overflow-hidden rounded-2xl bg-ink text-white">
            <div className="metal-dark p-6">
              <p className="text-[14.5px] font-semibold text-silver">Live purchase summary</p>
              <div className="mt-4 flex items-center gap-4">
                <div className="relative h-[92px] w-[120px] shrink-0">
                  {cat ? (
                    [2, 1, 0].map((k) => (
                      <div key={k} className="absolute transition-all" style={{ left: k * 14, top: k * -6, opacity: rolls > k ? 1 : 0.15 }}>
                        <TapeRoll tone={cat.tone} size={92} tail={false} />
                      </div>
                    ))
                  ) : (
                    <div className="grid h-full place-items-center rounded-xl border border-dashed border-white/15 text-[13px] text-silver">No product</div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[17px] font-bold">{sel?.product.name ?? 'Select a product'}</p>
                  <p className="font-mono text-[13.5px] text-silver">{sel?.product.sku ?? '—'}</p>
                </div>
              </div>
            </div>
            <dl className="space-y-3.5 p-6 text-[15px]">
              <Row k="Rolls" v={rolls > 0 ? nf.format(rolls) : '—'} />
              <Row k="Length per roll" v={length > 0 ? fmtM(length) : '—'} />
              <Row k="Vendor" v={vendors.find((v) => v.id === f.vendorId)?.name ?? '—'} />
              <Row k="Purchase date" v={f.date ? fmtDate(f.date) : '—'} />
              <div className="my-1 h-px bg-white/10" />
              <div className="flex items-end justify-between">
                <dt className="text-silver">Total length added</dt>
                <dd className="font-display tabular text-[30px] font-extrabold">{total > 0 ? nf.format(Math.round(total * 10) / 10) : '0'}<span className="ml-1 text-[16px] text-silver">m</span></dd>
              </div>
              <Row k="Purchase value" v={price > 0 && rolls > 0 ? fmtINR(price * rolls) : '—'} />
              {sel && <Row k="Stock after receipt" v={`${sel.availableRollCount + (rolls > 0 ? rolls : 0)} rolls`} />}
            </dl>
            <div className="border-t border-white/10 p-6 pt-5">
              <ul className="mb-5 space-y-2 text-[14px]">
                {(['productId', 'rolls', 'length', 'vendorId', 'invoice', 'date'] as const).map((k) => (
                  <li key={k} className={cx('flex items-center gap-2', errors[k] ? 'text-silver' : 'text-[#6fd39d]')}>
                    {errors[k] ? <CircleAlert size={16} className={submitted ? 'text-[#ff6b73]' : ''} /> : <CircleCheck size={16} />}
                    {{ productId: 'Product selected', rolls: 'Roll count valid', length: 'Roll length valid', vendorId: 'Vendor selected', invoice: 'Reference entered', date: 'Date valid' }[k]}
                  </li>
                ))}
              </ul>
              {serverError && <p className="mb-3 text-[14px] text-[#ff6b73]">{serverError}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={mutating}>
                {mutating ? 'Saving to MongoDB…' : <>Add {rolls > 0 ? rolls : ''} roll{rolls === 1 ? '' : 's'} to inventory <ArrowRight size={18} /></>}
              </Button>
              <p className="mt-3 text-center text-[13px] text-silver">Inventory updates as soon as you submit.</p>
            </div>
          </div>
        </aside>
      </form>
    </>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-silver">{k}</dt>
      <dd className="truncate text-right font-semibold">{v}</dd>
    </div>
  )
}
