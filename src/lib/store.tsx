import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import type {
  HealthStatus,
  OrgSettings,
  Product,
  ProductStock,
  Purchase,
  Roll,
  StockStatus,
  Transaction,
  Vendor,
} from '@/data/types'

interface State {
  products: Product[]
  rolls: Roll[]
  vendors: Vendor[]
  transactions: Transaction[]
  purchases: Purchase[]
  settings: OrgSettings | null
  health: HealthStatus | null
}

const EMPTY_STATE: State = {
  products: [],
  rolls: [],
  vendors: [],
  transactions: [],
  purchases: [],
  settings: null,
  health: null,
}

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

export const remainingOf = (r: Roll) =>
  r.remainingLength !== undefined
    ? Math.max(0, Math.round(r.remainingLength * 100) / 100)
    : Math.max(0, Math.round((r.originalLength - r.consumedLength) * 100) / 100)

export function stockStatus(count: number, min: number): StockStatus {
  if (count === 0) return 'out'
  if (count < min) return 'low'
  return 'in-stock'
}

interface Ctx extends State {
  loading: boolean
  mutating: boolean
  error: string | null
  apiConnected: boolean
  demoProductId: string
  demoRollId: string
  stock: ProductStock[]
  stockById: Map<string, ProductStock>
  productById: Map<string, Product>
  vendorById: Map<string, Vendor>
  rollById: Map<string, Roll>
  refresh: () => Promise<void>
  receiveStock: (input: {
    productId: string
    vendorId: string
    rolls: number
    lengthPerRoll: number
    invoiceRef: string
    purchaseDate: string
    unitPrice?: number
    notes?: string
    employee?: string
  }) => Promise<Result<Roll[]>>
  cutRoll: (input: {
    rollId: string
    length: number
    employee: string
    reference?: string
    note?: string
  }) => Promise<Result<{ roll: Roll; tx: Transaction }>>
  markDamaged: (rollId: string, note: string, employee?: string) => Promise<Result>
  adjustRoll: (rollId: string, delta: number, note: string, employee?: string) => Promise<Result>
  saveProduct: (p: Product) => Promise<Result<Product>>
  setProductActive: (id: string, active: boolean) => Promise<Result<Product>>
  saveVendor: (v: Vendor) => Promise<Result<Vendor>>
  saveSettings: (s: Partial<OrgSettings>) => Promise<Result<OrgSettings>>
  reset: () => Promise<Result>
}

