'use client'

import { useState } from 'react'

export default function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Fallback for browsers / contexts without the async clipboard API
      const area = document.createElement('textarea')
      area.value = text
      document.body.appendChild(area)
      area.select()
      try {
        document.execCommand('copy')
      } catch {}
      area.remove()
    }
    setDone(true)
    setTimeout(() => setDone(false), 1800)
  }

  return (
    <button className="cp" type="button" onClick={copy}>
      {done ? 'Copied ✓' : 'Copy'}
    </button>
  )
}
