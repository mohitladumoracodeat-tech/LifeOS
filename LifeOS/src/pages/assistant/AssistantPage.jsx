import { useState, useRef, useEffect, useCallback } from 'react'
import {
  Bot,
  Send,
  Sparkles,
  Target,
  Brain,
  MessageSquare,
  BarChart3,
  History,
  Settings as SettingsIcon,
  Plus,
  Copy,
  RotateCcw,
  Trash2,
  Edit3,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  Calendar as CalendarIcon,
  FileText,
  Flame,
} from 'lucide-react'
import { aiService } from '../../services/aiService'
import { taskService } from '../../services/taskService'
import { goalService } from '../../services/goalService'
import { habitService } from '../../services/habitService'
import { eventService } from '../../services/eventService'
import { noteService } from '../../services/noteService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

const NAV_SECTIONS = [
  { id: 'new_chat', label: 'New Chat', icon: Plus },
  { id: 'search', label: 'Search Chats', icon: History },
  { id: 'usage', label: 'AI Usage', icon: BarChart3 },
  { id: 'help', label: 'Help & Support', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

const buildSmoothGraphPath = (values, width, height) => {
  if (!values.length) return ''

  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * width,
    y: value,
  }))

  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const midpointX = (previous.x + current.x) / 2
    path += ` C ${midpointX} ${previous.y}, ${midpointX} ${current.y}, ${current.x} ${current.y}`
  }
  return path
}

const CHAT_STORAGE_LIMIT_BYTES = 5 * 1024 * 1024
const CHAT_STORAGE_RING_CIRCUMFERENCE = 2 * Math.PI * 66

const formatStorageSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function AssistantPage() {
  const [activeSection, setActiveSection] = useState('chat')
  const [aiSettings, setAiSettings] = useState(() => aiService.getSettings())
  const [usage, setUsage] = useState(() => aiService.getUsage())
  const [chats, setChats] = useState(() => aiService.getChats())
  const [chatStorageUsage, setChatStorageUsage] = useState(() => aiService.getChatStorageUsage())
  const [activeChatId, setActiveChatId] = useState(() => {
    const existing = aiService.getChats()
    return existing[0]?.id || null
  })
  const [input, setInput] = useState('')
  const [chatSearch, setChatSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [thinkingSeconds, setThinkingSeconds] = useState(0)
  const [graphValues, setGraphValues] = useState(() =>
    Array.from({ length: 56 }, (_, index) =>
      32 + Math.sin(index * 0.55) * 6 + Math.sin(index * 1.31) * 3
    )
  )
  const graphTargetsRef = useRef(
    Array.from({ length: 56 }, () => 32)
  )
  const [errorMsg, setErrorMsg] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [providerStatus, setProviderStatus] = useState({
    provider: 'Local Insights (API Offline)',
    isRealAI: false,
  })

  // Live snapshot for Insights, Home, Task/Goal/Notes assistants
  const [snapshot, setSnapshot] = useState({
    tasks: [],
    goals: [],
    habits: [],
    routines: [],
    events: [],
    notes: [],
    journal: [],
    focusStats: { dailyMinutes: 0, weeklyMinutes: 0, sessionCount: 0, streak: 0 },
  })

  // Task Assistant preview state
  const [taskPrompt, setTaskPrompt] = useState('')
  const [taskPreview, setTaskPreview] = useState([])

  // Goal Assistant preview state
  const [goalPrompt, setGoalPrompt] = useState('')
  const [goalPreview, setGoalPreview] = useState(null)

  // Notes / Journal AI processor state
  const [selectedNoteId, setSelectedNoteId] = useState('')
  const [noteAction, setNoteAction] = useState('summarize')
  const [notePreview, setNotePreview] = useState('')

  // Voice state
  const [isRecording, setIsRecording] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const recognitionRef = useRef(null)
  const chatBottomRef = useRef(null)

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

  const loadSnapshot = useCallback(async () => {
    const snap = await aiService.getLiveSnapshot()
    setSnapshot(snap)
  }, [])

  useEffect(() => {
    loadSnapshot()
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel()
      }
    }
  }, [loadSnapshot, ttsSupported])

  const activeChat = chats.find((c) => c.id === activeChatId) || null
  const messages = activeChat?.messages || []
  const chatStoragePercent = chatStorageUsage.available
    ? Math.min((chatStorageUsage.bytes / CHAT_STORAGE_LIMIT_BYTES) * 100, 100)
    : 0
  const chatStorageRingOffset =
    CHAT_STORAGE_RING_CIRCUMFERENCE * (1 - chatStoragePercent / 100)

  useEffect(() => {
    setChatStorageUsage(aiService.getChatStorageUsage())
  }, [chats])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, loading])

  useEffect(() => {
    let frameId
    let lastUpdate = 0

    const updateGraph = (timestamp) => {
      if (timestamp - lastUpdate >= 55) {
        lastUpdate = timestamp
        const amplitude = loading ? 18 : 7
        const center = 32

        setGraphValues((current) =>
          current.map((value, index) => {
            const target = graphTargetsRef.current[index]
            if (Math.abs(target - value) < 1.2 || Math.random() < 0.16) {
              graphTargetsRef.current[index] =
                center + (Math.random() * 2 - 1) * amplitude
            }
            const nextTarget = graphTargetsRef.current[index]
            const smoothing = loading ? 0.28 : 0.16
            return value + (nextTarget - value) * smoothing
          })
        )
      }
      frameId = window.requestAnimationFrame(updateGraph)
    }

    frameId = window.requestAnimationFrame(updateGraph)
    return () => window.cancelAnimationFrame(frameId)
  }, [loading])

  useEffect(() => {
    if (!loading) {
      setThinkingSeconds(0)
      return undefined
    }

    const startedAt = Date.now()
    setThinkingSeconds(0)
    const timer = window.setInterval(() => {
      setThinkingSeconds(Math.floor((Date.now() - startedAt) / 1000))
    }, 250)

    return () => window.clearInterval(timer)
  }, [loading])

  const refreshChats = () => {
    const list = aiService.getChats()
    setChats(list)
    return list
  }

  const handleNewChat = () => {
    if (activeChat && messages.length === 0) {
      setActiveSection('chat')
      setErrorMsg('')
      return
    }

    const created = aiService.createChat('New Conversation')
    const list = refreshChats()
    setActiveChatId(created.id)
    if (!list.some((c) => c.id === created.id)) {
      setChats([created, ...list])
    }
    setActiveSection('chat')
    setErrorMsg('')
  }

  const handleRenameChat = async (chat) => {
    const nextTitle = window.prompt('Rename conversation:', chat.title)
    if (!nextTitle || !nextTitle.trim()) return
    aiService.renameChat(chat.id, nextTitle.trim())
    refreshChats()
  }

  const handleDeleteChat = async (chatId) => {
    const res = await alertConfirm({
      title: 'Delete Conversation?',
      text: 'This will permanently remove this chat from local storage.',
      confirmText: 'Delete',
    })
    if (!res?.isConfirmed) return
    aiService.deleteChat(chatId)
    const list = refreshChats()
    if (activeChatId === chatId) {
      setActiveChatId(list[0]?.id || null)
    }
  }

  const handleClearChat = async () => {
    if (!activeChat) return
    const res = await alertConfirm({
      title: 'Clear Conversation?',
      text: 'All messages in this conversation will be cleared.',
      confirmText: 'Clear',
    })
    if (!res?.isConfirmed) return
    aiService.clearChat(activeChat.id)
    refreshChats()
  }

  const speakText = (text) => {
    if (!ttsSupported || !text) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.onend = () => setIsSpeaking(false)
    utter.onerror = () => setIsSpeaking(false)
    setIsSpeaking(true)
    window.speechSynthesis.speak(utter)
  }

  const handleSend = async (textToSend) => {
    const prompt = (textToSend ?? input).trim()
    if (!prompt || loading) return

    setErrorMsg('')
    let currentChat = activeChat
    if (!currentChat) {
      currentChat = aiService.createChat(prompt.slice(0, 36))
      setActiveChatId(currentChat.id)
    }

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: prompt,
      createdAt: new Date().toISOString(),
    }

    const updatedChat = {
      ...currentChat,
      title: currentChat.messages.length === 0 ? prompt.slice(0, 36) : currentChat.title,
      messages: [...currentChat.messages, userMsg],
    }

    aiService.saveChat(updatedChat)
    setChats((prev) => {
      const exists = prev.some((c) => c.id === updatedChat.id)
      return exists ? prev.map((c) => (c.id === updatedChat.id ? updatedChat : c)) : [updatedChat, ...prev]
    })
    if (!textToSend) setInput('')
    setLoading(true)

    try {
      const result = await aiService.queryAssistant(prompt)
      setProviderStatus({
        provider: result.provider || 'Local Insights (API Offline)',
        isRealAI: Boolean(result.isRealAI),
      })
      setUsage(aiService.getUsage())

      const assistantMsg = {
        id: `ast-${Date.now()}`,
        sender: 'assistant',
        text: result.reply,
        suggestions: result.suggestions || [],
        isRealAI: Boolean(result.isRealAI),
        createdAt: new Date().toISOString(),
      }

      const finalChat = {
        ...updatedChat,
        messages: [...updatedChat.messages, assistantMsg],
      }
      aiService.saveChat(finalChat)
      setChats((prev) => prev.map((c) => (c.id === finalChat.id ? finalChat : c)))

      if (aiSettings.voiceAutoSpeak) {
        speakText(result.reply)
      }
    } catch {
      setErrorMsg('Failed to process query. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegenerate = async (assistantIndex) => {
    if (!activeChat || loading) return
    const prevUserMsg = [...activeChat.messages]
      .slice(0, assistantIndex)
      .reverse()
      .find((m) => m.sender === 'user')
    if (!prevUserMsg) return

    setLoading(true)
    setErrorMsg('')
    try {
      const result = await aiService.queryAssistant(prevUserMsg.text)
      setProviderStatus({
        provider: result.provider || 'Local Insights (API Offline)',
        isRealAI: Boolean(result.isRealAI),
      })
      setUsage(aiService.getUsage())

      const updatedMessages = activeChat.messages.map((m, idx) =>
        idx === assistantIndex
          ? {
            ...m,
            text: result.reply,
            suggestions: result.suggestions || [],
            isRealAI: Boolean(result.isRealAI),
            createdAt: new Date().toISOString(),
          }
          : m
      )
      const updatedChat = { ...activeChat, messages: updatedMessages }
      aiService.saveChat(updatedChat)
      setChats((prev) => prev.map((c) => (c.id === updatedChat.id ? updatedChat : c)))
    } catch {
      setErrorMsg('Regeneration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1800)
    } catch {
      alertError('Copy Failed', 'Clipboard permission was denied by your browser.')
    }
  }

  const handleToggleVoiceInput = () => {
    if (!speechSupported) {
      setVoiceError('Speech recognition is not supported in this browser.')
      return
    }
    setVoiceError('')
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsRecording(false)
      return
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRec()
    recognition.lang = aiSettings.language === 'Hindi' ? 'hi-IN' : 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ''
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript))
      }
      setIsRecording(false)
    }
    recognition.onerror = (event) => {
      setVoiceError(`Voice input error: ${event.error || 'permission denied'}`)
      setIsRecording(false)
    }
    recognition.onend = () => setIsRecording(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsRecording(true)
  }

  // --- Task Assistant: Generate Editable Preview ---
  const handleGenerateTaskPreview = (e) => {
    e.preventDefault()
    const raw = taskPrompt.trim()
    if (!raw) return
    const parts = raw
      .split(/,|;|\band\b/i)
      .map((s) => s.trim())
      .filter(Boolean)
    const items = (parts.length > 0 ? parts : [raw]).map((title, idx) => ({
      tempId: `tmp-task-${Date.now()}-${idx}`,
      title: title.charAt(0).toUpperCase() + title.slice(1),
      priority: raw.toLowerCase().includes('urgent') ? 'High' : 'Medium',
      category: 'Work',
    }))
    setTaskPreview(items)
  }

  const handleConfirmSaveTasks = async () => {
    if (taskPreview.length === 0) return
    const res = await alertConfirm({
      title: `Create ${taskPreview.length} Task(s)?`,
      text: 'These tasks will be added to your LifeOS Tasks list.',
      confirmText: 'Create Tasks',
    })
    if (!res?.isConfirmed) return
    try {
      const todayStr = new Date().toISOString().slice(0, 10)
      for (const item of taskPreview) {
        await taskService.createTask({
          title: item.title,
          priority: item.priority,
          category: item.category,
          dueDate: todayStr,
        })
      }
      setTaskPreview([])
      setTaskPrompt('')
      await loadSnapshot()
      alertSuccess('Tasks Created', 'Previewed tasks were saved to your Tasks module.')
    } catch (err) {
      alertError('Save Failed', err?.message || 'Unable to save tasks.')
    }
  }

  // --- Goal Assistant: Generate Preview ---
  const handleGenerateGoalPreview = (e) => {
    e.preventDefault()
    const raw = goalPrompt.trim()
    if (!raw) return
    setGoalPreview({
      title: raw.charAt(0).toUpperCase() + raw.slice(1),
      category: 'Personal',
      priority: 'High',
      milestones: [
        { title: `Define scope & baseline for ${raw}`, completed: false },
        { title: `Complete first weekly milestone`, completed: false },
        { title: `Review progress & adjust`, completed: false },
      ],
    })
  }

  const handleConfirmSaveGoal = async () => {
    if (!goalPreview) return
    const res = await alertConfirm({
      title: 'Create Goal?',
      text: `Save "${goalPreview.title}" with ${goalPreview.milestones.length} milestones?`,
      confirmText: 'Create Goal',
    })
    if (!res?.isConfirmed) return
    await goalService.createGoal({
      title: goalPreview.title,
      category: goalPreview.category,
      priority: goalPreview.priority,
      milestones: goalPreview.milestones,
    })
    setGoalPreview(null)
    setGoalPrompt('')
    await loadSnapshot()
    alertSuccess('Goal Created', 'Your new goal and milestones have been saved.')
  }

  // --- Notes & Journal AI Preview ---
  const handleProcessNote = () => {
    const note = snapshot.notes.find((n) => n.id === selectedNoteId)
    if (!note) return
    const plain = (note.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (!plain) {
      setNotePreview('Selected note has no text content to process.')
      return
    }
    if (noteAction === 'summarize') {
      const sentences = plain.split(/[.!?]+/).filter(Boolean).slice(0, 3)
      setNotePreview(`Summary of "${note.title}":\n• ${sentences.join('\n• ')}`)
    } else if (noteAction === 'points') {
      const words = plain.split(' ').slice(0, 40).join(' ')
      setNotePreview(`Key Points from "${note.title}":\n1. ${words}...`)
    } else {
      setNotePreview(`Drafted Idea from "${note.title}":\n${plain}`)
    }
  }

  const handleSaveNotePreviewAsNew = async () => {
    if (!notePreview) return
    const res = await alertConfirm({
      title: 'Save as New Note?',
      text: 'This will create a new note without modifying your original note.',
      confirmText: 'Save Note',
    })
    if (!res?.isConfirmed) return
    await noteService.createNote({
      title: `AI Summary — ${new Date().toLocaleDateString()}`,
      content: `<p>${notePreview.replace(/\n/g, '<br/>')}</p>`,
      category: 'Personal',
    })
    setNotePreview('')
    await loadSnapshot()
    alertSuccess('Note Saved', 'Created a new note from the preview.')
  }

  const pendingTasks = snapshot.tasks.filter((t) => !t.completed)
  const completedTasks = snapshot.tasks.filter((t) => t.completed)

  return (
    <div className="space-y-6 animate-fade-in max-w-[1440px] mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* LEFT SIDEBAR: + New Chat, AI Hub, Chat History */}
        <aside className="lg:col-span-3 space-y-5">

          <Card className="h-[502px] bg-card/85 border-border/60 space-y-4 overflow-hidden">
            <div className="space-y-1">

              {NAV_SECTIONS.map((sec) => {
                const Icon = sec.icon
                const active = activeSection === sec.id
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      if (sec.id === 'new_chat') {
                        handleNewChat()
                      } else {
                        setActiveSection(sec.id)
                      }
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${active
                      ? 'bg-primary/20 text-foreground border border-primary/30'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                      }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{sec.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="pt-3 border-t border-border/50 space-y-2">
              <div className="flex items-center justify-between px-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Chat History
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSection('search')}
                  className="text-[11px] text-primary hover:underline"
                >
                  All
                </button>
              </div>
              {chats.length === 0 ? (
                <p className="text-xs text-muted-foreground px-2 py-1">No saved chats yet</p>
              ) : (
                <div className="space-y-1 max-h-auto overflow-y-auto pr-1">
                  {chats.slice(0, 7).map((c) => (
                    <div
                      key={c.id}
                      className={`group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${activeChatId === c.id && activeSection === 'chat'
                        ? 'bg-muted/70 text-foreground font-semibold'
                        : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                        }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatId(c.id)
                          setActiveSection('chat')
                        }}
                        className="flex-1 text-left truncate"
                      >
                        {c.title}
                      </button>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => handleRenameChat(c)}
                          title="Rename"
                          className="p-1 hover:text-foreground"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteChat(c.id)}
                          title="Delete"
                          className="p-1 hover:text-danger"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </aside>

        {/* CENTER MAIN AREA */}
        <main className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                AI Chat Assistant — Complete System
              </h1>
              <p className="text-xs text-muted-foreground">
                Manage tasks, goals, habits, and schedule optimization with intelligent insights
              </p>
            </div>
          </div>

          {/* SEARCH CHATS */}
          {activeSection === 'search' && (
            <Card className="p-6 space-y-4">
              <input
                type="text"
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                placeholder="Search saved conversations by title or message..."
                className="w-full px-3.5 py-2 rounded-xl border border-border bg-background text-sm text-foreground"
              />
              {(() => {
                const q = chatSearch.trim().toLowerCase()
                const filtered = q
                  ? chats.filter(
                    (c) =>
                      (c.title || '').toLowerCase().includes(q) ||
                      (c.messages || []).some((m) => (m.text || '').toLowerCase().includes(q))
                  )
                  : chats
                if (filtered.length === 0) {
                  return (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      No matching conversations found.
                    </p>
                  )
                }
                return (
                  <div className="space-y-2">
                    {filtered.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border/60 bg-muted/20"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveChatId(c.id)
                            setActiveSection('chat')
                          }}
                          className="flex-1 text-left"
                        >
                          <div className="text-sm font-semibold text-foreground">{c.title}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {c.messages?.length || 0} messages • {new Date(c.updatedAt).toLocaleString()}
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="ghost" onClick={() => handleRenameChat(c)} title="Rename">
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleDeleteChat(c.id)} title="Delete">
                            <Trash2 className="w-3.5 h-3.5 text-danger" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })()}
            </Card>
          )}

          {/* AI USAGE */}
          {activeSection === 'usage' && (
            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground">AI Usage & Telemetry</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                  <div className="text-xs text-muted-foreground">Cloud AI Queries</div>
                  <div className="text-2xl font-bold text-foreground mt-1">{usage.cloudQueries}</div>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                  <div className="text-xs text-muted-foreground">Local Insights Queries</div>
                  <div className="text-2xl font-bold text-foreground mt-1">{usage.localInsights}</div>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                  <div className="text-xs text-muted-foreground">Saved Local Chats</div>
                  <div className="text-2xl font-bold text-foreground mt-1">{chats.length}</div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {usage.lastUsedAt
                  ? `Last used: ${new Date(usage.lastUsedAt).toLocaleString()}`
                  : 'No queries recorded yet.'}
              </p>
            </Card>
          )}

          {/* HELP & SUPPORT */}
          {activeSection === 'help' && (
            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground">Help & Support</h2>
              <div className="space-y-2.5 text-xs text-muted-foreground leading-relaxed">
                <p>
                  <strong className="text-foreground">Cloud AI vs Local Insights:</strong> When authenticated and connected to the backend (POST /ai/query), responses come from Cloud AI. When offline, LifeOS provides Local Insights calculated from your persisted Tasks, Goals, Habits, and Focus data.
                </p>
                <p>
                  <strong className="text-foreground">Local-Only Storage:</strong> Chat history and AI settings are stored per account in this browser and do not sync across devices.
                </p>
                <p>
                  <strong className="text-foreground">Voice Input & Speech:</strong> Click the microphone icon in the chat composer to dictate a message (requires browser SpeechRecognition support and microphone permission).
                </p>
              </div>
            </Card>
          )}

          {/* 2. CHAT ASSISTANT */}
          {activeSection === 'chat' && (
            <div className="space-y-4">

              <Card className="h-[435px] bg-card/75 border-border/60 overflow-y-auto space-y-4">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                    <Bot className="w-10 h-10 text-primary/70" />
                    <div className="text-sm font-semibold text-foreground">
                      Start a conversation or pick a quick prompt
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                      {[
                        'Summarize my pending tasks',
                        'Check my goal progress',
                        'Review today’s focus & habits',
                      ].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleSend(q)}
                          className="text-xs bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 px-3 py-1.5 rounded-full"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">
                        {m.sender === 'user' ? 'You' : m.isRealAI ? 'Cloud AI' : 'Local Insights'}
                      </div>
                      <div
                        className={`max-w-[85%] rounded-2xl p-3.5 text-sm leading-relaxed whitespace-pre-line ${m.sender === 'user'
                          ? 'bg-primary text-primary-foreground rounded-tr-none'
                          : 'bg-background/85 border border-border/60 text-foreground rounded-tl-none'
                          }`}
                      >
                        {m.text}
                      </div>
                      {m.sender === 'assistant' && (
                        <div className="flex items-center gap-2 mt-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(m.id, m.text)}
                            className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedId === m.id ? 'Copied' : 'Copy'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRegenerate(idx)}
                            className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Regenerate
                          </button>
                          {ttsSupported && (
                            <button
                              type="button"
                              onClick={() =>
                                isSpeaking ? window.speechSynthesis.cancel() : speakText(m.text)
                              }
                              className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                            >
                              {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                              {isSpeaking ? 'Stop' : 'Speak'}
                            </button>
                          )}
                        </div>
                      )}
                      {m.suggestions && m.suggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2 max-w-[85%]">
                          {m.suggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => handleSend(sug)}
                              className="text-[11px] bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 px-2.5 py-1 rounded-full"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
                {loading && <div className="text-xs text-muted-foreground">Processing...</div>}
                {errorMsg && <div className="text-xs text-danger">{errorMsg}</div>}
                <div ref={chatBottomRef} />
              </Card>

            </div>
          )}

          {/* 3. TASK ASSISTANT */}
          {activeSection === 'tasks' && (
            <Card className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-foreground">Smart Task Assistant</h2>
                <p className="text-xs text-muted-foreground">
                  Break down work into tasks. Generated tasks are previewed for review before saving.
                </p>
              </div>
              <form onSubmit={handleGenerateTaskPreview} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={taskPrompt}
                  onChange={(e) => setTaskPrompt(e.target.value)}
                  placeholder="e.g., Design landing page, write copy, and deploy build"
                  className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm"
                />
                <Button type="submit" variant="primary">
                  Preview Tasks
                </Button>
              </form>

              {taskPreview.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-border/50">
                  <div className="text-xs font-semibold text-foreground">
                    Preview ({taskPreview.length} tasks) — Edit or discard before saving:
                  </div>
                  {taskPreview.map((item, idx) => (
                    <div key={item.tempId} className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-muted/30">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          setTaskPreview((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, title: e.target.value } : t))
                          )
                        }
                        className="flex-1 px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                      />
                      <select
                        value={item.priority}
                        onChange={(e) =>
                          setTaskPreview((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, priority: e.target.value } : t))
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-border bg-background text-xs"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setTaskPreview((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Discard
                      </Button>
                    </div>
                  ))}
                  <Button variant="primary" onClick={handleConfirmSaveTasks}>
                    Confirm & Save Tasks
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* 4. GOAL ASSISTANT */}
          {activeSection === 'goals' && (
            <Card className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-foreground">Smart Goal Assistant</h2>
                <p className="text-xs text-muted-foreground">
                  Preview a new goal with milestones before saving. Existing goals are never modified silently.
                </p>
              </div>
              <form onSubmit={handleGenerateGoalPreview} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={goalPrompt}
                  onChange={(e) => setGoalPrompt(e.target.value)}
                  placeholder="e.g., Launch LifeOS v2"
                  className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm"
                />
                <Button type="submit" variant="primary">
                  Preview Goal
                </Button>
              </form>

              {goalPreview && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <div className="text-sm font-bold text-foreground">{goalPreview.title}</div>
                  <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-5">
                    {goalPreview.milestones.map((m, i) => (
                      <li key={i}>{m.title}</li>
                    ))}
                  </ul>
                  <div className="flex items-center gap-2">
                    <Button variant="primary" size="sm" onClick={handleConfirmSaveGoal}>
                      Confirm & Save Goal
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setGoalPreview(null)}>
                      Discard
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* 5. PRODUCTIVITY INSIGHTS & NOTES AI */}
          {activeSection === 'insights' && (
            <div className="space-y-6">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-foreground">
                    Productivity Insights (Observed Persisted Data)
                  </h2>
                  <Badge variant="default">Local Metrics</Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-muted/30">
                    <div className="text-xs text-muted-foreground">Completed Tasks</div>
                    <div className="text-xl font-bold text-foreground">
                      {completedTasks.length} / {snapshot.tasks.length}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30">
                    <div className="text-xs text-muted-foreground">Focus Today</div>
                    <div className="text-xl font-bold text-foreground">
                      {snapshot.focusStats.dailyMinutes || 0}m
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30">
                    <div className="text-xs text-muted-foreground">Habits Tracked</div>
                    <div className="text-xl font-bold text-foreground">{snapshot.habits.length}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30">
                    <div className="text-xs text-muted-foreground">Calendar Events</div>
                    <div className="text-xl font-bold text-foreground">{snapshot.events.length}</div>
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Notes & Journal Processor (Preview Only)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    aria-label="Select Note"
                    value={selectedNoteId}
                    onChange={(e) => setSelectedNoteId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                  >
                    <option value="">Select a note...</option>
                    {snapshot.notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title || 'Untitled Note'}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Select Action"
                    value={noteAction}
                    onChange={(e) => setNoteAction(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                  >
                    <option value="summarize">Summarize Note</option>
                    <option value="points">Extract Key Points</option>
                    <option value="ideas">Generate Ideas</option>
                  </select>
                  <Button variant="primary" size="sm" onClick={handleProcessNote} disabled={!selectedNoteId}>
                    Generate Preview
                  </Button>
                </div>
                {notePreview && (
                  <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                    <pre className="text-xs whitespace-pre-wrap text-foreground font-sans">{notePreview}</pre>
                    <div className="flex gap-2">
                      <Button size="sm" variant="primary" onClick={handleSaveNotePreviewAsNew}>
                        Save as New Note
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setNotePreview('')}>
                        Discard
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* 6. CHAT HISTORY */}
          {activeSection === 'history' && (
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-foreground">Chat History (Local-Only)</h2>
                  <p className="text-xs text-muted-foreground">
                    Stored per account in this browser. Does not sync across devices.
                  </p>
                </div>
                <Button size="sm" variant="primary" onClick={handleNewChat}>
                  New Chat
                </Button>
              </div>
              {chats.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">No saved conversations yet.</p>
              ) : (
                <div className="space-y-2">
                  {chats.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border/60 bg-muted/20"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatId(c.id)
                          setActiveSection('chat')
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="text-sm font-semibold text-foreground">{c.title}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {c.messages?.length || 0} messages • {new Date(c.updatedAt).toLocaleString()}
                        </div>
                      </button>
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => handleRenameChat(c)} title="Rename">
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteChat(c.id)} title="Delete">
                          <Trash2 className="w-3.5 h-3.5 text-danger" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 7. AI SETTINGS */}
          {activeSection === 'settings' && (
            <Card className="p-6 space-y-5">
              <h2 className="text-base font-bold text-foreground">AI Personalization & Privacy</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="ai-style" className="text-xs font-semibold text-muted-foreground">
                    Response Style
                  </label>
                  <select
                    id="ai-style"
                    value={aiSettings.responseStyle}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ responseStyle: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="concise">Concise</option>
                    <option value="balanced">Balanced</option>
                    <option value="detailed">Detailed</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="ai-lang" className="text-xs font-semibold text-muted-foreground">
                    Language
                  </label>
                  <select
                    id="ai-lang"
                    value={aiSettings.language}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ language: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Gujarati">Gujarati</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
                  <span className="text-xs font-semibold text-foreground">Save Chat History Locally</span>
                  <input
                    type="checkbox"
                    checked={aiSettings.saveHistory}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ saveHistory: e.target.checked }))}
                    className="accent-primary w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
                  <span className="text-xs font-semibold text-foreground">Auto-Speak Responses (TTS)</span>
                  <input
                    type="checkbox"
                    checked={aiSettings.voiceAutoSpeak}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ voiceAutoSpeak: e.target.checked }))}
                    className="accent-primary w-4 h-4"
                  />
                </label>
              </div>

              <div className="p-4 rounded-xl bg-muted/20 border border-border/50 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-muted-foreground">
                  Usage: <strong>{usage.cloudQueries}</strong> Cloud AI queries •{' '}
                  <strong>{usage.localInsights}</strong> Local Insights queries
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await alertConfirm({
                      title: 'Delete All Chat History?',
                      text: 'This will remove all locally stored conversations for this account.',
                      confirmText: 'Delete All',
                    })
                    if (!res?.isConfirmed) return
                    aiService.deleteAllChats()
                    setChats([])
                    setActiveChatId(null)
                  }}
                >
                  Delete All Local History
                </Button>
              </div>
            </Card>
          )}
        </main>

        {/* RIGHT SIDEBAR: AI Telemetry, AI Modes & Usage */}
        <aside className="lg:col-span-3 space-y-5">
          <Card className="bg-card/85 border-border/60" bodyClassName="!p-2">
            <style>{`
              .ai-live-glow { filter: drop-shadow(0 0 7px rgba(74, 222, 128, 0.55)); }
            `}</style>

            <div className="rounded-2xl border border-border/40 bg-[#11182d] px-4 py-4">
              <div className="text-xs font-bold font-mono text-foreground tracking-tight">
                {loading ? `AI THINKING... (${thinkingSeconds}s)` : 'SYSTEM READY'}
              </div>

              <div className="relative h-200 my-2 overflow-hidden rounded-xl">
                <svg viewBox="0 0 280 64" preserveAspectRatio="none" className="w-full h-full" role="img" aria-label="Live AI activity graph">
                  <defs>
                    <linearGradient id="aiGreenLine" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity="0.9" />
                      <stop offset="55%" stopColor="#86efac" />
                      <stop offset="100%" stopColor="#4ade80" />
                    </linearGradient>
                    <linearGradient id="aiGreenArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity="0.26" />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                    </linearGradient>
                    <pattern id="aiGrid" width="20" height="16" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 16" fill="none" stroke="#94a3b8" strokeOpacity="0.14" strokeWidth="0.7" />
                    </pattern>
                  </defs>
                  <rect width="280" height="64" fill="url(#aiGrid)" />
                  <path
                    d={`${buildSmoothGraphPath(graphValues, 280, 64)} L 280 64 L 0 64 Z`}
                    fill="url(#aiGreenArea)"
                  />
                  <path
                    d={buildSmoothGraphPath(graphValues, 280, 64)}
                    fill="none"
                    stroke="url(#aiGreenLine)"
                    strokeWidth={loading ? '3.2' : '2.6'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={loading ? 'ai-live-glow' : 'opacity-70'}
                  />
                  <circle
                    cx="280"
                    cy={graphValues[graphValues.length - 1]}
                    r="4.5"
                    fill="#c8fbd8"
                    className={loading ? 'animate-pulse ai-live-glow' : 'opacity-60'}
                  />
                </svg>
              </div>

            </div>
          </Card>

          <Card className="bg-card/85 border-border/60">
            <div className="flex flex-col items-center gap-3">
              <div className="relative w-44 h-44" role="img" aria-label={`Chat history storage used: ${chatStorageUsage.available ? `${chatStoragePercent.toFixed(2)} percent` : 'unavailable'}`}>
                <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                  <circle cx="90" cy="90" r="77" fill="none" stroke="#d6a64a" strokeWidth="2" />
                  <circle cx="90" cy="90" r="67" fill="none" stroke="#6b5b39" strokeWidth="7" />
                  <circle
                    cx="90"
                    cy="90"
                    r="67"
                    fill="none"
                    stroke="#efb84f"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={CHAT_STORAGE_RING_CIRCUMFERENCE}
                    strokeDashoffset={chatStorageRingOffset}
                    className="transition-[stroke-dashoffset] duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Used</span>
                  <span className="text-3xl font-semibold font-mono text-foreground">
                    {chatStorageUsage.available ? `${chatStoragePercent.toFixed(2)}%` : '--'}
                  </span>
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm font-semibold text-foreground">Chat History Storage</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {chatStorageUsage.available
                    ? `${formatStorageSize(chatStorageUsage.bytes)} of ~5 MB`
                    : 'Storage usage unavailable'}
                </div>
                <div className="mt-1 text-[10px] text-muted-foreground/70">
                  Approximate local browser storage
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-card/85 border-border/60">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend()
              }}
              className="flex flex-col gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your tasks, goals, schedule, or focus..."
                className="w-full h-11 px-3 rounded-xl border border-border/60 bg-muted/20 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary/50"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleVoiceInput}
                  title={speechSupported ? 'Voice Input' : 'Voice Input unsupported'}
                  aria-label="Voice Input"
                  className={`w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border transition-colors ${isRecording
                      ? 'border-primary/50 bg-primary/15 text-primary'
                      : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-16 h-11 shrink-0 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-primary/20 border border-primary/30 text-primary text-xs disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </div>
            </form>
          </Card>

        </aside>
      </div>
    </div>
  )
}
