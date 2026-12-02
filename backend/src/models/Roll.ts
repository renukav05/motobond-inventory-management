import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { ROLL_STATUSES, round2, type RollStatus } from '../types/domain.js'

export interface RollDoc extends Document {
  rollId: string
  productId: Types.ObjectId
  vendorId: Types.ObjectId
  purchaseId?: Types.ObjectId
  originalLength: number
  consumedLength: number
  remainingLength: number
  unitPrice: number
  status: RollStatus
  receivedAt: Date
  invoiceRef: string
  location: string
  createdAt: Date
  updatedAt: Date
}

const rollSchema = new Schema<RollDoc>(
  {
    rollId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
    purchaseId: { type: Schema.Types.ObjectId, ref: 'Purchase', index: true },
    originalLength: { type: Number, required: true, min: 0.01 },
    consumedLength: { type: Number, required: true, min: 0, default: 0 },
    remainingLength: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    status: { type: String, required: true, enum: ROLL_STATUSES, default: 'available', index: true },
    receivedAt: { type: Date, required: true, default: () => new Date() },
    invoiceRef: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true, default: 'Receiving bay' },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id)
        if (ret.productId) ret.productId = String(ret.productId)
        if (ret.vendorId) ret.vendorId = String(ret.vendorId)
        if (ret.purchaseId) ret.purchaseId = String(ret.purchaseId)
        delete ret._id
        return ret
      },
    },
  },
)

rollSchema.pre('validate', function (next) {
  if (typeof this.originalLength === 'number' && typeof this.consumedLength === 'number') {
    this.consumedLength = round2(this.consumedLength)
    this.remainingLength = Math.max(0, round2(this.originalLength - this.consumedLength))
  }
  next()
})

rollSchema.index({ productId: 1, status: 1 })
rollSchema.index({ receivedAt: -1 })

export const Roll = mongoose.model<RollDoc>('Roll', rollSchema)
