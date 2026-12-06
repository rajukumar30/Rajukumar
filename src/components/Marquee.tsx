import { Fragment } from 'react'

export default function Marquee({ items }: { items: string[] }) {
  const loop = [...items, ...items] // doubled so the -50% translate loops seamlessly
  return (
    <div className="mq w2" aria-hidden="true">
      <div>
        {loop.map((t, i) => (
          <Fragment key={i}>
            {t}
            <span>●</span>
          </Fragment>
        ))}
      </div>
    </div>
  )
}
