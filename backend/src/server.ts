import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { env } from './config/env.js'

async function start() {
  await connectDatabase()
  console.log('[MongoDB] Connected successfully')

  const app = createApp()
  const server = app.listen(env.port, () => {
    console.log(`[Server] Motobond API listening on http://localhost:${env.port} (${env.nodeEnv})`)
  })

  const shutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}, shutting down gracefully...`)
    server.close(async () => {
      await disconnectDatabase()
      process.exit(0)
    })
  }

  process.on('SIGINT', () => void shutdown('SIGINT'))
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
}

start().catch((err) => {
  console.error('[Startup Error]', err instanceof Error ? err.message : err)
  process.exit(1)
})
