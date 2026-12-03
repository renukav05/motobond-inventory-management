import type { Request, Response } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import { Product } from '../models/Product.js'
import { Purchase } from '../models/Purchase.js'
import { Roll } from '../models/Roll.js'
import { Transaction } from '../models/Transaction.js'
import { CATEGORY_IDS, getDefaultProductImageUrl } from '../types/domain.js'
import { AppError } from '../utils/AppError.js'

const categoryEnum = z.enum(CATEGORY_IDS)

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Product name is required.'),
    sku: z
      .string()
      .trim()
      .regex(/^[A-Z0-9-]{4,}$/i, 'SKU must use letters, numbers, and dashes (min 4 characters).')
      .transform((s) => s.toUpperCase()),
    category: categoryEnum,
    widthMm: z.number().finite().positive('Width must be greater than 0.'),
    thicknessMm: z.number().finite().positive('Thickness must be greater than 0.'),
    brand: z.string().trim().min(1, 'Brand or manufacturer is required.'),
    standardRollLength: z.number().finite().positive('Standard roll length must be greater than 0.'),
    purchasePrice: z.number().finite().min(0, 'Purchase price must be 0 or greater.'),
    sellingPrice: z.number().finite().min(0, 'Selling price must be 0 or greater.'),
    minStockRolls: z.number().int('Minimum stock must be a whole number.').min(0),
    imageUrl: z.string().trim().optional(),
    active: z.boolean().optional().default(true),
  })
  .refine((d) => d.sellingPrice >= d.purchasePrice, {
    message: 'Selling price cannot be below purchase price.',
    path: ['sellingPrice'],
  })

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Product name is required.').optional(),
    sku: z
      .string()
      .trim()
      .regex(/^[A-Z0-9-]{4,}$/i, 'SKU must use letters, numbers, and dashes (min 4 characters).')
      .transform((s) => s.toUpperCase())
      .optional(),
    category: categoryEnum.optional(),
    widthMm: z.number().finite().positive('Width must be greater than 0.').optional(),
    thicknessMm: z.number().finite().positive('Thickness must be greater than 0.').optional(),
    brand: z.string().trim().min(1, 'Brand or manufacturer is required.').optional(),
    standardRollLength: z.number().finite().positive('Standard roll length must be greater than 0.').optional(),
    purchasePrice: z.number().finite().min(0).optional(),
    sellingPrice: z.number().finite().min(0).optional(),
    minStockRolls: z.number().int().min(0).optional(),
    imageUrl: z.string().trim().optional(),
    active: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update.' })

export const productStatusSchema = z.object({
  active: z.boolean(),
})

function ensureObjectId(id: string, label = 'product'): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid ${label} MongoDB ID: ${id}`, 'INVALID_ID')
  }
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const category = typeof req.query.category === 'string' ? req.query.category : ''
  const activeParam = typeof req.query.active === 'string' ? req.query.active : 'all'
  const page = Math.max(1, Number(req.query.page ?? 1) || 1)
  const limit = Math.min(1000, Math.max(1, Number(req.query.limit ?? 500) || 500))
  const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'name'
  const order = req.query.order === 'desc' ? -1 : 1

  const filter: Record<string, unknown> = {}
  if (activeParam === 'true') filter.active = true
  else if (activeParam === 'false') filter.active = false

  if (category && category !== 'all') filter.category = category
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }]
  }

  const allowedSorts = new Set(['name', 'sku', 'widthMm', 'purchasePrice', 'createdAt'])
  const sortField = allowedSorts.has(sortParam) ? sortParam : 'name'

  const [total, items] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .sort({ [sortField]: order, _id: 1 })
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

export async function getProduct(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  ensureObjectId(id)
  const product = await Product.findById(id)
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND')
  }
  res.json({ ok: true, data: product.toJSON() })
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  const existing = await Product.findOne({ sku: req.body.sku })
  if (existing) {
    throw new AppError(409, 'SKU already exists.', 'DUPLICATE_SKU')
  }
  const payload = {
    ...req.body,
    imageUrl: req.body.imageUrl || getDefaultProductImageUrl(req.body.category),
  }
  const product = await Product.create(payload)
  res.status(201).json({ ok: true, data: product.toJSON() })
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  ensureObjectId(id)
  const current = await Product.findById(id)
  if (!current) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND')
  }

  const nextPurchase = req.body.purchasePrice ?? current.purchasePrice
  const nextSelling = req.body.sellingPrice ?? current.sellingPrice
  if (nextSelling < nextPurchase) {
    throw new AppError(400, 'Selling price cannot be below purchase price.', 'VALIDATION_ERROR')
  }

  if (req.body.sku && req.body.sku !== current.sku) {
    const dup = await Product.findOne({ sku: req.body.sku, _id: { $ne: current._id } })
    if (dup) {
      throw new AppError(409, 'SKU already exists.', 'DUPLICATE_SKU')
    }
  }

  Object.assign(current, req.body)
  await current.save()
  res.json({ ok: true, data: current.toJSON() })
}

export async function updateProductStatus(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  ensureObjectId(id)
  const product = await Product.findByIdAndUpdate(
    id,
    { $set: { active: req.body.active } },
    { new: true, runValidators: true },
  )
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND')
  }
  res.json({ ok: true, data: product.toJSON() })
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  const { id } = req.params
  ensureObjectId(id)
  const product = await Product.findById(id)
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND')
  }

  const [hasRoll, hasTx, hasPurchase] = await Promise.all([
    Roll.exists({ productId: product._id }),
    Transaction.exists({ productId: product._id }),
    Purchase.exists({ 'items.productId': product._id }),
  ])

  if (hasRoll || hasTx || hasPurchase) {
    throw new AppError(
      409,
      'Product has existing roll, purchase, or transaction history and cannot be deleted. Deactivate it instead.',
      'PRODUCT_IN_USE',
    )
  }

  await product.deleteOne()
  res.json({ ok: true, data: { id } })
}
