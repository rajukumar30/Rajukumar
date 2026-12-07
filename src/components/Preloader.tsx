'use client'

import { useLayoutEffect, useRef, useState } from 'react'

const HERO_START = 2050
const INTRO_END = 2950

/** A single brand dot becomes the red screen, then contracts into the header dot. */
export default function Preloader({ brand }: { brand: string }) {
  const [gone, setGone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const word = brand.replace(/\.$/, '')

  useLayoutEffect(() => {
    if (gone) return
    const layer = root.current
    const logo = mark.current
    const source = dot.current
    if (!layer || !logo || !source) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Play the introduction on every full page load, including hash URLs.
    // Leave native fragment scrolling intact underneath the fixed overlay.
    if (motion.matches) {
      document.body.classList.add('go')
      setGone(true)
      return
    }

    let active = true
    const target = document.querySelector<HTMLElement>('header .logo i')
    const measure = () => {
      if (!active) return
      const bounds = layer.getBoundingClientRect()
      const width = bounds.width
      const height = bounds.height
      // offset geometry stays stable even during the logo's scale animation.
      // The expansion begins after the mark has finished its 3.5% push-in.
      const scale = 1.035
      const cx = logo.offsetWidth / 2
      const cy = logo.offsetHeight / 2
      const x = logo.offsetLeft + cx + (source.offsetLeft + source.offsetWidth / 2 - cx) * scale
      const y = logo.offsetTop + cy + (source.offsetTop + source.offsetHeight / 2 - cy) * scale
      const end = target?.getBoundingClientRect()
      const tx = end ? end.left + end.width / 2 - bounds.left : 144
      const ty = end ? end.top + end.height / 2 - bounds.top : 36
      const cover = (a: number, b: number) =>
        Math.ceil(Math.hypot(Math.max(Math.abs(a), Math.abs(width - a)), Math.max(Math.abs(b), Math.abs(height - b)))) + 16
      const vars = {
        '--sig-x': x, '--sig-y': y,
        '--sig-start': source.offsetWidth * scale / 2,
        '--sig-cover': cover(x, y),
        '--sig-tx': tx, '--sig-ty': ty,
        '--sig-target-cover': cover(tx, ty),
        '--sig-target-radius': end ? Math.min(end.width, end.height) / 2 : 4,
      }
      for (const [key, value] of Object.entries(vars)) layer.style.setProperty(key, `${value}px`)
    }

    const finish = () => {
      document.body.classList.add('go')
      setGone(true)
    }
    const onMotion = () => { if (motion.matches) finish() }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') finish() }

    measure()
    layer.classList.add('signature-ready')
    const observer = new ResizeObserver(measure)
    observer.observe(layer)
    observer.observe(logo)
    if (target?.parentElement) observer.observe(target.parentElement)
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    motion.addEventListener('change', onMotion)
    window.addEventListener('keydown', onKey)
    const go = window.setTimeout(() => document.body.classList.add('go'), HERO_START)
    const remove = window.setTimeout(finish, INTRO_END)

    return () => {
      active = false
      clearTimeout(go)
      clearTimeout(remove)
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
      motion.removeEventListener('change', onMotion)
      window.removeEventListener('keydown', onKey)
      layer.classList.remove('signature-ready')
    }
  }, [gone])

  if (gone) return null
  return (
    <div className="pre signature-pre" ref={root} aria-hidden="true">
      <div className="signature-black">
        <div className="signature-mark" ref={mark}>
          <span className="signature-by">{word.slice(0, 2)}</span>
          <span className="signature-name">{word.slice(2)}</span>
          <span className="signature-dot" ref={dot}><b /></span>
        </div>
      </div>
      <div className="signature-wipe" />
    </div>
  )
}
