/**
 * Domain model shared across landing, employee, and admin views.
 * Shapes match the MongoDB collections (products, rolls, vendors, transactions, purchases, settings).
 */

export type CategoryId =
  | 'double-sided'
  | 'single-sided'
  | 'foam'
  | 'masking'
  | 'pvc'
  | 'pet'
  | 'protective-film'
  | 'specialty'

export interface Category {
  id: CategoryId
  name: string
  short: string
  description: string
  applications: string[]
  /** Visual tokens used by the rendered tape roll */
  tone: { face: string; edge: string; liner?: string; core: string }
}

export interface Product {
  id: string
  name: string
  sku: string
  category: CategoryId
  widthMm: number
  thicknessMm: number
  brand: string
  standardRollLength: number // metres
  purchasePrice: number // INR per roll
  sellingPrice: number // INR per roll
  minStockRolls: number
  imageUrl?: string
  active: boolean
  createdAt: string
  updatedAt?: string
}

export type RollStatus = 'available' | 'depleted' | 'damaged'

export interface Roll {
  id: string // MongoDB ObjectId string
  rollId?: string // Unique human-readable Roll ID, e.g. RL-2612-00001
  productId: string
  vendorId: string
  purchaseId?: string
  originalLength: number
  consumedLength: number
  remainingLength?: number
  unitPrice?: number
  status: RollStatus
  receivedAt: string
  invoiceRef: string
  location: string
}

export interface Vendor {
  id: string
  vendorCode?: string
  name: string
  contactPerson: string
  email: string
  phone: string
  address: string
  city: string
  categories: CategoryId[]
  since: number
  rating: number
  active: boolean
  mark: {
    shape: 'hex' | 'circle' | 'slash' | 'diamond' | 'stack' | 'ring' | 'chevron' | 'square'
    initials: string
    style: 'serif' | 'wide' | 'mono' | 'condensed' | 'italic'
  }
}

export type TxType = 'receipt' | 'cut' | 'adjustment' | 'damaged'

export interface Transaction {
  id: string
  transactionId?: string
  type: TxType
  productId: string
  rollId: string
  rollCode?: string
  vendorId?: string
  purchaseId?: string
  /** Positive for additions, negative for consumption */
  lengthDelta: number
  rollsDelta: number
  value: number
  at: string
  employee: string
  reference?: string
  note?: string
}

export interface PurchaseItem {
  productId: string
  rolls: number
  lengthPerRoll: number
  unitPrice: number
  lineTotal: number
}

export interface Purchase {
  id: string
  purchaseId: string
  vendorId: string
  invoiceNumber: string
  purchaseDate: string
  items: PurchaseItem[]
  totalAmount: number
  receivedBy: string
  notes?: string
  createdAt: string
}

export interface OrgSettings {
  companyName: string
  plantLocation: string
  currency: 'INR' | 'USD' | 'EUR'
  lengthUnit: 'm' | 'ft'
  defaultMinStockRolls: number
  rollIdPrefix: string
}

export interface HealthStatus {
  ok: boolean
  status: string
  database: string
  readyState: number
  uptimeSeconds: number
  timestamp: string
}

export type StockStatus = 'in-stock' | 'low' | 'out'

export interface ProductStock {
  product: Product
  rolls: Roll[]
  availableRolls: Roll[]
  availableRollCount: number
  availableLength: number
  status: StockStatus
  value: number
}
