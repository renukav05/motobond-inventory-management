import { MongoMemoryReplSet } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../app.js'
import { Counter } from '../models/Counter.js'
import { Product } from '../models/Product.js'
import { Purchase } from '../models/Purchase.js'
import { Roll } from '../models/Roll.js'
import { Settings } from '../models/Settings.js'
import { Transaction } from '../models/Transaction.js'
import { Vendor } from '../models/Vendor.js'
import { seedDatabase } from '../utils/seedDatabase.js'

let replSet: MongoMemoryReplSet
const app = createApp()

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  await mongoose.connect(replSet.getUri())
})

afterAll(async () => {
  await mongoose.disconnect()
  if (replSet) await replSet.stop()
})

beforeEach(async () => {
  await Promise.all([
    Product.deleteMany({}),
    Vendor.deleteMany({}),
    Roll.deleteMany({}),
    Transaction.deleteMany({}),
    Purchase.deleteMany({}),
    Counter.deleteMany({}),
    Settings.deleteMany({}),
  ])
})

describe('Motobond Inventory Backend API & Business Logic', () => {
  it('reports health status with connected database', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.database).toBe('connected')
  })

  it('executes full end-to-end inventory workflow: product, vendor, receive 5x100m, cuts, rejections, damage, adjustments, and dashboard summary', async () => {
    // 1. Create a product
    const prodRes = await request(app).post('/api/products').send({
      name: 'Automotive Adhesive Tape 25mm',
      sku: 'MB-DST-02599',
      category: 'double-sided',
      widthMm: 25,
      thicknessMm: 0.2,
      brand: 'Motobond Pro',
      standardRollLength: 100,
      purchasePrice: 800,
      sellingPrice: 1150,
      minStockRolls: 3,
    })
    expect(prodRes.status).toBe(201)
    expect(prodRes.body.data.imageUrl).toBe('/images/oem.jpg')
    const productId = prodRes.body.data.id as string

    // 2. Create a vendor
    const venRes = await request(app).post('/api/vendors').send({
      name: 'Nordtek Test Systems',
      contactPerson: 'Ananya Rao',
      email: 'ananya@nordtek.example.com',
      phone: '+91 98765 43210',
      city: 'Pune',
      categories: ['double-sided', 'foam'],
    })
    expect(venRes.status).toBe(201)
    const vendorId = venRes.body.data.id as string

    // 3. Receive five rolls of 100 metres each at custom unitPrice 900
    const recRes = await request(app).post('/api/rolls/receive').send({
      productId,
      vendorId,
      rolls: 5,
      lengthPerRoll: 100,
      unitPrice: 900,
      invoiceRef: 'INV/TEST/001',
      purchaseDate: new Date().toISOString().slice(0, 10),
      employee: 'Ravi Kumar',
    })
    expect(recRes.status).toBe(201)
    expect(recRes.body.data.rolls).toHaveLength(5)
    expect(recRes.body.data.transactions).toHaveLength(5)
    expect(recRes.body.data.purchase.totalAmount).toBe(4500)

    // 4. Confirm five individual roll records exist with unique Roll IDs
    const rollsRes = await request(app).get(`/api/products/${productId}/rolls`)
    expect(rollsRes.status).toBe(200)
    expect(rollsRes.body.data).toHaveLength(5)
    const rollIds = new Set(rollsRes.body.data.map((r: { rollId: string }) => r.rollId))
    expect(rollIds.size).toBe(5)

    // 5. Confirm total available length is 500 metres and valuation uses receipt unitPrice (4500)
    let summaryRes = await request(app).get('/api/dashboard/summary')
    expect(summaryRes.status).toBe(200)
    expect(summaryRes.body.data.totalActiveProducts).toBe(1)
    expect(summaryRes.body.data.totalAvailableRolls).toBe(5)
    expect(summaryRes.body.data.totalAvailableLength).toBe(500)
    expect(summaryRes.body.data.totalInventoryValue).toBe(4500)

    const targetRoll = rollsRes.body.data[0]
    const otherRoll = rollsRes.body.data[1]

    // 6-7. Cut 35 metres from one roll -> 65 m remaining
    const cut1 = await request(app).post(`/api/rolls/${targetRoll.id}/cut`).send({
      length: 35,
      employee: 'Ravi Kumar',
      reference: 'JOB-101',
    })
    expect(cut1.status).toBe(200)
    expect(cut1.body.data.roll.consumedLength).toBe(35)
    expect(cut1.body.data.roll.remainingLength).toBe(65)
    expect(cut1.body.data.roll.status).toBe('available')

    // 8-9. Cut another 20 metres from the same roll -> 45 m remaining
    const cut2 = await request(app).post(`/api/rolls/${targetRoll.rollId}/cut`).send({
      length: 20,
      employee: 'Pooja Shinde',
      reference: 'JOB-102',
    })
    expect(cut2.status).toBe(200)
    expect(cut2.body.data.roll.consumedLength).toBe(55)
    expect(cut2.body.data.roll.remainingLength).toBe(45)

    // Verify other roll was untouched
    const otherCheck = await request(app).get(`/api/rolls/${otherRoll.id}`)
    expect(otherCheck.body.data.remainingLength).toBe(100)

    // 10-11. Attempt to cut 50 metres from the same roll (only 45 m left) -> rejected
    const overCut = await request(app).post(`/api/rolls/${targetRoll.id}/cut`).send({
      length: 50,
      employee: 'Ravi Kumar',
    })
    expect(overCut.status).toBe(400)
    expect(overCut.body.ok).toBe(false)
    expect(overCut.body.code).toBe('INSUFFICIENT_ROLL_LENGTH')

    // 12-13. Attempt to cut zero or negative length -> rejected
    const zeroCut = await request(app).post(`/api/rolls/${targetRoll.id}/cut`).send({
      length: 0,
      employee: 'Ravi Kumar',
    })
    expect(zeroCut.status).toBe(400)
    const negCut = await request(app).post(`/api/rolls/${targetRoll.id}/cut`).send({
      length: -10,
      employee: 'Ravi Kumar',
    })
    expect(negCut.status).toBe(400)

    // Cut remaining 45 m -> depleted
    const fullCut = await request(app).post(`/api/rolls/${targetRoll.id}/cut`).send({
      length: 45,
      employee: 'Ravi Kumar',
    })
    expect(fullCut.status).toBe(200)
    expect(fullCut.body.data.roll.remainingLength).toBe(0)
    expect(fullCut.body.data.roll.status).toBe('depleted')

    // Adjust depleted roll by +5 m -> should restore status to available
    const adjustRes = await request(app).post(`/api/rolls/${targetRoll.id}/adjust`).send({
      delta: 5,
      note: 'Cycle count found 5m left',
      employee: 'Meera Pillai',
    })
    expect(adjustRes.status).toBe(200)
    expect(adjustRes.body.data.roll.remainingLength).toBe(5)
    expect(adjustRes.body.data.roll.status).toBe('available')

    // 14-15. Mark another roll damaged -> excluded from usable stock
    const dmgRes = await request(app).post(`/api/rolls/${otherRoll.id}/damage`).send({
      note: 'Edge crushed during handling',
      employee: 'Ravi Kumar',
    })
    expect(dmgRes.status).toBe(200)
    expect(dmgRes.body.data.roll.status).toBe('damaged')

    // Cannot cut a damaged roll
    const cutDmg = await request(app).post(`/api/rolls/${otherRoll.id}/cut`).send({
      length: 5,
      employee: 'Ravi Kumar',
    })
    expect(cutDmg.status).toBe(400)
    expect(cutDmg.body.code).toBe('INVALID_ROLL_STATUS')

    // Check summary excludes damaged roll (3 rolls x 100m + 1 roll x 5m = 4 rolls, 305m)
    summaryRes = await request(app).get('/api/dashboard/summary')
    expect(summaryRes.body.data.totalAvailableRolls).toBe(4)
    expect(summaryRes.body.data.totalAvailableLength).toBe(305)

    // 16. Verify transaction history
    const txRes = await request(app).get(`/api/products/${productId}/transactions`)
    expect(txRes.status).toBe(200)
    // 5 receipts + 3 cuts + 1 adjust + 1 damage = 10 transactions
    expect(txRes.body.data).toHaveLength(10)

    // CSV exports
    const txCsv = await request(app).get('/api/transactions/export')
    expect(txCsv.status).toBe(200)
    expect(txCsv.headers['content-type']).toContain('text/csv')
    expect(txCsv.text).toContain('INV/TEST/001')

    const purCsv = await request(app).get('/api/purchases/export')
    expect(purCsv.status).toBe(200)
    expect(purCsv.text).toContain('INV/TEST/001')
  })

  it('prevents concurrent cuts from causing negative remaining stock', async () => {
    const prod = await Product.create({
      name: 'Foam Tape 12mm',
      sku: 'MB-FMT-01299',
      category: 'foam',
      widthMm: 12,
      thicknessMm: 1.6,
      brand: 'Motobond Pro',
      standardRollLength: 50,
      purchasePrice: 500,
      sellingPrice: 700,
      minStockRolls: 2,
    })
    const vendor = await Vendor.create({
      name: 'Concurrency Vendor',
      contactPerson: 'Test',
      email: 'v@example.com',
      phone: '+91 99999 88888',
      categories: ['foam'],
    })
    const rec = await request(app).post('/api/rolls/receive').send({
      productId: String(prod._id),
      vendorId: String(vendor._id),
      rolls: 1,
      lengthPerRoll: 50,
      invoiceRef: 'INV/CONC/1',
      purchaseDate: new Date().toISOString().slice(0, 10),
    })
    const rollId = rec.body.data.rolls[0].id as string

    const [r1, r2] = await Promise.all([
      request(app).post(`/api/rolls/${rollId}/cut`).send({ length: 40, employee: 'Op A' }),
      request(app).post(`/api/rolls/${rollId}/cut`).send({ length: 40, employee: 'Op B' }),
    ])

    const statuses = [r1.status, r2.status].sort()
    expect(statuses[0]).toBe(200)
    expect([400, 409]).toContain(statuses[1])

    const finalRoll = await request(app).get(`/api/rolls/${rollId}`)
    expect(finalRoll.body.data.remainingLength).toBe(10)
    expect(finalRoll.body.data.consumedLength).toBe(40)
  })

  it('handles duplicate SKU, invalid MongoDB IDs, inactive records, and safe delete guards', async () => {
    const p1 = await request(app).post('/api/products').send({
      name: 'PET Tape',
      sku: 'MB-PET-001',
      category: 'pet',
      widthMm: 12,
      thicknessMm: 0.08,
      brand: 'Motobond Pro',
      standardRollLength: 66,
      purchasePrice: 200,
      sellingPrice: 300,
      minStockRolls: 5,
    })
    expect(p1.status).toBe(201)

    const dup = await request(app).post('/api/products').send({
      name: 'Duplicate PET',
      sku: 'mb-pet-001',
      category: 'pet',
      widthMm: 12,
      thicknessMm: 0.08,
      brand: 'Motobond Pro',
      standardRollLength: 66,
      purchasePrice: 200,
      sellingPrice: 300,
      minStockRolls: 5,
    })
    expect(dup.status).toBe(409)
    expect(dup.body.code).toBe('DUPLICATE_SKU')

    const badId = await request(app).get('/api/products/not-a-valid-objectid')
    expect(badId.status).toBe(400)
    expect(badId.body.code).toBe('INVALID_ID')

    const v = await request(app).post('/api/vendors').send({
      name: 'Inactive Vendor',
      contactPerson: 'Raj',
      email: 'raj@example.com',
      phone: '+91 98111 22222',
      categories: ['pet'],
      active: false,
    })
    expect(v.status).toBe(201)

    const recInactive = await request(app).post('/api/rolls/receive').send({
      productId: p1.body.data.id,
      vendorId: v.body.data.id,
      rolls: 2,
      lengthPerRoll: 66,
      invoiceRef: 'INV-1',
      purchaseDate: new Date().toISOString().slice(0, 10),
    })
    expect(recInactive.status).toBe(400)
    expect(recInactive.body.code).toBe('INACTIVE_VENDOR')

    // Product with no history can be deleted safely
    const delOk = await request(app).delete(`/api/products/${p1.body.data.id}`)
    expect(delOk.status).toBe(200)
  })

  it('seeds database and persists settings updates', async () => {
    const seedRes = await seedDatabase({ forceReset: true })
    expect(seedRes.products).toBe(200)
    expect(seedRes.vendors).toBe(20)
    expect(seedRes.rolls).toBeGreaterThan(200)

    const settingsRes = await request(app).patch('/api/settings').send({
      companyName: 'Motobond Chakan Plant',
      defaultMinStockRolls: 6,
    })
    expect(settingsRes.status).toBe(200)
    expect(settingsRes.body.data.companyName).toBe('Motobond Chakan Plant')
    expect(settingsRes.body.data.defaultMinStockRolls).toBe(6)
  })

  it('supports CORS for allowed dev origins, product/vendor status toggles, and batch purchases', async () => {
    const corsRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')
    expect(corsRes.status).toBe(200)
    expect(corsRes.headers['access-control-allow-origin']).toBe('http://localhost:5173')

    const prod = await request(app).post('/api/products').send({
      name: 'Masking Tape 24mm',
      sku: 'MB-MSK-02401',
      category: 'masking',
      widthMm: 24,
      thicknessMm: 0.13,
      brand: 'Motobond Pro',
      standardRollLength: 50,
      purchasePrice: 120,
      sellingPrice: 180,
      minStockRolls: 4,
    })
    const vendor = await request(app).post('/api/vendors').send({
      name: 'Apex Masking Co',
      contactPerson: 'Sneha',
      email: 'sneha@apex.example.com',
      phone: '+91 98222 11111',
      categories: ['masking'],
    })

    const pur = await request(app).post('/api/purchases').send({
      vendorId: vendor.body.data.id,
      invoiceNumber: 'INV/BATCH/99',
      purchaseDate: new Date().toISOString().slice(0, 10),
      receivedBy: 'Pooja Shinde',
      items: [
        {
          productId: prod.body.data.id,
          rolls: 3,
          lengthPerRoll: 50,
          unitPrice: 125,
        },
      ],
    })
    expect(pur.status).toBe(201)
    expect(pur.body.data.rolls).toHaveLength(3)
    expect(pur.body.data.purchase.totalAmount).toBe(375)

    // Deactivate & reactivate product
    const off = await request(app)
      .patch(`/api/products/${prod.body.data.id}/status`)
      .send({ active: false })
    expect(off.status).toBe(200)
    expect(off.body.data.active).toBe(false)

    const on = await request(app)
      .patch(`/api/products/${prod.body.data.id}/status`)
      .send({ active: true })
    expect(on.status).toBe(200)
    expect(on.body.data.active).toBe(true)

    // Product with history cannot be deleted (409)
    const delBlocked = await request(app).delete(`/api/products/${prod.body.data.id}`)
    expect(delBlocked.status).toBe(409)
    expect(delBlocked.body.code).toBe('PRODUCT_IN_USE')
  })
})
