import type { Category, CategoryId, Product, Roll, Transaction, Vendor } from './types'

// Deterministic PRNG so the demo dataset is identical on every load.
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20240611)
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]
const between = (a: number, b: number) => Math.floor(a + rand() * (b - a + 1))

export const CATEGORIES: Category[] = [
  {
    id: 'double-sided',
    name: 'Double-Sided Tapes',
    short: 'Double-Sided',
    description: 'High-bond acrylic and rubber systems for invisible joints on emblems, trims and mirrors.',
    applications: ['Badge & emblem mounting', 'Interior trim', 'Mirror bonding'],
    tone: { face: '#e9e4d8', edge: '#c9232d', liner: '#c9232d', core: '#8c7b62' },
  },
  {
    id: 'single-sided',
    name: 'Single-Sided Tapes',
    short: 'Single-Sided',
    description: 'Reliable surface tapes for wire harnessing, splicing, sealing and general assembly.',
    applications: ['Harness wrapping', 'Splicing', 'Seam sealing'],
    tone: { face: '#3a3f45', edge: '#24272b', core: '#b9a582' },
  },
  {
    id: 'foam',
    name: 'Foam Tapes',
    short: 'Foam',
    description: 'Acrylic and PE foam cores that absorb vibration and bridge uneven automotive surfaces.',
    applications: ['Body side mouldings', 'Spoilers', 'NVH damping'],
    tone: { face: '#1b1d20', edge: '#c9232d', liner: '#c9232d', core: '#9c8a6c' },
  },
  {
    id: 'masking',
    name: 'Automotive Masking Tapes',
    short: 'Masking',
    description: 'Clean-release crepe and fine-line masking engineered for paint shops up to 140 °C.',
    applications: ['Paint shop masking', 'Two-tone lines', 'Refinish'],
    tone: { face: '#e2c66a', edge: '#c9ab4d', core: '#a38f6a' },
  },
  {
    id: 'pvc',
    name: 'PVC Tapes',
    short: 'PVC',
    description: 'Flexible, flame-retardant PVC tapes for insulation, colour coding and harness protection.',
    applications: ['Electrical insulation', 'Colour coding', 'Bundling'],
    tone: { face: '#2f3338', edge: '#111315', core: '#b4a17f' },
  },
  {
    id: 'pet',
    name: 'PET Tapes',
    short: 'PET',
    description: 'Thin, dimensionally stable polyester tapes with high temperature and chemical resistance.',
    applications: ['Battery packs', 'Powder-coat masking', 'Electronics'],
    tone: { face: '#cfd6dc', edge: '#9fb0bd', core: '#a8957a' },
  },
  {
    id: 'protective-film',
    name: 'Protective Films',
    short: 'Protective Film',
    description: 'Low-tack surface films that guard painted, chrome and glass surfaces through logistics.',
    applications: ['Transit protection', 'Chrome trim', 'Display glass'],
    tone: { face: '#dfe7ea', edge: '#b8c6cc', core: '#a8957a' },
  },
  {
    id: 'specialty',
    name: 'Specialty Industrial Tapes',
    short: 'Specialty',
    description: 'Aluminium, conductive, high-temperature and custom-engineered tapes for demanding jobs.',
    applications: ['Heat shielding', 'EMI shielding', 'Custom laminates'],
    tone: { face: '#c3c8ce', edge: '#8e959d', core: '#9a8869' },
  },
]

export const categoryById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>

export const CATEGORY_IMAGE_URLS: Record<CategoryId, string> = {
  'double-sided': '/images/oem.jpg',
  'single-sided': '/images/tier1.jpg',
  foam: '/images/tier2.jpg',
  masking: '/images/branding.jpg',
  pvc: '/images/slitting.jpg',
  pet: '/images/assortment.jpg',
  'protective-film': '/images/sticker.jpg',
  specialty: '/images/warehouse.jpg',
}

