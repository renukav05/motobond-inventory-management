import { useMemo, useState } from 'react'
import { Pencil, Plus, Power, Search } from 'lucide-react'
import { ProductVisual } from '@/components/brand'
import { Button, Field, Input, Modal, Pagination, paginate, Select, StatusPill, Toast, TxBadge } from '@/components/ui'
import { CATEGORIES, categoryById } from '@/data/seed'
import type { CategoryId, Product } from '@/data/types'
import { cx, fmtDate, fmtINR, fmtM } from '@/lib/format'
import { Link, navigate } from '@/lib/router'
import { remainingOf, useStore } from '@/lib/store'
import { AdminTitle, Panel } from './AdminPortal'

const blank = (): Product => ({
  id: '',
  name: '',
  sku: '',
  category: 'double-sided',
  widthMm: 25,
  thicknessMm: 0.2,
  brand: '',
  standardRollLength: 50,
  purchasePrice: 0,
  sellingPrice: 0,
  minStockRolls: 5,
  active: true,
  createdAt: '',
})

export function Products() {
  const { stock } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const [state, setState] = useState<'all' | 'active' | 'inactive'>('active')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Product | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const rows = useMemo(() => {
    const ql = q.toLowerCase()
    return stock.filter(
      (s) =>
        (cat === 'all' || s.product.category === cat) &&
        (state === 'all' || (state === 'active' ? s.product.active : !s.product.active)) &&
        (!ql || s.product.name.toLowerCase().includes(ql) || s.product.sku.toLowerCase().includes(ql) || s.product.brand.toLowerCase().includes(ql)),
    )
  }, [stock, q, cat, state])
  const pg = paginate(rows, page, 20)

  return (
    <>
      <AdminTitle
        title="Product management"
        sub={`${stock.length} products across ${CATEGORIES.length} tape categories`}
        actions={<Button onClick={() => setEditing(blank())}><Plus size={18} /> Add product</Button>}
      />
      <Panel pad={false}>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 md:p-5 lg:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-silver" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search name, SKU or brand" className="pl-10" aria-label="Search products" />
          </div>
          <Select value={cat} onChange={(e) => { setCat(e.target.value as CategoryId | 'all'); setPage(1) }} className="lg:w-60" aria-label="Category">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <div className="flex rounded-lg border border-white/10 bg-ink p-1">
            {(['active', 'inactive', 'all'] as const).map((s) => (
              <button key={s} onClick={() => { setState(s); setPage(1) }} className={cx('h-10 flex-1 rounded-md px-4 text-[14px] font-semibold capitalize', state === s ? 'bg-graphite-500 text-white' : 'text-silver hover:text-white')}>{s}</button>
            ))}
          </div>
        </div>
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[1180px] text-[15px]">
            <thead className="text-left text-[14px] text-silver">
              <tr>
                {['Product', 'Category', 'Size', 'Brand', 'Std roll', 'Purchase', 'Selling', 'Min level', 'Stock', ''].map((h) => (
                  <th key={h} className="px-4 py-3.5 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pg.rows.map(({ product: p, status, availableRollCount }) => (
                <tr key={p.id} className={cx('cursor-pointer border-t border-white/[0.05] hover:bg-white/[0.025]', !p.active && 'opacity-55')} onClick={() => navigate(`/admin/products/${p.id}`)}>
                  <td className="px-4 py-3.5"><p className="font-semibold text-white">{p.name}</p><p className="font-mono text-[13px] text-silver">{p.sku}</p></td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-silver-100">{categoryById[p.category].short}</td>
                  <td className="tabular px-4 py-3.5 whitespace-nowrap">{p.widthMm} × {p.thicknessMm} mm</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{p.brand}</td>
                  <td className="tabular px-4 py-3.5">{p.standardRollLength} m</td>
                  <td className="tabular px-4 py-3.5">{fmtINR(p.purchasePrice)}</td>
                  <td className="tabular px-4 py-3.5">{fmtINR(p.sellingPrice)}</td>
                  <td className="tabular px-4 py-3.5">{p.minStockRolls} rolls</td>
                  <td className="px-4 py-3.5">{p.active ? <span className="flex items-center gap-2"><StatusPill status={status} /><span className="tabular text-silver">{availableRollCount}</span></span> : <span className="rounded-md bg-white/[0.06] px-2.5 py-1 text-[13px] font-semibold text-silver">Inactive</span>}</td>
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}><Pencil size={16} /> Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="py-16 text-center text-[16px] text-silver">No products match.</p>}
        <div className="border-t border-white/[0.06] p-4"><Pagination page={pg.page} pageCount={pg.pageCount} onPage={setPage} total={rows.length} pageSize={20} /></div>
      </Panel>
      {editing && <ProductForm product={editing} onClose={() => setEditing(null)} onSaved={(p, created) => { setEditing(null); setToast(created ? `${p.name} created` : `${p.name} updated`) }} />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}

export function ProductForm({ product, onClose, onSaved }: { product: Product; onClose: () => void; onSaved: (p: Product, created: boolean) => void }) {
  const { saveProduct, mutating } = useStore()
  const [f, setF] = useState(product)
  const [err, setErr] = useState<Record<string, string>>({})
  const created = !product.id
  const num = (k: keyof Product) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value === '' ? ('' as unknown as number) : Number(e.target.value) }))
  const str = (k: keyof Product) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const submit = async () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Product name is required.'
    if (!/^[A-Z0-9-]{4,}$/i.test(f.sku.trim())) e.sku = 'Use letters, numbers and dashes (min 4).'
    if (!(f.widthMm > 0)) e.widthMm = 'Width must be greater than 0.'
    if (!(f.thicknessMm > 0)) e.thicknessMm = 'Thickness must be greater than 0.'
    if (!(f.standardRollLength > 0)) e.standardRollLength = 'Roll length must be greater than 0.'
    if (!(f.purchasePrice >= 0)) e.purchasePrice = 'Enter a valid price.'
    if (!(f.sellingPrice >= 0)) e.sellingPrice = 'Enter a valid price.'
    else if (f.sellingPrice < f.purchasePrice) e.sellingPrice = 'Selling price is below purchase price.'
    if (!Number.isInteger(f.minStockRolls) || f.minStockRolls < 0) e.minStockRolls = 'Whole number of rolls.'
    if (!f.brand.trim()) e.brand = 'Brand or manufacturer is required.'
    setErr(e)
    if (Object.keys(e).length || mutating) return
    const res = await saveProduct({ ...f, sku: f.sku.trim().toUpperCase(), name: f.name.trim() })
    if (!res.ok) return setErr({ sku: res.error })
    onSaved(res.data, created)
  }
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={created ? 'Add product' : `Edit ${product.name}`}
      footer={<><Button variant="secondary" onClick={onClose} disabled={mutating}>Cancel</Button><Button onClick={submit} disabled={mutating}>{mutating ? 'Saving…' : created ? 'Create product' : 'Save changes'}</Button></>}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Product name" htmlFor="pf-n" error={err.name} className="md:col-span-2"><Input id="pf-n" value={f.name} onChange={str('name')} invalid={!!err.name} placeholder="Acrylic Foam AF Exterior 12mm" /></Field>
        <Field label="SKU" htmlFor="pf-s" error={err.sku}><Input id="pf-s" value={f.sku} onChange={str('sku')} invalid={!!err.sku} className="font-mono uppercase" placeholder="MB-FMT-01201" /></Field>
        <Field label="Tape category / type" htmlFor="pf-c">
          <Select id="pf-c" value={f.category} onChange={str('category')}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        </Field>
        <Field label="Width (mm)" htmlFor="pf-w" error={err.widthMm}><Input id="pf-w" type="number" step="0.1" value={f.widthMm} onChange={num('widthMm')} invalid={!!err.widthMm} /></Field>
        <Field label="Thickness (mm)" htmlFor="pf-t" error={err.thicknessMm}><Input id="pf-t" type="number" step="0.01" value={f.thicknessMm} onChange={num('thicknessMm')} invalid={!!err.thicknessMm} /></Field>
        <Field label="Brand / manufacturer" htmlFor="pf-b" error={err.brand}><Input id="pf-b" value={f.brand} onChange={str('brand')} invalid={!!err.brand} /></Field>
        <Field label="Standard roll length (m)" htmlFor="pf-l" error={err.standardRollLength}><Input id="pf-l" type="number" value={f.standardRollLength} onChange={num('standardRollLength')} invalid={!!err.standardRollLength} /></Field>
        <Field label="Purchase price per roll (₹)" htmlFor="pf-pp" error={err.purchasePrice}><Input id="pf-pp" type="number" value={f.purchasePrice} onChange={num('purchasePrice')} invalid={!!err.purchasePrice} /></Field>
        <Field label="Selling price per roll (₹)" htmlFor="pf-sp" error={err.sellingPrice} hint={f.purchasePrice > 0 && f.sellingPrice > 0 ? `Margin ${Math.round(((f.sellingPrice - f.purchasePrice) / f.sellingPrice) * 100)}%` : undefined}><Input id="pf-sp" type="number" value={f.sellingPrice} onChange={num('sellingPrice')} invalid={!!err.sellingPrice} /></Field>
        <Field label="Minimum stock level (rolls)" htmlFor="pf-m" error={err.minStockRolls} hint="Alerts trigger below this level"><Input id="pf-m" type="number" step="1" value={f.minStockRolls} onChange={num('minStockRolls')} invalid={!!err.minStockRolls} /></Field>
      </div>
    </Modal>
  )
}

