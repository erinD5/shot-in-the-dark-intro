import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { galleryItems } from '../data/galleryData'

// AI responds with contextual answers based on gallery data
// To use a real LLM: replace getAIResponse with an API call (OpenAI, etc.)
async function getAIResponse(messages, currentSlide) {
  const lastMessage = messages[messages.length - 1]?.content?.toLowerCase() || ''
  const currentItem = galleryItems[currentSlide]

  // Simulate API delay
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 400))

  const responses = {
    default: `The current image is "${currentItem?.title}" by ${currentItem?.photographer}. ${currentItem?.description} Would you like to know more about any specific image, or shall I guide you through the gallery?`,
    help: "You can explore the gallery by dragging to rotate the view, scrolling to zoom, and clicking on any image to focus it. Use the arrow buttons or dots below to jump between slides. Ask me anything about the photographs!",
    next: `Moving to the next image. "${galleryItems[(currentSlide + 1) % galleryItems.length].title}" by ${galleryItems[(currentSlide + 1) % galleryItems.length].photographer} — ${galleryItems[(currentSlide + 1) % galleryItems.length].description}`,
    prev: `Going back. "${galleryItems[(currentSlide - 1 + galleryItems.length) % galleryItems.length].title}" — ${galleryItems[(currentSlide - 1 + galleryItems.length) % galleryItems.length].description}`,
    describe: `"${currentItem?.title}" depicts ${currentItem?.description.toLowerCase()} The photographer ${currentItem?.photographer} has created a compelling composition that draws the eye.`,
    'how many': `There are ${galleryItems.length} photographs in this gallery, each showcasing different styles from portrait to landscape to abstract.`,
    who: `This collection features work from photographers like ${[...new Set(galleryItems.map((i) => i.photographer))].slice(0, 4).join(', ')} and more.`,
  }

  if (lastMessage.includes('help') || lastMessage.includes('how') || lastMessage.includes('navigate')) return responses.help
  if (lastMessage.includes('next') || lastMessage.includes('forward')) return responses.next
  if (lastMessage.includes('prev') || lastMessage.includes('back')) return responses.prev
  if (lastMessage.includes('describe') || lastMessage.includes('tell me about') || lastMessage.includes('what is')) return responses.describe
  if (lastMessage.includes('how many') || lastMessage.includes('number of')) return responses['how many']
  if (lastMessage.includes('who') || lastMessage.includes('photographer')) return responses.who

  return responses.default
}

export function AIChat({ isOpen, onClose, currentSlide, onNavigate, onSpeak }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! Who are you? I'm your gallery assistant for Shot In The Dark. I'd love to get to know you — tell me your name, or just ask me anything about the photographs. Scroll to explore, and chat with me anytime!",
    },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef(null)
  const hasSpokenGreeting = useRef(false)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  // Speak the greeting when chat first opens (using ElevenLabs if configured)
  useEffect(() => {
    if (!isOpen || hasSpokenGreeting.current) return
    hasSpokenGreeting.current = true
    const apiKey = import.meta.env.VITE_ELEVENLABS_API_KEY
    const voiceId = import.meta.env.VITE_ELEVENLABS_VOICE_ID
    const greeting = "Hello! Who are you? I'm your gallery assistant for Shot In The Dark. I'd love to get to know you — tell me your name, or just ask me anything about the photographs."
    if (apiKey && voiceId) {
      fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': apiKey,
        },
        body: JSON.stringify({ text: greeting, model_id: 'eleven_monolingual_v1' }),
      })
        .then((res) => res.ok ? res.arrayBuffer() : null)
        .then((buf) => {
          if (buf) {
            const audio = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' })))
            audio.play().catch(() => {})
          }
        })
        .catch(() => {})
    }
  }, [isOpen])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return

    setInput('')
    setMessages((m) => [...m, { role: 'user', content: text }])
    setIsLoading(true)
    onSpeak?.()

    try {
      const response = await getAIResponse(
        [...messages, { role: 'user', content: text }],
        currentSlide
      )
      setMessages((m) => [...m, { role: 'assistant', content: response }])
      onSpeak?.()

      // Handle navigation commands
      const lower = text.toLowerCase()
      if (lower.includes('next') || lower.includes('forward')) {
        onNavigate?.((currentSlide + 1) % galleryItems.length)
      } else if (lower.includes('prev') || lower.includes('back') || lower.includes('previous')) {
        onNavigate?.((currentSlide - 1 + galleryItems.length) % galleryItems.length)
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: "Sorry, I couldn't process that. Please try again." },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-6 right-6 w-[380px] max-w-[calc(100vw-3rem)] rounded-2xl bg-black/80 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden z-30"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-medium text-white">Gallery Assistant</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-colors"
              aria-label="Close chat"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div
            ref={scrollRef}
            className="chat-scroll h-[280px] overflow-y-auto p-4 space-y-4"
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                    msg.role === 'user'
                      ? 'bg-white/15 text-white'
                      : 'bg-white/5 text-white/90 border border-white/5'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-2.5 bg-white/5 border border-white/5">
                  <div className="flex gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="p-3 border-t border-white/10"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about the gallery..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/20 transition-all"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="px-4 py-2.5 rounded-xl bg-white text-black font-medium text-sm hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Send
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
