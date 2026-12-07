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
    // Chromium/Edge can drive these animations from the browser's scroll
    // timeline instead of scheduling JS and repainting an SVG dash every frame.
    const nativeScroll = CSS.supports('animation-timeline: scroll(root block)') &&
      CSS.supports('animation-range: 100px 200px')
    const inkLayer = tl.querySelector<SVGSVGElement>('.process-curve-ink')!
    let frame = 0
    let dirty = true
    let height = 0
    let origin = 0
    let viewport = 0
    let lastProgress = NaN
    let positions: { el: HTMLElement; top: number; height: number; pinCenter: number; x: number; last: number }[] = []
    fill.style.transition = 'none'

    const measure = () => {
      const wide = desktop.matches
      const reduced = reducedMotion.matches
      height = tl.clientHeight
      viewport = window.innerHeight
      origin = tl.getBoundingClientRect().top + window.scrollY
      const width = tl.clientWidth
      positions = steps.map(el => {
        const pin = getComputedStyle(el, '::after')
        return {
          el, top: el.offsetTop, height: el.offsetHeight,
          pinCenter: (parseFloat(pin.top) || 0) + (parseFloat(pin.height) || 0) / 2,
          x: el.offsetLeft + el.offsetWidth / 2, last: NaN,
        }
      })
      const base = origin - viewport * .76
      if (wide && positions.length) {
        const points = [{ x: width / 2, y: 0 }, ...positions.map(p => ({ x: p.x, y: p.top + p.pinCenter }))]
        const path = points.slice(1).reduce((d, p, i) => {
          const prev = points[i]
          const gap = p.y - prev.y
          return d + ' C ' + prev.x + ' ' + (prev.y + gap * .55) + ', ' + p.x + ' ' + (p.y - gap * .55) + ', ' + p.x + ' ' + p.y
        }, 'M ' + points[0].x + ' 0')
        curve.setAttribute('d', path)
        ink.setAttribute('d', path)
        inkLayer.style.setProperty('--line-start', base + 'px')
        inkLayer.style.setProperty('--line-end', (base + height) + 'px')
        positions.forEach((p, i) => {
          const end = base + p.top + p.pinCenter
          const distance = Math.max(180, Math.min(300, viewport * .34))
          p.el.style.setProperty('--pin-y', p.pinCenter + 'px')
          p.el.style.setProperty('--entry-start', (end - distance) + 'px')
          p.el.style.setProperty('--entry-end', end + 'px')
          p.el.style.setProperty('--start-tilt', (i % 2 === 0 ? -6 : 6) + 'deg')
          p.el.style.setProperty('--end-tilt', (i % 2 === 0 ? -1.25 : 1.25) + 'deg')
          p.el.style.removeProperty('visibility')
          p.el.style.removeProperty('transform')
          p.el.style.removeProperty('transform-origin')
          p.el.classList.remove('above')
          p.el.classList.add('in')
        })
      }
      tl.classList.toggle('native-process-motion', wide && nativeScroll && !reduced)
      tl.classList.toggle('desktop-process-ready', wide)
      dirty = false
      lastProgress = NaN
    }

    const update = () => {
      frame = 0
      if (dirty) measure()
      const wide = desktop.matches
      const reduced = reducedMotion.matches
      // In supported desktop browsers no animation styles are written on scroll.
      if (wide && nativeScroll && !reduced) return
      const top = tl.getBoundingClientRect().top
      const raw = viewport * (wide ? .76 : .6) - top
      const progress = reduced ? height : Math.min(Math.max(raw, 0), height)
      if (wide) {
        if (progress !== lastProgress) {
          inkLayer.style.clipPath = 'inset(0 0 ' + (100 * (1 - progress / Math.max(1, height))) + '% 0)'
          lastProgress = progress
        }
        positions.forEach((p, i) => {
          const distance = Math.max(180, Math.min(300, viewport * .34))
          const t = reduced ? 1 : Math.max(0, Math.min(1, (raw - p.top - p.pinCenter + distance) / distance))
          const reveal = t * t * (3 - 2 * t)
          if (reveal === p.last) return
          p.last = reveal
          const side = i % 2 === 0 ? -1 : 1
          p.el.style.opacity = String(reveal)
          p.el.style.transform = 'rotate(' + (side * (1.25 + 4.75 * (1 - reveal))) + 'deg) scale(' + (.9 + .1 * reveal) + ')'
        })
      } else {
        fill.style.height = progress + 'px'
        positions.forEach(({ el, top: cardTop, height: cardHeight, pinCenter }, i) => {
          const reached = reduced || progress >= cardTop + pinCenter
          const viewportTop = top + cardTop
          const above = viewportTop + cardHeight <= 0
          const d = Math.max(-1, Math.min(1, (viewportTop + cardHeight / 2 - viewport / 2) / (viewport / 2)))
          el.style.removeProperty('opacity')
          el.style.setProperty('--m', (0.3 + 0.9 * Math.abs(d)).toFixed(3))
          el.style.setProperty('--dx', (d * (i % 2 ? -18 : 18)).toFixed(1))
          el.style.transformOrigin = '50% 0'
          el.style.transform = !reduced && !reached ? 'scale(.92)' : ''
          el.style.visibility = reached ? 'visible' : 'hidden'
          el.classList.toggle('above', above && !reduced)
          el.classList.toggle('in', reduced || (reached && viewportTop < viewport && !above))
        })
      }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const onScroll = () => {
      if (!desktop.matches || !nativeScroll || reducedMotion.matches) schedule()
    }
    const remeasure = () => {
      dirty = true
      inkLayer.style.removeProperty('clip-path')
      steps.forEach(el => el.style.removeProperty('opacity'))
      schedule()
    }
    const observer = new ResizeObserver(remeasure)
    observer.observe(tl)
    const main = tl.closest('main')
    if (main) observer.observe(main)
    steps.forEach(el => observer.observe(el))
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', remeasure)
    desktop.addEventListener('change', remeasure)
    reducedMotion.addEventListener('change', remeasure)
    let active = true
    document.fonts?.ready.then(() => { if (active) remeasure() })
    update()

    return () => {
      active = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', remeasure)
      desktop.removeEventListener('change', remeasure)
      reducedMotion.removeEventListener('change', remeasure)
      tl.classList.remove('native-process-motion', 'desktop-process-ready')
      fill.style.removeProperty('transition')
      fill.style.removeProperty('height')
      inkLayer.style.removeProperty('clip-path')
      steps.forEach(el => {
        for (const property of ['visibility', 'opacity', 'transform', 'transform-origin', '--pin-y', '--entry-start', '--entry-end', '--start-tilt', '--end-tilt']) el.style.removeProperty(property)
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
          </svg>
          <svg className="process-curve process-curve-ink" aria-hidden="true">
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