export function ProductDetail({ id }: { id: string }) {
  const { stockById, vendorById, transactions, setProductActive } = useStore()
  const [editing, setEditing] = useState(false)
  const [confirmOff, setConfirmOff] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const s = stockById.get(id)
  if (!s) return <AdminTitle title="Product not found" back={{ to: '/admin/products', label: 'Products' }} />
  const p = s.product
  const cat = categoryById[p.category]
  const txs = transactions.filter((t) => t.productId === id).slice(0, 12)
  const vendorIds = [...new Set(s.rolls.map((r) => r.vendorId))]
  return (
    <>
      <AdminTitle
        back={{ to: '/admin/products', label: 'Products' }}
        title={p.name}
        sub={<span className="font-mono">{p.sku} · {cat.name}</span>}
        actions={
          <>
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={17} /> Edit</Button>
            {p.active ? (
              <Button variant="danger" onClick={() => setConfirmOff(true)}><Power size={17} /> Deactivate</Button>
            ) : (
              <Button onClick={async () => { const res = await setProductActive(id, true); setToast(res.ok ? 'Product reactivated' : res.error) }}><Power size={17} /> Reactivate</Button>
            )}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <Panel>
            <div className="metal-dark -m-5 mb-5 flex h-56 items-center justify-center overflow-hidden rounded-t-2xl md:-m-6 md:mb-6">
              <ProductVisual product={p} fallbackSize={240} fill={s.availableRollCount ? 0.85 : 0.1} />
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-[15px]">
              {[
                ['Width', `${p.widthMm} mm`],
                ['Thickness', `${p.thicknessMm} mm`],
                ['Brand', p.brand],
                ['Standard roll', `${p.standardRollLength} m`],
                ['Purchase price', fmtINR(p.purchasePrice)],
                ['Selling price', fmtINR(p.sellingPrice)],
                ['Minimum level', `${p.minStockRolls} rolls`],
                ['Status', p.active ? 'Active' : 'Inactive'],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-[13.5px] text-silver">{k}</dt><dd className="font-semibold text-white">{v}</dd></div>
              ))}
            </dl>
          </Panel>
          <Panel title="Supplied by">
            <ul className="space-y-2">
              {vendorIds.map((v) => (
                <li key={v}><Link to={`/admin/vendors/${v}`} className="flex items-center justify-between rounded-xl border border-white/[0.06] px-4 py-3 text-[15px] font-semibold text-white hover:border-white/20">{vendorById.get(v)?.name}<span className="font-mono text-[13px] text-silver">{v}</span></Link></li>
              ))}
              {vendorIds.length === 0 && <li className="text-[15px] text-silver">No purchases recorded yet.</li>}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ['Available rolls', String(s.availableRollCount)],
              ['Available length', fmtM(s.availableLength, 0)],
              ['Stock value', fmtINR(s.value, true)],
              ['Status', ''],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-white/[0.06] bg-graphite-700 p-5">
                <p className="text-[14px] text-silver">{k}</p>
                {k === 'Status' ? <div className="mt-3"><StatusPill status={s.status} /></div> : <p className="font-display tabular mt-2 text-[28px] font-extrabold text-white">{v}</p>}
              </div>
            ))}
          </div>
          <Panel title="Individual rolls" sub={`${s.rolls.length} rolls on record`} pad={false}>
            <div className="scrollbar-thin mt-4 max-h-[420px] overflow-auto">
              <table className="w-full min-w-[720px] text-[15px]">
                <thead className="sticky top-0 bg-graphite-700 text-left text-[14px] text-silver"><tr>{['Roll ID', 'Vendor', 'Remaining', 'Original', 'Status', 'Received'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {s.rolls.map((r) => (
                    <tr key={r.id} className="border-t border-white/[0.05]">
                      <td className="px-5 py-3 font-mono text-[14px] text-white">{r.rollId ?? r.id}</td>
                      <td className="px-5 py-3">{vendorById.get(r.vendorId)?.name}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3"><span className="tabular w-16 font-semibold text-white">{fmtM(remainingOf(r))}</span><span className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.07]"><span className="block h-full bg-silver" style={{ width: `${(remainingOf(r) / r.originalLength) * 100}%` }} /></span></div>
                      </td>
                      <td className="tabular px-5 py-3">{fmtM(r.originalLength, 0)}</td>
                      <td className="px-5 py-3"><span className={cx('rounded-md px-2 py-0.5 text-[13px] font-semibold', r.status === 'available' ? 'bg-ok/15 text-[#6fd39d]' : r.status === 'damaged' ? 'bg-red/20 text-[#ff6b73]' : 'bg-white/[0.06] text-silver')}>{r.status}</span></td>
                      <td className="px-5 py-3 whitespace-nowrap">{fmtDate(r.receivedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Recent transactions">
            <ul className="divide-y divide-white/[0.05]">
              {txs.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[15px]">
                  <span className="flex items-center gap-3"><TxBadge type={t.type} /><span className="font-mono text-[14px]">{t.rollCode ?? t.rollId}</span></span>
                  <span className="text-silver">{t.employee} · {fmtDate(t.at)}</span>
                  <span className={cx('tabular font-mono font-semibold', t.lengthDelta > 0 ? 'text-[#6fd39d]' : 'text-white')}>{t.lengthDelta > 0 ? '+' : '−'}{Math.abs(t.lengthDelta).toFixed(1)} m</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      {editing && <ProductForm product={p} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setToast('Product updated') }} />}
      <Modal open={confirmOff} onClose={() => setConfirmOff(false)} title="Deactivate product?" footer={<><Button variant="secondary" onClick={() => setConfirmOff(false)}>Cancel</Button><Button onClick={async () => { const res = await setProductActive(id, false); setConfirmOff(false); setToast(res.ok ? 'Product deactivated' : res.error) }}>Deactivate</Button></>}>
        <p className="text-[15.5px] text-silver-100">{p.name} will be hidden from the employee portal and from new stock receipts. Existing rolls and history are kept.</p>
      </Modal>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
