'use client'

import { useEffect, useRef, useState } from 'react'
import type { SiteContent } from '@/types'
import BrandParts from './BrandParts'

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
    const ring = strap.querySelector<HTMLElement>('.ring2')!
    const introCable = strap.querySelector<SVGPathElement>('.lanyard-intro-cable path')!
    const pivot = strap.parentElement!
    const header = document.querySelector<HTMLElement>('header')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
    let angle = 0, vel = 0, pull = 0, pullVel = 0
    let cardAngle = 0, cardVel = 0
    let releaseEnergy = 0, longReturn = false
    let dragging = false, running = false, attached = false, arrivalSwing = false
    let raf = 0, introRaf = 0, resizeRaf = 0, lastFrame = 0, lastMove = 0
    let pointerId: number | null = null
    let startX = 0, startY = 0, startAnchorY = 0
    let gripX = 0, gripY = 0, restRadius = 150
    let axis: 'pending' | 'vertical' | 'horizontal' | 'free' = 'pending'
    let pivotX = 0, pivotY = 0, anchorPageY = 0, maxPull = 96, wireLength = 150
    let pointerX = 0, pointerY = 0
    let flight: HTMLDivElement | null = null
    let flightSwing: HTMLDivElement | null = null
    let flightCard: HTMLElement | null = null
    let flightWidth = 0
    let camera: { from: number; home: number; initialReach: number; expected: number } | null = null

    const refreshAnchor = () => {
      const r = pivot.getBoundingClientRect()
      pivotX = r.left + r.width / 2
      anchorPageY = r.top + window.scrollY
      pivotY = anchorPageY - window.scrollY
    }
    // A document-positioned overlay escapes About clipping while scrolling
    // with the page natively. No frame-by-frame viewport positioning.
    // Keep the original DOM in place for layout and pointer capture.
    const beginFlight = () => {
      if (flight) return
      flightWidth = strap.offsetWidth
      flight = document.createElement('div')
      flight.className = 'lanyard-attachment in attached lanyard-flight lanyard-continuous'
      flight.setAttribute('aria-hidden', 'true')
      flight.setAttribute('inert', '')
      flight.style.setProperty('--strap-px', String(wireLength))
      flight.style.height = document.documentElement.scrollHeight + 'px'
      flightSwing = strap.cloneNode(true) as HTMLDivElement
      flightSwing.style.width = flightWidth + 'px'
      flightCard = flightSwing.querySelector<HTMLElement>('.id2')
      if (flightCard) flightCard.style.width = cardEl.offsetWidth + 'px'
      flight.appendChild(flightSwing)
      document.body.appendChild(flight)
      strap.classList.add('lanyard-travel-source')
    }
    const endFlight = () => {
      flight?.remove()
      flight = flightSwing = flightCard = null
      strap.classList.remove('lanyard-travel-source')
    }
    // Keep a single SVG cable connected to the ring in every phase.
    // The existing stretch mechanic is intentional: the badge can travel
    // across the entire document, including the footer.
    const drawLiveCable = (target: HTMLDivElement) => {
      const path = target.querySelector<SVGPathElement>('.lanyard-intro-cable path')!
      const connector = target.querySelector<HTMLElement>('.ring2')!
      const center = target.clientWidth / 2
      const rest = connector.offsetTop + connector.offsetHeight / 2
      const end = Math.max(1, rest + pull)
      const slack = Math.sqrt(Math.max(0, rest * rest - end * end))
      const bow = slack > .1 ? slack * .48 : clamp(-vel * 2.4, -18, 18)
      const sag = slack * .58
      // Counter-rotate the first tangent so the fixed top always exits
      // vertically, even when the lower cable swings left or right.
      const radians = angle * Math.PI / 180
      const lead = Math.min(44, end / 3 + sag)
      const ax = center + Math.sin(radians) * lead
      const ay = Math.cos(radians) * lead
      path.setAttribute('d', `M ${center} 0 C ${ax} ${ay}, ${center + bow * .65} ${end * 2 / 3 + sag}, ${center} ${end}`)
    }
    const render = () => {
      const rotation = `rotate(${angle}deg)`
      const extension = `${pull}px`
      const scale = String(1 + pull / wireLength)
      const tilt = `rotate(${cardAngle}deg)`
      strap.style.transform = rotation
      strap.style.setProperty('--lanyard-pull', extension)
      strap.style.setProperty('--lanyard-scale', scale)
      cardEl.style.transform = tilt
      drawLiveCable(strap)
      if (flightSwing) {
        flightSwing.style.left = (pivotX - flightWidth / 2) + 'px'
        flightSwing.style.top = anchorPageY + 'px'
        flightSwing.style.transform = rotation
        flightSwing.style.setProperty('--lanyard-pull', extension)
        flightSwing.style.setProperty('--lanyard-scale', scale)
        if (flightCard) flightCard.style.transform = tilt
        drawLiveCable(flightSwing)
      }
    }
    // Work in Cartesian coordinates at the attachment, not the pointer's
    // angle to the anchor. Grabbing off-centre or scrolling no longer
    // converts a straight vertical gesture into unintended rotation.
    const followPointer = (now: number) => {
      const dx = pointerX - startX
      const dy = pointerY - startY + startAnchorY - pivotY
      const ax = Math.abs(dx), ay = Math.abs(dy)
      const tolerance = 12
      const beyond = (n: number, deadzone: number) => Math.sign(n) * Math.max(0, Math.abs(n) - deadzone)
      if (axis === 'pending' && Math.max(ax, ay) >= tolerance) {
        axis = ay > ax * 1.5 ? 'vertical' : ax > ay * 1.5 ? 'horizontal' : 'free'
      }
      // Hysteresis ignores touch jitter but allows intentional diagonal pulls.
      if (axis === 'vertical' && ax > 28) axis = 'free'
      if (axis === 'horizontal' && ay > 28) axis = 'free'
      if (axis === 'pending') return
      let x = gripX + (axis === 'vertical' ? 0 : beyond(dx, axis === 'free' ? tolerance : 0))
      let y = Math.max(restRadius * .55, gripY + (axis === 'horizontal' ? 0 : dy))
      if (axis === 'horizontal') {
        const radius = Math.hypot(gripX, gripY)
        x = clamp(x, -radius * Math.sin(65 * Math.PI / 180), radius * Math.sin(65 * Math.PI / 180))
        y = Math.sqrt(Math.max(0, radius * radius - x * x))
      }
      const nextPull = clamp(Math.hypot(x, y) - restRadius, -12, maxPull)
      const nextAngle = clamp(-Math.atan2(x, y) * 180 / Math.PI, -65, 65)
      if (Math.abs(nextPull - pull) + Math.abs(nextAngle - angle) < .001) return
      const dt = clamp((now - lastMove) / (1000 / 60), .35, 4)
      vel = clamp((nextAngle - angle) / dt, -6, 6)
      pullVel = clamp((nextPull - pull) / dt, -22, 22)
      lastMove = now
      angle = nextAngle
      pull = nextPull
    }
    // Hold at the viewport edge to scroll across the entire document.
    const edgeScroll = (dt: number) => {
      const h = window.innerHeight
      const edge = Math.min(120, h * .24)
      const bottom = clamp((pointerY - (h - edge)) / edge, 0, 1)
      const top = clamp((edge - pointerY) / edge, 0, 1)
      const speed = 22 * (bottom * bottom - top * top)
      if (axis !== 'pending' && Math.abs(speed) > .1) window.scrollBy({ top: speed * dt, behavior: 'instant' as ScrollBehavior })
    }

    // Track the projected vertical distance of the badge from its resting
    // point. The camera follows the same spring, but never follows its
    // overshoot: the final bounce belongs to the card, not the viewport.
    const verticalReach = () => Math.max(0, (unit.offsetTop + pull) * Math.cos(angle * Math.PI / 180) - unit.offsetTop)
    const stopCamera = () => { camera = null }
    const startCamera = () => {
      if (reducedMotion.matches || !flight) return
      refreshAnchor()
      const from = window.scrollY
      const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0)
      const restTop = pivotY + from + unit.offsetTop + cardEl.offsetTop
      const freeSpace = Math.max(0, window.innerHeight - headerBottom - cardEl.offsetHeight)
      const home = clamp(restTop - headerBottom - Math.min(32, freeSpace * .22), 0,
        Math.max(0, document.documentElement.scrollHeight - window.innerHeight))
      const initialReach = verticalReach()
      // Ordinary short pulls within About do not move the visitor's screen.
      if (from - home < 80 || initialReach < 40) return
      camera = { from, home, initialReach, expected: from }
    }
    const followReturn = (settled = false) => {
      if (!camera) return
      if (reducedMotion.matches || document.body.classList.contains('open')) {
        stopCamera()
        return
      }
      // External scroll (including scrollbar and assistive input) wins.
      if (Math.abs(window.scrollY - camera.expected) > 3) {
        stopCamera()
        return
      }
      const remaining = settled ? 0 : clamp(verticalReach() / camera.initialReach, 0, 1)
      const next = Math.max(camera.home, Math.min(window.scrollY, camera.home + (camera.from - camera.home) * remaining))
      if (Math.abs(window.scrollY - next) >= .5) {
        window.scrollTo({ top: next, behavior: 'instant' as ScrollBehavior })
        camera.expected = window.scrollY
        refreshAnchor()
      }
      if (settled || Math.abs(window.scrollY - camera.home) < 1) stopCamera()
    }

    // Damped spring integration at a refresh-rate independent rate.
    const tick = (now: number) => {
      const dt = clamp((now - lastFrame) / (1000 / 60), 0.01, 2.5)
      lastFrame = now
      if (dragging) {
        edgeScroll(dt)
        refreshAnchor()
        followPointer(now)
      } else if (flight) refreshAnchor()
      const steps = Math.ceil(dt)
      const h = dt / steps
      for (let i = 0; i < steps; i++) {
        if (!dragging) {
          vel = (vel - angle * .018 * h) * Math.pow(arrivalSwing ? .95 : .93 + releaseEnergy * .025, h)
          angle = clamp(angle + vel * h, -65, 65)
          if (longReturn) {
            // Fast cable take-up. Keep the incoming energy for the local
            // bounce rather than colliding with a hard stop at full speed.
            const handoff = wireLength * .55
            const speedLimit = Math.min(520, Math.max(32, pull * .26))
            pullVel = clamp((pullVel - pull * .15 * h) * Math.pow(.90, h), -speedLimit, speedLimit)
            pull += pullVel * h
            if (pull <= handoff) {
              pull = handoff
              pullVel = -Math.min(18 + 28 * releaseEnergy, Math.max(10, -pullVel))
              longReturn = false
            }
          } else {
            // Stored elastic energy grows with extension. Far pulls have
            // greater recoil amplitude and lighter damping, but compression
            // is bounded so the connector never travels through the anchor.
            const damping = .84 + .085 * releaseEnergy
            pullVel = (pullVel - pull * .135 * h) * Math.pow(damping, h)
            const minPull = -wireLength * (.12 + .22 * releaseEnergy)
            pull = clamp(pull + pullVel * h, minPull, maxPull)
            if (pull === minPull && pullVel < 0) pullVel *= -(.35 + .3 * releaseEnergy)
            if (pull === maxPull && pullVel > 0) pullVel = 0
          }
        }
        const target = reducedMotion.matches || (dragging && axis === 'vertical') ? 0 : clamp(-vel * 2.5, -12, 12)
        cardVel = (cardVel + (target - cardAngle) * .1 * h) * Math.pow(.82, h)
        cardAngle += cardVel * h
      }
      if (!dragging && Math.abs(angle) + Math.abs(vel) + Math.abs(pull) + Math.abs(pullVel) + Math.abs(cardAngle) + Math.abs(cardVel) < .15) {
        angle = vel = pull = pullVel = cardAngle = cardVel = 0
        followReturn(true)
        render()
        endFlight()
        running = false
        raf = 0
        return
      }
      if (!dragging) followReturn()
      render()
      raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (running) return
      running = true
      lastFrame = performance.now()
      raf = requestAnimationFrame(tick)
    }
    let analyticsDragStart=0, analyticsMoved=false
    const down = (e: PointerEvent) => {
      if (!attached || dragging || e.button !== 0) return
      e.preventDefault()
      stopCamera()
      releaseEnergy = 0
      longReturn = false
      refreshAnchor()
      wireLength = Math.max(1, wire.offsetHeight)
      maxPull = Math.max(96, document.documentElement.scrollHeight - (pivotY + window.scrollY) + window.innerWidth)
      pointerX = e.clientX
      pointerY = e.clientY
      startX = pointerX
      startY = pointerY
      startAnchorY = pivotY
      restRadius = Math.max(1, unit.offsetTop)
      const radius = restRadius + pull
      gripX = -Math.sin(angle * Math.PI / 180) * radius
      gripY = Math.cos(angle * Math.PI / 180) * radius
      axis = 'pending'
      vel = pullVel = 0
      lastMove = performance.now()
      arrivalSwing = false
      dragging = true
      analyticsDragStart=performance.now();analyticsMoved=false
      pointerId = e.pointerId
      unit.setPointerCapture(e.pointerId)
      beginFlight()
      document.documentElement.classList.add('lanyard-drag-active')
      render()
      start()
    }
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return
      if(Math.hypot(e.clientX-startX,e.clientY-startY)>=8)analyticsMoved=true
      // The existing animation frame consumes the latest pointer position.
      // Avoid a second layout/read/write pass for each high-frequency event.
      pointerX = e.clientX
      pointerY = e.clientY
    }
    const release = (cancelled: boolean) => {
      if (!dragging) return
      dragging = false
      if(analyticsMoved)window.dispatchEvent(new CustomEvent("byraju:card-drag",{detail:{seconds:Math.min(600,Math.round((performance.now()-analyticsDragStart)/1000))}}))
      const id = pointerId
      pointerId = null
      document.documentElement.classList.remove('lanyard-drag-active')
      if (id !== null && unit.hasPointerCapture(id)) unit.releasePointerCapture(id)
      if (performance.now() - lastMove > 85 || cancelled) vel = pullVel = 0
      // A stretched cable stores more energy; use a saturating curve so a
      // full-page pull feels powerful without making the final bounce unsafe.
      releaseEnergy = 1 - Math.exp(-Math.max(0, pull) / 650)
      longReturn = pull > wireLength * .55
      if (!cancelled) startCamera()
      if (reducedMotion.matches) {
        cancelAnimationFrame(raf)
        running = false
        raf = 0
        angle = vel = pull = pullVel = cardAngle = cardVel = 0
        render()
        endFlight()
      } else start()
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      if (e.type === 'pointerup') {
        pointerX = e.clientX
        pointerY = e.clientY
        refreshAnchor()
        followPointer(performance.now())
      }
      release(e.type !== 'pointerup')
    }
    const cancelDrag = () => { stopCamera(); release(true) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelDrag()
      else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab'].includes(e.key)) stopCamera()
    }
    const onManualScroll = () => stopCamera()
    const onScroll = () => {
      if (camera && Math.abs(window.scrollY - camera.expected) > 3) stopCamera()
    }
    unit.addEventListener('pointerdown', down)
    unit.addEventListener('pointermove', move)
    unit.addEventListener('pointerup', up)
    unit.addEventListener('pointercancel', up)
    unit.addEventListener('lostpointercapture', up)
    window.addEventListener('blur', cancelDrag)
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onManualScroll, { passive: true, capture: true })
    window.addEventListener('touchstart', onManualScroll, { passive: true, capture: true })
    window.addEventListener('pointerdown', onManualScroll, { passive: true, capture: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    const finishAttachment = () => {
      if (attached) return
      cancelAnimationFrame(introRaf)
      attached = true
      wireLength = Math.max(1, wire.offsetHeight)
      setReady(true)
      drawLiveCable(strap)
      // The entrance already includes a damped rebound. Stay at rest
      // until the visitor explicitly interacts with the card.
      angle = vel = pull = pullVel = cardAngle = cardVel = 0
      render()
    }
    // The ring, clip and badge are already joined. A slack cubic cable
    // bends into a U while the badge drops, then becomes taut at full reach.
    // Both endpoints use the same geometry as the moving ring every frame.
    const drawEntrance = (x: number, y: number, tilt: number) => {
      const center = strap.clientWidth / 2
      const restY = ring.offsetTop + ring.offsetHeight / 2
      const endX = center + x
      const endY = restY + y
      const chord = Math.hypot(x, endY)
      // Soften the transition from slack to taut; avoid a sharp change in curvature.
      const slack = Math.sqrt(Math.max(0, restY * restY - chord * chord) + 64) - 8
      const spread = slack * .68
      const sag = slack * .72
      // Keep the loop on one side as the badge crosses the centerline.
      // Flipping sides mid-fall would make the slack cable snap visually.
      const side = 1
      const c1x = center
      const c2x = center + x * .8 + spread * side
      const c1y = Math.max(12, Math.min(54, endY / 3 + sag))
      const c2y = endY * 2 / 3 + sag
      introCable.setAttribute('d', `M ${center} 0 C ${c1x} ${c1y}, ${c2x} ${c2y}, ${endX} ${endY}`)
      strap.style.setProperty('--intro-x', `${x}px`)
      strap.style.setProperty('--intro-y', `${y}px`)
      strap.style.setProperty('--intro-tilt', `${tilt}deg`)
    }
    const beginEntrance = () => {
      if (reducedMotion.matches) {
        setShown(true)
        finishAttachment()
        return
      }
      const length = ring.offsetTop + ring.offsetHeight / 2
      // Leave room for the tilted badge on narrow screens, but keep a
      // visible lateral arc throughout the part of the fall we can see.
      const room = Math.max(12, (window.innerWidth - unit.offsetWidth) / 2 - 8)
      const initialX = -Math.min(64, length * .36, room * .8)
      const impactX = Math.min(28, length * .18, room * .6)
      const initialTilt = -12
      const impactTilt = 7
      // Start the entire badge above the clipped About section, including
      // its bottom edge and the extra height introduced by its initial tilt.
      // Using only the wire length leaves the whole badge visible at launch.
      const sectionTop = strap.closest('.about')?.getBoundingClientRect().top
        ?? strap.getBoundingClientRect().top
      const badgeBottom = unit.getBoundingClientRect().bottom
      const tiltClearance = Math.ceil(unit.offsetWidth * Math.sin(Math.abs(initialTilt) * Math.PI / 180)) + 24
      const initialY = Math.min(-length - unit.offsetHeight - tiltClearance,
        sectionTop - badgeBottom - tiltClearance)
      const startedAt = performance.now()
      // A quick gravity-like entrance, then a visible elastic recoil.
      // The card and its attached cable are updated together each frame.
      const dropMs = 450
      const settleMs = 680
      const exponent = 1.75
      // Use a short, bounded elastic extension followed by two distinct
      // upward rebounds. Do not derive frequency from the offscreen drop
      // distance: on a tall badge that made the rebound too fast to see.
      const recoil = [
        { t: 0, y: 0, v: .64 },
        { t: 48, y: 16, v: 0 },
        { t: 188, y: -32, v: 0 },
        { t: 302, y: 7, v: 0 },
        { t: 423, y: -11, v: 0 },
        { t: 520, y: 2.5, v: 0 },
        { t: settleMs, y: 0, v: 0 },
      ]
      // Piecewise cubic Hermite interpolation has matching derivatives
      // at every junction. Positive y stretches the cable; negative y
      // lifts the badge and gives that same cable visible slack.
      const bounceY = (t: number) => {
        const i = recoil.findIndex(p => p.t > t)
        if (i < 1) return 0
        const a = recoil[i - 1], b = recoil[i]
        const span = b.t - a.t
        const u = clamp((t - a.t) / span, 0, 1)
        const u2 = u * u, u3 = u2 * u
        return (2 * u3 - 3 * u2 + 1) * a.y
          + (u3 - 2 * u2 + u) * span * a.v
          + (-2 * u3 + 3 * u2) * b.y
          + (u3 - u2) * span * b.v
      }
      const ease = (t: number) => t * t * (3 - 2 * t)
      drawEntrance(initialX, initialY, initialTilt)
      setShown(true)
      const animate = (now: number) => {
        if (reducedMotion.matches) { finishAttachment(); return }
        const elapsed = Math.max(0, now - startedAt)
        if (elapsed < dropMs) {
          const t = clamp(elapsed / dropMs, 0, 1)
          const fall = Math.pow(t, exponent)
          // Delay the sideways arc until the card is entering the visible
          // section, instead of straightening it before it appears.
          const arc = Math.pow(t, 4) * (5 - 4 * t)
          drawEntrance(initialX + (impactX - initialX) * arc,
            initialY * (1 - fall), initialTilt + (impactTilt - initialTilt) * arc)
        } else {
          const t = elapsed - dropMs
          if (t >= settleMs) {
            drawEntrance(0, 0, 0)
            finishAttachment()
            return
          }
          // Fade the last fraction to zero with zero terminal velocity.
          const taper = 1 - ease(clamp((t - 480) / (settleMs - 480), 0, 1))
          const y = bounceY(t)
          // Start the sideways recoil at the exact landing position and
          // angle, with zero lateral velocity for a seamless handoff.
          const swingFrequency = .014
          const swingDamping = .0065
          const swingEnvelope = Math.exp(-swingDamping * t) * taper
          const swingWave = Math.cos(swingFrequency * t) +
            (swingDamping / swingFrequency) * Math.sin(swingFrequency * t)
          const sway = swingEnvelope * swingWave
          drawEntrance(impactX * sway, y, impactTilt * sway)
        }
        introRaf = requestAnimationFrame(animate)
      }
      introRaf = requestAnimationFrame(animate)
    }


    // Observe the fixed landing point, not the moving card.
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some(e => e.isIntersecting)) return
        io.disconnect()
        beginEntrance()
      },
      { threshold: 0, rootMargin: '-76px 0px -12% 0px' },
    )
    io.observe(landing.current!)

    // The resting SVG does not have a running animation frame. Its pixel
    // coordinates must be recalculated when responsive CSS changes the
    // strap from 150px to 200px, card width, or the column layout.
    const geometryKey = () => [
      document.documentElement.clientWidth, strap.clientWidth, wire.offsetHeight,
      ring.offsetTop, ring.offsetHeight, unit.offsetTop, cardEl.offsetWidth,
    ].join(':')
    let geometry = geometryKey()
    const syncGeometry = () => {
      resizeRaf = 0
      const next = geometryKey()
      const changed = next !== geometry
      geometry = next
      refreshAnchor()
      wireLength = Math.max(1, wire.offsetHeight)
      restRadius = Math.max(1, unit.offsetTop)
      maxPull = Math.max(96, document.documentElement.scrollHeight - anchorPageY + window.innerWidth)
      if (!attached) return // The entrance already reads live dimensions.
      if (changed && (dragging || flight)) {
        // An orientation/layout change invalidates pointer coordinates and
        // the cloned overlay's dimensions. End that gesture safely rather
        // than leaving a detached or off-screen duplicate. The next drag
        // uses the new viewport, with full-document reach as before.
        stopCamera()
        const id = pointerId
        dragging = false
        pointerId = null
        if (id !== null && unit.hasPointerCapture(id)) unit.releasePointerCapture(id)
        document.documentElement.classList.remove('lanyard-drag-active')
        cancelAnimationFrame(raf)
        raf = 0
        running = false
        longReturn = false
        releaseEnergy = 0
        angle = vel = pull = pullVel = cardAngle = cardVel = 0
        endFlight()
      }
      if (flight) {
        flight.style.height = document.documentElement.scrollHeight + 'px'
        flight.style.setProperty('--strap-px', String(wireLength))
      }
      render()
    }
    const queueGeometry = () => {
      if (!resizeRaf) resizeRaf = requestAnimationFrame(syncGeometry)
    }
    const geometryObserver = new ResizeObserver(queueGeometry)
    for (const el of [strap, wire, ring, unit, pivot]) geometryObserver.observe(el)
    const section = strap.closest('.about')
    if (section) geometryObserver.observe(section)
    window.addEventListener('resize', queueGeometry)
    window.addEventListener('orientationchange', queueGeometry)
    window.visualViewport?.addEventListener('resize', queueGeometry)
    document.fonts?.addEventListener('loadingdone', queueGeometry)

    return () => {
      io.disconnect()
      geometryObserver.disconnect()
      window.removeEventListener('resize', queueGeometry)
      window.removeEventListener('orientationchange', queueGeometry)
      window.visualViewport?.removeEventListener('resize', queueGeometry)
      document.fonts?.removeEventListener('loadingdone', queueGeometry)
      cancelAnimationFrame(resizeRaf)
      cancelAnimationFrame(introRaf)
      strap.style.removeProperty('--intro-x')
      strap.style.removeProperty('--intro-y')
      strap.style.removeProperty('--intro-tilt')
      cancelAnimationFrame(raf)
      window.removeEventListener('blur', cancelDrag)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onManualScroll, true)
      window.removeEventListener('touchstart', onManualScroll, true)
      window.removeEventListener('pointerdown', onManualScroll, true)
      window.removeEventListener('scroll', onScroll)
      stopCamera()
      document.documentElement.classList.remove('lanyard-drag-active')
      endFlight()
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
    <div className={`lan lanyard-attachment lanyard-continuous${shown ? ' in' : ''}${ready ? ' attached' : ''}`} ref={wrap}>
      <div>
        <div className="swing" ref={swing}>
          <span className="lanyard-landing" ref={landing} aria-hidden="true" />
          <div className="strap" />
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
              <BrandParts brand={card.role} variant="card" />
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
        .lanyard-continuous.lanyard-flight { position:absolute; top:0; bottom:auto; left:0; right:0; clip-path:none; overflow:hidden; }
        .lanyard-continuous .strap { visibility:hidden!important; }
        .lanyard-continuous.in .lanyard-intro-cable { display:block; }
        .lanyard-continuous .dh { color:#240a0a!important; font-weight:700; font-size:12px; }
        @media(prefers-reduced-motion:reduce) {
          .lanyard-continuous .strap { visibility:visible!important; }
          .lanyard-continuous .lanyard-intro-cable { display:none!important; }
        }
      `}</style>
    </div>
  )
}
