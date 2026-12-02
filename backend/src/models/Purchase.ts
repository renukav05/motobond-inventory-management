import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface PurchaseItem {
  productId: Types.ObjectId
  rolls: number
  lengthPerRoll: number
  unitPrice: number
  lineTotal: number
}

export interface PurchaseDoc extends Document {
  purchaseId: string
  vendorId: Types.ObjectId
  invoiceNumber: string
  purchaseDate: Date
  items: PurchaseItem[]
  totalAmount: number
  receivedBy: string
  notes?: string
  createdAt: Date
  updatedAt: Date
}

const purchaseItemSchema = new Schema<PurchaseItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    rolls: { type: Number, required: true, min: 1 },
    lengthPerRoll: { type: Number, required: true, min: 0.01 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

const purchaseSchema = new Schema<PurchaseDoc>(
  {
    purchaseId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
    invoiceNumber: { type: String, required: true, trim: true },
    purchaseDate: { type: Date, required: true },
    items: {
      type: [purchaseItemSchema],
      required: true,
      validate: {
        validator: (val: PurchaseItem[]) => Array.isArray(val) && val.length > 0,
        message: 'Purchase must include at least one item.',
      },
    },
    totalAmount: { type: Number, required: true, min: 0 },
    receivedBy: { type: String, required: true, trim: true, default: 'Ravi Kumar' },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id)
        if (ret.vendorId) ret.vendorId = String(ret.vendorId)
        if (Array.isArray(ret.items)) {
          ret.items = ret.items.map((item: Record<string, unknown>) => ({
            ...item,
            productId: item.productId ? String(item.productId) : item.productId,
          }))
        }
        delete ret._id
        return ret
      },
    },
  },
)

purchaseSchema.index({ purchaseDate: -1 })
purchaseSchema.index({ vendorId: 1, purchaseDate: -1 })

export const Purchase = mongoose.model<PurchaseDoc>('Purchase', purchaseSchema)
