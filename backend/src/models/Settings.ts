import mongoose, { Schema, type Document } from 'mongoose'

export interface SettingsDoc extends Document {
  key: string
  companyName: string
  plantLocation: string
  currency: 'INR' | 'USD' | 'EUR'
  lengthUnit: 'm' | 'ft'
  defaultMinStockRolls: number
  rollIdPrefix: string
  createdAt: Date
  updatedAt: Date
}

const settingsSchema = new Schema<SettingsDoc>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, required: true, trim: true, default: 'Motobond Industries' },
    plantLocation: { type: String, required: true, trim: true, default: 'Chakan plant · Main stores' },
    currency: { type: String, required: true, enum: ['INR', 'USD', 'EUR'], default: 'INR' },
    lengthUnit: { type: String, required: true, enum: ['m', 'ft'], default: 'm' },
    defaultMinStockRolls: { type: Number, required: true, min: 0, default: 5 },
    rollIdPrefix: { type: String, required: true, trim: true, uppercase: true, default: 'RL' },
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

export const Settings = mongoose.model<SettingsDoc>('Settings', settingsSchema)
