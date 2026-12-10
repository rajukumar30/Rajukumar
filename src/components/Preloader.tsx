'use client'

import { useLayoutEffect, useRef, useState } from 'react'

const HERO_START = 2050
const INTRO_END = 2950

/** A single brand dot becomes the red screen, then contracts into the header dot. */
export default function Preloader({ brand }: { brand: string }) {
  const [gone, setGone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const word = brand.replace(/\.$/, '')

  useLayoutEffect(() => {
    if (gone) return
    const layer = root.current
    const logo = mark.current
    const source = dot.current
    if (!layer || !logo || !source) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Native hash navigation and back/forward restoration remain intact.
    // Only a normal homepage visit/reload is forced to start at the top.
    if (motion.matches) {
      document.body.classList.add('go')
      setGone(true)
      return
    }

    let active = true
    const html = document.documentElement
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const startAtTop = () => location.pathname === '/' && !location.hash &&
      nav?.type !== 'back_forward'
    const resetTop = () => {
      if (startAtTop()) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
    // CSS blocks native scrolling, and non-passive capture listeners stop
    // scroll gestures even on mobile browsers with unusual overflow handling.
    const blockScroll = (event: Event) => {
      if (event.cancelable) event.preventDefault()
    }
    const blockScrollKeys = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp',
        'PageDown', 'Home', 'End', ' ', 'Spacebar', 'Tab'].includes(event.key)) {
        blockScroll(event)
      }
    }
    const scrollEvents = ['wheel', 'touchstart', 'touchmove'] as const
    html.classList.add('preloader-scroll-lock')
    for (const type of scrollEvents) {
      window.addEventListener(type, blockScroll, { capture: true, passive: false })
    }
    window.addEventListener('keydown', blockScrollKeys, true)
    resetTop()
    const target = document.querySelector<HTMLElement>('header .logo i')
    const measure = () => {
      if (!active) return
      const bounds = layer.getBoundingClientRect()
      const width = bounds.width
      const height = bounds.height
      // offset geometry stays stable even during the logo's scale animation.
      // The expansion begins after the mark has finished its 3.5% push-in.
      const scale = 1.035
      const cx = logo.offsetWidth / 2
      const cy = logo.offsetHeight / 2
      const x = logo.offsetLeft + cx + (source.offsetLeft + source.offsetWidth / 2 - cx) * scale
      const y = logo.offsetTop + cy + (source.offsetTop + source.offsetHeight / 2 - cy) * scale
      const end = target?.getBoundingClientRect()
      const tx = end ? end.left + end.width / 2 - bounds.left : 144
      const ty = end ? end.top + end.height / 2 - bounds.top : 36
      const cover = (a: number, b: number) =>
        Math.ceil(Math.hypot(Math.max(Math.abs(a), Math.abs(width - a)), Math.max(Math.abs(b), Math.abs(height - b)))) + 16
      const vars = {
        '--sig-x': x, '--sig-y': y,
        '--sig-start': source.offsetWidth * scale / 2,
        '--sig-cover': cover(x, y),
        '--sig-tx': tx, '--sig-ty': ty,
        '--sig-target-cover': cover(tx, ty),
        '--sig-target-radius': end ? Math.min(end.width, end.height) / 2 : 4,
      }
      for (const [key, value] of Object.entries(vars)) layer.style.setProperty(key, `${value}px`)
    }

    const finish = () => {
      if (!active) return
      resetTop()
      document.body.classList.add('go')
      setGone(true)
    }
    const onMotion = () => { if (motion.matches) finish() }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') finish() }

    measure()
    layer.classList.add('signature-ready')
    const observer = new ResizeObserver(measure)
    observer.observe(layer)
    observer.observe(logo)
    if (target?.parentElement) observer.observe(target.parentElement)
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    motion.addEventListener('change', onMotion)
    window.addEventListener('keydown', onKey)
    const go = window.setTimeout(() => document.body.classList.add('go'), HERO_START)
    const remove = window.setTimeout(finish, INTRO_END)

    return () => {
      active = false
      for (const type of scrollEvents) window.removeEventListener(type, blockScroll, true)
      window.removeEventListener('keydown', blockScrollKeys, true)
      html.classList.remove('preloader-scroll-lock')
      clearTimeout(go)
      clearTimeout(remove)
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
      motion.removeEventListener('change', onMotion)
      window.removeEventListener('keydown', onKey)
      layer.classList.remove('signature-ready')
    }
  }, [gone])

  if (gone) return null
  return (
    <div className="pre signature-pre" ref={root} aria-hidden="true" style={{ touchAction: 'none', overscrollBehavior: 'none' }}>
      <style>{`
        html.preloader-scroll-lock {
          overflow-y: hidden !important;
          overscroll-behavior: none;
          touch-action: none;
          scroll-behavior: auto !important;
          scrollbar-gutter: stable;
        }
        /* Before hydration, prevent scrolling as soon as the overlay is
           rendered. The six-second failsafe restores scroll if JS fails,
           matching the existing visual failsafe. No-JS and reduced-motion
           visitors are not locked. */
        @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          html:has(.signature-pre):not(.preloader-scroll-lock) {
            animation: preloader-initial-scroll-lock 6s step-end both;
          }
          @keyframes preloader-initial-scroll-lock {
            from { overflow-y: hidden; touch-action: none; overscroll-behavior: none; }
            to { overflow-y: visible; touch-action: auto; overscroll-behavior: auto; }
          }
        }
      `}</style>
      <div className="signature-black">
        <div className="signature-mark" ref={mark}>
          <span className="signature-by">{word.slice(0, 2)}</span>
          <span className="signature-name">{word.slice(2)}</span>
          <span className="signature-dot" ref={dot}><b /></span>
        </div>
      </div>
      <div className="signature-wipe" />
    </div>
  )
}
