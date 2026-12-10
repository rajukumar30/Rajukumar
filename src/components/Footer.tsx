'use client'

import { useEffect, useRef, useState } from 'react'
import type { SiteContent } from '@/types'
import BrandParts from './BrandParts'

export default function Footer({ footer }: { footer: SiteContent['footer'] }) {
  const [filled, setFilled] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
  const animate = () => {
    if (timer.current !== null) clearTimeout(timer.current)
    setFilled(true)
    timer.current = setTimeout(() => { setFilled(false); timer.current = null }, 750)
  }

  return (
    <div className="end-footer wrap">
      <div className="end-signature">
        <button type="button" className={`end-wordmark${filled ? ' end-wordmark-filled' : ''}`} onClick={animate} aria-label="Animate byraju wordmark">
          <BrandParts brand={footer.bigText} variant="footer" />
        </button>
      </div>
      <div className="end-credit">
        <p>{footer.copyright}</p>
        <p>Designed &amp; developed by me.</p>
      </div>
    </div>
  )
}
