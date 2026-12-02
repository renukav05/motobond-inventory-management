import mongoose, { type ClientSession } from 'mongoose'
import { Product, type ProductDoc } from '../models/Product.js'
import { Purchase, type PurchaseDoc } from '../models/Purchase.js'
import { Roll, type RollDoc } from '../models/Roll.js'
import { Settings } from '../models/Settings.js'
import { Transaction, type TransactionDoc } from '../models/Transaction.js'
import { Vendor } from '../models/Vendor.js'
import { round2, type StockStatus } from '../types/domain.js'
import { AppError } from '../utils/AppError.js'
import { generatePurchaseId, generateRollIds, generateTransactionIds } from '../utils/generateId.js'
import { runInTransaction } from '../utils/transaction.js'

export interface ReceiveItemInput {
  productId: string
  rolls: number
  lengthPerRoll: number
  unitPrice?: number
  location?: string
}

export interface ReceivePurchaseInput {
  vendorId: string
  invoiceNumber: string
  purchaseDate: string | Date
  items: ReceiveItemInput[]
  receivedBy?: string
  notes?: string
}

export interface CutRollInput {
  length: number
  employee: string
  reference?: string
  note?: string
}

export interface DamageRollInput {
  note: string
  employee?: string
}

export interface AdjustRollInput {
  delta: number
  note: string
  employee?: string
}

export async function findRollByIdOrCode(idOrCode: string, session?: ClientSession): Promise<RollDoc> {
  const trimmed = idOrCode.trim()
  const query = mongoose.isValidObjectId(trimmed)
    ? Roll.findById(trimmed)
    : /^[A-Z0-9-]+$/i.test(trimmed)
      ? Roll.findOne({ rollId: trimmed.toUpperCase() })
      : null

  if (!query) {
    throw new AppError(400, `Invalid roll identifier: ${idOrCode}`, 'INVALID_ID')
  }
  if (session) query.session(session)

  const roll = await query
  if (!roll) {
    throw new AppError(404, 'Roll not found.', 'ROLL_NOT_FOUND')
  }
  return roll
}

