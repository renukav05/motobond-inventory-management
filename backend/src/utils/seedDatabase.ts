import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { Counter } from '../models/Counter.js'
import { Product } from '../models/Product.js'
import { Purchase } from '../models/Purchase.js'
import { Roll } from '../models/Roll.js'
import { Settings } from '../models/Settings.js'
import { Transaction } from '../models/Transaction.js'
import { Vendor } from '../models/Vendor.js'
import { CATEGORY_IDS, getDefaultProductImageUrl, round2, type CategoryId } from '../types/domain.js'

const VENDOR_SEED: Array<
  [string, string, string, 'hex' | 'circle' | 'slash' | 'diamond' | 'stack' | 'ring' | 'chevron' | 'square', 'serif' | 'wide' | 'mono' | 'condensed' | 'italic', CategoryId[]]
> = [
  ['Nordtek Adhesive Systems', 'Ananya Rao', 'Pune', 'hex', 'wide', ['double-sided', 'foam']],
  ['Kaizen Bond Co.', 'Hiroshi Tanaka', 'Chennai', 'circle', 'serif', ['double-sided', 'specialty']],
  ['Veridian Polymers', 'Rahul Mehta', 'Ahmedabad', 'slash', 'italic', ['pvc', 'single-sided']],
  ['Apex Tapeworks', 'Sneha Kulkarni', 'Pune', 'chevron', 'condensed', ['masking', 'single-sided']],
  ['Solace Films', 'Arjun Nair', 'Bengaluru', 'ring', 'wide', ['protective-film', 'pet']],
  ['Helix Industrial Supply', 'Priya Sharma', 'Gurugram', 'diamond', 'mono', ['specialty', 'pvc']],
  ['Ironclad Converting', 'Vikram Singh', 'Faridabad', 'square', 'condensed', ['foam', 'double-sided']],
  ['Meridian Coatings', 'Kavya Iyer', 'Hosur', 'stack', 'serif', ['masking', 'pet']],
  ['Sakura Tape Industries', 'Kenji Mori', 'Chennai', 'circle', 'italic', ['masking', 'double-sided']],
  ['Vortex Materials', 'Aditya Joshi', 'Nashik', 'slash', 'wide', ['specialty', 'foam']],
  ['Quantum Polyfilm', 'Meera Pillai', 'Vadodara', 'ring', 'mono', ['protective-film', 'pet']],
  ['Atlas Foam Technologies', 'Rohit Desai', 'Aurangabad', 'hex', 'condensed', ['foam']],
  ['Orion Laminates', 'Nisha Gupta', 'Noida', 'diamond', 'serif', ['pet', 'specialty']],
  ['Redline Industrial', 'Karan Malhotra', 'Manesar', 'chevron', 'italic', ['single-sided', 'pvc']],
  ['Bharat Polytapes', 'Suresh Patil', 'Silvassa', 'square', 'wide', ['pvc', 'masking']],
  ['Crestmark Adhesives', 'Lakshmi Menon', 'Coimbatore', 'stack', 'condensed', ['double-sided', 'single-sided']],
  ['Delta Masking Solutions', 'Imran Shaikh', 'Mumbai', 'chevron', 'mono', ['masking']],
  ['Everbond Specialty', 'Divya Reddy', 'Hyderabad', 'circle', 'wide', ['specialty', 'double-sided']],
  ['Polaris PET Films', 'Aman Verma', 'Dehradun', 'ring', 'condensed', ['pet', 'protective-film']],
  ['Titan Converting Works', 'Neha Kapoor', 'Rudrapur', 'hex', 'serif', ['foam', 'specialty']],
]

const BRANDS = ['Motobond Pro', 'Adhesa', 'Stratabond', 'Kinetix', 'Polymark', 'Fixline', 'Duratac', 'Vectra']

const NAME_PARTS: Record<
  CategoryId,
  { base: string[]; suffix: string[]; widths: number[]; thick: number[]; length: number[]; price: [number, number] }
