'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { PUBLIC_PAGES, referrerSource, type PublicPage } from '@/lib/analytics-model'

export default function TrafficAnalytics() {
  const path = usePathname()
  const lastSent = useRef<string | null>(null)
  useEffect(() => {
    if (!PUBLIC_PAGES.includes(path as PublicPage)) { lastSent.current = null; return }
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (nav.globalPrivacyControl || nav.doNotTrack === '1') return
    if (lastSent.current === path) return

    // Analytics never blocks rendering or the portfolio animations.
    const timer = window.setTimeout(() => {
      if (lastSent.current === path) return
      lastSent.current = path
      const date = new Date().toISOString().slice(0,10)
      let visit = false
      try {
        // The value is only the date, not a tracking identifier.
        visit = sessionStorage.getItem('byraju.analytics.day') !== date
        if (visit) sessionStorage.setItem('byraju.analytics.day', date)
      } catch {
        // Storage disabled: page views still count; we don't guess at visitors.
      }
      const source = referrerSource(document.referrer, location.hostname)
      void fetch('/api/analytics/collect', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({page:path,visit,source}), keepalive:true, credentials:'same-origin',
      }).catch(() => { /* Analytics failure never affects visitors. */ })
    }, 850)
    return () => window.clearTimeout(timer)
  }, [path])
  return null
}
