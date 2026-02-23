import { useRef, useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function ParallaxSection({ imageUrl, title, photographer, sectionRef, children }) {
  const fastRef = useRef(null)
  const mediumRef = useRef(null)
  const slowRef = useRef(null)
  const rootRef = useRef(null)

  useEffect(() => {
    const el = sectionRef?.current ?? rootRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      gsap.to(fastRef.current, {
        yPercent: -50,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1,
        },
      })
      gsap.to(mediumRef.current, {
        yPercent: -30,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.5,
        },
      })
      gsap.to(slowRef.current, {
        yPercent: -15,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 2,
        },
      })
    }, el)

    return () => ctx.revert()
  }, [sectionRef, imageUrl])

  const setRefs = (el) => {
    rootRef.current = el
    if (sectionRef) sectionRef.current = el
  }

  const layerClass = 'absolute inset-0 bg-cover bg-center bg-no-repeat'
  return (
    <div ref={setRefs} className="relative h-screen w-full overflow-hidden">
      {/* Parallax layers - first fastest, second medium, third slowest */}
      <div ref={fastRef} className={`${layerClass} opacity-90`} style={{ backgroundImage: `url(${imageUrl})` }} />
      <div ref={mediumRef} className={`${layerClass} opacity-80`} style={{ backgroundImage: `url(${imageUrl})` }} />
      <div ref={slowRef} className={`${layerClass}`} style={{ backgroundImage: `url(${imageUrl})` }} />

      {/* Content overlay */}
      <div className="absolute inset-0 flex flex-col justify-end p-8 md:p-12 bg-gradient-to-t from-black/70 via-transparent to-transparent">
        <h2 className="text-3xl md:text-4xl font-semibold text-white mb-1">{title}</h2>
        <p className="text-white/70">{photographer}</p>
      </div>

      {children}
    </div>
  )
}
