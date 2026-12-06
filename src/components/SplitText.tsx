import { cssVars } from '@/lib/utils'

/** Splits a heading into letters so each can animate in with a stagger (see .ch in globals.css). */
export default function SplitText({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="ch" style={cssVars({ '--i': i })} aria-hidden="true">
          {ch}
        </span>
      ))}
    </>
  )
}
