import { useState } from 'react'
import { CheckSquare, Flame, Repeat, FileText, Wallet, Calendar } from 'lucide-react'
import Modal from '../ui/Modal'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Button from '../ui/Button'
import { alertSuccess, alertError } from '../../utils/alert'
import { taskService } from '../../services/taskService'
import { habitService } from '../../services/habitService'
import { routineService } from '../../services/routineService'
import { noteService } from '../../services/noteService'
import { financeService } from '../../services/financeService'
import { eventService } from '../../services/eventService'
import { getLocalDateString } from '../../modules/tasks/taskUtils'

export default function QuickAddModal({ isOpen, onClose, initialTab = 'task' }) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('High')
  const [prevProps, setPrevProps] = useState({ isOpen, initialTab })

  // Adjust state during render when modal opens or initialTab changes (standard React pattern)
  if (isOpen !== prevProps.isOpen || initialTab !== prevProps.initialTab) {
    setPrevProps({ isOpen, initialTab })
    if (isOpen && (!prevProps.isOpen || initialTab !== prevProps.initialTab)) {
      setActiveTab(initialTab)
      setTitle('')
    }
  }

  const tabs = [
    { id: 'task', label: 'Task', icon: CheckSquare },
    { id: 'habit', label: 'Habit', icon: Flame },
    { id: 'routine', label: 'Routine', icon: Repeat },
    { id: 'event', label: 'Event', icon: Calendar },
    { id: 'note', label: 'Note', icon: FileText },
    { id: 'expense', label: 'Expense', icon: Wallet },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return

    try {
      if (activeTab === 'task') {
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        await taskService.createTask({
          title: title.trim(),
          priority: category === 'High' ? 'High' : category === 'Low' ? 'Low' : 'Medium',
          status: 'Pending',
          category: 'Work',
          dueDate: getLocalDateString(tomorrow),
        })
      } else if (activeTab === 'habit') {
        await habitService.createHabit({
          title: title.trim(),
          category: category === 'High' ? 'Health' : 'Productivity',
        })
      } else if (activeTab === 'routine') {
        await routineService.createRoutine({
          name: title.trim(),
          category: category === 'High' ? 'Deep Work' : 'Execution',
        })
      } else if (activeTab === 'event') {
        await eventService.createEvent({
          title: title.trim(),
          time: '11:00 AM',
          date: 'Today',
          duration: '45m',
          type: category === 'High' ? 'Strategy' : 'Work',
        })
      } else if (activeTab === 'note') {
        await noteService.createNote({
          title: title.trim(),
          content: 'Created via LifeOS Quick Capture.',
          category: 'Personal',
        })
      } else if (activeTab === 'expense') {
        await financeService.createTransaction({
          title: title.trim(),
          amount: 25,
          type: 'expense',
          category: 'General',
        })
      }

      alertSuccess({
        title: `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Captured!`,
        text: `"${title}" has been registered in the LifeOS database.`,
      })

      setTitle('')
      onClose()
    } catch (err) {
      alertError({
        title: 'Quick Capture Failed',
        text: err.message || 'Unable to store protocol record.',
      })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="LifeOS Quick Capture"
      subtitle="Instantly register a new node in your productivity network"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Entity Selector Tabs */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 bg-ivory-100 dark:bg-dark-surface rounded-xl border border-forest-500/10 dark:border-white/5">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg text-[11px] font-semibold transition-all ${
                  isActive
                    ? 'bg-white dark:bg-dark-card text-brand-600 dark:text-brand-400 shadow-sm border border-forest-500/15 dark:border-white/10'
                    : 'text-forest-500/70 dark:text-dark-text-muted hover:text-forest-600 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="truncate w-full text-center">{tab.label}</span>
              </button>
            )
          })}
        </div>

        <Input
          label={`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Title`}
          placeholder={`Enter ${activeTab} description or title...`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />

        <Select
          label="Priority / Matrix Tier"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={[
            { label: 'P1 - High / Urgent Protocol', value: 'High' },
            { label: 'P2 - Medium Priority', value: 'Medium' },
            { label: 'P3 - Low / Background', value: 'Low' },
          ]}
        />

        <div className="flex items-center justify-end gap-3 pt-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm">
            Save {activeTab}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
