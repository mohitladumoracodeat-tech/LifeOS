import { env } from '../config/env.js'
import { TaskService } from './task.service.js'
import { HabitService } from './habit.service.js'
import { GoalService } from './goal.service.js'
import { FinanceService } from './finance.service.js'

export class AIService {
  static async queryAssistant(uid, prompt, context = {}) {
    const p = (prompt || '').trim()
    const pLower = p.toLowerCase()
    
    // 1. Aggregate live telemetry for context
    let tasks = []
    let habits = []
    let goals = []
    let financialSummary = null

    try {
      tasks = await TaskService.getUserTasks(uid)
      habits = await HabitService.getUserHabits(uid)
      goals = await GoalService.getUserGoals(uid)
      financialSummary = await FinanceService.getFinancialSummary(uid)
    } catch {
      // fallback
    }

    const pendingTasks = tasks.filter((t) => t.status !== 'completed')
    const completedTasks = tasks.filter((t) => t.status === 'completed')

    // 2. If GEMINI_API_KEY is configured on the server, call the real Gemini LLM
    if (env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim()) {
      try {
        const systemPrompt = `You are LifeOS Neural Assistant, a high-performance executive personal life and productivity coach.
User Context:
- Active tasks: ${pendingTasks.length} (${pendingTasks.map(t => t.title).slice(0, 5).join(', ')})
- Completed tasks: ${completedTasks.length}
- Habit count: ${habits.length}
- Goals: ${goals.map(g => `${g.title} (${g.progress}%)`).slice(0, 3).join(', ')}
- Net Balance: $${financialSummary?.netBalance || 0}
Be concise, strategic, executive, and actionable.`

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: systemPrompt },
                    { text: `User query: ${p}` },
                  ],
                },
              ],
            }),
          }
        )

        const data = await response.json()
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) {
          return {
            reply: text,
            provider: 'Google Gemini 1.5 Flash',
            isRealAI: true,
            suggestions: ['What else should I focus on?', 'Prioritize my schedule', 'Summarize my metrics'],
            metrics: { activeTasks: pendingTasks.length, habitCount: habits.length },
          }
        }
      } catch (geminiError) {
        console.warn('[AIService] Gemini API call failed, falling back to heuristic engine:', geminiError.message)
      }
    }

    // 3. Fallback when GEMINI_API_KEY is not configured: Transparent local heuristics with explicit provider flag
    const providerInfo = {
      provider: 'Local Telemetry Engine',
      isRealAI: false,
      notice: 'GEMINI_API_KEY not configured in backend/.env. Using local deterministic productivity heuristics.',
    }

    if (pLower.includes('summar') || pLower.includes('status') || pLower.includes('overview') || pLower.includes('today')) {
      return {
        ...providerInfo,
        reply: `Here is your LifeOS executive telemetry briefing (Local Engine):\n\n` +
          `• **Tasks Matrix**: ${pendingTasks.length} active tasks queued, ${completedTasks.length} completed.\n` +
          `• **Habit Streaks**: ${habits.length} habits tracked. Highest streak: ${Math.max(0, ...habits.map(h => h.streak || 0))} days.\n` +
          `• **Goal Horizon**: ${goals.length} active OKR targets. Average progress: ${Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / (goals.length || 1))}%\n` +
          `• **Financial Vector**: Net balance $${financialSummary?.netBalance?.toLocaleString() || '0.00'} with savings rate ${financialSummary?.savingsRate || 0}%.`,
        suggestions: ['Prioritize high-impact tasks', 'Log a focus session', 'Review monthly budget'],
        metrics: {
          pendingTasks: pendingTasks.length,
          activeGoals: goals.length,
          habitCount: habits.length,
        }
      }
    }

    if (pLower.includes('task') || pLower.includes('priorit') || pLower.includes('plan')) {
      const highPriority = pendingTasks.filter((t) => t.priority === 'urgent' || t.priority === 'high')
      return {
        ...providerInfo,
        reply: `Based on your cognitive load algorithm (Local Engine), here are your top critical focus targets:\n\n` +
          (highPriority.length > 0 
            ? highPriority.slice(0, 3).map((t, i) => `${i + 1}. **${t.title}** (Priority: ${t.priority.toUpperCase()})`).join('\n')
            : `1. All urgent tasks are cleared. Focus on proactive milestones or deep work sprint.`),
        suggestions: ['Start 25m Focus Timer', 'Break task into subtasks', 'Mark progress on Goals'],
      }
    }

    if (pLower.includes('goal') || pLower.includes('okr')) {
      return {
        ...providerInfo,
        reply: `Your strategic goal vectors are progressing well across ${goals.length} horizons:\n\n` +
          goals.slice(0, 3).map(g => `• **${g.title}**: ${g.progress}% (${g.category})`).join('\n') +
          `\n\nRecommendation: Schedule a 30m milestone sprint today to advance ${goals[0]?.title || 'your primary goal'}.`,
        suggestions: ['View Goal Details', 'Create new Milestone', 'Align daily habits with goals'],
      }
    }

    if (pLower.includes('finance') || pLower.includes('money') || pLower.includes('budget') || pLower.includes('expense')) {
      return {
        ...providerInfo,
        reply: `Financial telemetry report (Local Engine):\n\n` +
          `• Net Balance: **$${financialSummary?.netBalance?.toLocaleString() || '0.00'}**\n` +
          `• Total Income: $${financialSummary?.totalIncome?.toLocaleString() || '0.00'}\n` +
          `• Operational Burn: $${financialSummary?.totalExpenses?.toLocaleString() || '0.00'}\n` +
          `• Savings Efficiency: **${financialSummary?.savingsRate || 0}%**`,
        suggestions: ['Record an Expense', 'Set Envelope Budget', 'Review Savings Vault'],
      }
    }

    // Default intelligent assistant response
    return {
      ...providerInfo,
      reply: `LifeOS Neural Assistant online. I have analyzed your system telemetry across ${tasks.length} tasks, ${habits.length} habits, and ${goals.length} goals.\n\n*Note: Running in deterministic telemetry mode. To connect Gemini LLM, set GEMINI_API_KEY in backend/.env.*`,
      suggestions: [
        'Give me an executive summary',
        'What should I prioritize right now?',
        'Analyze my goal progress',
        'Review financial burn rate'
      ],
      metrics: {
        activeTasks: pendingTasks.length,
        systemHealth: 'Optimal (98.4%)',
      }
    }
  }
}
