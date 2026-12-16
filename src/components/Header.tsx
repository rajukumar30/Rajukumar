'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Link } from '@/types'
import { cssVars } from '@/lib/utils'

interface Props {
  brand: string
  menu: Link[]
  cta: string
  homeHref?: string
}

/**
 * Fixed header + full-screen menu. The menu circle grows out of the red dot
 * next to the logo and shrinks back into it. A black copy of the logo and the X
 * lives inside the menu so the circle itself reveals them (no colour fades).
 */
export default function Header({ brand, menu, cta, homeHref = "#top" }: Props) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const dot = useRef<HTMLElement>(null)
  const menuLayer = useRef<HTMLElement>(null)
  const burger = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const pendingHref = useRef<string | null>(null)
  const geometry = useRef<Record<string, string>>({})

  /** Publishes the dot position + the radius needed to cover the screen as CSS variables. */
  const measureOrigin = useCallback(() => {
    const el = dot.current
    const layer = menuLayer.current
    if (!el || !layer) return
    // Read all geometry before writing any styles. Cache values so resize
    // notifications that do not change the layout do not invalidate it.
    if (window.matchMedia('(min-width: 1024px)').matches) return
    const r = el.getBoundingClientRect()
    const bounds = layer.getBoundingClientRect()
    const logoBounds = el.parentElement?.getBoundingClientRect()
    const buttonBounds = burger.current?.getBoundingClientRect()
    const headerBounds = el.closest('header')?.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const lx = r.left + r.width / 2 - bounds.left
    const ly = r.top + r.height / 2 - bounds.top
    const radius = Math.ceil(Math.hypot(
      Math.max(Math.abs(lx), Math.abs(bounds.width - lx)),
      Math.max(Math.abs(ly), Math.abs(bounds.height - ly))
    )) + 16
    const values: Record<string, number> = {
      '--menu-x': lx,
      '--menu-y': ly,
      '--menu-dot-radius': Math.min(r.width, r.height) / 2,
      '--menu-cover-radius': radius,
    }
    if (logoBounds) {
      values['--menu-logo-left'] = logoBounds.left - bounds.left
      values['--menu-logo-top'] = logoBounds.top - bounds.top
      values['--menu-logo-width'] = logoBounds.width
      values['--menu-logo-height'] = logoBounds.height
    }
    if (buttonBounds) {
      values['--menu-button-left'] = buttonBounds.left - bounds.left
      values['--menu-button-top'] = buttonBounds.top - bounds.top
      values['--menu-button-width'] = buttonBounds.width
      values['--menu-button-height'] = buttonBounds.height
    }
    if (headerBounds) values['--menu-header-height'] = headerBounds.height
    for (const [key, number] of Object.entries(values)) {
      const value = `${number}px`
      if (geometry.current[key] !== value) {
        layer.style.setProperty(key, value)
        geometry.current[key] = value
      }
    }
  }, [])

  useLayoutEffect(() => {
    measureOrigin()
  }, [measureOrigin])

  useEffect(() => {
    let frame = 0
    let active = true
    const scheduleMeasure = () => {
      if (!active || frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        measureOrigin()
      })
    }
    scheduleMeasure()
    const onScroll = () => setScrolled(window.scrollY > 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (menuLayer.current?.contains(document.activeElement)) burger.current?.focus({ preventScroll: true })
      setOpen(false)
    }
    onScroll()
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onDesktop = () => {
      if (desktop.matches) {
        setOpen(false)
        pendingHref.current = null
        document.body.classList.remove('open')
      }
      scheduleMeasure()
    }
    desktop.addEventListener('change', onDesktop)
    window.addEventListener('resize', scheduleMeasure)
    window.visualViewport?.addEventListener('resize', scheduleMeasure)
    const observer = new ResizeObserver(scheduleMeasure)
    if (dot.current?.parentElement) observer.observe(dot.current.parentElement)
    const originalHeader = dot.current?.closest('header')
    if (originalHeader) observer.observe(originalHeader)
    if (burger.current) observer.observe(burger.current)
    if (menuLayer.current) observer.observe(menuLayer.current)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    document.fonts?.ready.then(scheduleMeasure)
    return () => {
      active = false
      window.cancelAnimationFrame(frame)
      desktop.removeEventListener('change', onDesktop)
      window.removeEventListener('resize', scheduleMeasure)
      window.visualViewport?.removeEventListener('resize', scheduleMeasure)
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
    }
  }, [measureOrigin])

  // Keep the original preloader/header arrangement. The menu alone owns
  // its transition state and scroll lock; CSS handles the visual choreography.
  useLayoutEffect(() => {
    const layer = menuLayer.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const desktop = window.matchMedia('(min-width: 1024px)').matches
    if (open && !desktop) {
      document.body.classList.add('open')
      return
    }
    if (!document.body.classList.contains('open')) return
    const release = () => {
      document.body.classList.remove('open')
      const href = pendingHref.current
      pendingHref.current = null
      if (href) {
        if (href.startsWith('#')) {
          if (href === '#top') {
            history.pushState(null, '', href)
            window.scrollTo({top:0,behavior:reduced?'instant':'smooth'})
          } else {
            const destination = document.getElementById(href.slice(1))
            if (destination) {
              history.pushState(null, '', href)
              destination.scrollIntoView({behavior:reduced?'instant':'smooth'})
            } else location.hash = href
          }
        } else window.location.assign(href)
      }
    }
    if (reduced || desktop) { release(); return }
    const onEnd = (event: TransitionEvent) => {
      if (event.target === layer && event.propertyName === 'clip-path') release()
    }
    layer?.addEventListener('transitionend', onEnd)
    const timer = window.setTimeout(release, 510)
    return () => {
      window.clearTimeout(timer)
      layer?.removeEventListener('transitionend', onEnd)
    }
  }, [open, measureOrigin])

  useEffect(() => () => { document.body.classList.remove('open') }, [])

  const close = () => {
    if (menuLayer.current?.contains(document.activeElement)) burger.current?.focus({ preventScroll: true })
    setOpen(false)
  }
  const toggle = () => {
    pendingHref.current = null
    // Geometry is ready before the tap. No forced layout at animation start.
    setOpen((o) => !o)
  }
  const navigate = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    pendingHref.current = href
    close()
  }
  useEffect(() => {
    if (!open || document.activeElement !== burger.current) return
    // Transfer keyboard focus after the reveal, not during its first frame.
    // Touch users do not need a scripted focus change.
    if (!burger.current?.matches(':focus-visible')) return
    const layer = menuLayer.current
    const focusClose = () => closeButton.current?.focus({ preventScroll: true })
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      focusClose()
      return
    }
    const onEnd = (event: TransitionEvent) => {
      if (event.target === layer && event.propertyName === 'clip-path') focusClose()
    }
    layer?.addEventListener('transitionend', onEnd)
    const timer = window.setTimeout(focusClose, 490)
    return () => {
      window.clearTimeout(timer)
      layer?.removeEventListener('transitionend', onEnd)
    }
  }, [open])

  return (
    <>
      <header className={scrolled ? 'sc' : undefined}>
        <a href={homeHref} className="logo" onClick={close}>
          {brand}
          <i ref={dot} />
        </a>
        <nav className="desktop-nav" aria-label="Desktop navigation">
          {menu.map(item => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <a className="desktop-hire" href="#contact" data-analytics-action="hire_me">{cta}</a>
        <button ref={burger} className="burger" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={toggle}>
          <span />
          <span />
          <span />
        </button>
      </header>

      <nav id="mobile-menu" ref={menuLayer} className={`menu${open ? ' is-open' : ''}`} aria-label="Main menu" aria-hidden={!open} inert={!open}>
        <div className="nh">
          <a className="logo" href={homeHref} onClick={(event) => navigate(event, homeHref)}>
            {brand}
            <i aria-hidden="true" />
          </a>
          <button ref={closeButton} className="xb" type="button" aria-label="Close menu" onClick={close}>
            <span />
            <span />
          </button>
        </div>
        {menu.map((item, i) => (
          <a key={item.href} className="l" style={cssVars({ '--k': i })} href={item.href} onClick={(event) => navigate(event, item.href)}>
            {item.label}
          </a>
        ))}
        <div className="hm" style={cssVars({ '--k': menu.length })}>
          <a className="btn k" href="#contact" data-analytics-action="hire_me" onClick={(event) => navigate(event, '#contact')}>
            {cta}
          </a>
        </div>
      </nav>
    </>
  )
}
