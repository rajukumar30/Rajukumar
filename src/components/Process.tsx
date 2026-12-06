'use client'

import { useEffect, useRef } from 'react'
import type { SiteContent } from '@/types'

/**
 * Timeline of tilted cards. Cards animate in AND out in both scroll directions
 * (`.in` / `.above` classes), tilt and sway with scroll position, and the red
 * line fills as you scroll.
 */
export default function Process({ process }: { process: SiteContent['process'] }) {
  const timeline = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const tl = timeline.current!
    const fill = tl.querySelector<HTMLElement>('.fill')!
    const steps = Array.from(tl.querySelectorAll<HTMLElement>('.step'))

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const el = e.target as HTMLElement
          if (e.isIntersecting) {
            el.classList.add('in')
            el.classList.remove('above')
          } else {
            el.classList.remove('in')
            el.classList.toggle('above', e.boundingClientRect.top < 0)
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    )
    steps.forEach((s) => io.observe(s))

    let queued = false
    const update = () => {
      queued = false
      const H = window.innerHeight
      const r = tl.getBoundingClientRect()
      fill.style.height = `${Math.min(Math.max(H * 0.6 - r.top, 0), r.height)}px`
      steps.forEach((el, i) => {
        const b = el.getBoundingClientRect()
        const d = Math.max(-1, Math.min(1, (b.top + b.height / 2 - H / 2) / (H / 2)))
        el.style.setProperty('--m', (0.3 + 0.9 * Math.abs(d)).toFixed(3))
        el.style.setProperty('--dx', (d * (i % 2 ? -18 : 18)).toFixed(1))
      })
    }
    const schedule = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(update)
      }
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    update()
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <section className="proc" id="process">
      <div className="wrap">
        <span className="pill">
          <i />
          {process.pill.toUpperCase()}
        </span>
        <h2 className="rv">{process.title}</h2>
        <p className="sub rv">{process.subtitle}</p>
        <div className="tl" id="tl" ref={timeline}>
          <div className="fill" />
          {process.steps.map((s, i) => (
            <div className="step rv" key={s.title}>
              <i>{String(i + 1).padStart(2, '0')}</i>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
        <div className="hand rv">
          {process.closing}
          <svg width="48" height="18" viewBox="0 0 48 18" aria-hidden="true">
            <path className="rds" d="M4 3c10 13 28 13 38 2M37 1l6 4-8 4" fill="none" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </section>
  )
}
