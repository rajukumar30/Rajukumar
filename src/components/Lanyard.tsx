'use client'

import { useEffect, useRef, useState } from 'react'
import type { SiteContent } from '@/types'

/** A single flexible cable with a permanently attached badge. */
export default function Lanyard({ card }: { card: SiteContent['card'] }) {
  const wrap = useRef<HTMLDivElement>(null)
  const swing = useRef<HTMLDivElement>(null)
  const plate = useRef<HTMLDivElement>(null)
  const landing = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const root = wrap.current!
    const strap = swing.current!
    const cardEl = plate.current!
    const unit = cardEl.parentElement!
    const ring = strap.querySelector<HTMLElement>('.ring2')!
    const cable = strap.querySelector<SVGPathElement>('.lanyard-intro-cable path')!
    const section = root.closest<HTMLElement>('.about') ?? root
    const hint = root.querySelector<HTMLElement>('.dh')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
    let x = 0, y = 0, tilt = 0, vx = 0, vy = 0, vr = 0
    let length = 1, center = 0, raf = 0, intro = 0, last = 0
    let entered = false, attached = false, pointer: number | null = null
    let startX = 0, startY = 0, gripX = 0, gripY = 0, moveAt = 0
    let minX = 0, maxX = 0, minY = 0, maxY = 0
    let scrollAt = 0

    const measure = () => {
      center = strap.clientWidth / 2
      length = Math.max(1, ring.offsetTop + ring.offsetHeight / 2)
      const s = strap.getBoundingClientRect()
      const bounds = section.getBoundingClientRect()
      const mid = s.left + center
      const half = unit.offsetWidth / 2
      // Reserve room for the badge's slight rotation and shadow; never
      // allow the card to travel into the adjacent text or other sections.
      const clearance = 12
      const column = root.getBoundingClientRect()
      const left = Math.max(8, bounds.left + 8, column.left - 20)
      const right = Math.min(window.innerWidth - 8, bounds.right - 8, column.right + 20)
      minX = Math.min(0, Math.max(-length * .48, left + half + clearance - mid))
      maxX = Math.max(0, Math.min(length * .48, right - half - clearance - mid))
      minY = -Math.min(62, length * .39)
      maxY = Math.max(0, Math.min(18, bounds.bottom - s.top - unit.offsetTop - unit.offsetHeight - 24,
        hint.getBoundingClientRect().top - (s.top + unit.offsetTop + unit.offsetHeight) - 12))
    }

    // Solve a cubic's sag from its arc length instead of stretching a
    // rectangle. The same path is visible during entry, drag and rebound.
    const render = () => {
      const ex = x, ey = length + y
      const chord = Math.hypot(ex, ey)
      const target = Math.max(length, chord)
      const slack = Math.sqrt(Math.max(0, target * target - chord * chord))
      const spread = slack * .20
      const curve = (sag: number) => {
        const ax = ex / 3 + spread
        const ay = ey / 3 + sag
        const bx = ex * 2 / 3 + spread * .20
        const by = ey * 2 / 3 + sag
        return [ax, ay, bx, by]
      }
      const arc = (sag: number) => {
        const [ax, ay, bx, by] = curve(sag)
        let px = 0, py = 0, sum = 0
        for (let i = 1; i <= 20; i++) {
          const t = i / 20, q = 1 - t
          const nx = 3*q*q*t*ax + 3*q*t*t*bx + t*t*t*ex
          const ny = 3*q*q*t*ay + 3*q*t*t*by + t*t*t*ey
          sum += Math.hypot(nx-px, ny-py)
          px = nx; py = ny
        }
        return sum
      }
      let lo = 0, hi = target
      if (slack > .1) {
        for (let i = 0; i < 14; i++) {
          const m = (lo + hi) / 2
          if (arc(m) < target) lo = m
          else hi = m
        }
      } else hi = 0
      const [ax, ay, bx, by] = curve((lo + hi) / 2)
      cable.setAttribute('d', `M ${center} 0 C ${center+ax} ${ay}, ${center+bx} ${by}, ${center+ex} ${ey}`)
      const translation = `translate3d(${x}px, ${y}px, 0)`
      ring.style.transform = translation
      unit.style.transform = translation
      // Rotate only the badge about its clip, not the cable or ring.
      cardEl.style.transform = `rotate(${tilt}deg)`
    }
    const bound = () => {
      const nx = clamp(x, minX, maxX)
      const ny = clamp(y, minY, maxY)
      if (nx !== x) vx = 0
      if (ny !== y) vy = 0
      x = nx; y = ny
      // Allow at most a small elastic give at full reach.
      const reach = Math.sqrt(Math.max(0, (length + 18)**2 - x*x))
      if (length + y > reach) { y = reach - length; vy = 0 }
    }
    const rest = () => {
      x = y = tilt = vx = vy = vr = 0
      render()
    }
    const tick = (now: number) => {
      const dt = clamp((now - last) / (1000 / 60), .01, 2)
      last = now
      if (pointer !== null) {
        raf = 0
        return
      }
      if (motion.matches) { rest(); raf = 0; return }
      for (let i = 0; i < Math.ceil(dt); i++) {
        const h = dt / Math.ceil(dt)
        vx = (vx - x * .045 * h) * Math.pow(.86, h)
        vy = (vy - y * .075 * h) * Math.pow(.83, h)
        x += vx * h; y += vy * h
        bound()
        const desired = clamp(vx * .8 - x * .035, -5, 5)
        vr = (vr + (desired - tilt) * .12 * h) * Math.pow(.78, h)
        tilt = clamp(tilt + vr * h, -5, 5)
      }
      if (Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy)+Math.abs(tilt)+Math.abs(vr) < .18) {
        rest(); raf = 0; return
      }
      render()
      raf = requestAnimationFrame(tick)
    }
    const startSpring = () => {
      cancelAnimationFrame(raf)
      if (motion.matches) { rest(); raf = 0; return }
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const down = (e: PointerEvent) => {
      if (!attached || pointer !== null || e.button !== 0) return
      e.preventDefault()
      cancelAnimationFrame(raf); raf = 0
      measure()
      pointer = e.pointerId
      unit.setPointerCapture(pointer)
      startX = e.clientX; startY = e.clientY
      gripX = x; gripY = y; scrollAt = window.scrollY
      vx = vy = vr = 0; moveAt = performance.now()
      root.dataset.dragging = 'true'
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return
      const px = x, py = y
      x = gripX + (e.clientX - startX) * .85
      y = gripY + (e.clientY - startY) * .8
      bound()
      const now = performance.now(), dt = clamp((now - moveAt) / (1000 / 60), .4, 4)
      vx = clamp((x - px) / dt, -8, 8)
      vy = clamp((y - py) / dt, -8, 8)
      moveAt = now
      tilt = motion.matches ? 0 : clamp(vx * .7 - x * .035, -5, 5)
      render()
    }
    const release = (cancelled = false) => {
      if (pointer === null) return
      const id = pointer
      pointer = null
      if (unit.hasPointerCapture(id)) unit.releasePointerCapture(id)
      delete root.dataset.dragging
      if (cancelled || performance.now() - moveAt > 90) vx = vy = 0
      startSpring()
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId === pointer) release(e.type !== 'pointerup')
    }
    const cancel = () => release(true)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') cancel() }
    const scroll = () => {
      // The page never follows the badge. If external scrolling happens
      // during a drag, release it rather than stretching it to compensate.
      if (pointer !== null && Math.abs(window.scrollY - scrollAt) > 3) cancel()
    }
    const resize = () => {
      cancel()
      measure()
      if (attached) { bound(); render() }
      else if (!entered) render()
    }
    unit.addEventListener('pointerdown', down)
    unit.addEventListener('pointermove', move)
    unit.addEventListener('pointerup', up)
    unit.addEventListener('pointercancel', up)
    unit.addEventListener('lostpointercapture', up)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', key)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', resize, { passive: true })

    const finish = () => {
      cancelAnimationFrame(intro)
      attached = true
      rest()
      setReady(true)
    }
    const begin = () => {
      if (entered) return
      entered = true
      measure()
      if (motion.matches) { setShown(true); finish(); return }
      const top = section.getBoundingClientRect().top
      const bottom = unit.getBoundingClientRect().bottom
      const initialY = Math.min(-length - unit.offsetHeight - 20, top - bottom - 20)
      const initialX = -Math.min(24, Math.max(0, -minX))
      x = initialX; y = initialY; tilt = -5
      render()
      setShown(true)
      const started = performance.now()
      const duration = 780
      const animate = (now: number) => {
        if (motion.matches) { finish(); return }
        const t = (now - started) / duration
        if (t < 1) {
          const f = Math.pow(clamp(t, 0, 1), 1.7)
          x = initialX * (1 - f)
          y = initialY * (1 - f)
          tilt = -5 * (1 - f)
          render()
          intro = requestAnimationFrame(animate)
        } else {
          // Small, bounded recoil, then use the same cable and spring.
          attached = true
          x = y = tilt = 0
          vx = .65; vy = 4.4; vr = .35
          render()
          setReady(true)
          startSpring()
        }
      }
      intro = requestAnimationFrame(animate)
    }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { io.disconnect(); begin() }
    }, { threshold: 0, rootMargin: '-72px 0px -8% 0px' })
    measure()
    render()
    io.observe(landing.current!)

    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      cancelAnimationFrame(intro)
      const captured = pointer
      pointer = null
      if (captured !== null && unit.hasPointerCapture(captured)) unit.releasePointerCapture(captured)
      unit.removeEventListener('pointerdown', down)
      unit.removeEventListener('pointermove', move)
      unit.removeEventListener('pointerup', up)
      unit.removeEventListener('pointercancel', up)
      unit.removeEventListener('lostpointercapture', up)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', key)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
      delete root.dataset.dragging
      ring.style.removeProperty('transform')
      unit.style.removeProperty('transform')
      cardEl.style.removeProperty('transform')
    }
  }, [])

  return (
    <div className={`lan lanyard-attachment lanyard-local${shown ? ' in' : ''}${ready ? ' attached' : ''}`} ref={wrap}>
      <div>
        <div className="swing" ref={swing}>
          <span className="lanyard-landing" ref={landing} aria-hidden="true" />
          <div className="strap" aria-hidden="true" />
          <svg className="lanyard-intro-cable" aria-hidden="true"><path /></svg>
          <div className="ring2" />
          <div className="lanyard-card-unit">
          <div className="clip2">
            <i />
          </div>
          <div className="id2" ref={plate}>
            <i className="slot" />
            <i className="holo" />
            <b className="role card-brand" aria-label={card.role}>
              <span aria-hidden="true">{card.role.slice(0, 2)}</span><span className="card-brand-name" aria-hidden="true">{card.role.slice(2).replace(/\.$/, '')}</span><i className="card-brand-dot" aria-hidden="true" />
            </b>
            <div className="pf" role="img" aria-label={card.name} />
            <h3>{card.name}</h3>
            <em>{card.title}</em>
            <div className="strip">
              <span className="bars" />
              <span>{card.id}</span>
            </div>
          </div>
          </div>
        </div>
        <div className="dh">{card.hint}</div>
      </div>
      <style>{`
        .lanyard-local .strap { visibility:hidden!important; }
        .lanyard-local .lanyard-intro-cable { display:none; }
        .lanyard-local.in .lanyard-intro-cable { display:block; }
        .lanyard-local .lanyard-intro-cable path { stroke-width:9; }
        .lanyard-local .dh { color:#240a0a!important; font-size:12px; font-weight:700; margin-top:42px; }
        .lanyard-local.attached .lanyard-card-unit { touch-action:none; }
        .lanyard-local[data-dragging="true"] .pf { filter:grayscale(0); border-color:#a64b36; }
        .lanyard-local .id2 { transform-origin:50% 0; }
        @media(prefers-reduced-motion:reduce) {
          .lanyard-local .strap { visibility:visible!important; }
          .lanyard-local .lanyard-intro-cable { display:none!important; }
        }
      `}</style>
    </div>
  )
}
