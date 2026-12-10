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

  /** Publishes the dot position + the radius needed to cover the screen as CSS variables. */
  const measureOrigin = useCallback(() => {
    const el = dot.current
    const layer = menuLayer.current
    if (!el || !layer) return
    const r = el.getBoundingClientRect()
    const bounds = layer.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    // Keep the existing global origin for the preloader fallback, but
    // calculate the menu clip in its own fixed layer's coordinates.
    const style = document.documentElement.style
    style.setProperty('--ox', `${x}px`)
    style.setProperty('--oy', `${y}px`)
    const W = bounds.width || window.innerWidth
    const H = bounds.height || window.innerHeight
    const lx = x - bounds.left
    const ly = y - bounds.top
    const radius = Math.ceil(Math.hypot(Math.max(Math.abs(lx), Math.abs(W - lx)),
      Math.max(Math.abs(ly), Math.abs(H - ly)))) + 16
    style.setProperty('--r', `${radius}px`)
    layer.style.setProperty('--menu-x', `${lx}px`)
    layer.style.setProperty('--menu-y', `${ly}px`)
    layer.style.setProperty('--menu-dot-radius', `${Math.min(r.width, r.height) / 2}px`)
    layer.style.setProperty('--menu-cover-radius', `${radius}px`)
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
        document.body.classList.remove('open')
      }
      measureOrigin()
    }
    desktop.addEventListener('change', onDesktop)
    window.addEventListener('resize', measureOrigin)
    window.visualViewport?.addEventListener('resize', measureOrigin)
    const observer = new ResizeObserver(measureOrigin)
    if (dot.current?.parentElement) observer.observe(dot.current.parentElement)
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

  // Lock the underlying page until the circle has contracted. Keep this
  // separate from the visual open state so the header never flashes.
  useLayoutEffect(() => {
    if (open) {
      document.body.classList.add('open')
      measureOrigin()
      return
    }
    if (!document.body.classList.contains('open')) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        window.matchMedia('(min-width: 1024px)').matches) {
      document.body.classList.remove('open')
      return
    }
    const release = () => document.body.classList.remove('open')
    const layer = menuLayer.current
    const onEnd = (e: TransitionEvent) => {
      if (e.target === layer && e.propertyName === 'clip-path') release()
    }
    layer?.addEventListener('transitionend', onEnd)
    const timer = window.setTimeout(release, 790)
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
    measureOrigin()
    setOpen((o) => !o)
  }
  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true })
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
        <button ref={burger} className="burger" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={toggle}>
          <span />
          <span />
          <span />
        </button>
      </header>

      <nav ref={menuLayer} className={`menu${open ? ' is-open' : ''}`} aria-label="Main menu" aria-hidden={!open} inert={!open}>
        <div className="nh">
          <a className="logo" href={homeHref} onClick={close}>
            {brand}
          </a>
          <button ref={closeButton} className="xb" type="button" aria-label="Close menu" onClick={close}>
            <span />
            <span />
          </button>
        </div>
        {menu.map((item, i) => (
          <a key={item.href} className="l" style={cssVars({ '--k': i })} href={item.href} onClick={close}>
            {item.label}
          </a>
        ))}
        <div className="hm" style={cssVars({ '--k': menu.length })}>
          <a className="btn k" href="#contact" onClick={close}>
            {cta}
          </a>
        </div>
      </nav>
    </>
  )
}