export function getProductImageUrl(product: Pick<Product, 'category' | 'imageUrl'>): string {
  const custom = product.imageUrl?.trim()
  if (custom) return custom
  return CATEGORY_IMAGE_URLS[product.category] ?? '/images/assortment.jpg'
}

const VENDOR_SEED: Array<[string, string, string, Vendor['mark']['shape'], Vendor['mark']['style'], CategoryId[]]> = [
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

export const SEED_VENDORS: Vendor[] = VENDOR_SEED.map(([name, contact, city, shape, style, categories], i) => {
  const slug = name.toLowerCase().split(' ')[0]
  const initials = name
    .split(' ')
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return {
    id: `VEN-${String(101 + i).padStart(4, '0')}`,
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
})

const BRANDS = ['Motobond Pro', 'Adhesa', 'Stratabond', 'Kinetix', 'Polymark', 'Fixline', 'Duratac', 'Vectra']

const NAME_PARTS: Record<CategoryId, { base: string[]; suffix: string[]; widths: number[]; thick: number[]; length: number[]; price: [number, number] }> = {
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

export const EMPLOYEES = ['Ravi Kumar', 'Pooja Shinde', 'Sameer Khan', 'Anita Pawar', 'Deepak More', 'Farhan Ali']

const DAY = 86400000
const NOW = Date.now()

export function buildSeed() {
  const products: Product[] = []
  const rolls: Roll[] = []
  const transactions: Transaction[] = []
  let rollSeq = 1
  let txSeq = 1

  for (const cat of CATEGORIES) {
    const parts = NAME_PARTS[cat.id]
    const used = new Set<string>()
    for (let i = 0; i < COUNTS[cat.id]; i++) {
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
      const id = `P${String(products.length + 1).padStart(4, '0')}`
      const p: Product = {
        id,
        name,
        sku: `MB-${PREFIX[cat.id]}-${String(width).padStart(3, '0')}${String(i + 1).padStart(2, '0')}`,
        category: cat.id,
        widthMm: width,
        thicknessMm: thick,
        brand: pick(BRANDS),
        standardRollLength: len,
        purchasePrice: purchase,
        sellingPrice: Math.round((purchase * (1.28 + rand() * 0.22)) / 5) * 5,
        minStockRolls: between(4, 10),
        active: rand() > 0.03,
        createdAt: new Date(NOW - between(200, 900) * DAY).toISOString(),
      }
      products.push(p)

      const vendorsForCat = SEED_VENDORS.filter((v) => v.categories.includes(cat.id))
      // Stock profile: most healthy, some low, a few out
      const r = rand()
      const rollCount = r < 0.08 ? 0 : r < 0.24 ? between(1, Math.max(1, p.minStockRolls - 1)) : between(p.minStockRolls, p.minStockRolls + 12)
      for (let k = 0; k < rollCount + between(0, 2); k++) {
        const vendor = pick(vendorsForCat)
        const receivedDays = between(3, 170)
        const isExtraHistorical = k >= rollCount
        const consumed = isExtraHistorical ? len : rand() < 0.45 ? 0 : Math.round(rand() * len * 0.8)
        const damaged = !isExtraHistorical && rand() < 0.04
        const roll: Roll = {
          id: `RL-${new Date(NOW - receivedDays * DAY).toISOString().slice(2, 7).replace('-', '')}-${String(rollSeq++).padStart(5, '0')}`,
          productId: id,
          vendorId: vendor.id,
          originalLength: len,
          consumedLength: consumed,
          status: isExtraHistorical ? 'depleted' : damaged ? 'damaged' : 'available',
          receivedAt: new Date(NOW - receivedDays * DAY).toISOString(),
          invoiceRef: `INV/${vendor.id.slice(-3)}/${between(1000, 9999)}`,
          location: `Rack ${String.fromCharCode(65 + between(0, 7))}-${between(1, 12)}`,
        }
        rolls.push(roll)
        transactions.push({
          id: `TX-${String(txSeq++).padStart(6, '0')}`,
          type: 'receipt',
          productId: id,
          rollId: roll.id,
          vendorId: vendor.id,
          lengthDelta: len,
          rollsDelta: 1,
          value: purchase,
          at: roll.receivedAt,
          employee: pick(EMPLOYEES),
          reference: roll.invoiceRef,
        })
        // split consumption into a few cuts
        let left = consumed
        while (left > 0) {
          const cut = Math.min(left, Math.max(1, Math.round(len * (0.08 + rand() * 0.3))))
          left -= cut
          // spread cuts across the roll's life so trends stay realistic
          const cutDay = between(0, Math.max(0, receivedDays - 1))
          transactions.push({
            id: `TX-${String(txSeq++).padStart(6, '0')}`,
            type: 'cut',
            productId: id,
            rollId: roll.id,
            lengthDelta: -cut,
            rollsDelta: 0,
            value: -Math.round((cut / len) * purchase),
            at: new Date(NOW - cutDay * DAY - between(1, 8) * 3600000).toISOString(),
            employee: pick(EMPLOYEES),
            reference: `JOB-${between(2100, 4800)}`,
            note: pick(['Emblem kit batch', 'Door trim line', 'Fleet branding job', 'Paint shop masking', 'Harness sub-assembly', 'Sample order']),
          })
        }
        if (damaged) {
          transactions.push({
            id: `TX-${String(txSeq++).padStart(6, '0')}`,
            type: 'damaged',
            productId: id,
            rollId: roll.id,
            lengthDelta: -(len - consumed),
            rollsDelta: -1,
            value: -Math.round(((len - consumed) / len) * purchase),
            at: new Date(NOW - between(0, Math.max(1, receivedDays - 1)) * DAY).toISOString(),
            employee: pick(EMPLOYEES),
            note: pick(['Edge crushed in transit', 'Liner delaminated', 'Moisture exposure']),
          })
        }
      }
    }
  }

  // A few stock adjustments from cycle counts
  for (let i = 0; i < 14; i++) {
    const roll = pick(rolls.filter((r) => r.status === 'available'))
    const delta = pick([-2, -1, 1, 2, -3])
    if (roll.consumedLength - delta < 0 || roll.consumedLength - delta > roll.originalLength) continue
    roll.consumedLength -= delta
    transactions.push({
      id: `TX-${String(txSeq++).padStart(6, '0')}`,
      type: 'adjustment',
      productId: roll.productId,
      rollId: roll.id,
      lengthDelta: delta,
      rollsDelta: 0,
      value: 0,
      at: new Date(NOW - between(0, 60) * DAY).toISOString(),
      employee: pick(EMPLOYEES),
      note: 'Cycle count correction',
    })
  }

  // Guaranteed prototype example: a fresh 100 m roll ready for a 35 m cut.
  const demo = products.find((p) => p.category === 'double-sided' && p.standardRollLength === 100)!
  demo.name = 'Acrylic Bond DS HT 25mm'
  demo.widthMm = 25
  demo.active = true
  const demoVendor = SEED_VENDORS[0]
  const demoRoll: Roll = {
    id: 'RL-2406-10035',
    productId: demo.id,
    vendorId: demoVendor.id,
    originalLength: 100,
    consumedLength: 0,
    status: 'available',
    receivedAt: new Date(NOW - 2 * DAY).toISOString(),
    invoiceRef: 'INV/101/7781',
    location: 'Rack A-1',
  }
  rolls.unshift(demoRoll)
  transactions.push({
    id: `TX-${String(txSeq++).padStart(6, '0')}`,
    type: 'receipt',
    productId: demo.id,
    rollId: demoRoll.id,
    vendorId: demoVendor.id,
    lengthDelta: 100,
    rollsDelta: 1,
    value: demo.purchasePrice,
    at: demoRoll.receivedAt,
    employee: 'Ravi Kumar',
    reference: demoRoll.invoiceRef,
  })

  transactions.sort((a, b) => b.at.localeCompare(a.at))
  return { products, rolls, transactions, vendors: SEED_VENDORS, demoProductId: demo.id, demoRollId: demoRoll.id, txSeq, rollSeq }
}
