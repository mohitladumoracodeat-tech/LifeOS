import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { getShoppingItems, addShoppingItem, toggleShoppingItem, deleteShoppingItem } from '../controllers/shopping.controller.js'

const router = Router()
router.use(authenticate)

router.get('/', getShoppingItems)
router.post('/', addShoppingItem)
router.patch('/:id/toggle', toggleShoppingItem)
router.delete('/:id', deleteShoppingItem)

export default router
