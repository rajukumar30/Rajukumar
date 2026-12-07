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
    let curveData = ''
    let curveLength = 0

    // The line and the cards share one progress value. Read untransformed
    // layout positions so a card's reveal/rotation never changes its trigger.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    fill.style.transition = 'none'

    const update = () => {
      frame = 0
      const H = window.innerHeight
      const r = tl.getBoundingClientRect()
      const wide = desktop.matches
      const progress = Math.min(Math.max(H * (wide ? 0.76 : 0.6) - r.top, 0), tl.clientHeight)
      const reduced = reducedMotion.matches
      const positions = steps.map((el) => {
        const top = el.offsetTop
        const height = el.offsetHeight
        const pin = getComputedStyle(el, '::after')
        const pinCenter = (parseFloat(pin.top) || 0) + (parseFloat(pin.height) || 0) / 2
        return { el, top, height, pinCenter, x: el.offsetLeft + el.offsetWidth / 2 }
      })

      // No independent CSS height easing: the rendered line reaches the
      // same position in the same frame as a newly activated card.
      fill.style.height = `${reduced ? tl.clientHeight : progress}px`
      if (wide && positions.length) {
        // A continuous cubic curve joins the actual pin centers behind alternating cards.
        const points = [{ x: tl.clientWidth / 2, y: 0 },
          ...positions.map(p => ({ x: p.x, y: p.top + p.pinCenter })),
          { x: tl.clientWidth / 2, y: tl.clientHeight }]
        const d = points.slice(1).reduce((path, point, i) => {
          const prev = points[i]
          const mid = (prev.y + point.y) / 2
          return path + ' C ' + prev.x + ' ' + mid + ', ' + point.x + ' ' + mid + ', ' + point.x + ' ' + point.y
        }, 'M ' + points[0].x + ' ' + points[0].y)
        if (d !== curveData) {
          curveData = d
          curve.setAttribute('d', d)
          ink.setAttribute('d', d)
          curveLength = ink.getTotalLength()
          ink.style.strokeDasharray = String(curveLength)
        }
        // Find the path length at the current scroll height (curve y is monotone).
        let lo = 0, hi = curveLength
        for (let n = 0; n < 16; n++) {
          const mid = (lo + hi) / 2
          if (ink.getPointAtLength(mid).y < progress) lo = mid
          else hi = mid
        }
        ink.style.strokeDashoffset = String(reduced ? 0 : Math.max(0, curveLength - hi))
      }
      positions.forEach(({ el, top, height, pinCenter }, i) => {
        const reached = reduced || progress >= top + pinCenter
        const viewportTop = r.top + top
        const above = viewportTop + height <= 0
        const inView = viewportTop < H && !above
        const d = Math.max(-1, Math.min(1, (viewportTop + height / 2 - H / 2) / (H / 2)))

        el.style.setProperty('--m', (0.3 + 0.9 * Math.abs(d)).toFixed(3))
        el.style.setProperty('--dx', (d * (i % 2 ? -18 : 18)).toFixed(1))
        // Keep the entering card anchored at its top. A translated-down
        // entrance would temporarily leave a gap even after the pin is reached.
        el.style.transformOrigin = '50% 0'
        el.style.transform = !reduced && !reached ? 'scale(.92)' : ''
        el.style.visibility = reached ? 'visible' : 'hidden'
        el.classList.toggle('above', above && !reduced)
        el.classList.toggle('in', reduced || (reached && inView))
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(tl)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reducedMotion.addEventListener('change', schedule)
    update()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reducedMotion.removeEventListener('change', schedule)
      fill.style.removeProperty('transition')
      fill.style.removeProperty('height')
      steps.forEach((el) => {
        el.style.removeProperty('visibility')
        el.style.removeProperty('transform')
        el.style.removeProperty('transform-origin')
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
