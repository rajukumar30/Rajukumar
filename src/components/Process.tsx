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
    const curve = tl.querySelector<SVGPathElement>('.curve-track')!
    const ink = tl.querySelector<SVGPathElement>('.curve-progress')!
    const desktop = window.matchMedia('(min-width: 1024px)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let dirty = true
    let previousTime = 0
    let current = NaN
    let height = 0
    let curveLength = 0
    let samples: { y: number; length: number }[] = []
    let positions: { el: HTMLElement; top: number; height: number; pinCenter: number; x: number }[] = []
    fill.style.transition = 'none'

    // Geometry and SVG length measurements are cached on resize, rather than
    // forcing a layout and measuring the curve on every scroll frame.
    const measure = () => {
      height = tl.clientHeight
      const width = tl.clientWidth
      positions = steps.map(el => {
        const pin = getComputedStyle(el, '::after')
        return {
          el, top: el.offsetTop, height: el.offsetHeight,
          pinCenter: (parseFloat(pin.top) || 0) + (parseFloat(pin.height) || 0) / 2,
          x: el.offsetLeft + el.offsetWidth / 2,
        }
      })
      if (desktop.matches && positions.length) {
        const points = [{ x: width / 2, y: 0 }, ...positions.map(p => ({ x: p.x, y: p.top + p.pinCenter }))]
        const path = points.slice(1).reduce((d, p, i) => {
          const prev = points[i]
          const gap = p.y - prev.y
          return d + ' C ' + prev.x + ' ' + (prev.y + gap * .58) + ', ' + p.x + ' ' + (p.y - gap * .58) + ', ' + p.x + ' ' + p.y
        }, 'M ' + points[0].x + ' 0')
        curve.setAttribute('d', path)
        ink.setAttribute('d', path)
        curveLength = ink.getTotalLength()
        ink.style.strokeDasharray = String(curveLength)
        const count = Math.max(1, Math.ceil(curveLength / 5))
        samples = Array.from({ length: count + 1 }, (_, i) => {
          const length = curveLength * i / count
          return { length, y: ink.getPointAtLength(length).y }
        })
        positions.forEach(p => {
          // The white pin is the pivot for reveal, tilt and hover.
          p.el.style.setProperty('--pin-y', p.pinCenter + 'px')
        })
      }
      dirty = false
    }

    const lengthAtHeight = (y: number) => {
      if (!samples.length || y <= 0) return 0
      if (y >= samples[samples.length - 1].y) return curveLength
      let lo = 0, hi = samples.length - 1
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (samples[mid].y <= y) lo = mid
        else hi = mid
      }
      const a = samples[lo], b = samples[hi]
      const ratio = (y - a.y) / Math.max(.0001, b.y - a.y)
      return a.length + (b.length - a.length) * Math.max(0, Math.min(1, ratio))
    }

    const update = (now: number) => {
      frame = 0
      if (dirty) measure()
      const H = window.innerHeight
      const top = tl.getBoundingClientRect().top
      const wide = desktop.matches
      const reduced = reducedMotion.matches
      const limit = wide && positions.length ? positions[positions.length - 1].top + positions[positions.length - 1].pinCenter : height
      const target = reduced ? limit : Math.min(Math.max(H * (wide ? .76 : .6) - top, 0), limit)
      const dt = previousTime ? Math.min(50, Math.max(1, now - previousTime)) : 16
      previousTime = now
      // Frame-rate independent easing; no wheel interception or scroll hijacking.
      if (!wide || reduced || !Number.isFinite(current)) current = target
      else current += (target - current) * (1 - Math.exp(-dt / 65))
      if (Math.abs(target - current) < .5) current = target

      if (wide) {
        ink.style.strokeDashoffset = String(Math.max(0, curveLength - lengthAtHeight(current)))
      } else {
        fill.style.height = current + 'px'
      }
      positions.forEach(({ el, top: cardTop, height: cardHeight, pinCenter }, i) => {
        const reached = reduced || current >= cardTop + pinCenter
        const viewportTop = top + cardTop
        const above = viewportTop + cardHeight <= 0
        if (wide) {
          el.style.removeProperty('visibility')
          el.style.removeProperty('transform')
          el.style.removeProperty('transform-origin')
          // One continuous progress value drives the line and every card.
          // Reveal starts before the line arrives, and finishes exactly at the pin.
          const pinY = cardTop + pinCenter
          const distance = Math.min(150, Math.max(80, cardHeight * .62))
          const t = reduced ? 1 : Math.max(0, Math.min(1, (current - pinY + distance) / distance))
          const reveal = t * t * (3 - 2 * t)
          const side = i % 2 === 0 ? -1 : 1
          el.style.setProperty('--card-alpha', reveal.toFixed(4))
          el.style.setProperty('--card-scale', (0.9 + .1 * reveal).toFixed(4))
          el.style.setProperty('--card-tilt', (side * (1.25 + 7 * (1 - reveal))).toFixed(3) + 'deg')
          el.classList.remove('above')
          el.classList.toggle('in', reveal >= .95)
        } else {
          const d = Math.max(-1, Math.min(1, (viewportTop + cardHeight / 2 - H / 2) / (H / 2)))
          el.style.setProperty('--m', (0.3 + 0.9 * Math.abs(d)).toFixed(3))
          el.style.setProperty('--dx', (d * (i % 2 ? -18 : 18)).toFixed(1))
          el.style.transformOrigin = '50% 0'
          el.style.transform = !reduced && !reached ? 'scale(.92)' : ''
          el.style.visibility = reached ? 'visible' : 'hidden'
          el.classList.toggle('above', above && !reduced)
          el.classList.toggle('in', reduced || (reached && viewportTop < H && !above))
        }
      })
      if (wide && !reduced && current !== target) frame = requestAnimationFrame(update)
      else previousTime = 0
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const remeasure = () => { dirty = true; schedule() }
    const observer = new ResizeObserver(remeasure)
    observer.observe(tl)
    steps.forEach(el => observer.observe(el))
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', remeasure)
    desktop.addEventListener('change', remeasure)
    reducedMotion.addEventListener('change', schedule)
    update(performance.now())

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', remeasure)
      desktop.removeEventListener('change', remeasure)
      reducedMotion.removeEventListener('change', schedule)
      fill.style.removeProperty('transition')
      fill.style.removeProperty('height')
      steps.forEach(el => {
        for (const property of ['visibility', 'transform', 'transform-origin', '--pin-y', '--card-alpha', '--card-scale', '--card-tilt']) el.style.removeProperty(property)
      })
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
          <svg className="process-curve" aria-hidden="true">
            <path className="curve-track" />
            <path className="curve-progress" />
          </svg>
        </div>
        <div className="hand rv">
          {process.closing}
          <svg width="56" height="26" viewBox="0 0 56 26" aria-hidden="true">
            <path className="rds" d="M4 5C16 21 34 20 48 6M37 6L48 6L48 17" fill="none" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </section>
  )
}
