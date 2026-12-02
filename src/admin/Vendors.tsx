import { useMemo, useState } from 'react'
import { Mail, MapPin, Pencil, Phone, Plus, Search, Star, User } from 'lucide-react'
import { VendorMark } from '@/components/brand'
import { BarChart } from '@/components/charts'
import { Button, Field, Input, Modal, Pagination, paginate, Toast } from '@/components/ui'
import { CATEGORIES, categoryById } from '@/data/seed'
import type { CategoryId, Vendor } from '@/data/types'
import { cx, fmtDate, fmtINR, fmtM } from '@/lib/format'
import { Link } from '@/lib/router'
import { useStore } from '@/lib/store'
import { AdminTitle, Panel } from './AdminPortal'
import { monthBuckets, purchases, vendorTotals } from './analytics'

const blankVendor = (): Vendor => ({
  id: '',
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  categories: [],
  since: new Date().getFullYear(),
  rating: 4,
  active: true,
  mark: { shape: 'square', initials: '', style: 'wide' },
})

export function Vendors() {
  const { vendors, transactions } = useStore()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Vendor | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const totals = useMemo(() => new Map(vendorTotals(transactions, vendors).map((t) => [t.vendor.id, t])), [transactions, vendors])
  const list = vendors.filter((v) => (v.name + v.id + v.contactPerson + v.city).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <AdminTitle title="Vendor management" sub={`${vendors.filter((v) => v.active).length} active suppliers`} actions={<Button onClick={() => setEditing(blankVendor())}><Plus size={18} /> Add vendor</Button>} />
      <div className="relative mb-6 max-w-[480px]">
        <Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-silver" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vendor, ID, contact or city" className="pl-10" aria-label="Search vendors" />
      </div>
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((v) => {
          const t = totals.get(v.id)
          return (
            <Link key={v.id} to={`/admin/vendors/${v.id}`} className={cx('group flex flex-col rounded-2xl border border-white/[0.06] bg-graphite-700 p-6 transition-colors hover:border-white/20', !v.active && 'opacity-60')}>
              <div className="flex items-start justify-between gap-3">
                <VendorMark vendor={v} tone="dark" />
                <span className="font-mono text-[13px] text-silver">{v.vendorCode ?? v.id.slice(-6).toUpperCase()}</span>
              </div>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {v.categories.map((c) => <span key={c} className="rounded-md bg-white/[0.05] px-2.5 py-1 text-[13px] text-silver-100">{categoryById[c].short}</span>)}
                {!v.active && <span className="rounded-md bg-red/20 px-2.5 py-1 text-[13px] font-semibold text-[#ff6b73]">Inactive</span>}
              </div>
              <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-5 text-[14px]">
                <div><dt className="text-silver">Purchases</dt><dd className="tabular text-[17px] font-bold text-white">{fmtINR(t?.value ?? 0, true)}</dd></div>
                <div><dt className="text-silver">Rolls</dt><dd className="tabular text-[17px] font-bold text-white">{t?.rolls ?? 0}</dd></div>
                <div><dt className="text-silver">Rating</dt><dd className="flex items-center gap-1 text-[17px] font-bold text-white"><Star size={15} className="fill-[#f0b648] text-[#f0b648]" />{v.rating}</dd></div>
              </dl>
              <p className="mt-4 text-[14px] text-silver">{v.contactPerson} · {v.city}</p>
            </Link>
          )
        })}
      </div>
      {editing && <VendorForm vendor={editing} onClose={() => setEditing(null)} onSaved={(v) => { setEditing(null); setToast(`${v.name} saved`) }} />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}

function VendorForm({ vendor, onClose, onSaved }: { vendor: Vendor; onClose: () => void; onSaved: (v: Vendor) => void }) {
  const { saveVendor, mutating } = useStore()
  const [f, setF] = useState(vendor)
  const [err, setErr] = useState<Record<string, string>>({})
  const set = (k: keyof Vendor) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const toggle = (c: CategoryId) => setF((x) => ({ ...x, categories: x.categories.includes(c) ? x.categories.filter((y) => y !== c) : [...x.categories, c] }))
  const submit = async () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Company name is required.'
    if (!f.contactPerson.trim()) e.contactPerson = 'Contact person is required.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email.'
    if (f.phone.replace(/\D/g, '').length < 8) e.phone = 'Enter a valid phone number.'
    if (f.categories.length === 0) e.categories = 'Select at least one category.'
    setErr(e)
    if (Object.keys(e).length || mutating) return
    const initials = f.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
    const res = await saveVendor({ ...f, mark: { ...f.mark, initials: f.mark.initials || initials } })
    if (!res.ok) return setErr({ name: res.error })
    onSaved(res.data)
  }
  return (
    <Modal open wide onClose={onClose} title={vendor.id ? `Edit ${vendor.name}` : 'Add vendor'} footer={<><Button variant="secondary" onClick={onClose} disabled={mutating}>Cancel</Button><Button onClick={submit} disabled={mutating}>{mutating ? 'Saving…' : vendor.id ? 'Save changes' : 'Create vendor'}</Button></>}>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Vendor company name" htmlFor="vf-n" error={err.name} className="md:col-span-2"><Input id="vf-n" value={f.name} onChange={set('name')} invalid={!!err.name} /></Field>
        <Field label="Contact person" htmlFor="vf-c" error={err.contactPerson}><Input id="vf-c" value={f.contactPerson} onChange={set('contactPerson')} invalid={!!err.contactPerson} /></Field>
        <Field label="Email" htmlFor="vf-e" error={err.email}><Input id="vf-e" type="email" value={f.email} onChange={set('email')} invalid={!!err.email} /></Field>
        <Field label="Phone number" htmlFor="vf-p" error={err.phone}><Input id="vf-p" type="tel" value={f.phone} onChange={set('phone')} invalid={!!err.phone} /></Field>
        <Field label="City" htmlFor="vf-city"><Input id="vf-city" value={f.city} onChange={set('city')} /></Field>
        <Field label="Address" htmlFor="vf-a" className="md:col-span-2"><Input id="vf-a" value={f.address} onChange={set('address')} /></Field>
        <Field label="Tape categories supplied" error={err.categories} className="md:col-span-2">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" onClick={() => toggle(c.id)} aria-pressed={f.categories.includes(c.id)} className={cx('h-10 rounded-lg border px-3.5 text-[14px] font-semibold transition-colors', f.categories.includes(c.id) ? 'border-red bg-red/15 text-white' : 'border-white/10 text-silver hover:border-white/25')}>{c.short}</button>
            ))}
          </div>
        </Field>
        <label className="flex items-center gap-3 text-[15px] md:col-span-2">
          <input type="checkbox" checked={f.active} onChange={(e) => setF((x) => ({ ...x, active: e.target.checked }))} className="size-5 accent-[#C9232D]" />
          Vendor is active and can be selected for new receipts
        </label>
      </div>
    </Modal>
  )
}

