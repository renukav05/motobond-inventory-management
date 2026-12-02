import dns from 'node:dns'
import mongoose from 'mongoose'
import { env } from './env.js'

const READY_STATES: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getDbStatus() {
  const readyState = mongoose.connection.readyState
  return {
    connected: readyState === 1,
    state: READY_STATES[readyState] ?? 'unknown',
    readyState,
  }
}

export async function connectDatabase(uri = env.mongodbUri): Promise<typeof mongoose> {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set. Configure backend/.env before starting the server.')
  }

  mongoose.set('strictQuery', true)

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message)
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database')
  })

  const options = {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 20,
  }

  try {
    await mongoose.connect(uri, options)
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (uri.startsWith('mongodb+srv://') && (msg.includes('querySrv') || msg.includes('ECONNREFUSED'))) {
      console.warn('[MongoDB] Default DNS refused SRV lookup; retrying with public DNS (8.8.8.8, 1.1.1.1)...')
      dns.setServers(['8.8.8.8', '1.1.1.1'])
      await mongoose.connect(uri, options)
    } else {
      throw err
    }
  }

  return mongoose
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}
