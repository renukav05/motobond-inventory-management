import { Counter } from '../models/Counter.js'

/**
 * Atomically allocates a block of sequence numbers using MongoDB $inc.
 * Safe against concurrent requests and record deletions (never uses countDocuments).
 */
export async function allocateSequenceBlock(counterKey: string, count = 1): Promise<number> {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error('Sequence allocation count must be a positive integer.')
  }
  const updated = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: count } },
    { new: true, upsert: true },
  )
  return updated.seq - count + 1
}

export function yearMonthStamp(date: Date = new Date()): string {
  const yy = String(date.getUTCFullYear()).slice(-2)
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${yy}${mm}`
}

export async function generateRollIds(
  count: number,
  date: Date = new Date(),
  prefix = 'RL',
): Promise<string[]> {
  const ym = yearMonthStamp(date)
  const cleanPrefix = (prefix || 'RL').replace(/[^A-Z0-9]/gi, '').toUpperCase() || 'RL'
  const start = await allocateSequenceBlock(`roll:${cleanPrefix}:${ym}`, count)
  return Array.from({ length: count }, (_, idx) => `${cleanPrefix}-${ym}-${String(start + idx).padStart(5, '0')}`)
}

export async function generateTransactionIds(count = 1): Promise<string[]> {
  const start = await allocateSequenceBlock('transaction', count)
  return Array.from({ length: count }, (_, idx) => `TX-${String(start + idx).padStart(6, '0')}`)
}

export async function generatePurchaseId(date: Date = new Date()): Promise<string> {
  const ym = yearMonthStamp(date)
  const seq = await allocateSequenceBlock(`purchase:${ym}`, 1)
  return `PUR-${ym}-${String(seq).padStart(5, '0')}`
}

export async function generateVendorCode(): Promise<string> {
  const seq = await allocateSequenceBlock('vendor', 1)
  return `VEN-${String(100 + seq).padStart(4, '0')}`
}
