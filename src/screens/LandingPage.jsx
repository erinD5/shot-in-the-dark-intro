import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { callSheriffLLM } from '../lib/sheriffLLM'

const GREETING =
  "Well now... you've wandered into something. This town's got a story to tell. A murder mystery. Tequila. Secrets. And you, stranger — you're part of it. What do they call you?"

const PHRASES = [
  { text: "Well now...", tier: 'muted' },
  { text: "you've wandered into something.", tier: 'muted' },
  { text: "This town's got a story to tell.", tier: 'muted' },
  { text: "A murder mystery.", tier: 'medium' },
  { text: "Tequila.", tier: 'medium' },
  { text: "Secrets.", tier: 'hero' },
  { text: "And you, stranger —", tier: 'muted' },
  { text: "you're part of it.", tier: 'medium' },
  { text: "What do they call you?", tier: 'hero' },
]

export function LandingPage() {
  const hasSpokenRef = useRef(false)
  const audioRef = useRef(null)
  const [hasStarted, setHasStarted] = useState(false)
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [hostName, setHostName] = useState('')
  const [showTypePrompt, setShowTypePrompt] = useState(false)
  const [typeInput, setTypeInput] = useState('')
  const [conversation, setConversation] = useState([]) // {role: 'user'|'assistant', content}
  const [isResponding, setIsResponding] = useState(false)
  const [currentReply, setCurrentReply] = useState('')

  const speakText = (text) => {
    const apiKey = import.meta.env.VITE_ELEVENLABS_API_KEY
    const voiceId = import.meta.env.VITE_ELEVENLABS_VOICE_ID
    if (!apiKey || !voiceId || !text) return

    fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        Accept: 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.8,
          similarity_boost: 0.85,
          style: 0.4,
          use_speaker_boost: true,
          speed: 0.82,
        },
      }),
    })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (!buf) return
        const url = URL.createObjectURL(
          new Blob([buf], { type: 'audio/mpeg' }),
        )
        const audio = new Audio(url)
        audioRef.current = audio

        audio.addEventListener('loadedmetadata', () => {
          const phraseCount = PHRASES.length
          const sync = () => {
            const t = audio.currentTime
            const duration = audio.duration
            if (!duration || isNaN(duration)) return
            const seg = duration / phraseCount
            const idx = Math.floor(t / seg)
            setPhraseIndex(Math.max(1, Math.min(idx + 1, phraseCount)))
          }
          sync()
          const id = setInterval(sync, 60)
          audio.addEventListener('ended', () => {
            clearInterval(id)
            setPhraseIndex(phraseCount)
          })
        })

        audio.play().catch(() => {})
      })
      .catch(() => {})
  }

  const speakGreetingOnce = () => {
    if (hasSpokenRef.current) return
    hasSpokenRef.current = true
    speakText(GREETING)
  }

  const handleStart = () => {
    if (hasStarted) {
      handleListen()
      return
    }
    setHasStarted(true)
    speakGreetingOnce()

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition()
      recognition.lang = 'en-US'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onstart = () => setIsListening(true)
      recognition.onerror = () => setIsListening(false)
      recognition.onend = () => setIsListening(false)
      recognition.onresult = (event) => {
        const text = event.results[0][0].transcript.trim()
        if (!hostName && text) {
          setHostName(text)
          setConversation([
            {
              role: 'assistant',
              content: GREETING,
            },
            {
              role: 'user',
              content: text,
            },
          ])
          // First personalised response from the Sheriff
          handleUserTurn(text, text)
        } else if (text) {
          handleUserTurn(text)
        }
      }
      recognition.start()
    }
  }

  const handleListen = () => {
    if (!hasStarted) return
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onstart = () => setIsListening(true)
    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript.trim()
      if (!hostName && text) {
        setHostName(text)
        setConversation([
          {
            role: 'assistant',
            content: GREETING,
          },
          {
            role: 'user',
            content: text,
          },
        ])
        handleUserTurn(text, text)
      } else if (text) {
        handleUserTurn(text)
      }
    }
    recognition.start()
  }

  const getPhraseStyle = (phrase) => {
    if (phrase.tier === 'muted') {
      return 'text-sm md:text-base text-[#6b6358] font-medium tracking-[0.25em]'
    }
    if (phrase.tier === 'medium') {
      return 'text-2xl md:text-3xl text-[#d0c6b5] font-semibold tracking-[0.3em]'
    }
    // hero
    return 'text-4xl md:text-5xl lg:text-6xl text-[#f5eee0] font-extrabold tracking-[0.35em]'
  }

  const handleUserTurn = async (utterance, explicitName) => {
    if (isResponding) return
    const userName = explicitName || hostName
    const userText = utterance.trim()
    if (!userText) return

    setIsResponding(true)
    setCurrentReply('')

    const history =
      conversation.length > 0
        ? conversation
        : [
            { role: 'assistant', content: GREETING },
          ]

    const nextMessages = [
      ...history,
      {
        role: 'user',
        content: userName
          ? `${userName}: ${userText}`
          : userText,
      },
    ]

    setConversation(nextMessages)

    try {
      const sheriffReply = await callSheriffLLM(nextMessages)
      setConversation([
        ...nextMessages,
        { role: 'assistant', content: sheriffReply },
      ])
      setCurrentReply(sheriffReply)
      speakText(sheriffReply)
    } catch (e) {
      setCurrentReply(
        "Well now... seems the line went dark for a second there.",
      )
    } finally {
      setIsResponding(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-[#020202] text-[#e8dcc8] flex flex-col relative overflow-hidden cursor-pointer"
      onClick={handleStart}
    >
      {/* Smokey/blur overlay – matches design reference */}
      <div className="absolute inset-0 pointer-events-none z-[5]">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(0,0,0,0.4) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
        />
        <div
          className="absolute inset-0 mix-blend-overlay opacity-30"
          style={{
            background: 'radial-gradient(ellipse 100% 80% at 50% 40%, rgba(212,168,75,0.08) 0%, transparent 60%)',
            filter: 'blur(80px)',
          }}
        />
      </div>

      {/* Ambient atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(212,168,75,0.06)_0%,transparent_50%)]" />
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")' }} />
      </div>

      {/* Main content – centred */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6 md:px-12">
        <div className="max-w-4xl w-full text-center">
          {!hasStarted ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="space-y-4 text-center"
            >
              <p className="text-2xl md:text-3xl font-serif italic text-[#e8dcc8]/90" style={{ fontFamily: 'Georgia, serif' }}>
                Shot in the Dark
              </p>
              <p className="text-sm md:text-base text-[#e8dcc8]/40 tracking-[0.3em] uppercase">
                Tap to begin
              </p>
            </motion.div>
          ) : (
            <>
              {/* Typography – PANTHERIVISION-style: progressive left-to-right blur-in + directional streak */}
              <div className="relative min-h-[12rem] flex items-center justify-center">
                {phraseIndex > 0 && (() => {
                  const idx = Math.min(phraseIndex - 1, PHRASES.length - 1)
                  const phrase = PHRASES[idx]
                  const baseClasses = getPhraseStyle(phrase)
                  const isLast = idx === PHRASES.length - 1
                  const words = phrase.text.split(/\s+/)
                  const STAGGER = 0.07
                  const BLUR_DURATION = 0.55

                  const textStyle = {
                    fontFamily: 'Outfit, system-ui, sans-serif',
                    textTransform: 'uppercase',
                    textShadow: '0 0 18px rgba(0,0,0,0.85)',
                  }

                  if (isLast) {
                    // Final question: readable, with a soft kinetic blur shimmer
                    return (
                      <motion.div
                        key="final-line"
                        initial={{
                          filter: 'blur(4px)',
                          opacity: 0,
                          scaleX: 1.02,
                        }}
                        animate={{
                          filter: ['blur(0px)', 'blur(6px)', 'blur(0px)'],
                          opacity: 1,
                          scaleX: [1, 1.03, 1],
                        }}
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={baseClasses}
                        style={textStyle}
                      >
                        {phrase.text}
                      </motion.div>
                    )
                  }

                  return (
                    <div className="relative inline-block overflow-hidden">
                      {/* Ghost layer – horizontal motion blur streak (fades right) */}
                      <motion.div
                        initial={{
                          filter: 'blur(28px)',
                          opacity: 0.55,
                          x: 0,
                          scaleX: 1.12,
                        }}
                        animate={{
                          filter: 'blur(35px)',
                          opacity: 0,
                          x: 24,
                          scaleX: 1.05,
                        }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className={`absolute inset-0 whitespace-nowrap ${baseClasses}`}
                        style={{ ...textStyle, pointerEvents: 'none' }}
                      >
                        {phrase.text}
                      </motion.div>

                      {/* Main text – progressive left-to-right sharpening */}
                      <div className="relative flex flex-wrap justify-center gap-x-[0.35em] gap-y-0">
                        {words.map((word, wi) => (
                          <motion.span
                            key={`${idx}-${wi}`}
                            initial={{
                              filter: 'blur(28px)',
                              opacity: 0.25,
                              scaleX: 1.2,
                              x: -4,
                            }}
                            animate={{
                              filter: 'blur(0px)',
                              opacity: 1,
                              scaleX: 1,
                              x: 0,
                            }}
                            transition={{
                              duration: BLUR_DURATION,
                              delay: wi * STAGGER,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className={`inline-block ${baseClasses}`}
                            style={textStyle}
                          >
                            {word}
                          </motion.span>
                        ))}
                      </div>
                    </div>
                  )
                })()}
              </div>

              {/* Simple live subtitle for sheriff replies after the greeting */}
              {currentReply && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-10 text-xs md:text-sm max-w-md mx-auto text-[#e8dcc8]/70 tracking-[0.18em] uppercase"
                  style={{ fontFamily: 'Outfit, system-ui, sans-serif' }}
                >
                  {currentReply}
                </motion.p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Prefer to type – minimal */}
      <div className="fixed left-4 bottom-4 z-20">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowTypePrompt((s) => !s)
          }}
          className="text-[10px] tracking-[0.2em] uppercase text-[#e8dcc8]/25 hover:text-[#e8dcc8]/50 transition-colors border-b border-[#e8dcc8]/20"
        >
          Prefer to type?
        </button>
      </div>

      {showTypePrompt && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-30 bg-black/60 flex items-center justify-center p-6"
          onClick={(e) => {
            e.stopPropagation()
            setShowTypePrompt(false)
          }}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1a1510] border border-[#d4a84b]/30 rounded-lg p-6 max-w-sm w-full"
          >
            <label className="block text-xs tracking-widest uppercase text-[#e8dcc8]/60 mb-3">
              Your name
            </label>
            <input
              type="text"
              value={typeInput}
              onChange={(e) => setTypeInput(e.target.value)}
              placeholder="Type here..."
              className="w-full bg-[#0a0805] border border-[#d4a84b]/20 rounded px-4 py-3 text-[#e8dcc8] text-sm focus:outline-none focus:border-[#d4a84b]/50"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && typeInput.trim()) {
                  setHostName(typeInput.trim())
                  setTypeInput('')
                  setShowTypePrompt(false)
                }
              }}
            />
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => {
                  if (typeInput.trim()) {
                    setHostName(typeInput.trim())
                    setTypeInput('')
                  }
                  setShowTypePrompt(false)
                }}
                className="text-xs text-[#d4a84b] hover:text-[#e7ba5c]"
              >
                Submit
              </button>
              <button
                onClick={() => setShowTypePrompt(false)}
                className="text-xs text-[#e8dcc8]/50 hover:text-[#e8dcc8]/80"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
