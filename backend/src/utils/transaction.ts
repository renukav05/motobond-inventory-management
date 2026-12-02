import mongoose, { type ClientSession } from 'mongoose'

/**
 * Executes a multi-document operation inside a MongoDB ACID transaction.
 * Requires MongoDB Atlas (replica set) or a replica-set enabled MongoDB instance.
 */
export async function runInTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession()
  try {
    let result!: T
    await session.withTransaction(async () => {
      result = await work(session)
    })
    return result
  } finally {
    await session.endSession()
  }
}
