import type { Request, Response } from 'express'
import mongoose from 'mongoose'
import { Product } from '../models/Product.js'
import { Transaction } from '../models/Transaction.js'
import { Vendor } from '../models/Vendor.js'
import { TX_TYPES } from '../types/domain.js'
import { AppError } from '../utils/AppError.js'

function buildTransactionFilter(query: Request['query']): Record<string, unknown> {
  const filter: Record<string, unknown> = {}
  const type = typeof query.type === 'string' ? query.type : ''
  const productId = typeof query.productId === 'string' ? query.productId.trim() : ''
  const vendorId = typeof query.vendorId === 'string' ? query.vendorId.trim() : ''
  const rollId = typeof query.rollId === 'string' ? query.rollId.trim() : ''
  const from = typeof query.from === 'string' ? query.from.trim() : ''
  const to = typeof query.to === 'string' ? query.to.trim() : ''
  const q = typeof query.q === 'string' ? query.q.trim() : ''

  if (type && type !== 'all') {
    if (!TX_TYPES.includes(type as (typeof TX_TYPES)[number])) {
      throw new AppError(400, `Invalid transaction type filter: ${type}`, 'VALIDATION_ERROR')
    }
    filter.type = type
  }

  if (productId) {
    if (!mongoose.isValidObjectId(productId)) {
      throw new AppError(400, `Invalid productId: ${productId}`, 'INVALID_ID')
    }
    filter.productId = productId
  }

  if (vendorId) {
    if (!mongoose.isValidObjectId(vendorId)) {
      throw new AppError(400, `Invalid vendorId: ${vendorId}`, 'INVALID_ID')
    }
    filter.vendorId = vendorId
  }

  if (rollId) {
    if (mongoose.isValidObjectId(rollId)) filter.rollId = rollId
    else filter.rollCode = rollId.toUpperCase()
  }

  if (from || to) {
    const range: Record<string, Date> = {}
    if (from) {
      const d = new Date(from)
      if (!Number.isNaN(d.getTime())) range.$gte = d
    }
    if (to) {
      const d = new Date(to)
      if (!Number.isNaN(d.getTime())) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(to)) d.setUTCHours(23, 59, 59, 999)
        range.$lte = d
      }
    }
    if (Object.keys(range).length > 0) filter.createdAt = range
  }

  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ transactionId: rx }, { rollCode: rx }, { employee: rx }, { reference: rx }, { note: rx }]
  }

  return filter
}

export async function listTransactions(req: Request, res: Response): Promise<void> {
  const filter = buildTransactionFilter(req.query)
  const page = Math.max(1, Number(req.query.page ?? 1) || 1)
  const limit = Math.min(5000, Math.max(1, Number(req.query.limit ?? 2000) || 2000))

  const [total, items] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({
    ok: true,
    data: items.map((t) => t.toJSON()),
    pagination: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    },
  })
}

export async function getTransaction(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  const tx = mongoose.isValidObjectId(id)
    ? await Transaction.findById(id)
    : await Transaction.findOne({ transactionId: id.trim().toUpperCase() })

  if (!tx) {
    throw new AppError(404, 'Transaction not found.', 'TRANSACTION_NOT_FOUND')
  }
  res.json({ ok: true, data: tx.toJSON() })
}

export async function listTransactionsByProduct(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid product MongoDB ID: ${id}`, 'INVALID_ID')
  }
  const product = await Product.findById(id)
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND')
  }

  const page = Math.max(1, Number(req.query.page ?? 1) || 1)
  const limit = Math.min(500, Math.max(1, Number(req.query.limit ?? 100) || 100))

  const [total, items] = await Promise.all([
    Transaction.countDocuments({ productId: product._id }),
    Transaction.find({ productId: product._id })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({
    ok: true,
    data: items.map((t) => t.toJSON()),
    pagination: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    },
  })
}

function csvCell(val: unknown): string {
  const s = String(val ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function exportTransactionsCsv(req: Request, res: Response): Promise<void> {
  const filter = buildTransactionFilter(req.query)
  const [txs, products, vendors] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).limit(5000).lean(),
    Product.find().select('name sku').lean(),
    Vendor.find().select('name').lean(),
  ])

  const productMap = new Map(products.map((p) => [String(p._id), p]))
  const vendorMap = new Map(vendors.map((v) => [String(v._id), v]))

  const header = ['Transaction ID', 'Timestamp', 'Type', 'Product', 'SKU', 'Roll ID', 'Vendor', 'Length Delta (m)', 'Rolls Delta', 'Value (INR)', 'Employee', 'Reference', 'Note']
  const lines = [
    header.map(csvCell).join(','),
    ...txs.map((t) => {
      const p = productMap.get(String(t.productId))
      const v = t.vendorId ? vendorMap.get(String(t.vendorId)) : undefined
      return [
        t.transactionId,
        new Date(t.createdAt).toISOString(),
        t.type,
        p?.name ?? '',
        p?.sku ?? '',
        t.rollCode,
        v?.name ?? '',
        t.lengthDelta,
        t.rollsDelta,
        t.value,
        t.employee,
        t.reference ?? '',
        t.note ?? '',
      ]
        .map(csvCell)
        .join(',')
    }),
  ]

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="motobond-transactions.csv"')
  res.send(lines.join('\n'))
}
