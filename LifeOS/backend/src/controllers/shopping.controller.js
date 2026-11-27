import { ShoppingService } from '../services/shopping.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getShoppingItems = asyncHandler(async (req, res) => {
  const items = await ShoppingService.getUserItems(req.user.uid)
  res.status(200).json({ status: 'success', results: items.length, data: { items } })
})

export const addShoppingItem = asyncHandler(async (req, res) => {
  const item = await ShoppingService.addItem(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { item } })
})

export const toggleShoppingItem = asyncHandler(async (req, res) => {
  const item = await ShoppingService.toggleItem(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', data: { item } })
})

export const deleteShoppingItem = asyncHandler(async (req, res) => {
  await ShoppingService.deleteItem(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Item deleted.' })
})
