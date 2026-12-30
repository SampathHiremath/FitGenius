import { useCallback, useEffect, useState } from 'react'
import { Bot, Loader2, MessageSquarePlus, Send, Trash2, User } from 'lucide-react'
import apiClient from '../../api/client'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function AIChatTab() {
  const { error: showError, success } = useNotification()
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingConv, setLoadingConv] = useState(false)

  const loadConversations = useCallback(async () => {
    try {
      const res = await apiClient.get('/ai/conversations/')
      setConversations(res.data.results || res.data)
    } catch {
      // Quietly handle initial empty state
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  const openConversation = async (id) => {
    setActiveId(id)
    setLoadingConv(true)
    try {
      const res = await apiClient.get(`/ai/conversations/${id}/`)
      setMessages(res.data.messages || [])
    } catch (err) {
      showError(extractApiError(err, 'Could not load conversation.'))
    } finally {
      setLoadingConv(false)
    }
  }

  const startNewChat = () => {
    setActiveId(null)
    setMessages([])
  }

  const handleDeleteConversation = async (id) => {
    try {
      await apiClient.delete(`/ai/conversations/${id}/`)
      success('Conversation deleted.')
      if (activeId === id) startNewChat()
      loadConversations()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete conversation.'))
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || sending) return
    setSending(true)
    setInput('')
    try {
      const res = await apiClient.post('/ai/chat/', {
        message: trimmed,
        conversation_id: activeId,
      })
      setActiveId(res.data.conversation.id)
      setMessages((prev) => [...prev, res.data.user_message, res.data.assistant_message])
      loadConversations()
    } catch (err) {
      setInput(trimmed)
      showError(extractApiError(err, 'AI Coach could not respond.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {/* History List */}
      <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 lg:col-span-1">
        <button
          type="button"
          onClick={startNewChat}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <MessageSquarePlus className="h-4 w-4" /> New Chat
        </button>
        <div className="max-h-[420px] space-y-1.5 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="py-4 text-center text-xs text-zinc-500">No saved chats yet.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                  activeId === c.id
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openConversation(c.id)}
                  className="min-w-0 flex-1 truncate text-left"
                >
                  {c.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(c.id)}
                  className="opacity-60 hover:text-rose-300 hover:opacity-100"
                  title="Delete chat"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Chat Panel */}
      <section className="flex h-[520px] flex-col rounded-2xl border border-zinc-800 bg-zinc-900/50 lg:col-span-3">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loadingConv ? (
            <div className="flex h-full items-center justify-center text-zinc-400">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-2xl bg-emerald-500/10 p-3 text-emerald-400">
                <Bot className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-white">Ask FitGenius AI Coach</h3>
              <p className="mt-1 max-w-sm text-xs text-zinc-400">
                Ask about workout splits, exercise form cues, recovery, beginner routines, or general nutrition. Powered live by Google Gemini.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-emerald-500 font-medium text-zinc-950'
                      : 'border border-zinc-800 bg-zinc-950/80 text-zinc-200'
                  }`}
                >
                  {m.content}
                </div>
                {m.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}
          {sending && (
            <div className="flex items-center gap-2.5 text-xs text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              Gemini is thinking...
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2.5 border-t border-zinc-800 p-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a fitness, form, recovery, or nutrition question..."
            disabled={sending}
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950/90 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </section>
    </div>
  )
}