export async function receivePurchaseAndRolls(input: ReceivePurchaseInput): Promise<{
  purchase: PurchaseDoc
  rolls: RollDoc[]
  transactions: TransactionDoc[]
}> {
  if (!mongoose.isValidObjectId(input.vendorId)) {
    throw new AppError(400, `Invalid vendor MongoDB ID: ${input.vendorId}`, 'INVALID_ID')
  }

  const vendor = await Vendor.findById(input.vendorId)
  if (!vendor) {
    throw new AppError(404, 'Vendor not found.', 'VENDOR_NOT_FOUND')
  }
  if (!vendor.active) {
    throw new AppError(400, `Vendor "${vendor.name}" is inactive and cannot supply new receipts.`, 'INACTIVE_VENDOR')
  }

  const invoiceNumber = input.invoiceNumber.trim()
  if (!invoiceNumber) {
    throw new AppError(400, 'Invoice / purchase reference is required.', 'VALIDATION_ERROR')
  }

  const purchaseDate = input.purchaseDate instanceof Date ? input.purchaseDate : new Date(input.purchaseDate)
  if (Number.isNaN(purchaseDate.getTime())) {
    throw new AppError(400, 'Valid purchase date is required.', 'VALIDATION_ERROR')
  }
  // Allow 14h ahead of UTC for client local-timezone "today" strings while blocking future dates.
  if (purchaseDate.getTime() > Date.now() + 14 * 3600 * 1000) {
    throw new AppError(400, 'Purchase date cannot be in the future.', 'VALIDATION_ERROR')
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new AppError(400, 'At least one purchase item is required.', 'VALIDATION_ERROR')
  }

  const productIds = input.items.map((i) => i.productId)
  for (const pid of productIds) {
    if (!mongoose.isValidObjectId(pid)) {
      throw new AppError(400, `Invalid product MongoDB ID: ${pid}`, 'INVALID_ID')
    }
  }

  const products = await Product.find({ _id: { $in: productIds } })
  const productMap = new Map<string, ProductDoc>(products.map((p) => [String(p._id), p]))

  let totalRolls = 0
  let totalAmount = 0
  const resolvedItems = input.items.map((item) => {
    const product = productMap.get(item.productId)
    if (!product) {
      throw new AppError(404, `Product not found: ${item.productId}`, 'PRODUCT_NOT_FOUND')
    }
    if (!product.active) {
      throw new AppError(400, `Product "${product.name}" is inactive and cannot receive new stock.`, 'INACTIVE_PRODUCT')
    }
    if (!Number.isInteger(item.rolls) || item.rolls < 1 || item.rolls > 500) {
      throw new AppError(400, 'Roll count must be a whole number between 1 and 500.', 'VALIDATION_ERROR')
    }
    if (!Number.isFinite(item.lengthPerRoll) || item.lengthPerRoll <= 0 || item.lengthPerRoll > 5000) {
      throw new AppError(400, 'Length per roll must be greater than 0 m and at most 5,000 m.', 'VALIDATION_ERROR')
    }
    const unitPrice = item.unitPrice !== undefined ? item.unitPrice : product.purchasePrice
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new AppError(400, 'Unit price must be zero or greater.', 'VALIDATION_ERROR')
    }
    const lineTotal = round2(unitPrice * item.rolls)
    totalRolls += item.rolls
    totalAmount = round2(totalAmount + lineTotal)
    return {
      product,
      rolls: item.rolls,
      lengthPerRoll: round2(item.lengthPerRoll),
      unitPrice: round2(unitPrice),
      lineTotal,
      location: item.location?.trim() || 'Receiving bay',
    }
  })

  if (totalRolls > 1000) {
    throw new AppError(400, 'Maximum 1,000 rolls per single purchase request.', 'VALIDATION_ERROR')
  }

  const settings = await Settings.findOne({ key: 'default' })
  const prefix = settings?.rollIdPrefix ?? 'RL'
  const employee = input.receivedBy?.trim() || 'Ravi Kumar'
  const notes = input.notes?.trim() || undefined

  const [purchaseId, rollIds, txIds] = await Promise.all([
    generatePurchaseId(purchaseDate),
    generateRollIds(totalRolls, purchaseDate, prefix),
    generateTransactionIds(totalRolls),
  ])

  return runInTransaction(async (session) => {
    const [purchase] = await Purchase.create(
      [
        {
          purchaseId,
          vendorId: vendor._id,
          invoiceNumber,
          purchaseDate,
          items: resolvedItems.map((it) => ({
            productId: it.product._id,
            rolls: it.rolls,
            lengthPerRoll: it.lengthPerRoll,
            unitPrice: it.unitPrice,
            lineTotal: it.lineTotal,
          })),
          totalAmount,
          receivedBy: employee,
          notes,
        },
      ],
      { session },
    )

    const rollPayloads: Array<Record<string, unknown>> = []
    let cursor = 0
    for (const it of resolvedItems) {
      for (let i = 0; i < it.rolls; i++) {
        rollPayloads.push({
          rollId: rollIds[cursor++],
          productId: it.product._id,
          vendorId: vendor._id,
          purchaseId: purchase._id,
          originalLength: it.lengthPerRoll,
          consumedLength: 0,
          remainingLength: it.lengthPerRoll,
          unitPrice: it.unitPrice,
          status: 'available',
          receivedAt: purchaseDate,
          invoiceRef: invoiceNumber,
          location: it.location,
        })
      }
    }

    const createdRolls = await Roll.insertMany(rollPayloads, { session })

    const txPayloads = createdRolls.map((roll, idx) => ({
      transactionId: txIds[idx],
      type: 'receipt',
      productId: roll.productId,
      rollId: roll._id,
      rollCode: roll.rollId,
      vendorId: vendor._id,
      purchaseId: purchase._id,
      lengthDelta: roll.originalLength,
      rollsDelta: 1,
      value: roll.unitPrice,
      employee,
      reference: invoiceNumber,
      note: notes,
    }))

    const createdTxs = await Transaction.insertMany(txPayloads, { session })

    return {
      purchase,
      rolls: createdRolls,
      transactions: createdTxs,
    }
  })
}