> = {
  'double-sided': {
    base: ['Acrylic Bond', 'Tissue Carrier', 'Hi-Tack PET Carrier', 'Emblem Mount', 'Clear Acrylic', 'Rubber Adhesive'],
    suffix: ['DS', 'DS Plus', 'DS HT', 'DS Clear'],
    widths: [6, 9, 12, 19, 25, 50],
    thick: [0.1, 0.15, 0.2, 0.25],
    length: [50, 50, 100],
    price: [380, 1450],
  },
  'single-sided': {
    base: ['Cloth Harness', 'Fleece Harness', 'Aluminium Foil', 'Kraft Paper', 'Duct Grade', 'Splicing'],
    suffix: ['SS', 'SS Pro', 'SS Flex'],
    widths: [12, 19, 25, 38, 50],
    thick: [0.13, 0.18, 0.25, 0.3],
    length: [25, 33, 50],
    price: [140, 620],
  },
  foam: {
    base: ['Acrylic Foam', 'PE Foam', 'Black VHB-Class', 'Grey Acrylic Foam', 'EPDM Sealing', 'PU Foam'],
    suffix: ['AF', 'AF Exterior', 'AF Interior'],
    widths: [6, 9, 12, 19, 25],
    thick: [0.8, 1.1, 1.6, 2.3, 3.0],
    length: [33, 33, 50],
    price: [620, 2850],
  },
  masking: {
    base: ['Crepe Paint Masking', 'Fine Line Masking', 'High Temp Masking', 'Washi Detail', 'Refinish Masking'],
    suffix: ['MK', 'MK 110', 'MK 140'],
    widths: [6, 12, 18, 24, 36, 48],
    thick: [0.11, 0.13, 0.15],
    length: [50, 50, 55],
    price: [70, 310],
  },
  pvc: {
    base: ['Electrical Insulation', 'Harness PVC', 'Floor Marking', 'Colour Code', 'Flame Retardant'],
    suffix: ['PV Black', 'PV Red', 'PV Grey', 'PV Yellow'],
    widths: [12, 19, 25, 48, 50],
    thick: [0.13, 0.15, 0.18],
    length: [20, 25, 33],
    price: [45, 260],
  },
  pet: {
    base: ['Polyester Masking', 'Battery Insulation', 'Splice PET', 'Silicone PET', 'Green Polyester'],
    suffix: ['PT', 'PT 200', 'PT HT'],
    widths: [6, 9, 12, 19, 25],
    thick: [0.05, 0.08, 0.1, 0.12],
    length: [66, 66, 100],
    price: [180, 940],
  },
  'protective-film': {
    base: ['Paint Guard', 'Chrome Shield', 'Glass Protect', 'Transit Film', 'Clear PU Guard'],
    suffix: ['PF Low', 'PF Medium', 'PF Clear'],
    widths: [300, 500, 600, 1000, 1250],
    thick: [0.05, 0.07, 0.1],
    length: [100, 100, 200],
    price: [1900, 8600],
  },
  specialty: {
    base: ['Conductive Copper', 'Aluminium Heat Shield', 'Glass Cloth HT', 'Kapton-Class Polyimide', 'Anti-Squeak Felt', 'Reflective Conspicuity'],
    suffix: ['SP', 'SP Shield', 'SP Max'],
    widths: [10, 12, 25, 50, 75],
    thick: [0.06, 0.08, 0.13, 0.18],
    length: [33, 33, 50],
    price: [520, 3900],
  },
}

const PREFIX: Record<CategoryId, string> = {
  'double-sided': 'DST',
  'single-sided': 'SST',
  foam: 'FMT',
  masking: 'MSK',
  pvc: 'PVC',
  pet: 'PET',
  'protective-film': 'PRF',
  specialty: 'SPL',
}

const COUNTS: Record<CategoryId, number> = {
  'double-sided': 34,
  'single-sided': 26,
  foam: 30,
  masking: 24,
  pvc: 22,
  pet: 22,
  'protective-film': 18,
  specialty: 24,
}

