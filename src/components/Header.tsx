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
  const [visible, setVisible] = useState(false)

  /** Publishes the dot position + the radius needed to cover the screen as CSS variables. */
  const measureOrigin = useCallback(() => {
    const el = dot.current
    const layer = menuLayer.current
    if (!el || !layer) return
    const r = el.getBoundingClientRect()
    const bounds = layer.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    // Menu measurements stay local. The preloader owns its own geometry.
    const W = bounds.width || window.innerWidth
    const H = bounds.height || window.innerHeight
    const lx = x - bounds.left
    const ly = y - bounds.top
    const radius = Math.ceil(Math.hypot(Math.max(Math.abs(lx), Math.abs(W - lx)),
      Math.max(Math.abs(ly), Math.abs(H - ly)))) + 16
    layer.style.setProperty('--menu-x', `${lx}px`)
    layer.style.setProperty('--menu-y', `${ly}px`)
    layer.style.setProperty('--menu-dot-radius', `${Math.min(r.width, r.height) / 2}px`)
    layer.style.setProperty('--menu-cover-radius', `${radius}px`)
    // Position the black logo and close icon using the actual white header
    // geometry. The single parent clip-path reveals the identical lettering
    // pixel by pixel; no colour or opacity timing is required.
    const logoBounds = el.parentElement?.getBoundingClientRect()
    const buttonBounds = burger.current?.getBoundingClientRect()
    const headerBounds = el.closest('header')?.getBoundingClientRect()
    if (logoBounds) {
      layer.style.setProperty('--menu-logo-left', `${logoBounds.left - bounds.left}px`)
      layer.style.setProperty('--menu-logo-top', `${logoBounds.top - bounds.top}px`)
      layer.style.setProperty('--menu-logo-width', `${logoBounds.width}px`)
      layer.style.setProperty('--menu-logo-height', `${logoBounds.height}px`)
    }
    if (buttonBounds) {
      layer.style.setProperty('--menu-button-left', `${buttonBounds.left - bounds.left}px`)
      layer.style.setProperty('--menu-button-top', `${buttonBounds.top - bounds.top}px`)
      layer.style.setProperty('--menu-button-width', `${buttonBounds.width}px`)
      layer.style.setProperty('--menu-button-height', `${buttonBounds.height}px`)
    }
    if (headerBounds) layer.style.setProperty('--menu-header-height', `${headerBounds.height}px`)
  }, [])

  useEffect(() => {
    measureOrigin()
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
        setVisible(false)
        pendingHref.current = null
        document.body.classList.remove('open')
      }
      measureOrigin()
    }
    desktop.addEventListener('change', onDesktop)
    window.addEventListener('resize', measureOrigin)
    window.visualViewport?.addEventListener('resize', measureOrigin)
    const observer = new ResizeObserver(measureOrigin)
    if (dot.current?.parentElement) observer.observe(dot.current.parentElement)
    const originalHeader = dot.current?.closest('header')
    if (originalHeader) observer.observe(originalHeader)
    if (burger.current) observer.observe(burger.current)
    if (menuLayer.current) observer.observe(menuLayer.current)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    document.fonts?.ready.then(measureOrigin)
    return () => {
      desktop.removeEventListener('change', onDesktop)
      window.removeEventListener('resize', measureOrigin)
      window.visualViewport?.removeEventListener('resize', measureOrigin)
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
      measureOrigin()
      setVisible(true)
      return
    }
    if (!document.body.classList.contains('open')) {
      setVisible(false)
      return
    }
    const release = () => {
      document.body.classList.remove('open')
      setVisible(false)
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
    const timer = window.setTimeout(release, 560)
    return () => {
      window.clearTimeout(timer)
      layer?.removeEventListener('transitionend', onEnd)
    }
  }, [open, measureOrigin])

  useEffect(() => () => { document.body.classList.remove('open') }, [])

  const close = () => {
    if (menuLayer.current?.contains(document.activeElement)) burger.current?.focus({ preventScroll: true })
    measureOrigin()
    setOpen(false)
  }
  const toggle = () => {
    pendingHref.current = null
    measureOrigin()
    setOpen((o) => !o)
  }
  const navigate = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    pendingHref.current = href
    close()
  }
  useEffect(() => {
    if (open && document.activeElement === burger.current) {
      closeButton.current?.focus({ preventScroll: true })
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
        <a className="desktop-hire" href="#contact">{cta}</a>
        <button ref={burger} className="burger" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={toggle}>
          <span />
          <span />
          <span />
        </button>
      </header>

      <nav id="mobile-menu" ref={menuLayer} className={`menu${open ? ' is-open' : ''}${visible ? ' is-visible' : ''}`} aria-label="Main menu" aria-hidden={!open} inert={!open}>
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
          <a className="btn k" href="#contact" onClick={(event) => navigate(event, '#contact')}>
            {cta}
          </a>
        </div>
      </nav>
    </>
  )
}
