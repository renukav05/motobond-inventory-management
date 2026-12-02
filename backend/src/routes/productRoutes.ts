import { Router } from 'express'
import {
  createProduct,
  createProductSchema,
  deleteProduct,
  getProduct,
  listProducts,
  productStatusSchema,
  updateProduct,
  updateProductSchema,
  updateProductStatus,
} from '../controllers/productController.js'
import { listRollsByProduct } from '../controllers/rollController.js'
import { listTransactionsByProduct } from '../controllers/transactionController.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', asyncHandler(listProducts))
router.post('/', validateRequest({ body: createProductSchema }), asyncHandler(createProduct))
router.get('/:id', asyncHandler(getProduct))
router.patch('/:id', validateRequest({ body: updateProductSchema }), asyncHandler(updateProduct))
router.patch('/:id/status', validateRequest({ body: productStatusSchema }), asyncHandler(updateProductStatus))
router.delete('/:id', asyncHandler(deleteProduct))
router.get('/:id/rolls', asyncHandler(listRollsByProduct))
router.get('/:id/transactions', asyncHandler(listTransactionsByProduct))

export default router
