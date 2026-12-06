import { Fragment } from 'react'

/** Renders **bold** segments from plain strings so content stays editable as text. */
export default function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : <Fragment key={i}>{part}</Fragment>))}
    </>
  )
}
