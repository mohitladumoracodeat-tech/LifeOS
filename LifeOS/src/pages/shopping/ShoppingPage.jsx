import { useState, useEffect } from 'react'
import {
  ShoppingBag,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  DollarSign,
  PackageCheck,
} from 'lucide-react'
import { shoppingService } from '../../services/shoppingService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function ShoppingPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Groceries',
    quantity: 1,
    unit: 'pcs',
    price: '',
  })

  const loadItems = async () => {
    try {
      setLoading(true)
      const data = await shoppingService.getItems()
      setItems(data)
    } catch {
      alertError('Failed to load shopping list.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadItems()
    const handleChanged = () => loadItems()
    window.addEventListener('lifeos-shopping-changed', handleChanged)
    return () => window.removeEventListener('lifeos-shopping-changed', handleChanged)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newItem.name.trim()) return
    try {
      await shoppingService.addItem(newItem)
      setIsModalOpen(false)
      setNewItem({ name: '', category: 'Groceries', quantity: 1, unit: 'pcs', price: '' })
      alertSuccess('Item Added', 'Procurement queue updated.')
      loadItems()
    } catch (err) {
      alertError('Failed to add item', err.message)
    }
  }

  const handleToggle = async (id) => {
    await shoppingService.toggleItem(id)
    loadItems()
  }

  const handleDelete = async (id, name) => {
    const confirmed = await alertConfirm('Remove Item?', `Delete "${name}" from procurement list?`)
    if (confirmed) {
      await shoppingService.deleteItem(id)
      alertSuccess('Item Removed', 'List updated.')
      loadItems()
    }
  }

  const pendingItems = items.filter((i) => !i.completed)
  const completedItems = items.filter((i) => i.completed)
  const estimatedCost = pendingItems.reduce((acc, i) => acc + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0)

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <ShoppingBag className="w-4 h-4" />
            <span>Procurement & Inventory Replenishment</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Shopping & Procurement
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Consolidated shopping queues, inventory replenishment, and cost projections.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Item</span>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 bg-card/70 backdrop-blur-sm border-border/60">
          <span className="text-xs text-muted-foreground">Pending Items</span>
          <div className="text-2xl font-black font-mono text-foreground mt-1">{pendingItems.length}</div>
        </Card>
        <Card className="p-4 bg-card/70 backdrop-blur-sm border-border/60">
          <span className="text-xs text-muted-foreground">Estimated Outlay</span>
          <div className="text-2xl font-black font-mono text-primary mt-1">${estimatedCost.toFixed(2)}</div>
        </Card>
        <Card className="p-4 bg-card/70 backdrop-blur-sm border-border/60">
          <span className="text-xs text-muted-foreground">Purchased & Fulfilled</span>
          <div className="text-2xl font-black font-mono text-emerald-500 mt-1">{completedItems.length}</div>
        </Card>
      </div>

      {/* Active Items */}
      <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
        <h3 className="text-lg font-bold text-foreground mb-4">Pending Procurement</h3>
        <div className="space-y-2">
          {pendingItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3.5 rounded-xl border border-border/40 hover:border-primary/40 bg-card/50 transition-all group"
            >
              <div
                className="flex items-center gap-3 cursor-pointer flex-1"
                onClick={() => handleToggle(item.id)}
              >
                <Circle className="w-5 h-5 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
                <div>
                  <h4 className="text-sm font-bold text-foreground">{item.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span>
                      Qty: {item.quantity} {item.unit}
                    </span>
                    <span>•</span>
                    <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                      {item.category}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {item.price > 0 && (
                  <span className="font-mono text-xs font-semibold text-foreground">
                    ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                  </span>
                )}
                <button
                  onClick={() => handleDelete(item.id, item.name)}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {pendingItems.length === 0 && (
            <div className="text-center py-8 text-xs text-muted-foreground border border-dashed border-border/60 rounded-xl">
              Procurement queue is completely fulfilled!
            </div>
          )}
        </div>
      </Card>

      {/* Completed Items */}
      {completedItems.length > 0 && (
        <Card className="p-6 bg-card/40 backdrop-blur-sm border-border/40">
          <h3 className="text-sm font-bold text-muted-foreground mb-3">Fulfilled Archive</h3>
          <div className="space-y-2 opacity-70">
            {completedItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-xl border border-border/30 bg-muted/20"
              >
                <div
                  className="flex items-center gap-3 cursor-pointer"
                  onClick={() => handleToggle(item.id)}
                >
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-xs line-through text-muted-foreground font-medium">
                    {item.name} ({item.quantity} {item.unit})
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(item.id, item.name)}
                  className="text-muted-foreground hover:text-destructive p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* New Item Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Procurement Item">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Item Name</label>
            <Input
              required
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder="e.g. Grass-Fed Whey Isolate"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Category</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              >
                <option value="Groceries">Groceries</option>
                <option value="Supplements">Supplements</option>
                <option value="Fitness">Fitness</option>
                <option value="Electronics">Electronics</option>
                <option value="Household">Household</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Unit</label>
              <Input
                value={newItem.unit}
                onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                placeholder="pcs / bottles / kg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Quantity</label>
              <Input
                type="number"
                min="1"
                value={newItem.quantity}
                onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Estimated Unit Price ($)</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={newItem.price}
                onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                placeholder="25.00"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Add to Queue
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
