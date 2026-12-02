import { Router } from 'express'
import {
  adjustRoll,
  adjustRollSchema,
  cutRoll,
  cutRollSchema,
  damageRoll,
  damageRollSchema,
  getRoll,
  listRolls,
  receiveRolls,
  receiveRollsSchema,
} from '../controllers/rollController.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', asyncHandler(listRolls))
router.post('/receive', validateRequest({ body: receiveRollsSchema }), asyncHandler(receiveRolls))
router.get('/:id', asyncHandler(getRoll))
router.post('/:id/cut', validateRequest({ body: cutRollSchema }), asyncHandler(cutRoll))
router.post('/:id/damage', validateRequest({ body: damageRollSchema }), asyncHandler(damageRoll))
router.post('/:id/adjust', validateRequest({ body: adjustRollSchema }), asyncHandler(adjustRoll))

export default router
