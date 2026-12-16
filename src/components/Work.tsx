import type { SiteContent } from '@/types'
import { ProjectArt } from './Icons'

export function ProjectLinks({ project }: { project: SiteContent['projects']['items'][number] }) {
  if (!project.links?.length) return null
  return <div className="project-links">{project.links.map(link => (
    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
  ))}</div>
}

export function ProjectCard({ project: p, reveal = true }: { project: SiteContent['projects']['items'][number]; reveal?: boolean }) {
  return (
    <article className={reveal ? "pc rv" : "pc"} data-analytics-project={p.title}>
      <div className="pi2">
        {p.cover ? <div className="project-cover" aria-hidden="true"><span>{p.cover}</span><i /></div> : <ProjectArt name={p.art} />}
        <span className="lbl">{p.label}</span>
      </div>
      <div className="pb">
        <h3>{p.title}</h3>
        <p>{p.text}</p>
        <div className="tg">{p.tags.map(t => <span key={t}>{t}</span>)}</div>
        <ProjectLinks project={p} />
        <div className="pf2"><span>{p.footerLeft}</span><span>{p.footerRight}</span></div>
      </div>
    </article>
  )
}

export default function Work({ projects, experience }: { projects: SiteContent['projects']; experience: SiteContent['experience'] }) {
  const featured = ['Orvilo', 'JobApplyAI', 'TrackWise']
    .flatMap(title => projects.items.filter(p => p.title === title && p.footerLeft !== 'DIGIT INSURANCE'))
  return (
    <section className="work" id="work">
      <div className="wrap">
        <span className="tag">{projects.tag}</span>
        <h2 className="rv">{projects.title}</h2>
        <div className="selected-intro">
          <p className="it rv">{projects.tagline}</p>
          <p className="selected-note rv">Always building, always learning.</p>
        </div>
        <div className="cards home-project-cards">{featured.map(p => <ProjectCard key={p.title} project={p} />)}</div>
        <div className="project-all-action">
          <a className="project-all-link" href="/projects">View All Projects</a>
        </div>

        <div className="xp" id="experience">
          <span className="tag">{experience.tag}</span>
          <h2 className="rv">{experience.title}</h2>
          <div className="xl">
            {experience.items.map((x) => (
              <article className={`xc rv${x.current ? ' now' : ''}`} key={x.title + x.org}>
                {x.current && <span className="badge">● Now</span>}
                <small>{x.period}</small>
                <h3>{x.title}</h3>
                <b>{x.org}</b>
                {x.bullets && (
                  <ul>
                    {x.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {x.tags && (
                  <div className="tg">
                    {x.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