const StoreContext = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(EMPTY_STATE)
  const [loading, setLoading] = useState(true)
  const [mutating, setMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [products, rolls, vendors, transactions, purchases, settings, health] = await Promise.all([
        api.products.list(),
        api.rolls.list(),
        api.vendors.list(),
        api.transactions.list(),
        api.purchases.list(),
        api.settings.get(),
        api.health(),
      ])
      setState({ products, rolls, vendors, transactions, purchases, settings, health })
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory from backend.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const wrap = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
      setMutating(true)
      try {
        const data = await fn()
        await refresh()
        return { ok: true, data }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Operation failed.' }
      } finally {
        setMutating(false)
      }
    },
    [refresh],
  )

  const actions = useMemo(
    () => ({
      refresh,

      receiveStock(input: {
        productId: string
        vendorId: string
        rolls: number
        lengthPerRoll: number
        invoiceRef: string
        purchaseDate: string
        unitPrice?: number
        notes?: string
        employee?: string
      }): Promise<Result<Roll[]>> {
        return wrap(async () => {
          const res = await api.rolls.receive(input)
          return res.rolls
        })
      },

      cutRoll(input: {
        rollId: string
        length: number
        employee: string
        reference?: string
        note?: string
      }): Promise<Result<{ roll: Roll; tx: Transaction }>> {
        return wrap(async () => {
          const res = await api.rolls.cut(input.rollId, {
            length: input.length,
            employee: input.employee,
            reference: input.reference,
            note: input.note,
          })
          return { roll: res.roll, tx: res.transaction }
        })
      },

      markDamaged(rollId: string, note: string, employee?: string): Promise<Result> {
        return wrap(async () => {
          await api.rolls.markDamaged(rollId, note, employee)
          return undefined
        })
      },

      adjustRoll(rollId: string, delta: number, note: string, employee?: string): Promise<Result> {
        return wrap(async () => {
          await api.rolls.adjust(rollId, { delta, note, employee })
          return undefined
        })
      },

      saveProduct(p: Product): Promise<Result<Product>> {
        return wrap(async () => {
          if (p.id) {
            return api.products.update(p.id, {
              name: p.name,
              sku: p.sku,
              category: p.category,
              widthMm: p.widthMm,
              thicknessMm: p.thicknessMm,
              brand: p.brand,
              standardRollLength: p.standardRollLength,
              purchasePrice: p.purchasePrice,
              sellingPrice: p.sellingPrice,
              minStockRolls: p.minStockRolls,
              active: p.active,
            })
          }
          return api.products.create({
            name: p.name,
            sku: p.sku,
            category: p.category,
            widthMm: p.widthMm,
            thicknessMm: p.thicknessMm,
            brand: p.brand,
            standardRollLength: p.standardRollLength,
            purchasePrice: p.purchasePrice,
            sellingPrice: p.sellingPrice,
            minStockRolls: p.minStockRolls,
            active: p.active,
          })
        })
      },

      setProductActive(id: string, active: boolean): Promise<Result<Product>> {
        return wrap(() => api.products.setStatus(id, active))
      },

      saveVendor(v: Vendor): Promise<Result<Vendor>> {
        return wrap(async () => {
          if (v.id) {
            return api.vendors.update(v.id, {
              name: v.name,
              contactPerson: v.contactPerson,
              email: v.email,
              phone: v.phone,
              address: v.address,
              city: v.city,
              categories: v.categories,
              since: v.since,
              rating: v.rating,
              active: v.active,
              mark: v.mark,
            })
          }
          return api.vendors.create({
            name: v.name,
            contactPerson: v.contactPerson,
            email: v.email,
            phone: v.phone,
            address: v.address,
            city: v.city,
            categories: v.categories,
            since: v.since,
            rating: v.rating,
            active: v.active,
            mark: v.mark,
          })
        })
      },

      saveSettings(s: Partial<OrgSettings>): Promise<Result<OrgSettings>> {
        return wrap(() => api.settings.update(s))
      },

      reset(): Promise<Result> {
        return wrap(async () => {
          await api.settings.resetDemo()
          return undefined
        })
      },
    }),
    [refresh, wrap],
  )

  const derived = useMemo(() => {
    const rollsByProduct = new Map<string, Roll[]>()
    for (const r of state.rolls) {
      const list = rollsByProduct.get(r.productId)
      if (list) list.push(r)
      else rollsByProduct.set(r.productId, [r])
    }

    const stock: ProductStock[] = state.products.map((product) => {
      const rolls = rollsByProduct.get(product.id) ?? []
      const availableRolls = rolls.filter((r) => r.status === 'available' && remainingOf(r) > 0)
      const availableLength = availableRolls.reduce((a, r) => a + remainingOf(r), 0)
      const value = availableRolls.reduce(
        (a, r) => a + (remainingOf(r) / r.originalLength) * (r.unitPrice ?? product.purchasePrice),
        0,
      )
      return {
        product,
        rolls,
        availableRolls,
        availableRollCount: availableRolls.length,
        availableLength,
        status: stockStatus(availableRolls.length, product.minStockRolls),
        value,
      }
    })

    const demoRoll =
      state.rolls.find((r) => r.rollId === 'RL-2406-10035' && r.status === 'available') ??
      state.rolls.find((r) => r.status === 'available' && remainingOf(r) > 0)
    const demoProduct =
      (demoRoll && state.products.find((p) => p.id === demoRoll.productId)) ??
      state.products.find((p) => p.active)

    return {
      stock,
      stockById: new Map(stock.map((s) => [s.product.id, s])),
      productById: new Map(state.products.map((p) => [p.id, p])),
      vendorById: new Map(state.vendors.map((v) => [v.id, v])),
      rollById: new Map(state.rolls.map((r) => [r.id, r])),
      demoProductId: demoProduct?.id ?? '',
      demoRollId: demoRoll?.id ?? '',
    }
  }, [state.products, state.rolls, state.vendors])

  const apiConnected = !error && !!state.health?.ok

  const value = useMemo(
    () => ({
      ...state,
      ...derived,
      ...actions,
      loading,
      mutating,
      error,
      apiConnected,
    }),
    [state, derived, actions, loading, mutating, error, apiConnected],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
