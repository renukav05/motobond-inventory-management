import type { Request, Response } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import { Product } from '../models/Product.js'
import { Purchase } from '../models/Purchase.js'
import { Vendor } from '../models/Vendor.js'
import { receivePurchaseAndRolls } from '../services/inventoryService.js'
import { AppError } from '../utils/AppError.js'

const purchaseItemSchema = z.object({
  productId: z.string().trim().min(1, 'Product is required.'),
  rolls: z.number().int('Roll count must be a whole number.').min(1).max(500),
  lengthPerRoll: z.number().finite().positive('Length per roll must be greater than 0 m.').max(5000),
  unitPrice: z.number().finite().min(0, 'Unit price must be 0 or greater.').optional(),
  location: z.string().trim().optional(),
})

export const createPurchaseSchema = z.union([
  z.object({
    vendorId: z.string().trim().min(1, 'Vendor is required.'),
    invoiceNumber: z.string().trim().min(1, 'Invoice number is required.'),
    purchaseDate: z.string().trim().min(1, 'Purchase date is required.'),
    items: z.array(purchaseItemSchema).min(1, 'At least one purchase item is required.'),
    receivedBy: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  }),
  z.object({
    vendorId: z.string().trim().min(1, 'Vendor is required.'),
    productId: z.string().trim().min(1, 'Product is required.'),
    rolls: z.number().int().min(1).max(500),
    lengthPerRoll: z.number().finite().positive().max(5000),
    unitPrice: z.number().finite().min(0).optional(),
    invoiceNumber: z.string().trim().min(1).optional(),
    invoiceRef: z.string().trim().min(1).optional(),
    purchaseDate: z.string().trim().min(1, 'Purchase date is required.'),
    receivedBy: z.string().trim().optional(),
    employee: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  }),
])

export async function listPurchases(req: Request, res: Response): Promise<void> {
  const vendorId = typeof req.query.vendorId === 'string' ? req.query.vendorId.trim() : ''
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const page = Math.max(1, Number(req.query.page ?? 1) || 1)
  const limit = Math.min(2000, Math.max(1, Number(req.query.limit ?? 500) || 500))

  const filter: Record<string, unknown> = {}
  if (vendorId && vendorId !== 'all') {
    if (!mongoose.isValidObjectId(vendorId)) {
      throw new AppError(400, `Invalid vendorId: ${vendorId}`, 'INVALID_ID')
    }
    filter.vendorId = vendorId
  }
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ purchaseId: rx }, { invoiceNumber: rx }, { receivedBy: rx }]
  }

  const [total, items] = await Promise.all([
    Purchase.countDocuments(filter),
    Purchase.find(filter)
      .sort({ purchaseDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({
    ok: true,
    data: items.map((p) => p.toJSON()),
    pagination: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    },
  })
}

export async function getPurchase(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  const purchase = mongoose.isValidObjectId(id)
    ? await Purchase.findById(id)
    : await Purchase.findOne({ purchaseId: id.trim().toUpperCase() })

  if (!purchase) {
    throw new AppError(404, 'Purchase not found.', 'PURCHASE_NOT_FOUND')
  }
  res.json({ ok: true, data: purchase.toJSON() })
}

export async function createPurchase(req: Request, res: Response): Promise<void> {
  const body = req.body
  const isBatch = Array.isArray(body.items)
  const invoiceNumber = (body.invoiceNumber ?? body.invoiceRef ?? '').trim()
  if (!invoiceNumber) {
    throw new AppError(400, 'Invoice number is required.', 'VALIDATION_ERROR')
  }

  const result = await receivePurchaseAndRolls({
    vendorId: body.vendorId,
    invoiceNumber,
    purchaseDate: body.purchaseDate,
    receivedBy: body.receivedBy ?? body.employee,
    notes: body.notes,
    items: isBatch
      ? body.items
      : [
          {
            productId: body.productId,
            rolls: body.rolls,
            lengthPerRoll: body.lengthPerRoll,
            unitPrice: body.unitPrice,
          },
        ],
  })

  res.status(201).json({
    ok: true,
    data: {
      purchase: result.purchase.toJSON(),
      rolls: result.rolls.map((r) => r.toJSON()),
      transactions: result.transactions.map((t) => t.toJSON()),
    },
  })
}

function csvCell(val: unknown): string {
  const s = String(val ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function exportPurchasesCsv(_req: Request, res: Response): Promise<void> {
  const [purchases, products, vendors] = await Promise.all([
    Purchase.find().sort({ purchaseDate: -1 }).limit(5000).lean(),
    Product.find().select('name sku').lean(),
    Vendor.find().select('name').lean(),
  ])

  const productMap = new Map(products.map((p) => [String(p._id), p]))
  const vendorMap = new Map(vendors.map((v) => [String(v._id), v]))

  const header = ['Purchase ID', 'Date', 'Invoice', 'Vendor', 'Product', 'SKU', 'Rolls', 'Length/Roll (m)', 'Unit Price (INR)', 'Line Total (INR)', 'Received By']
  const rows: string[] = [header.map(csvCell).join(',')]

  for (const p of purchases) {
    const v = vendorMap.get(String(p.vendorId))
    for (const item of p.items) {
      const prod = productMap.get(String(item.productId))
      rows.push(
        [
          p.purchaseId,
          new Date(p.purchaseDate).toISOString().slice(0, 10),
          p.invoiceNumber,
          v?.name ?? '',
          prod?.name ?? '',
          prod?.sku ?? '',
          item.rolls,
          item.lengthPerRoll,
          item.unitPrice,
          item.lineTotal,
          p.receivedBy,
        ]
          .map(csvCell)
          .join(','),
      )
    }
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="motobond-purchases.csv"')
  res.send(rows.join('\n'))
}
