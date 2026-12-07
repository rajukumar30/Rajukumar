import type { SiteContent } from '@/types'
import { cssVars } from '@/lib/utils'
import Star from './Star'
import Lanyard from './Lanyard'
import SplitText from './SplitText'
import Rich from './Rich'
import CountUp from './CountUp'
import { techIcons } from './Icons'

const STARS: Record<string, string>[] = [
  { top: '150px', left: '6%', '--s': '30px', animationDelay: '-0s' },
  { top: '90px', right: '10%', '--s': '24px', animationDelay: '-1.2s' },
  { top: '420px', right: '5%', '--s': '36px', animationDelay: '-2.2s' },
]

export default function About({ about, card }: { about: SiteContent['about']; card: SiteContent['card'] }) {
  return (
    <section className="about" id="about">
      {STARS.map((s, i) => (
        <Star key={i} style={cssVars(s)} />
      ))}
      <div className="wrap grid">
        <Lanyard card={card} />
        <div className="rv">
          <h2 aria-label={about.title}>
            <SplitText text={about.title} />
          </h2>
          <p>
            <Rich text={about.intro} />
          </p>
          {about.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          <div className="stats">
            {about.stats.map((s, i) => (
              <div className="stat rv" key={i}>
                <b>
                  {s.value !== undefined ? (
                    <>
                      <CountUp value={s.value} decimals={s.decimals} since={s.since} sinceUnit={s.sinceUnit} />
                      {s.suffix}
                    </>
                  ) : (
                    s.text
                  )}
                </b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className="tech rv" id="skills">
            <span className="lab">{about.techTitle.toUpperCase()}</span>
            <div className="ti">
              {about.tech.map((t, i) => (
                <figure key={t.label} style={cssVars({ '--i': i })}>
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    {techIcons[t.icon] ?? techIcons.services}
                  </svg>
                  <figcaption>{t.label}</figcaption>
                </figure>
              ))}
            </div>
            <Star style={cssVars({ right: '4%', top: '-8px', '--s': '12px' })} />
            <p className="also">{about.also}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