export function VendorDetail({ id }: { id: string }) {
  const { vendorById, transactions, productById, vendors } = useStore()
  const [editing, setEditing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const v = vendorById.get(id)
  const pos = useMemo(() => purchases(transactions.filter((t) => t.vendorId === id)), [transactions, id])
  const total = useMemo(() => vendorTotals(transactions, vendors).find((x) => x.vendor.id === id), [transactions, vendors, id])
  const monthlyV = useMemo(() => {
    const b = monthBuckets(6)
    const vals = b.map((m) => pos.filter((p) => p.at.startsWith(m.key)).reduce((a, p) => a + p.value, 0))
    return { labels: b.map((x) => x.label), vals }
  }, [pos])
  const supplied = useMemo(() => [...new Set(pos.map((p) => p.productId))].map((pid) => productById.get(pid)!).filter(Boolean), [pos, productById])
  if (!v) return <AdminTitle title="Vendor not found" back={{ to: '/admin/vendors', label: 'Vendors' }} />
  const pg = paginate(pos, page, 10)
  return (
    <>
      <AdminTitle back={{ to: '/admin/vendors', label: 'Vendors' }} title={v.name} sub={<span className="font-mono">{v.vendorCode ?? v.id.slice(-6).toUpperCase()} · Partner since {v.since}</span>} actions={<Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={17} /> Edit vendor</Button>} />
      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <Panel>
            <div className="metal -m-5 mb-6 flex h-36 items-center justify-center rounded-t-2xl md:-m-6 md:mb-6"><VendorMark vendor={v} /></div>
            <ul className="space-y-4 text-[15px]">
              {[
                [User, 'Contact person', v.contactPerson],
                [Mail, 'Email', v.email],
                [Phone, 'Phone', v.phone],
                [MapPin, 'Address', `${v.address}, ${v.city}`],
              ].map(([I, k, val]) => {
                const Icon = I as typeof User
                return (
                  <li key={k as string} className="flex gap-3.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-silver"><Icon size={18} /></span>
                    <span className="min-w-0"><span className="block text-[13.5px] text-silver">{k as string}</span><span className="block break-words font-semibold text-white">{val as string}</span></span>
                  </li>
                )
              })}
            </ul>
          </Panel>
          <Panel title="Supplied tape categories">
            <div className="flex flex-wrap gap-2">{v.categories.map((c) => <span key={c} className="rounded-lg border border-white/10 px-3 py-1.5 text-[14px] font-semibold text-white">{categoryById[c].name}</span>)}</div>
            <p className="mt-5 text-[14px] text-silver">Products supplied ({supplied.length})</p>
            <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
              {supplied.map((p) => <li key={p.id}><Link to={`/admin/products/${p.id}`} className="block truncate rounded-lg px-2 py-1.5 text-[14.5px] text-silver-100 hover:bg-white/[0.04] hover:text-white">{p.name}</Link></li>)}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ['Total purchase value', fmtINR(total?.value ?? 0, true)],
              ['Rolls supplied', String(total?.rolls ?? 0)],
              ['Metres supplied', fmtM(total?.metres ?? 0, 0)],
              ['Last delivery', total?.last ? fmtDate(total.last) : '—'],
            ].map(([k, val]) => (
              <div key={k} className="rounded-2xl border border-white/[0.06] bg-graphite-700 p-5"><p className="text-[14px] text-silver">{k}</p><p className="font-display tabular mt-2 text-[24px] font-extrabold text-white md:text-[26px]">{val}</p></div>
            ))}
          </div>
          <Panel title="Monthly purchase value" sub="Last six months">
            <BarChart labels={monthlyV.labels} series={[{ name: 'Purchases', color: '#C9232D', values: monthlyV.vals }]} format={(x) => fmtINR(x, true)} height={220} />
          </Panel>
          <Panel title="Purchase history" pad={false}>
            <div className="scrollbar-thin mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-[15px]">
                <thead className="text-left text-[14px] text-silver"><tr>{['Date', 'Invoice', 'Product', 'Rolls', 'Metres', 'Value'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {pg.rows.map((p) => (
                    <tr key={p.ref + p.productId + p.at} className="border-t border-white/[0.05]">
                      <td className="px-5 py-3 whitespace-nowrap">{fmtDate(p.at)}</td>
                      <td className="px-5 py-3 font-mono text-[14px] text-white">{p.ref}</td>
                      <td className="max-w-[280px] truncate px-5 py-3"><Link to={`/admin/products/${p.productId}`} className="hover:text-white hover:underline">{productById.get(p.productId)?.name}</Link></td>
                      <td className="tabular px-5 py-3">{p.rolls}</td>
                      <td className="tabular px-5 py-3">{fmtM(p.metres, 0)}</td>
                      <td className="tabular px-5 py-3 font-semibold text-white">{fmtINR(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-white/[0.06] p-4"><Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={pos.length} pageSize={10} /></div>
          </Panel>
        </div>
      </div>
      {editing && <VendorForm vendor={v} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setToast('Vendor updated') }} />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
