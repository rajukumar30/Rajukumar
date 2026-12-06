'use client'

import { useEffect } from 'react'

/**
 * Adds `.in` to every `.rv` element the first time it scrolls into view.
 * Process steps (`.step`) manage their own two-way animation in Process.tsx.
 */
export default function ScrollEffects() {
  useEffect(() => {
    const items = Array.from(document.querySelectorAll('.rv:not(.step)'))
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }),
      { threshold: 0.15 },
    )
    items.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return null
}
