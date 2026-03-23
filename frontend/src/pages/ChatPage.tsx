import { useState, useRef, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Send, Bot, User, Sparkles, RefreshCw } from 'lucide-react'
import { sendChatMessage, getChatSuggestions } from '../services/api'
import type { ChatMessage } from '../types'

interface Props {
  embedded?: boolean
}

function formatMessage(text: string) {
  // Convert markdown-like syntax to HTML
  const lines = text.split('\n')
  const result: React.ReactNode[] = []
  let key = 0

  for (const line of lines) {
    if (line.startsWith('**') && line.endsWith('**')) {
      result.push(<div key={key++} className="font-bold text-gray-900 mt-2 mb-1">{line.slice(2, -2)}</div>)
    } else if (line.startsWith('- ') || line.startsWith('• ')) {
      const content = line.slice(2)
      result.push(
        <div key={key++} className="flex gap-2 py-0.5">
          <span className="text-fannie-blue mt-1 shrink-0">•</span>
          <span dangerouslySetInnerHTML={{ __html: content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
        </div>
      )
    } else if (line.startsWith('🔴') || line.startsWith('⚠️')) {
      result.push(
        <div key={key++} className="py-1 font-medium"
          dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
      )
    } else if (line.trim() === '') {
      result.push(<div key={key++} className="h-1" />)
    } else {
      result.push(
        <div key={key++} className="py-0.5"
          dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
      )
    }
  }
  return result
}

export default function ChatPage({ embedded = false }: Props) {
  const [searchParams] = useSearchParams()
  const initialProperty = searchParams.get('property') ?? undefined
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [currentProperty, setCurrentProperty] = useState<string | undefined>(initialProperty)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    getChatSuggestions().then(d => setSuggestions(d.suggestions)).catch(console.error)
    // Welcome message
    setMessages([{
      role: 'assistant',
      content: initialProperty
        ? `Hello! I'm your Fannie Mae Valuation Intelligence Assistant. I'm ready to help you analyze **${initialProperty}**.\n\nYou can ask me about property values, anomaly details, AVM ranges, comparable sales, market conditions, or risk factors.`
        : "Hello! I'm your Fannie Mae Valuation Intelligence Assistant.\n\nI can help you analyze properties, review anomalies, interpret AVM models, examine comparable sales, and assess market conditions. What would you like to know?",
      timestamp: new Date().toISOString(),
    }])
  }, [initialProperty])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return
    const userMessage: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)
    setSuggestions([])

    try {
      const response = await sendChatMessage(text, messages, currentProperty, sessionId)
      if (response.property_id) setCurrentProperty(response.property_id)
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.message,
        timestamp: new Date().toISOString(),
      }
      setMessages(prev => [...prev, assistantMessage])
      setSuggestions(response.follow_up_suggestions)
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I encountered an error connecting to the backend. Please ensure the API server is running.',
        timestamp: new Date().toISOString(),
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const height = embedded ? 'h-full' : 'h-screen'

  return (
    <div className={`flex flex-col ${height} ${!embedded ? 'max-w-4xl mx-auto' : ''}`}>
      {!embedded && (
        <div className="px-6 py-4 border-b border-gray-200 bg-white">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Bot className="text-fannie-blue" />
            AI Valuation Assistant
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Drill down into properties, comparables, AVM models, and market conditions
          </p>
        </div>
      )}

      {/* Context indicator */}
      {currentProperty && (
        <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 flex items-center justify-between text-xs">
          <span className="text-fannie-blue font-medium flex items-center gap-1.5">
            <Sparkles size={12} />
            Context: {currentProperty}
          </span>
          <button onClick={() => setCurrentProperty(undefined)} className="text-gray-400 hover:text-gray-600">
            Clear
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              msg.role === 'user' ? 'bg-fannie-blue' : 'bg-fannie-teal'
            }`}>
              {msg.role === 'user'
                ? <User size={16} className="text-white" />
                : <Bot size={16} className="text-white" />
              }
            </div>
            <div className={`flex-1 max-w-[85%] ${msg.role === 'user' ? 'text-right' : ''}`}>
              <div className={`inline-block rounded-2xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-fannie-blue text-white rounded-tr-sm'
                  : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
              }`}>
                {msg.role === 'assistant'
                  ? <div className="space-y-0.5">{formatMessage(msg.content)}</div>
                  : msg.content
                }
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-fannie-teal flex items-center justify-center shrink-0">
              <Bot size={16} className="text-white" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
          <div className="text-xs text-gray-400 mb-2">Suggested follow-ups:</div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                className="text-xs bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-full hover:border-fannie-lightblue hover:text-fannie-lightblue transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Starter prompts (before first user message) */}
      {messages.length === 1 && suggestions.length === 0 && (
        <div className="px-4 py-3 border-t border-gray-100">
          <div className="text-xs text-gray-400 mb-2">Quick starts:</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              "Show me all properties under review",
              "Which properties have critical anomalies?",
              "Tell me about PROP-001",
              "What's the AVM range for PROP-003?",
            ].map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                className="text-xs text-left bg-white border border-gray-200 text-gray-600 px-3 py-2 rounded-lg hover:border-fannie-lightblue hover:text-fannie-lightblue transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about a property, anomaly, AVM range, comparables..."
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-fannie-lightblue max-h-32"
            style={{ minHeight: '44px' }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            className="p-2.5 bg-fannie-blue text-white rounded-xl hover:bg-fannie-lightblue disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
        <div className="text-xs text-gray-400 mt-1.5 text-center">
          Press Enter to send · Shift+Enter for newline
        </div>
      </div>
    </div>
  )
}
