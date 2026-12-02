import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { TX_TYPES, type TxType } from '../types/domain.js'

export interface TransactionDoc extends Document {
  transactionId: string
  type: TxType
  productId: Types.ObjectId
  rollId: Types.ObjectId
  rollCode: string
  vendorId?: Types.ObjectId
  purchaseId?: Types.ObjectId
  lengthDelta: number
  rollsDelta: number
  value: number
  employee: string
  reference?: string
  note?: string
  createdAt: Date
  updatedAt: Date
}

const transactionSchema = new Schema<TransactionDoc>(
  {
    transactionId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    type: { type: String, required: true, enum: TX_TYPES, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    rollId: { type: Schema.Types.ObjectId, ref: 'Roll', required: true, index: true },
    rollCode: { type: String, required: true, trim: true, uppercase: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', index: true },
    purchaseId: { type: Schema.Types.ObjectId, ref: 'Purchase', index: true },
    lengthDelta: { type: Number, required: true },
    rollsDelta: { type: Number, required: true, default: 0 },
    value: { type: Number, required: true, default: 0 },
    employee: { type: String, required: true, trim: true },
    reference: { type: String, trim: true },
    note: { type: String, trim: true },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id)
        if (ret.productId) ret.productId = String(ret.productId)
        if (ret.rollId) ret.rollId = String(ret.rollId)
        if (ret.vendorId) ret.vendorId = String(ret.vendorId)
        if (ret.purchaseId) ret.purchaseId = String(ret.purchaseId)
        ret.at = ret.createdAt
        delete ret._id
        return ret
      },
    },
  },
)

transactionSchema.index({ createdAt: -1 })
transactionSchema.index({ productId: 1, createdAt: -1 })
transactionSchema.index({ type: 1, createdAt: -1 })

export const Transaction = mongoose.model<TransactionDoc>('Transaction', transactionSchema)
