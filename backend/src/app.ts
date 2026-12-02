import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { getDbStatus } from './config/db.js'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import productRoutes from './routes/productRoutes.js'
import purchaseRoutes from './routes/purchaseRoutes.js'
import rollRoutes from './routes/rollRoutes.js'
import settingsRoutes from './routes/settingsRoutes.js'
import transactionRoutes from './routes/transactionRoutes.js'
import vendorRoutes from './routes/vendorRoutes.js'

const DEV_LOCAL_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8443',
  'http://127.0.0.1:8443',
]

export function createApp() {
  const app = express()

  app.use(helmet())

  const allowedOrigins = new Set([
    ...env.clientUrls,
    ...(env.isDev ? DEV_LOCAL_ORIGINS : []),
  ])

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (allowedOrigins.has(origin)) return callback(null, true)
        return callback(new Error(`Origin ${origin} is not permitted by CORS`))
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  )

  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.isDev ? 'dev' : 'combined'))
  }

  app.get('/api/health', (_req, res) => {
    const db = getDbStatus()
    res.status(db.connected ? 200 : 503).json({
      ok: db.connected,
      status: db.connected ? 'ok' : 'degraded',
      service: 'motobond-inventory-backend',
      database: db.state,
      readyState: db.readyState,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api/products', productRoutes)
  app.use('/api/rolls', rollRoutes)
  app.use('/api/vendors', vendorRoutes)
  app.use('/api/transactions', transactionRoutes)
  app.use('/api/purchases', purchaseRoutes)
  app.use('/api/dashboard', dashboardRoutes)
  app.use('/api/settings', settingsRoutes)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
