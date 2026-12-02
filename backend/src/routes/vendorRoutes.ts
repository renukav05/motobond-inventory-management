import { Router } from 'express'
import {
  createVendor,
  createVendorSchema,
  getVendor,
  listVendors,
  updateVendor,
  updateVendorSchema,
  updateVendorStatus,
  vendorStatusSchema,
} from '../controllers/vendorController.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', asyncHandler(listVendors))
router.post('/', validateRequest({ body: createVendorSchema }), asyncHandler(createVendor))
router.get('/:id', asyncHandler(getVendor))
router.patch('/:id', validateRequest({ body: updateVendorSchema }), asyncHandler(updateVendor))
router.patch('/:id/status', validateRequest({ body: vendorStatusSchema }), asyncHandler(updateVendorStatus))

export default router
