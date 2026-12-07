'use client'

import { useEffect, useRef, useState } from 'react'
import type { SiteContent } from '@/types'

/**
 * The hanging ID card. Falls into place on first approach, swings like a pendulum and can be
 * dragged. The card itself lags slightly behind the strap for a looser feel.
 */
export default function Lanyard({ card }: { card: SiteContent['card'] }) {
  const wrap = useRef<HTMLDivElement>(null)
  const swing = useRef<HTMLDivElement>(null)
  const plate = useRef<HTMLDivElement>(null)
  const landing = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const strap = swing.current!
    const cardEl = plate.current!
    const unit = cardEl.parentElement!
    const wire = strap.querySelector<HTMLElement>('.strap')!
    const pivot = strap.parentElement!
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
    let angle = 0, vel = 0, pull = 0, pullVel = 0
    let cardAngle = 0, cardVel = 0
    let dragging = false, running = false, attached = false, arrivalSwing = false
    let raf = 0, kick = 0, lastFrame = 0, lastMove = 0
    let pointerId: number | null = null
    let startAngle = 0, startPull = 0, startRadius = 0, startPointerAngle = 0
    let pivotX = 0, pivotY = 0, maxPull = 96, wireLength = 150

    const render = () => {
      strap.style.transform = `rotate(${angle}deg)`
      strap.style.setProperty('--lanyard-pull', `${pull}px`)
      strap.style.setProperty('--lanyard-scale', String(1 + pull / wireLength))
      cardEl.style.transform = `rotate(${cardAngle}deg)`
    }

    // Advance both degrees of freedom with damped springs at a refresh-rate
    // independent rate. No layout reads or React renders in the animation loop.
    const tick = (now: number) => {
      const dt = clamp((now - lastFrame) / (1000 / 60), 0.01, 2.5)
      lastFrame = now
      const steps = Math.ceil(dt)
      const h = dt / steps
      for (let i = 0; i < steps; i++) {
        if (!dragging) {
          vel = (vel - angle * .012 * h) * Math.pow(arrivalSwing ? .95 : .965, h)
          angle += vel * h
          pullVel = (pullVel - pull * .075 * h) * Math.pow(.89, h)
          pull = clamp(pull + pullVel * h, -Math.min(24, wireLength * .14), maxPull)
          if (pull === maxPull && pullVel > 0) pullVel = 0
        }
        const target = reducedMotion.matches ? 0 : clamp(-vel * 2.5, -12, 12)
        cardVel = (cardVel + (target - cardAngle) * .1 * h) * Math.pow(.82, h)
        cardAngle += cardVel * h
      }
      if (!dragging && Math.abs(angle) + Math.abs(vel) + Math.abs(pull) + Math.abs(pullVel) + Math.abs(cardAngle) + Math.abs(cardVel) < .15) {
        angle = vel = pull = pullVel = cardAngle = cardVel = 0
        render()
        running = false
        raf = 0
        return
      }
      render()
      raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (running) return
      running = true
      lastFrame = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const coordinates = (e: PointerEvent) => {
      const x = e.clientX - pivotX
      const y = Math.max(40, e.clientY - pivotY)
      return { radius: Math.hypot(x, y), angle: -Math.atan2(x, y) * 180 / Math.PI }
    }
    const down = (e: PointerEvent) => {
      if (!attached || dragging || e.button !== 0) return
      e.preventDefault()
      const r = pivot.getBoundingClientRect()
      pivotX = r.left + r.width / 2
      pivotY = r.top
      wireLength = Math.max(1, wire.offsetHeight)
      const compact = window.matchMedia('(max-width: 767px)').matches
      const section = strap.closest('.about')?.getBoundingClientRect()
      const room = section ? section.bottom - cardEl.getBoundingClientRect().bottom + pull - 20 : 96
      maxPull = Math.max(24, Math.min(compact ? 72 : 96, room))
      const point = coordinates(e)
      startRadius = point.radius
      startPointerAngle = point.angle
      startAngle = angle
      startPull = pull
      vel = pullVel = 0
      lastMove = performance.now()
      arrivalSwing = false
      dragging = true
      pointerId = e.pointerId
      unit.setPointerCapture(e.pointerId)
      if (!reducedMotion.matches) start()
    }
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return
      const point = coordinates(e)
      const radial = point.radius - startRadius
      const nextPull = clamp(startPull + radial * .85 / (1 + Math.max(0, radial) * .4 / maxPull), -12, maxPull)
      const nextAngle = clamp(startAngle + point.angle - startPointerAngle, -40, 40)
      const now = performance.now()
      const dt = clamp((now - lastMove) / (1000 / 60), .35, 4)
      vel = clamp((nextAngle - angle) / dt, -6, 6)
      pullVel = clamp((nextPull - pull) / dt, -14, 14)
      lastMove = now
      angle = nextAngle
      pull = nextPull
      render()
    }
    const up = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return
      dragging = false
      pointerId = null
      if (unit.hasPointerCapture(e.pointerId)) unit.releasePointerCapture(e.pointerId)
      if (performance.now() - lastMove > 85 || e.type !== 'pointerup') vel = pullVel = 0
      if (reducedMotion.matches) {
        cancelAnimationFrame(raf)
        running = false
        angle = vel = pull = pullVel = cardAngle = cardVel = 0
        render()
      } else start()
    }
    unit.addEventListener('pointerdown', down)
    unit.addEventListener('pointermove', move)
    unit.addEventListener('pointerup', up)
    unit.addEventListener('pointercancel', up)
    unit.addEventListener('lostpointercapture', up)

    const finishAttachment = () => {
      if (attached) return
      clearTimeout(kick)
      attached = true
      wireLength = Math.max(1, wire.offsetHeight)
      setReady(true)
      if (!reducedMotion.matches) {
        angle = 0
        arrivalSwing = true
        vel = -0.75
        start()
      }
    }
    const onAttachmentEnd = (e: AnimationEvent) => {
      if (e.target === unit && e.animationName === 'lanyard-gravity-drop') finishAttachment()
    }
    unit.addEventListener('animationend', onAttachmentEnd)

    // The badge starts offscreen, so observe its untransformed landing point.
    // Only drop when the catch point is comfortably inside the viewport.
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some(e => e.isIntersecting)) return
        io.disconnect()
        setShown(true)
        if (reducedMotion.matches) finishAttachment()
        else kick = window.setTimeout(finishAttachment, 1700)
      },
      { threshold: 0, rootMargin: '-76px 0px -22% 0px' },
    )
    io.observe(landing.current!)

    return () => {
      io.disconnect()
      unit.removeEventListener('animationend', onAttachmentEnd)
      clearTimeout(kick)
      cancelAnimationFrame(raf)
      unit.removeEventListener('pointerdown', down)
      unit.removeEventListener('pointermove', move)
      unit.removeEventListener('pointerup', up)
      unit.removeEventListener('pointercancel', up)
      unit.removeEventListener('lostpointercapture', up)
      strap.style.removeProperty('--lanyard-pull')
      strap.style.removeProperty('--lanyard-scale')
      strap.style.removeProperty('transform')
      cardEl.style.removeProperty('transform')
    }
  }, [])

  return (
    <div className={`lan lanyard-attachment${shown ? ' in' : ''}${ready ? ' attached' : ''}`} ref={wrap}>
      <div>
        <div className="swing" ref={swing}>
          <span className="lanyard-landing" ref={landing} aria-hidden="true" />
          <div className="strap" />
          <div className="ring2" />
          <div className="lanyard-card-unit">
          <div className="clip2">
            <i />
          </div>
          <div className="id2" ref={plate}>
            <i className="slot" />
            <i className="holo" />
            <small>{card.label}</small>
            <b className="role">{card.role}</b>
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
    </div>
  )
}
