import type { Request, Response } from 'express'
import { z } from 'zod'
import { Settings } from '../models/Settings.js'
import { Transaction } from '../models/Transaction.js'
import { getInventoryMetrics } from '../services/inventoryService.js'
import { seedDatabase } from '../utils/seedDatabase.js'

export const updateSettingsSchema = z.object({
  companyName: z.string().trim().min(1).optional(),
  plantLocation: z.string().trim().min(1).optional(),
  currency: z.enum(['INR', 'USD', 'EUR']).optional(),
  lengthUnit: z.enum(['m', 'ft']).optional(),
  defaultMinStockRolls: z.number().int().min(0).optional(),
  rollIdPrefix: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{1,6}$/i, 'Prefix must be 1-6 alphanumeric characters.')
    .transform((s) => s.toUpperCase())
    .optional(),
})

export async function getDashboardSummary(_req: Request, res: Response): Promise<void> {
  const [metrics, recentMovements] = await Promise.all([
    getInventoryMetrics(),
    Transaction.find().sort({ createdAt: -1, _id: -1 }).limit(8),
  ])

  res.json({
    ok: true,
    data: {
      totalActiveProducts: metrics.totalActiveProducts,
      totalAvailableRolls: metrics.totalAvailableRolls,
      totalAvailableLength: metrics.totalAvailableLength,
      totalInventoryValue: metrics.totalInventoryValue,
      lowStockCount: metrics.lowStockCount,
      outOfStockCount: metrics.outOfStockCount,
      lowStockProducts: metrics.lowStockProducts.slice(0, 6),
      recentMovements: recentMovements.map((t) => t.toJSON()),
    },
  })
}

export async function getRecentMovements(req: Request, res: Response): Promise<void> {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit ?? 25) || 25))
  const items = await Transaction.find().sort({ createdAt: -1, _id: -1 }).limit(limit)
  res.json({ ok: true, data: items.map((t) => t.toJSON()) })
}

export async function getLowStock(_req: Request, res: Response): Promise<void> {
  const metrics = await getInventoryMetrics()
  res.json({
    ok: true,
    data: metrics.lowStockProducts,
  })
}

export async function getSettings(_req: Request, res: Response): Promise<void> {
  const doc = await Settings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { new: true, upsert: true },
  )
  res.json({ ok: true, data: doc.toJSON() })
}

export async function updateSettings(req: Request, res: Response): Promise<void> {
  const doc = await Settings.findOneAndUpdate(
    { key: 'default' },
    { $set: req.body, $setOnInsert: { key: 'default' } },
    { new: true, upsert: true, runValidators: true },
  )
  res.json({ ok: true, data: doc.toJSON() })
}

export async function resetDemoData(_req: Request, res: Response): Promise<void> {
  const summary = await seedDatabase({ forceReset: true })
  res.json({
    ok: true,
    message: 'Demo dataset restored in MongoDB.',
    data: summary,
  })
}
