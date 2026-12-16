'use client'

import { useEffect, useRef, useState } from 'react'
import type { SiteContent } from '@/types'

export default function Footer({ footer }: { footer: SiteContent['footer'] }) {
  const [filled, setFilled] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
  const animate = () => {
    if (timer.current !== null) clearTimeout(timer.current)
    setFilled(true)
    timer.current = setTimeout(() => { setFilled(false); timer.current = null }, 750)
  }

  const brand = footer.bigText.replace(/\.$/, '')

  return (
    <div className="end-footer wrap">
      <div className="end-signature">
        <button type="button" className={`end-wordmark${filled ? ' end-wordmark-filled' : ''}`} onClick={animate} aria-label="Animate byraju wordmark">
          <span className="end-brand-by">{brand.slice(0, 2)}</span><span className="end-brand-name">{brand.slice(2)}</span><span className="end-brand-dot">.</span>
        </button>
      </div>
      <div className="end-credit">
        <p>{footer.copyright}</p>
        <p>Customized &amp; developed by me. <a href="/privacy" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>Privacy</a></p>
      </div>
    </div>
  )
}

