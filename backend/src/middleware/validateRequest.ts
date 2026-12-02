import type { NextFunction, Request, Response } from 'express'
import { ZodError, type ZodTypeAny } from 'zod'
import { AppError } from '../utils/AppError.js'

interface ValidationSchemas {
  body?: ZodTypeAny
  query?: ZodTypeAny
  params?: ZodTypeAny
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params)
      if (schemas.query) req.query = schemas.query.parse(req.query)
      if (schemas.body) req.body = schemas.body.parse(req.body)
      next()
    } catch (err) {
      if (err instanceof ZodError) {
        const first = err.issues[0]
        const message = first ? `${first.path.length ? `${first.path.join('.')}: ` : ''}${first.message}` : 'Validation error'
        next(new AppError(400, message, 'VALIDATION_ERROR', err.issues))
        return
      }
      next(err)
    }
  }
}
