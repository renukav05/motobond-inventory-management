import { Router } from 'express'
import {
  getSettings,
  resetDemoData,
  updateSettings,
  updateSettingsSchema,
} from '../controllers/dashboardController.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', asyncHandler(getSettings))
router.patch('/', validateRequest({ body: updateSettingsSchema }), asyncHandler(updateSettings))
router.post('/reset-demo', asyncHandler(resetDemoData))

export default router
