import type { NextFunction, Request, Response } from 'express'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

interface MongoDuplicateError extends Error {
  code?: number
  keyValue?: Record<string, unknown>
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      ok: false,
      code: err.code,
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    })
    return
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_ID',
      message: `Invalid ${err.path === '_id' ? 'MongoDB ID' : err.path}: ${String(err.value)}`,
    })
    return
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message)
    res.status(400).json({
      ok: false,
      code: 'MONGOOSE_VALIDATION_ERROR',
      message: messages[0] ?? 'Validation failed',
      details: messages,
    })
    return
  }

  const mongoErr = err as MongoDuplicateError
  if (mongoErr && typeof mongoErr === 'object' && mongoErr.code === 11000) {
    const field = Object.keys(mongoErr.keyValue ?? {})[0] ?? 'field'
    const label = field === 'sku' ? 'SKU' : field === 'rollId' ? 'Roll ID' : field
    res.status(409).json({
      ok: false,
      code: 'DUPLICATE_KEY',
      message: `${label} already exists.`,
      details: mongoErr.keyValue,
    })
    return
  }

  const message = err instanceof Error ? err.message : 'Internal server error'
  if (env.isDev) {
    console.error('[ErrorHandler]', err)
  }

  res.status(500).json({
    ok: false,
    code: 'INTERNAL_ERROR',
    message: env.isDev ? message : 'Internal server error',
  })
}
