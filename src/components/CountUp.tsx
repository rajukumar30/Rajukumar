'use client'

import { useEffect, useRef } from 'react'

/** Counts from 0 to `value` the first time it is visible. Server-renders the final value. */
export default function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current!
    let raf = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const t0 = performance.now()
        const step = (t: number) => {
          const p = Math.min((t - t0) / 1300, 1)
          el.textContent = (value * (1 - Math.pow(1 - p, 3))).toFixed(decimals)
          if (p < 1) raf = requestAnimationFrame(step)
        }
        raf = requestAnimationFrame(step)
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [value, decimals])
  return <span ref={ref}>{value.toFixed(decimals)}</span>
}