export async function cutRollAtomic(
  idOrCode: string,
  input: CutRollInput,
): Promise<{ roll: RollDoc; transaction: TransactionDoc }> {
  const length = round2(input.length)
  if (!Number.isFinite(input.length) || input.length <= 0) {
    throw new AppError(400, 'Cutting length must be greater than zero.', 'VALIDATION_ERROR')
  }
  if (Math.abs(input.length - length) > 1e-6) {
    throw new AppError(400, 'Cutting length supports up to two decimal places.', 'VALIDATION_ERROR')
  }
  const employee = input.employee.trim()
  if (!employee) {
    throw new AppError(400, 'Operator / employee name is required.', 'VALIDATION_ERROR')
  }

  const [transactionId] = await generateTransactionIds(1)

  return runInTransaction(async (session) => {
    const roll = await findRollByIdOrCode(idOrCode, session)

    if (roll.status !== 'available') {
      throw new AppError(400, `Roll ${roll.rollId} is ${roll.status} and cannot be cut.`, 'INVALID_ROLL_STATUS')
    }

    const latestRemaining = round2(roll.originalLength - roll.consumedLength)
    if (length > latestRemaining) {
      throw new AppError(
        400,
        `Only ${latestRemaining} m available on roll ${roll.rollId}.`,
        'INSUFFICIENT_ROLL_LENGTH',
      )
    }

    const newConsumed = round2(roll.consumedLength + length)
    const newRemaining = Math.max(0, round2(roll.originalLength - newConsumed))
    const newStatus = newRemaining === 0 ? 'depleted' : 'available'

    // Conditional atomic update guards against concurrent cuts on the same roll.
    const updatedRoll = await Roll.findOneAndUpdate(
      {
        _id: roll._id,
        status: 'available',
        consumedLength: roll.consumedLength,
        remainingLength: { $gte: length },
      },
      {
        $set: {
          consumedLength: newConsumed,
          remainingLength: newRemaining,
          status: newStatus,
        },
      },
      { new: true, session },
    )

    if (!updatedRoll) {
      throw new AppError(
        409,
        'Roll balance changed concurrently. Refresh and verify remaining length.',
        'CONCURRENT_MODIFICATION',
      )
    }

    const valueDelta = -Math.round((length / roll.originalLength) * roll.unitPrice)
    const [tx] = await Transaction.create(
      [
        {
          transactionId,
          type: 'cut',
          productId: roll.productId,
          rollId: roll._id,
          rollCode: roll.rollId,
          vendorId: roll.vendorId,
          lengthDelta: -length,
          rollsDelta: newStatus === 'depleted' ? -1 : 0,
          value: valueDelta,
          employee,
          reference: input.reference?.trim() || undefined,
          note: input.note?.trim() || undefined,
        },
      ],
      { session },
    )

    return { roll: updatedRoll, transaction: tx }
  })
}

export async function markRollDamagedAtomic(
  idOrCode: string,
  input: DamageRollInput,
): Promise<{ roll: RollDoc; transaction: TransactionDoc }> {
  const note = input.note.trim()
  if (!note) {
    throw new AppError(400, 'Damage reason / note is required.', 'VALIDATION_ERROR')
  }
  const employee = input.employee?.trim() || 'Ravi Kumar'
  const [transactionId] = await generateTransactionIds(1)

  return runInTransaction(async (session) => {
    const roll = await findRollByIdOrCode(idOrCode, session)

    if (roll.status !== 'available') {
      throw new AppError(400, 'Only available rolls can be marked damaged.', 'INVALID_ROLL_STATUS')
    }

    const updatedRoll = await Roll.findOneAndUpdate(
      { _id: roll._id, status: 'available' },
      { $set: { status: 'damaged' } },
      { new: true, session },
    )

    if (!updatedRoll) {
      throw new AppError(409, 'Roll status changed concurrently. Please retry.', 'CONCURRENT_MODIFICATION')
    }

    const rem = round2(roll.remainingLength)
    const valueLoss = -Math.round((rem / roll.originalLength) * roll.unitPrice)

    const [tx] = await Transaction.create(
      [
        {
          transactionId,
          type: 'damaged',
          productId: roll.productId,
          rollId: roll._id,
          rollCode: roll.rollId,
          vendorId: roll.vendorId,
          lengthDelta: -rem,
          rollsDelta: -1,
          value: valueLoss,
          employee,
          note,
        },
      ],
      { session },
    )

    return { roll: updatedRoll, transaction: tx }
  })
}

