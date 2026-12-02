import mongoose, { Schema, type Document } from 'mongoose'
import {
  CATEGORY_IDS,
  VENDOR_MARK_SHAPES,
  VENDOR_MARK_STYLES,
  type CategoryId,
} from '../types/domain.js'

export interface VendorMark {
  shape: (typeof VENDOR_MARK_SHAPES)[number]
  initials: string
  style: (typeof VENDOR_MARK_STYLES)[number]
}

export interface VendorDoc extends Document {
  vendorCode?: string
  name: string
  contactPerson: string
  email: string
  phone: string
  address: string
  city: string
  categories: CategoryId[]
  since: number
  rating: number
  active: boolean
  mark: VendorMark
  createdAt: Date
  updatedAt: Date
}

const vendorSchema = new Schema<VendorDoc>(
  {
    vendorCode: { type: String, trim: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    categories: {
      type: [{ type: String, enum: CATEGORY_IDS }],
      required: true,
      validate: {
        validator: (val: string[]) => Array.isArray(val) && val.length > 0,
        message: 'Select at least one tape category.',
      },
    },
    since: { type: Number, required: true, default: () => new Date().getFullYear() },
    rating: { type: Number, required: true, min: 0, max: 5, default: 4 },
    active: { type: Boolean, required: true, default: true, index: true },
    mark: {
      shape: { type: String, enum: VENDOR_MARK_SHAPES, default: 'square' },
      initials: { type: String, default: 'VN', trim: true },
      style: { type: String, enum: VENDOR_MARK_STYLES, default: 'wide' },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id)
        delete ret._id
        return ret
      },
    },
  },
)

vendorSchema.index({ name: 1, active: 1 })

export const Vendor = mongoose.model<VendorDoc>('Vendor', vendorSchema)
