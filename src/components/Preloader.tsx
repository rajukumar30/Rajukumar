'use client'

import { useEffect, useState } from 'react'

/**
 * Intro screen: the name fills white, then the red screen shrinks into the
 * header's red dot (origin set by Header.tsx via --ox/--oy/--r). Adds `body.go`
 * when the exit starts so the hero animations play in sync.
 */
export default function Preloader({ name }: { name: string }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const go = window.setTimeout(() => document.body.classList.add('go'), 1950)
    const remove = window.setTimeout(() => setGone(true), 3200)
    return () => {
      clearTimeout(go)
      clearTimeout(remove)
    }
  }, [])
  if (gone) return null
  return (
    <div className="pre" aria-hidden="true">
      <span data-t={name}>{name}</span>
    </div>
  )
}
