import type { Request, Response } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import { Product } from '../models/Product.js'
import { Roll } from '../models/Roll.js'
import {
  adjustRollAtomic,
  cutRollAtomic,
  findRollByIdOrCode,
  markRollDamagedAtomic,
  receivePurchaseAndRolls,
} from '../services/inventoryService.js'
import { ROLL_STATUSES } from '../types/domain.js'
import { AppError } from '../utils/AppError.js'

export const receiveRollsSchema = z.object({
  productId: z.string().trim().min(1, 'Select a valid product.'),
  vendorId: z.string().trim().min(1, 'Select a valid vendor.'),
  rolls: z.number().int('Roll count must be a whole number.').min(1).max(500),
  lengthPerRoll: z.number().finite().positive('Length per roll must be greater than 0 m.').max(5000),
  invoiceRef: z.string().trim().min(1, 'Purchase reference is required.'),
  purchaseDate: z.string().trim().min(1, 'Purchase date is required.'),
  unitPrice: z.number().finite().min(0, 'Unit price must be 0 or greater.').optional(),
  notes: z.string().trim().optional(),
  employee: z.string().trim().optional(),
  location: z.string().trim().optional(),
})

export const cutRollSchema = z.object({
  length: z
    .number()
    .finite('Cutting length must be a valid number.')
    .positive('Cutting length must be greater than zero.'),
  employee: z.string().trim().min(1, 'Operator name is required.'),
  reference: z.string().trim().optional(),
  note: z.string().trim().optional(),
})

export const damageRollSchema = z.object({
  note: z.string().trim().min(1, 'Damage reason is required.'),
  employee: z.string().trim().optional(),
})

export const adjustRollSchema = z.object({
  delta: z
    .number()
    .finite('Adjustment delta must be a valid number.')
    .refine((n) => n !== 0, 'Adjustment delta cannot be zero.'),
  note: z.string().trim().min(1, 'Adjustment reason is required.'),
  employee: z.string().trim().optional(),
})

export async function listRolls(req: Request, res: Response): Promise<void> {
  const productId = typeof req.query.productId === 'string' ? req.query.productId.trim() : ''
  const vendorId = typeof req.query.vendorId === 'string' ? req.query.vendorId.trim() : ''
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const page = Math.max(1, Number(req.query.page ?? 1) || 1)
  const limit = Math.min(5000, Math.max(1, Number(req.query.limit ?? 2000) || 2000))

  const filter: Record<string, unknown> = {}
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
  if (status && status !== 'all') {
    if (!ROLL_STATUSES.includes(status as (typeof ROLL_STATUSES)[number])) {
      throw new AppError(400, `Invalid roll status filter: ${status}`, 'VALIDATION_ERROR')
    }
    filter.status = status
  }
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ rollId: rx }, { invoiceRef: rx }, { location: rx }]
  }

  const [total, items] = await Promise.all([
    Roll.countDocuments(filter),
    Roll.find(filter)
      .sort({ receivedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({
    ok: true,
    data: items.map((r) => r.toJSON()),
    pagination: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    },
  })
}

export async function getRoll(req: Request, res: Response): Promise<void> {
  const roll = await findRollByIdOrCode(req.params.id)
  res.json({ ok: true, data: roll.toJSON() })
}

export async function listRollsByProduct(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid product MongoDB ID: ${id}`, 'INVALID_ID')
  }
  const product = await Product.findById(id)
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND')
  }
  const rolls = await Roll.find({ productId: product._id }).sort({ status: 1, remainingLength: 1, receivedAt: -1 })
  res.json({ ok: true, data: rolls.map((r) => r.toJSON()) })
}

export async function receiveRolls(req: Request, res: Response): Promise<void> {
  const result = await receivePurchaseAndRolls({
    vendorId: req.body.vendorId,
    invoiceNumber: req.body.invoiceRef,
    purchaseDate: req.body.purchaseDate,
    receivedBy: req.body.employee,
    notes: req.body.notes,
    items: [
      {
        productId: req.body.productId,
        rolls: req.body.rolls,
        lengthPerRoll: req.body.lengthPerRoll,
        unitPrice: req.body.unitPrice,
        location: req.body.location,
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

export async function cutRoll(req: Request, res: Response): Promise<void> {
  const result = await cutRollAtomic(req.params.id, req.body)
  res.json({
    ok: true,
    data: {
      roll: result.roll.toJSON(),
      transaction: result.transaction.toJSON(),
    },
  })
}

export async function damageRoll(req: Request, res: Response): Promise<void> {
  const result = await markRollDamagedAtomic(req.params.id, req.body)
  res.json({
    ok: true,
    data: {
      roll: result.roll.toJSON(),
      transaction: result.transaction.toJSON(),
    },
  })
}

export async function adjustRoll(req: Request, res: Response): Promise<void> {
  const result = await adjustRollAtomic(req.params.id, req.body)
  res.json({
    ok: true,
    data: {
      roll: result.roll.toJSON(),
      transaction: result.transaction.toJSON(),
    },
  })
}
