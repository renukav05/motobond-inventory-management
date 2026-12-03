import mongoose, { Schema, type Document } from 'mongoose'
import { CATEGORY_IDS, getDefaultProductImageUrl, type CategoryId } from '../types/domain.js'

export interface ProductDoc extends Document {
  name: string
  sku: string
  category: CategoryId
  widthMm: number
  thicknessMm: number
  brand: string
  standardRollLength: number
  purchasePrice: number
  sellingPrice: number
  minStockRolls: number
  imageUrl?: string
  active: boolean
  createdAt: Date
  updatedAt: Date
}

const productSchema = new Schema<ProductDoc>(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: { type: String, required: true, enum: CATEGORY_IDS, index: true },
    widthMm: { type: Number, required: true, min: 0.1 },
    thicknessMm: { type: Number, required: true, min: 0.01 },
    brand: { type: String, required: true, trim: true },
    standardRollLength: { type: Number, required: true, min: 0.1 },
    purchasePrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    minStockRolls: { type: Number, required: true, min: 0, default: 5 },
    imageUrl: { type: String, trim: true, default: '' },
    active: { type: Boolean, required: true, default: true, index: true },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id)
        if (!ret.imageUrl && typeof ret.category === 'string') {
          ret.imageUrl = getDefaultProductImageUrl(ret.category as CategoryId)
        }
        delete ret._id
        return ret
      },
    },
  },
)

productSchema.index({ active: 1, category: 1 })
productSchema.index({ name: 'text', sku: 'text', brand: 'text' })

export const Product = mongoose.model<ProductDoc>('Product', productSchema)
