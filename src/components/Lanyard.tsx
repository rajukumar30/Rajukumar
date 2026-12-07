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

  useEffect(() => {
    const strap = swing.current!
    const cardEl = plate.current!
    const pivot = strap.parentElement!
    let angle = 0
    let vel = 0
    let dragging = false
    let running = false
    let cardAngle = 0
    let cardVel = 0
    let raf = 0
    let kick = 0
    let attached = false
    let arrivalSwing = false
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const tick = () => {
      if (!dragging) {
        vel += -angle * 0.012
        vel *= arrivalSwing ? 0.95 : 0.985
        angle += vel
      }
      const target = Math.max(-16, Math.min(16, -vel * 3))
      cardVel += (target - cardAngle) * 0.1
      cardVel *= 0.82
      cardAngle += cardVel
      strap.style.transform = `rotate(${angle}deg)`
      cardEl.style.transform = `rotate(${cardAngle}deg)`
      if (dragging || Math.abs(angle) > 0.05 || Math.abs(vel) > 0.05 || Math.abs(cardAngle) > 0.05) raf = requestAnimationFrame(tick)
      else running = false
    }
    const start = () => {
      if (!running) {
        running = true
        raf = requestAnimationFrame(tick)
      }
    }
    const follow = (e: PointerEvent) => {
      const r = pivot.getBoundingClientRect()
      // Negative: CSS rotate() is clockwise, which swings the bottom of the card to the left.
      let next = (-Math.atan2(e.clientX - (r.left + r.width / 2), Math.max(60, e.clientY - r.top)) * 180) / Math.PI
      next = Math.max(-40, Math.min(40, next))
      vel = next - angle
      angle = next
    }
    const down = (e: PointerEvent) => {
      if (!attached) return
      arrivalSwing = false
      dragging = true
      strap.setPointerCapture(e.pointerId)
      follow(e)
      start()
    }
    const move = (e: PointerEvent) => dragging && follow(e)
    const up = () => {
      if (!dragging) return
      dragging = false
      vel = Math.max(-6, Math.min(6, vel))
      start()
    }
    strap.addEventListener('pointerdown', down)
    strap.addEventListener('pointermove', move)
    strap.addEventListener('pointerup', up)
    strap.addEventListener('pointercancel', up)

    const unit = cardEl.parentElement!
    const finishAttachment = () => {
      if (attached) return
      clearTimeout(kick)
      attached = true
      wrap.current?.classList.add('attached')
      if (!reducedMotion.matches) {
        angle = 0
        arrivalSwing = true
        vel = -0.95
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
        else kick = window.setTimeout(finishAttachment, 1400)
      },
      { threshold: 0, rootMargin: '-76px 0px -22% 0px' },
    )
    io.observe(landing.current!)

    return () => {
      io.disconnect()
      unit.removeEventListener('animationend', onAttachmentEnd)
      clearTimeout(kick)
      cancelAnimationFrame(raf)
      strap.removeEventListener('pointerdown', down)
      strap.removeEventListener('pointermove', move)
      strap.removeEventListener('pointerup', up)
      strap.removeEventListener('pointercancel', up)
    }
  }, [])

  return (
    <div className={`lan lanyard-attachment${shown ? ' in' : ''}`} ref={wrap}>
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