const EMPLOYEES = ['Ravi Kumar', 'Pooja Shinde', 'Sameer Khan', 'Anita Pawar', 'Deepak More', 'Farhan Ali']
const DAY = 86400000

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export async function seedDatabase(options: { forceReset?: boolean } = {}) {
  const existingProducts = await Product.countDocuments()
  if (existingProducts > 0 && !options.forceReset) {
    return {
      skipped: true,
      products: existingProducts,
      vendors: await Vendor.countDocuments(),
      rolls: await Roll.countDocuments(),
      transactions: await Transaction.countDocuments(),
      purchases: await Purchase.countDocuments(),
    }
  }

  await Promise.all([
    Product.deleteMany({}),
    Vendor.deleteMany({}),
    Roll.deleteMany({}),
    Transaction.deleteMany({}),
    Purchase.deleteMany({}),
    Counter.deleteMany({}),
    Settings.deleteMany({}),
  ])

  const rand = mulberry32(20240611)
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]
  const between = (a: number, b: number) => Math.floor(a + rand() * (b - a + 1))
  const now = Date.now()

  await Settings.create({
    key: 'default',
    companyName: 'Motobond Industries',
    plantLocation: 'Chakan plant · Main stores',
    currency: 'INR',
    lengthUnit: 'm',
    defaultMinStockRolls: 5,
    rollIdPrefix: 'RL',
  })

  const vendorDocs = await Vendor.insertMany(
    VENDOR_SEED.map(([name, contact, city, shape, style, categories], i) => {
      const slug = name.toLowerCase().split(' ')[0]
      const initials = name
        .split(' ')
        .filter((w) => /^[A-Z]/.test(w))
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
      return {
        vendorCode: `VEN-${String(101 + i).padStart(4, '0')}`,
        name,
        contactPerson: contact,
        email: `procurement@${slug}.example.com`,
        phone: `+91 ${between(70, 99)}${between(100, 999)} ${between(10000, 99999)}`,
        address: `Unit ${between(2, 48)}, ${pick(['Industrial Estate', 'MIDC Phase II', 'SIPCOT Park', 'Sector 8 IMT', 'GIDC Estate'])}`,
        city,
        categories,
        since: between(2012, 2022),
        rating: Math.round((3.8 + rand() * 1.2) * 10) / 10,
        active: i !== 15,
        mark: { shape, initials, style },
      }
    }),
  )

  interface SeedProductInput {
    name: string
    sku: string
    category: CategoryId
    widthMm: number
    thicknessMm: number
    brand: string
    standardRollLength: number
    purchasePrice: number
    sellingPrice: number
    minStockRolls: number
    imageUrl: string
    active: boolean
    createdAt: Date
  }

  const productPayloads: SeedProductInput[] = []
  for (const catId of CATEGORY_IDS) {
    const parts = NAME_PARTS[catId]
    const used = new Set<string>()
    for (let i = 0; i < COUNTS[catId]; i++) {
      let name = ''
      let width = 0
      let guard = 0
      do {
        width = pick(parts.widths)
        name = `${pick(parts.base)} ${pick(parts.suffix)} ${width}mm`
        guard++
      } while (used.has(name) && guard < 40)
      used.add(name)
      const thick = pick(parts.thick)
      const len = pick(parts.length)
      const purchase = Math.round((parts.price[0] + rand() * (parts.price[1] - parts.price[0])) / 5) * 5
      productPayloads.push({
        name,
        sku: `MB-${PREFIX[catId]}-${String(width).padStart(3, '0')}${String(i + 1).padStart(2, '0')}`,
        category: catId,
        widthMm: width,
        thicknessMm: thick,
        brand: pick(BRANDS),
        standardRollLength: len,
        purchasePrice: purchase,
        sellingPrice: Math.round((purchase * (1.28 + rand() * 0.22)) / 5) * 5,
        minStockRolls: between(4, 10),
        imageUrl: getDefaultProductImageUrl(catId),
        active: rand() > 0.03,
        createdAt: new Date(now - between(200, 900) * DAY),
      })
    }
  }

  // Ensure guaranteed demo product exists with known specs
  const demoTarget = productPayloads.find((p) => p.category === 'double-sided' && p.standardRollLength === 100)
  if (demoTarget) {
    demoTarget.name = 'Acrylic Bond DS HT 25mm'
    demoTarget.widthMm = 25
    demoTarget.active = true
  }

  const productDocs = await Product.insertMany(productPayloads)

  let rollSeq = 1
  let txSeq = 1
  let purchaseSeq = 1

  const rollPayloads: Array<Record<string, unknown>> = []
  const purchasePayloads: Array<Record<string, unknown>> = []
  const txPayloads: Array<Record<string, unknown>> = []

  const ymMap = new Map<string, number>()
  const nextRollId = (d: Date) => {
    const ym = d.toISOString().slice(2, 7).replace('-', '')
    const cur = (ymMap.get(ym) ?? 0) + 1
    ymMap.set(ym, cur)
    rollSeq++
    return `RL-${ym}-${String(cur).padStart(5, '0')}`
  }

  for (const product of productDocs) {
    const vendorsForCat = vendorDocs.filter((v) => v.categories.includes(product.category))
    const r = rand()
    const rollCount =
      r < 0.08
        ? 0
        : r < 0.24
          ? between(1, Math.max(1, product.minStockRolls - 1))
          : between(product.minStockRolls, product.minStockRolls + 12)

    const batchSize = rollCount + between(0, 2)
    if (batchSize === 0) continue

    const vendor = pick(vendorsForCat)
    const receivedDays = between(3, 170)
    const receivedAt = new Date(now - receivedDays * DAY)
    const invoiceNumber = `INV/${vendor.vendorCode?.slice(-3) ?? '101'}/${between(1000, 9999)}`
    const employee = pick(EMPLOYEES)
    const purchaseObjectId = new mongoose.Types.ObjectId()
    const ym = receivedAt.toISOString().slice(2, 7).replace('-', '')

    purchasePayloads.push({
      _id: purchaseObjectId,
      purchaseId: `PUR-${ym}-${String(purchaseSeq++).padStart(5, '0')}`,
      vendorId: vendor._id,
      invoiceNumber,
      purchaseDate: receivedAt,
      items: [
        {
          productId: product._id,
          rolls: batchSize,
          lengthPerRoll: product.standardRollLength,
          unitPrice: product.purchasePrice,
          lineTotal: round2(product.purchasePrice * batchSize),
        },
      ],
      totalAmount: round2(product.purchasePrice * batchSize),
      receivedBy: employee,
    })

    for (let k = 0; k < batchSize; k++) {
      const isExtraHistorical = k >= rollCount
      const len = product.standardRollLength
      const consumed = isExtraHistorical ? len : rand() < 0.45 ? 0 : Math.round(rand() * len * 0.8)
      const damaged = !isExtraHistorical && rand() < 0.04
      const rollObjectId = new mongoose.Types.ObjectId()
      const rollCode = nextRollId(receivedAt)
      const remaining = Math.max(0, round2(len - consumed))

      rollPayloads.push({
        _id: rollObjectId,
        rollId: rollCode,
        productId: product._id,
        vendorId: vendor._id,
        purchaseId: purchaseObjectId,
        originalLength: len,
        consumedLength: consumed,
        remainingLength: remaining,
        unitPrice: product.purchasePrice,
        status: isExtraHistorical ? 'depleted' : damaged ? 'damaged' : 'available',
        receivedAt,
        invoiceRef: invoiceNumber,
        location: `Rack ${String.fromCharCode(65 + between(0, 7))}-${between(1, 12)}`,
      })

      txPayloads.push({
        transactionId: `TX-${String(txSeq++).padStart(6, '0')}`,
        type: 'receipt',
        productId: product._id,
        rollId: rollObjectId,
        rollCode,
        vendorId: vendor._id,
        purchaseId: purchaseObjectId,
        lengthDelta: len,
        rollsDelta: 1,
        value: product.purchasePrice,
        employee,
        reference: invoiceNumber,
        createdAt: receivedAt,
        updatedAt: receivedAt,
      })

      let left = consumed
      while (left > 0) {
        const cut = Math.min(left, Math.max(1, Math.round(len * (0.08 + rand() * 0.3))))
        left -= cut
        const cutDay = between(0, Math.max(0, receivedDays - 1))
        const cutAt = new Date(now - cutDay * DAY - between(1, 8) * 3600000)
        txPayloads.push({
          transactionId: `TX-${String(txSeq++).padStart(6, '0')}`,
          type: 'cut',
          productId: product._id,
          rollId: rollObjectId,
          rollCode,
          vendorId: vendor._id,
          lengthDelta: -cut,
          rollsDelta: 0,
          value: -Math.round((cut / len) * product.purchasePrice),
          employee: pick(EMPLOYEES),
          reference: `JOB-${between(2100, 4800)}`,
          note: pick(['Emblem kit batch', 'Door trim line', 'Fleet branding job', 'Paint shop masking', 'Harness sub-assembly', 'Sample order']),
          createdAt: cutAt,
          updatedAt: cutAt,
        })
      }

      if (damaged) {
        const dmgAt = new Date(now - between(0, Math.max(1, receivedDays - 1)) * DAY)
        txPayloads.push({
          transactionId: `TX-${String(txSeq++).padStart(6, '0')}`,
          type: 'damaged',
          productId: product._id,
          rollId: rollObjectId,
          rollCode,
          vendorId: vendor._id,
          lengthDelta: -remaining,
          rollsDelta: -1,
          value: -Math.round((remaining / len) * product.purchasePrice),
          employee: pick(EMPLOYEES),
          note: pick(['Edge crushed in transit', 'Liner delaminated', 'Moisture exposure']),
          createdAt: dmgAt,
          updatedAt: dmgAt,
        })
      }
    }
  }

  // Guaranteed fresh 100 m roll for cutting demo
  const demoProduct = productDocs.find((p) => p.name === 'Acrylic Bond DS HT 25mm') ?? productDocs[0]
  const demoVendor = vendorDocs[0]
  const demoRollObjId = new mongoose.Types.ObjectId()
  const demoPurchaseObjId = new mongoose.Types.ObjectId()
  const demoDate = new Date(now - 2 * DAY)

  purchasePayloads.push({
    _id: demoPurchaseObjId,
    purchaseId: `PUR-2406-${String(purchaseSeq++).padStart(5, '0')}`,
    vendorId: demoVendor._id,
    invoiceNumber: 'INV/101/7781',
    purchaseDate: demoDate,
    items: [
      {
        productId: demoProduct._id,
        rolls: 1,
        lengthPerRoll: 100,
        unitPrice: demoProduct.purchasePrice,
        lineTotal: demoProduct.purchasePrice,
      },
    ],
    totalAmount: demoProduct.purchasePrice,
    receivedBy: 'Ravi Kumar',
  })

  rollPayloads.unshift({
    _id: demoRollObjId,
    rollId: 'RL-2406-10035',
    productId: demoProduct._id,
    vendorId: demoVendor._id,
    purchaseId: demoPurchaseObjId,
    originalLength: 100,
    consumedLength: 0,
    remainingLength: 100,
    unitPrice: demoProduct.purchasePrice,
    status: 'available',
    receivedAt: demoDate,
    invoiceRef: 'INV/101/7781',
    location: 'Rack A-1',
  })

  txPayloads.push({
    transactionId: `TX-${String(txSeq++).padStart(6, '0')}`,
    type: 'receipt',
    productId: demoProduct._id,
    rollId: demoRollObjId,
    rollCode: 'RL-2406-10035',
    vendorId: demoVendor._id,
    purchaseId: demoPurchaseObjId,
    lengthDelta: 100,
    rollsDelta: 1,
    value: demoProduct.purchasePrice,
    employee: 'Ravi Kumar',
    reference: 'INV/101/7781',
    createdAt: demoDate,
    updatedAt: demoDate,
  })

  await Purchase.insertMany(purchasePayloads)
  await Roll.insertMany(rollPayloads)
  await Transaction.insertMany(txPayloads)

  // Synchronize atomic counters above all seeded sequences
  const counterDocs: Array<{ _id: string; seq: number }> = [
    { _id: 'transaction', seq: txSeq },
    { _id: 'vendor', seq: vendorDocs.length },
  ]
  for (const [ym, seq] of ymMap.entries()) {
    counterDocs.push({ _id: `roll:RL:${ym}`, seq })
  }
  await Counter.insertMany(counterDocs)

  return {
    skipped: false,
    products: productDocs.length,
    vendors: vendorDocs.length,
    rolls: rollPayloads.length,
    transactions: txPayloads.length,
    purchases: purchasePayloads.length,
  }
}

const isCli = process.argv[1]?.endsWith('seedDatabase.ts') || process.argv[1]?.endsWith('seedDatabase.js')
if (isCli) {
  const forceReset = process.argv.includes('--reset')
  connectDatabase()
    .then(() => seedDatabase({ forceReset }))
    .then((res) => {
      console.log('[Seed] Completed:', res)
      return disconnectDatabase()
    })
    .then(() => process.exit(0))
    .catch(async (err) => {
      console.error('[Seed Error]', err)
      await disconnectDatabase()
      process.exit(1)
    })
}
