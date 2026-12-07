'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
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

  /** Publishes the dot position + the radius needed to cover the screen as CSS variables. */
  const measureOrigin = useCallback(() => {
    const el = dot.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const W = window.innerWidth
    const H = window.innerHeight
    const radius = Math.ceil(Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y))) + 6
    const style = document.documentElement.style
    style.setProperty('--ox', `${x}px`)
    style.setProperty('--oy', `${y}px`)
    style.setProperty('--r', `${radius}px`)
  }, [])

  useEffect(() => {
    measureOrigin()
    const onScroll = () => setScrolled(window.scrollY > 60)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    onScroll()
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onDesktop = () => { if (desktop.matches) setOpen(false) }
    desktop.addEventListener('change', onDesktop)
    window.addEventListener('resize', measureOrigin)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)
    document.fonts?.ready.then(measureOrigin)
    return () => {
      desktop.removeEventListener('change', onDesktop)
      window.removeEventListener('resize', measureOrigin)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
    }
  }, [measureOrigin])

  useEffect(() => {
    document.body.classList.toggle('open', open)
    return () => document.body.classList.remove('open')
  }, [open])

  const close = () => {
    document.body.classList.remove('open')
    setOpen(false)
  }
  const toggle = () => {
    measureOrigin()
    setOpen((o) => !o)
  }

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
        <button className="burger" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={toggle}>
          <span />
          <span />
          <span />
        </button>
      </header>

      <nav className="menu" aria-label="Main menu" aria-hidden={!open}>
        <div className="nh">
          <a className="logo" href={homeHref} onClick={close}>
            {brand}
          </a>
          <button className="xb" type="button" aria-label="Close menu" onClick={close}>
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
