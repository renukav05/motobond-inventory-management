import mongoose, { Schema, type Document } from 'mongoose'

export interface CounterDoc extends Document<string> {
  _id: string
  seq: number
}

const counterSchema = new Schema<CounterDoc>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { versionKey: false },
)

export const Counter = mongoose.model<CounterDoc>('Counter', counterSchema)
