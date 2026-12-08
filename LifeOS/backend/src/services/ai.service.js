import { env } from '../config/env.js'
import { TaskService } from './task.service.js'
import { HabitService } from './habit.service.js'
import { GoalService } from './goal.service.js'

class ProviderError extends Error {
  constructor(message, { status = 500, isAuth = false, isSafety = false } = {}) {
    super(message)
    this.status = status
    this.isAuth = isAuth
    this.isSafety = isSafety
  }
}

function classifyPrompt(promptLower) {
  const hasPersonal =
    /\b(my|mine|me|i)\b.*\b(task|tasks|goal|goals|habit|habits|routine|routines|focus|calendar|event|events|schedule|note|notes|journal|progress|streak)\b/.test(
      promptLower
    ) || /\b(pending tasks|my tasks|my goals|my habits|my schedule|my routine)\b/.test(promptLower)

  const hasGeneral =
    /\b(suggest|recommend|explain|compare|how to|how can i|what is|best|create|plan|roadmap)\b/.test(
      promptLower
    )

  if (hasPersonal && hasGeneral) return 'hybrid'
  if (hasPersonal) return 'personal'
  return 'general'
}

function needsWebSearch(promptLower) {
  return /\b(latest|current|price|prices|2025|2026|2027|news|compare|comparison|under ₹|under rs|best car|best laptop|best phone|release)\b/.test(
    promptLower
  )
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function callGemini(systemPrompt, userPrompt, useSearch, searchNotice = '') {
  const apiKey = (env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    throw new ProviderError('GEMINI_API_KEY is not configured.', { status: 503 })
  }

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { maxOutputTokens: 1200 },
  }
  if (useSearch && env.AI_ENABLE_WEB_SEARCH) {
    body.tools = [{ google_search: {} }]
  }

  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    env.AI_TIMEOUT_MS
  )

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // If Google Search grounding is unavailable/quota-limited (400/429), retry without grounding and report honestly
    if ((res.status === 400 || res.status === 429) && useSearch && body.tools) {
      return callGemini(
        systemPrompt,
        userPrompt,
        false,
        `Live web search grounding unavailable (HTTP ${res.status}); answered using model knowledge.`
      )
    }
    const isAuth = res.status === 401 || res.status === 403
    throw new ProviderError(data?.error?.message || `Gemini HTTP ${res.status}`, {
      status: res.status,
      isAuth,
    })
  }

  const candidate = data?.candidates?.[0]
  if (candidate?.finishReason === 'SAFETY') {
    throw new ProviderError('Response blocked by Gemini safety policy.', {
      status: 400,
      isSafety: true,
    })
  }

  const text = candidate?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n')
  if (!text) {
    throw new ProviderError('Empty response from Gemini.', { status: 502 })
  }

  const chunks = candidate?.groundingMetadata?.groundingChunks || []
  const sources = chunks
    .map((c) => c.web)
    .filter((w) => w?.uri)
    .map((w) => ({ title: w.title || w.uri, url: w.uri }))

  return {
    reply: searchNotice ? `${text}\n\n_${searchNotice}_` : text,
    provider: `Google Gemini (${env.GEMINI_MODEL})`,
    isRealAI: true,
    sources,
    searchUsed: sources.length > 0,
  }
}

export class AIService {
  static async queryAssistant(uid, prompt, context = {}) {
    const p = (prompt || '').trim()
    const pLower = p.toLowerCase()
    const route = classifyPrompt(pLower)
    const useSearch = needsWebSearch(pLower)

    let tasks = []
    let habits = []
    let goals = []

    if (route === 'personal' || route === 'hybrid') {
      try {
        const [t, h, g] = await Promise.all([
          TaskService.getUserTasks(uid),
          HabitService.getUserHabits(uid),
          GoalService.getUserGoals(uid),
        ])
        tasks = Array.isArray(t) ? t : []
        habits = Array.isArray(h) ? h : []
        goals = Array.isArray(g) ? g : []
      } catch {
        // proceed with empty personal context if Firestore read fails
      }
    }

    const pendingTasks = tasks.filter((t) => t.status !== 'completed' && !t.completed)
    const completedTasks = tasks.filter((t) => t.status === 'completed' || t.completed)

    const style = context.responseStyle || 'balanced'
    const language = context.language || 'English'

    let systemPrompt =
      `You are LifeOS AI, a helpful general-purpose and personal productivity assistant. ` +
      `Respond in ${language} with a ${style} style. Use clean Markdown and tables when comparing products.`

    if (route === 'personal' || route === 'hybrid') {
      systemPrompt +=
        `\nAuthenticated User LifeOS Context:` +
        `\n- Pending Tasks (${pendingTasks.length}): ${pendingTasks.slice(0, 8).map((t) => `${t.title} [${t.priority || 'Medium'}]`).join(', ') || 'None'}` +
        `\n- Completed Tasks: ${completedTasks.length}` +
        `\n- Habits (${habits.length}): ${habits.slice(0, 6).map((h) => `${h.title} (streak: ${h.streak || 0}d)`).join(', ') || 'None'}` +
        `\n- Goals (${goals.length}): ${goals.slice(0, 5).map((g) => `${g.title} (${g.progress || 0}%)`).join(', ') || 'None'}`
    }

    try {
      const result = await callGemini(systemPrompt, p, useSearch)
      return {
        ...result,
        route,
        suggestions:
          route === 'general'
            ? ['Compare top options', 'Explain further', 'Create a learning plan']
            : ['Prioritize my pending tasks', 'Review my goal progress', 'Plan today’s schedule'],
      }
    } catch (err) {
      // Preserve honest Local Insights for personal/hybrid, or honest unavailable notice for general
      if (route === 'general') {
        return {
          reply:
            `[Google Gemini Unavailable]\n` +
            `Could not answer "${p}" right now: ${err.message}`,
          provider: 'AI Unavailable',
          isRealAI: false,
          route,
          sources: [],
          suggestions: ['What are my pending tasks?', 'How are my goals progressing?'],
        }
      }

      return {
        reply:
          `[Local Insights — Cloud AI Offline]\n` +
          `• Pending Tasks: ${pendingTasks.length} (${completedTasks.length} completed)\n` +
          `• Habits Tracked: ${habits.length}\n` +
          `• Goals: ${goals.slice(0, 3).map((g) => `${g.title} (${g.progress || 0}%)`).join(', ') || 'None'}`,
        provider: 'Local Telemetry Engine',
        isRealAI: false,
        route,
        sources: [],
        suggestions: ['What are my pending tasks?', 'How are my goals progressing?'],
      }
    }
  }
}
