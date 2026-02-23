import { useRef, useEffect, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const COLS = 12
const ROWS = 8

export function GeometricReveal({ sectionRef, isRevealed, onRevealComplete, onHide }) {
  const gridRef = useRef(null)
  const tilesRef = useRef([])

  const reveal = useCallback(() => {
    if (!tilesRef.current.length) return

    const tiles = [...tilesRef.current].sort(() => Math.random() - 0.5)
    gsap.to(tiles, {
      scale: 0,
      opacity: 0,
      duration: 0.6,
      stagger: { each: 0.02, from: 'random' },
      ease: 'power2.inOut',
      onComplete: onRevealComplete,
    })
  }, [onRevealComplete])

  const hide = useCallback(() => {
    if (!tilesRef.current.length) return

    const tiles = [...tilesRef.current].sort(() => Math.random() - 0.5)
    gsap.to(tiles, {
      scale: 1,
      opacity: 1,
      duration: 0.5,
      stagger: { each: 0.015, from: 'random' },
      ease: 'power2.inOut',
      onComplete: onHide,
    })
  }, [onHide])

  useEffect(() => {
    if (isRevealed) {
      reveal()
    } else {
      hide()
    }
  }, [isRevealed, reveal, hide])

  useEffect(() => {
    const el = sectionRef?.current
    if (!el || !gridRef.current) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 30%',
        end: 'bottom 70%',
        onEnterBack: () => hide(),
        onLeave: () => hide(),
      })
    }, el)

    return () => ctx.revert()
  }, [sectionRef, hide])

  return (
    <div
      ref={gridRef}
      className="absolute inset-0 flex flex-wrap pointer-events-none z-10"
      aria-hidden
    >
      {Array.from({ length: COLS * ROWS }).map((_, i) => (
        <div
          key={i}
          ref={(el) => { tilesRef.current[i] = el }}
          className="bg-[#0a0a0a]"
          style={{
            width: `${100 / COLS}%`,
            height: `${100 / ROWS}%`,
            transformOrigin: 'center center',
          }}
        />
      ))}
    </div>
  )
}
