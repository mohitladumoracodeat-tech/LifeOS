import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryShopping = new Map()

export class ShoppingService {
  static resetTestStore() {
    inMemoryShopping.clear()
  }

  static async getUserItems(uid) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      return Array.from(inMemoryShopping.values()).filter((i) => i.uid === uid).sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('shopping_items').get()
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0))
    } catch (error) {
      throw new AppError('Failed to retrieve shopping list.', 503)
    }
  }

  static async addItem(uid, data) {
    const id = data.id || `shp-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`
    const record = {
      id,
      uid,
      name: (data.name || 'Item').trim(),
      category: data.category || 'Groceries',
      quantity: Number(data.quantity) || 1,
      unit: data.unit || 'pcs',
      price: Number(data.price) || 0,
      completed: Boolean(data.completed),
      createdAt: new Date().toISOString(),
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryShopping.set(`${uid}:${id}`, record)
      return record
    }

    try {
      await db.collection('users').doc(uid).collection('shopping_items').doc(id).set(record)
      return record
    } catch (error) {
      throw new AppError('Failed to add shopping item.', 503)
    }
  }

  static async toggleItem(uid, itemId) {
    let item = null
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      item = inMemoryShopping.get(`${uid}:${itemId}`)
      if (!item) throw new AppError('Item not found.', 404)
      item.completed = !item.completed
      inMemoryShopping.set(`${uid}:${itemId}`, item)
      return item
    }

    try {
      const ref = db.collection('users').doc(uid).collection('shopping_items').doc(itemId)
      const doc = await ref.get()
      if (!doc.exists) throw new AppError('Item not found.', 404)
      const completed = !doc.data().completed
      await ref.update({ completed })
      return { id: itemId, ...doc.data(), completed }
    } catch (error) {
      throw new AppError('Failed to toggle shopping item.', 503)
    }
  }

  static async deleteItem(uid, itemId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryShopping.delete(`${uid}:${itemId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('shopping_items').doc(itemId).delete()
      return { success: true }
    } catch (error) {
      throw new AppError('Failed to delete item.', 503)
    }
  }
}
