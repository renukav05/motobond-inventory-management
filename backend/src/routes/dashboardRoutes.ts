import { Router } from 'express'
import {
  getDashboardSummary,
  getLowStock,
  getRecentMovements,
} from '../controllers/dashboardController.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/summary', asyncHandler(getDashboardSummary))
router.get('/recent-movements', asyncHandler(getRecentMovements))
router.get('/low-stock', asyncHandler(getLowStock))

export default router
