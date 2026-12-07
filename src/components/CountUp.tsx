'use client'

import { useEffect, useRef } from 'react'

/** Counts from 0 to `value` the first time it is visible. Server-renders the final value. */
export default function CountUp({ value, decimals = 0, since, sinceUnit = "years" }: { value: number; decimals?: number; since?: string; sinceUnit?: "years" | "months" }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current!
    const start = since ? Date.parse(since) : NaN
    const target = Number.isFinite(start) ? Math.max(0, (Date.now() - start) / ((sinceUnit === "months" ? 365.2425 / 12 : 365.2425) * 86400000)) : value
    el.textContent = target.toFixed(decimals)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const t0 = performance.now()
        const step = (t: number) => {
          const p = Math.min((t - t0) / 1300, 1)
          el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(decimals)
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
  }, [value, decimals, since, sinceUnit])
  return <span ref={ref}>{value.toFixed(decimals)}</span>
}
