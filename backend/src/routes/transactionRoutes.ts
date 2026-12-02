import { Router } from 'express'
import {
  exportTransactionsCsv,
  getTransaction,
  listTransactions,
} from '../controllers/transactionController.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', asyncHandler(listTransactions))
router.get('/export', asyncHandler(exportTransactionsCsv))
router.get('/:id', asyncHandler(getTransaction))

export default router
