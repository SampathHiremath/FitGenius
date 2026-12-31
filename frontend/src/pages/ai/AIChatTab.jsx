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
      // Quietly ignore initial empty state
    }
  }, [])

  useEffect(() => { loadConversations() }, [loadConversations])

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

  const startNewChat = () => { setActiveId(null); setMessages([]) }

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
      const res = await apiClient.post('/ai/chat/', { message: trimmed, conversation_id: activeId })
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
      <aside className="rounded-xl border border-slate-200 bg-white p-3.5 lg:col-span-1">
        <button type="button" onClick={startNewChat} className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
          <MessageSquarePlus className="h-4 w-4" /> New Chat
        </button>
        <div className="max-h-[420px] space-y-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">No saved chats yet.</p>
          ) : (
            conversations.map((c) => (
              <div key={c.id} className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs ${activeId === c.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}>
                <button type="button" onClick={() => openConversation(c.id)} className="min-w-0 flex-1 truncate text-left">{c.title}</button>
                <button type="button" onClick={() => handleDeleteConversation(c.id)} className="text-slate-400 hover:text-red-600" title="Delete chat"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))
          )}
        </div>
      </aside>

      <section className="flex h-[520px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-3">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loadingConv ? (
            <div className="flex h-full items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-blue-600" /></div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-xl bg-slate-100 p-3 text-slate-600"><Bot className="h-6 w-6" /></div>
              <h3 className="text-sm font-semibold text-slate-900">Ask FitGenius AI Coach</h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">Ask about workouts, exercise form, recovery, beginner plans, or general nutrition.</p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><Bot className="h-4 w-4" /></div>}
                <div className={`max-w-[82%] whitespace-pre-wrap rounded-xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-slate-50 text-slate-800'}`}>{m.content}</div>
                {m.role === 'user' && <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700"><User className="h-4 w-4" /></div>}
              </div>
            ))
          )}
          {sending && <div className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin text-blue-600" /> Thinking...</div>}
        </div>
        <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-3.5">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a fitness or nutrition question..." disabled={sending} className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500" />
          <button type="submit" disabled={sending || !input.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"><Send className="h-4 w-4" /> Send</button>
        </form>
      </section>
    </div>
  )
}
