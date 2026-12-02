import { Router } from 'express'
import {
  createPurchase,
  createPurchaseSchema,
  exportPurchasesCsv,
  getPurchase,
  listPurchases,
} from '../controllers/purchaseController.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', asyncHandler(listPurchases))
router.get('/export', asyncHandler(exportPurchasesCsv))
router.post('/', validateRequest({ body: createPurchaseSchema }), asyncHandler(createPurchase))
router.get('/:id', asyncHandler(getPurchase))

export default router
