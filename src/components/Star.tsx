import type { CSSProperties } from 'react'

/** Decorative 4-point sparkle (uses the <symbol id="sp"> defined in layout.tsx). */
export default function Star({ style }: { style: CSSProperties }) {
  return (
    <svg className="star" viewBox="0 0 100 100" style={style} aria-hidden="true">
      <use href="#sp" />
    </svg>
  )
}
