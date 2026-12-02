import type { Request, Response } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import { Vendor } from '../models/Vendor.js'
import { CATEGORY_IDS, VENDOR_MARK_SHAPES, VENDOR_MARK_STYLES } from '../types/domain.js'
import { AppError } from '../utils/AppError.js'
import { generateVendorCode } from '../utils/generateId.js'

const markSchema = z.object({
  shape: z.enum(VENDOR_MARK_SHAPES).default('square'),
  initials: z.string().trim().min(1).max(4).optional(),
  style: z.enum(VENDOR_MARK_STYLES).default('wide'),
})

export const createVendorSchema = z.object({
  name: z.string().trim().min(1, 'Vendor company name is required.'),
  contactPerson: z.string().trim().min(1, 'Contact person is required.'),
  email: z.string().trim().email('Enter a valid email address.').transform((s) => s.toLowerCase()),
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 8, 'Enter a valid phone number.'),
  address: z.string().trim().optional().default(''),
  city: z.string().trim().optional().default(''),
  categories: z.array(z.enum(CATEGORY_IDS)).min(1, 'Select at least one tape category.'),
  since: z.number().int().min(1950).max(2100).optional(),
  rating: z.number().finite().min(0).max(5).optional(),
  active: z.boolean().optional().default(true),
  mark: markSchema.optional(),
})

export const updateVendorSchema = z
  .object({
    name: z.string().trim().min(1, 'Vendor company name is required.').optional(),
    contactPerson: z.string().trim().min(1, 'Contact person is required.').optional(),
    email: z.string().trim().email('Enter a valid email address.').transform((s) => s.toLowerCase()).optional(),
    phone: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, '').length >= 8, 'Enter a valid phone number.')
      .optional(),
    address: z.string().trim().optional(),
    city: z.string().trim().optional(),
    categories: z.array(z.enum(CATEGORY_IDS)).min(1, 'Select at least one tape category.').optional(),
    since: z.number().int().min(1950).max(2100).optional(),
    rating: z.number().finite().min(0).max(5).optional(),
    active: z.boolean().optional(),
    mark: markSchema.optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update.' })

export const vendorStatusSchema = z.object({
  active: z.boolean(),
})

function ensureVendorId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid vendor MongoDB ID: ${id}`, 'INVALID_ID')
  }
}

function deriveInitials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
  return letters || 'VN'
}

export async function listVendors(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const activeParam = typeof req.query.active === 'string' ? req.query.active : 'all'
  const category = typeof req.query.category === 'string' ? req.query.category : ''
  const page = Math.max(1, Number(req.query.page ?? 1) || 1)
  const limit = Math.min(500, Math.max(1, Number(req.query.limit ?? 200) || 200))

  const filter: Record<string, unknown> = {}
  if (activeParam === 'true') filter.active = true
  else if (activeParam === 'false') filter.active = false
  if (category && category !== 'all') filter.categories = category
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ name: rx }, { contactPerson: rx }, { city: rx }, { vendorCode: rx }]
  }

  const [total, items] = await Promise.all([
    Vendor.countDocuments(filter),
    Vendor.find(filter)
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({
    ok: true,
    data: items.map((v) => v.toJSON()),
    pagination: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
    },
  })
}

export async function getVendor(req: Request, res: Response): Promise<void> {
  ensureVendorId(req.params.id)
  const vendor = await Vendor.findById(req.params.id)
  if (!vendor) {
    throw new AppError(404, 'Vendor not found.', 'VENDOR_NOT_FOUND')
  }
  res.json({ ok: true, data: vendor.toJSON() })
}

export async function createVendor(req: Request, res: Response): Promise<void> {
  const vendorCode = await generateVendorCode()
  const initials = req.body.mark?.initials || deriveInitials(req.body.name)
  const vendor = await Vendor.create({
    ...req.body,
    vendorCode,
    mark: {
      shape: req.body.mark?.shape ?? 'square',
      initials,
      style: req.body.mark?.style ?? 'wide',
    },
  })
  res.status(201).json({ ok: true, data: vendor.toJSON() })
}

export async function updateVendor(req: Request, res: Response): Promise<void> {
  ensureVendorId(req.params.id)
  const vendor = await Vendor.findById(req.params.id)
  if (!vendor) {
    throw new AppError(404, 'Vendor not found.', 'VENDOR_NOT_FOUND')
  }

  if (req.body.mark) {
    vendor.mark = {
      shape: req.body.mark.shape ?? vendor.mark.shape,
      initials: req.body.mark.initials || vendor.mark.initials || deriveInitials(req.body.name ?? vendor.name),
      style: req.body.mark.style ?? vendor.mark.style,
    }
    delete req.body.mark
  }

  Object.assign(vendor, req.body)
  await vendor.save()
  res.json({ ok: true, data: vendor.toJSON() })
}

export async function updateVendorStatus(req: Request, res: Response): Promise<void> {
  ensureVendorId(req.params.id)
  const vendor = await Vendor.findByIdAndUpdate(
    req.params.id,
    { $set: { active: req.body.active } },
    { new: true, runValidators: true },
  )
  if (!vendor) {
    throw new AppError(404, 'Vendor not found.', 'VENDOR_NOT_FOUND')
  }
  res.json({ ok: true, data: vendor.toJSON() })
}