export async function adjustRollAtomic(
  idOrCode: string,
  input: AdjustRollInput,
): Promise<{ roll: RollDoc; transaction: TransactionDoc }> {
  const delta = round2(input.delta)
  if (!Number.isFinite(input.delta) || delta === 0) {
    throw new AppError(400, 'Adjustment length delta must be a non-zero number.', 'VALIDATION_ERROR')
  }
  const note = input.note.trim()
  if (!note) {
    throw new AppError(400, 'Adjustment reason / note is required.', 'VALIDATION_ERROR')
  }
  const employee = input.employee?.trim() || 'Meera Pillai'
  const [transactionId] = await generateTransactionIds(1)

  return runInTransaction(async (session) => {
    const roll = await findRollByIdOrCode(idOrCode, session)

    if (roll.status === 'damaged') {
      throw new AppError(400, 'Damaged rolls cannot be adjusted back into usable stock.', 'INVALID_ROLL_STATUS')
    }

    const newConsumed = round2(roll.consumedLength - delta)
    if (newConsumed < 0 || newConsumed > roll.originalLength) {
      throw new AppError(400, 'Adjustment exceeds the roll limits.', 'VALIDATION_ERROR')
    }

    const newRemaining = Math.max(0, round2(roll.originalLength - newConsumed))
    const newStatus = newRemaining === 0 ? 'depleted' : 'available'
    const rollsDelta =
      roll.status === 'depleted' && newStatus === 'available'
        ? 1
        : roll.status === 'available' && newStatus === 'depleted'
          ? -1
          : 0

    const updatedRoll = await Roll.findOneAndUpdate(
      { _id: roll._id, status: roll.status, consumedLength: roll.consumedLength },
      {
        $set: {
          consumedLength: newConsumed,
          remainingLength: newRemaining,
          status: newStatus,
        },
      },
      { new: true, session },
    )

    if (!updatedRoll) {
      throw new AppError(409, 'Roll changed concurrently. Please retry.', 'CONCURRENT_MODIFICATION')
    }

    const valueDelta = Math.round((delta / roll.originalLength) * roll.unitPrice)
    const [tx] = await Transaction.create(
      [
        {
          transactionId,
          type: 'adjustment',
          productId: roll.productId,
          rollId: roll._id,
          rollCode: roll.rollId,
          vendorId: roll.vendorId,
          lengthDelta: delta,
          rollsDelta,
          value: valueDelta,
          employee,
          note,
        },
      ],
      { session },
    )

    return { roll: updatedRoll, transaction: tx }
  })
}

export function computeStockStatus(availableRolls: number, minStockRolls: number): StockStatus {
  if (availableRolls === 0) return 'out'
  if (availableRolls < minStockRolls) return 'low'
  return 'in-stock'
}

export async function getInventoryMetrics() {
  const [products, availableRolls] = await Promise.all([
    Product.find({ active: true }).lean(),
    Roll.find({ status: 'available', remainingLength: { $gt: 0 } }).lean(),
  ])

  const rollsByProduct = new Map<string, typeof availableRolls>()
  for (const r of availableRolls) {
    const pid = String(r.productId)
    const list = rollsByProduct.get(pid)
    if (list) list.push(r)
    else rollsByProduct.set(pid, [r])
  }

  let totalAvailableRolls = 0
  let totalAvailableLength = 0
  let totalInventoryValue = 0
  const lowStockProducts: Array<{
    product: Record<string, unknown>
    availableRollCount: number
    availableLength: number
    status: StockStatus
    value: number
    rollsNeeded: number
  }> = []

  for (const p of products) {
    const pid = String(p._id)
    const rolls = rollsByProduct.get(pid) ?? []
    const rollCount = rolls.length
    const length = round2(rolls.reduce((sum, r) => sum + r.remainingLength, 0))
    const value = rolls.reduce((sum, r) => sum + (r.remainingLength / r.originalLength) * r.unitPrice, 0)
    const status = computeStockStatus(rollCount, p.minStockRolls)

    totalAvailableRolls += rollCount
    totalAvailableLength = round2(totalAvailableLength + length)
    totalInventoryValue += value

    if (status !== 'in-stock') {
      const { _id, ...rest } = p
      lowStockProducts.push({
        product: { ...rest, id: String(_id) },
        availableRollCount: rollCount,
        availableLength: length,
        status,
        value: round2(value),
        rollsNeeded: Math.max(0, p.minStockRolls - rollCount),
      })
    }
  }

  lowStockProducts.sort((a, b) => {
    const ra = a.availableRollCount / ((a.product.minStockRolls as number) || 1)
    const rb = b.availableRollCount / ((b.product.minStockRolls as number) || 1)
    return ra - rb
  })

  return {
    totalActiveProducts: products.length,
    totalAvailableRolls,
    totalAvailableLength,
    totalInventoryValue: round2(totalInventoryValue),
    lowStockCount: lowStockProducts.filter((x) => x.status === 'low').length,
    outOfStockCount: lowStockProducts.filter((x) => x.status === 'out').length,
    lowStockProducts,
  }
}
