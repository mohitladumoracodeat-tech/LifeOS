import { useState, useRef, useEffect } from 'react'
import {
  Bot,
  Send,
  Sparkles,
  Zap,
  TrendingUp,
  Target,
  Brain,
  MessageSquare,
} from 'lucide-react'
import { aiService } from '../../services/aiService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      sender: 'assistant',
      text: 'LifeOS Neural Assistant online. I am connected to your live tasks, habits, goals, and financial telemetry. How can I optimize your performance today?',
      suggestions: [
        'Give me an executive summary',
        'What should I prioritize right now?',
        'Analyze my goal progress',
        'Review financial burn rate',
      ],
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [providerStatus, setProviderStatus] = useState({
    provider: 'Local Telemetry Engine',
    isRealAI: false,
    notice: 'GEMINI_API_KEY not configured. Using deterministic productivity heuristics.',
  })
  const chatBottomRef = useRef(null)

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = async (textToSend) => {
    const prompt = textToSend || input
    if (!prompt.trim() || loading) return

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: prompt,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const result = await aiService.queryAssistant(prompt)
      if (result.provider) {
        setProviderStatus({
          provider: result.provider,
          isRealAI: Boolean(result.isRealAI),
          notice: result.notice || '',
        })
      }
      const assistantMsg = {
        id: `ast-${Date.now()}`,
        sender: 'assistant',
        text: result.reply,
        suggestions: result.suggestions || [],
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ast-${Date.now()}`,
          sender: 'assistant',
          text: 'Telemetry reasoning pipeline encountered a momentary signal lag. Please re-query.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <Brain className="w-4 h-4" />
            <span>Context-Aware Neural Reasoning Engine</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            LifeOS Neural Assistant
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={`text-xs flex items-center gap-1.5 font-mono ${
              providerStatus.isRealAI
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                providerStatus.isRealAI ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span>{providerStatus.provider}</span>
          </Badge>
        </div>
      </div>

      {/* Chat Thread */}
      <Card className="flex-1 p-6 bg-card/70 backdrop-blur-sm border-border/60 overflow-y-auto space-y-6">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono text-muted-foreground uppercase">
                {m.sender === 'user' ? 'Operator' : 'LifeOS Neural Core'}
              </span>
            </div>

            <div
              className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-primary text-primary-foreground font-medium rounded-tr-none'
                  : 'bg-background/80 border border-border/50 text-foreground whitespace-pre-line rounded-tl-none shadow-sm'
              }`}
            >
              {m.text}
            </div>

            {/* Quick Suggestion Pills */}
            {m.suggestions && m.suggestions.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3 max-w-[85%]">
                {m.suggestions.map((sug) => (
                  <button
                    key={sug}
                    onClick={() => handleSend(sug)}
                    className="text-xs bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 px-3 py-1 rounded-full transition-all text-left flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>{sug}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
            <span>Analyzing LifeOS telemetry vectors...</span>
          </div>
        )}

        <div ref={chatBottomRef} />
      </Card>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSend()
        }}
        className="flex gap-2 shrink-0"
      >
        <input
          type="text"
          placeholder="Ask your LifeOS assistant for executive advice, planning, or telemetry triage..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          className="flex-1 bg-background border border-border/60 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
        />
        <Button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-primary text-primary-foreground px-6 h-12 shadow-md shadow-primary/20"
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  )
}
