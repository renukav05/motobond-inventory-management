import { useEffect, useState } from 'react'
import { Database, RotateCcw, Server } from 'lucide-react'
import { Button, Field, Input, Modal, Select, Toast } from '@/components/ui'
import type { OrgSettings } from '@/data/types'
import { API_BASE } from '@/lib/api'
import { useStore } from '@/lib/store'
import { AdminTitle, Panel } from './AdminPortal'

export default function SettingsPage() {
  const { settings, health, apiConnected, saveSettings, reset, mutating } = useStore()
  const [confirm, setConfirm] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<OrgSettings>({
    companyName: settings?.companyName ?? 'Motobond Industries',
    plantLocation: settings?.plantLocation ?? 'Chakan plant · Main stores',
    currency: settings?.currency ?? 'INR',
    lengthUnit: settings?.lengthUnit ?? 'm',
    defaultMinStockRolls: settings?.defaultMinStockRolls ?? 5,
    rollIdPrefix: settings?.rollIdPrefix ?? 'RL',
  })

  useEffect(() => {
    if (settings) setForm(settings)
  }, [settings])

  const handleSave = async () => {
    const res = await saveSettings(form)
    setToast(res.ok ? 'Organisation settings saved to MongoDB' : res.error)
  }

  const handleReset = async () => {
    const res = await reset()
    setConfirm(false)
    setToast(res.ok ? 'Demo data restored in MongoDB' : res.error)
  }

  return (
    <>
      <AdminTitle title="Settings" sub="Organisation defaults and system connection" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Organisation">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Company name" htmlFor="s-n">
              <Input id="s-n" value={form.companyName} onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))} />
            </Field>
            <Field label="Plant / location" htmlFor="s-l">
              <Input id="s-l" value={form.plantLocation} onChange={(e) => setForm((f) => ({ ...f, plantLocation: e.target.value }))} />
            </Field>
            <Field label="Currency" htmlFor="s-c">
              <Select id="s-c" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value as OrgSettings['currency'] }))}>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </Select>
            </Field>
            <Field label="Length unit" htmlFor="s-u">
              <Select id="s-u" value={form.lengthUnit} onChange={(e) => setForm((f) => ({ ...f, lengthUnit: e.target.value as OrgSettings['lengthUnit'] }))}>
                <option value="m">Metres</option>
                <option value="ft">Feet</option>
              </Select>
            </Field>
            <Field label="Default minimum stock (rolls)" htmlFor="s-m" hint="Applied to new products">
              <Input id="s-m" type="number" min={0} value={form.defaultMinStockRolls} onChange={(e) => setForm((f) => ({ ...f, defaultMinStockRolls: Number(e.target.value) || 0 }))} />
            </Field>
            <Field label="Roll ID prefix" htmlFor="s-p" hint="Format: RL-YYMM-00000">
              <Input id="s-p" value={form.rollIdPrefix} onChange={(e) => setForm((f) => ({ ...f, rollIdPrefix: e.target.value.toUpperCase() }))} className="font-mono" />
            </Field>
          </div>
          <div className="mt-6 flex justify-end">
            <Button onClick={handleSave} disabled={mutating}>
              {mutating ? 'Saving…' : 'Save settings'}
            </Button>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="System connection">
            <ul className="space-y-3">
              <li className="flex items-center gap-4 rounded-xl border border-white/[0.06] p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-white/[0.05] text-silver"><Server size={20} /></span>
                <div className="flex-1">
                  <p className="font-semibold text-white">Express API</p>
                  <p className="font-mono text-[13.5px] text-silver">{API_BASE}</p>
                </div>
                <span className={apiConnected ? 'rounded-md bg-ok/15 px-2.5 py-1 text-[13px] font-semibold text-[#6fd39d]' : 'rounded-md bg-[#f0b648]/15 px-2.5 py-1 text-[13px] font-semibold text-[#f0b648]'}>
                  {apiConnected ? 'Connected' : 'Not connected'}
                </span>
              </li>
              <li className="flex items-center gap-4 rounded-xl border border-white/[0.06] p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-white/[0.05] text-silver"><Database size={20} /></span>
                <div className="flex-1">
                  <p className="font-semibold text-white">Data source</p>
                  <p className="text-[14px] text-silver">
                    {health?.database === 'connected' ? 'MongoDB Atlas / Mongoose persistence' : 'Waiting for MongoDB connection'}
                  </p>
                </div>
                <span className={health?.database === 'connected' ? 'rounded-md bg-ok/15 px-2.5 py-1 text-[13px] font-semibold text-[#6fd39d]' : 'rounded-md bg-white/[0.06] px-2.5 py-1 text-[13px] font-semibold text-silver'}>
                  {health?.database === 'connected' ? 'MongoDB' : 'Offline'}
                </span>
              </li>
            </ul>
            <p className="mt-4 text-[14px] leading-relaxed text-silver">
              Endpoints are wired through <span className="font-mono text-silver-100">src/lib/api.ts</span> and managed in <span className="font-mono text-silver-100">src/lib/store.tsx</span> with server-side MongoDB transactions.
            </p>
          </Panel>
          <Panel title="Demo dataset">
            <p className="text-[15px] text-silver">Restore the original sample dataset in MongoDB: 200 products, their individual rolls, 20 vendors and the transaction history.</p>
            <Button variant="danger" className="mt-4" onClick={() => setConfirm(true)} disabled={mutating}>
              <RotateCcw size={17} /> Reset demo data
            </Button>
          </Panel>
        </div>
      </div>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset demo data?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)} disabled={mutating}>Cancel</Button>
            <Button onClick={handleReset} disabled={mutating}>{mutating ? 'Resetting…' : 'Reset'}</Button>
          </>
        }
      >
        <p className="text-[15.5px] text-silver-100">This restores the seeded sample dataset in MongoDB and discards custom changes.</p>
      </Modal>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
