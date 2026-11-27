import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_shopping_db'

const INITIAL_SHOPPING = [
  { id: 'shp-1', name: 'Organic Cold-Pressed Olive Oil', category: 'Groceries', quantity: 2, unit: 'bottles', price: 28, completed: false },
  { id: 'shp-2', name: 'Grass-Fed Whey Isolate & Creatine', category: 'Supplements', quantity: 1, unit: 'tub', price: 65, completed: true },
  { id: 'shp-3', name: 'High-Density Foam Roller', category: 'Fitness', quantity: 1, unit: 'pc', price: 35, completed: false },
  { id: 'shp-4', name: 'USB-C Magnetic Fast Charger Cable', category: 'Electronics', quantity: 2, unit: 'pcs', price: 24, completed: false },
]

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SHOPPING))
      return INITIAL_SHOPPING
    }
    return JSON.parse(raw)
  } catch {
    return INITIAL_SHOPPING
  }
}

export const shoppingService = {
  async getItems() {
    const local = getStored()
    if (auth.currentUser) {
      try {
        const res = await api.get('/shopping')
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.items)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.data.items))
          return res.data.data.items
        }
      } catch {}
    }
    return local
  },

  async addItem(item) {
    const local = getStored()
    const newItem = {
      id: `shp-${Date.now().toString(36)}`,
      name: item.name,
      category: item.category || 'Groceries',
      quantity: Number(item.quantity) || 1,
      unit: item.unit || 'pcs',
      price: Number(item.price) || 0,
      completed: false,
    }
    const updated = [newItem, ...local]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-shopping-changed'))

    if (auth.currentUser) {
      try {
        await api.post('/shopping', newItem)
      } catch {}
    }
    return newItem
  },

  async toggleItem(id) {
    const local = getStored()
    const updated = local.map((i) => (i.id === id ? { ...i, completed: !i.completed } : i))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-shopping-changed'))

    if (auth.currentUser) {
      try {
        await api.patch(`/shopping/${id}/toggle`)
      } catch {}
    }
    return updated.find((i) => i.id === id)
  },

  async deleteItem(id) {
    const local = getStored()
    const filtered = local.filter((i) => i.id !== id)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
    window.dispatchEvent(new CustomEvent('lifeos-shopping-changed'))

    if (auth.currentUser) {
      try {
        await api.delete(`/shopping/${id}`)
      } catch {}
    }
    return true
  },
}
