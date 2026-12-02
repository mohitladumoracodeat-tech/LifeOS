import { useEffect, useRef } from 'react'
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  CheckSquare,
  Heading1,
  Heading2,
  Highlighter,
  Link2,
  Image as ImageIcon,
  Table,
} from 'lucide-react'

/**
 * Basic XSS-safe HTML sanitizer: removes <script>, <iframe>, <object>,
 * inline on* event handlers, and javascript: URLs.
 */
export function sanitizeHtml(html) {
  if (!html) return ''
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const dangerous = doc.querySelectorAll('script, iframe, object, embed, style')
    dangerous.forEach((el) => el.remove())

    const all = doc.body.querySelectorAll('*')
    all.forEach((el) => {
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase()
        const val = attr.value.trim().toLowerCase()
        if (name.startsWith('on') || val.startsWith('javascript:')) {
          el.removeAttribute(attr.name)
        }
      }
    })
    return doc.body.innerHTML
  } catch {
    return ''
  }
}

export function stripHtmlToText(html) {
  if (!html) return ''
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    return (doc.body.textContent || '').trim()
  } catch {
    return html.replace(/<[^>]*>/g, ' ').trim()
  }
}

export default function RichTextEditor({ noteId, value, onChange, readOnly = false }) {
  const editorRef = useRef(null)

  useEffect(() => {
    if (!editorRef.current) return
    const safe = sanitizeHtml(value || '')
    if (editorRef.current.innerHTML !== safe) {
      editorRef.current.innerHTML = safe
    }
  }, [noteId]) // Re-hydrate only when switching notes to preserve cursor position

  const exec = (command, arg = null) => {
    if (readOnly) return
    editorRef.current?.focus()
    document.execCommand(command, false, arg)
    onChange?.(sanitizeHtml(editorRef.current?.innerHTML || ''))
  }

  const insertHtml = (htmlSnippet) => {
    if (readOnly) return
    editorRef.current?.focus()
    document.execCommand('insertHTML', false, htmlSnippet)
    onChange?.(sanitizeHtml(editorRef.current?.innerHTML || ''))
  }

  const handleLink = () => {
    const url = window.prompt('Enter URL (https://...):')
    if (!url) return
    const trimmed = url.trim()
    if (!/^https?:\/\//i.test(trimmed)) return
    exec('createLink', trimmed)
  }

  const handleImage = () => {
    const url = window.prompt('Enter Image URL (https://...):')
    if (!url) return
    const trimmed = url.trim()
    if (!/^https?:\/\//i.test(trimmed)) return
    insertHtml(`<img src="${trimmed.replace(/"/g, '&quot;')}" alt="Note attachment" style="max-width:100%;border-radius:12px;margin:8px 0;" />`)
  }

  const handleTable = () => {
    insertHtml(
      '<table style="width:100%;border-collapse:collapse;margin:8px 0;"><thead><tr><th style="border:1px solid currentColor;padding:6px;text-align:left;">Column 1</th><th style="border:1px solid currentColor;padding:6px;text-align:left;">Column 2</th></tr></thead><tbody><tr><td style="border:1px solid currentColor;padding:6px;">Item</td><td style="border:1px solid currentColor;padding:6px;">Details</td></tr></tbody></table><p><br/></p>'
    )
  }

  const handleChecklist = () => {
    insertHtml(
      '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;"><input type="checkbox" /> <span>Checklist item</span></div>'
    )
  }

  const toolbarButtons = [
    { icon: Heading1, label: 'Heading 1', action: () => exec('formatBlock', 'H1') },
    { icon: Heading2, label: 'Heading 2', action: () => exec('formatBlock', 'H2') },
    { icon: Bold, label: 'Bold (Ctrl+B)', action: () => exec('bold') },
    { icon: Italic, label: 'Italic (Ctrl+I)', action: () => exec('italic') },
    { icon: Underline, label: 'Underline (Ctrl+U)', action: () => exec('underline') },
    { icon: Highlighter, label: 'Highlight', action: () => exec('hiliteColor', '#C18B4940') },
    { icon: List, label: 'Bullet List', action: () => exec('insertUnorderedList') },
    { icon: ListOrdered, label: 'Numbered List', action: () => exec('insertOrderedList') },
    { icon: CheckSquare, label: 'Checklist', action: handleChecklist },
    { icon: Link2, label: 'Insert Link', action: handleLink },
    { icon: ImageIcon, label: 'Insert Image URL', action: handleImage },
    { icon: Table, label: 'Insert Table', action: handleTable },
  ]

  return (
    <div className="flex flex-col border border-border rounded-2xl bg-card overflow-hidden">
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-1.5 p-2.5 border-b border-border bg-muted/40">
          {toolbarButtons.map((btn) => {
            const Icon = btn.icon
            return (
              <button
                key={btn.label}
                type="button"
                onClick={btn.action}
                title={btn.label}
                aria-label={btn.label}
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <Icon className="w-4 h-4" />
              </button>
            )
          })}
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        onInput={(e) => onChange?.(sanitizeHtml(e.currentTarget.innerHTML))}
        className="min-h-[280px] max-h-[520px] overflow-y-auto p-5 text-sm text-foreground leading-relaxed space-y-2 outline-none prose prose-sm max-w-none"
        aria-label="Note rich text editor"
      />
    </div>
  )
}
