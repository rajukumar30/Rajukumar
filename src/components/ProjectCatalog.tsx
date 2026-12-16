'use client'

import { useState } from 'react'
import type { Project } from '@/types'
import { ProjectCard, ProjectLinks } from './Work'

const categories = ['All', 'Backend', 'Full Stack', 'AI & ML', 'Websites', 'Tools'] as const
type Category = (typeof categories)[number]
const projectCategories: Record<string, Exclude<Category, 'All'>> = {
  'Orvilo': 'Full Stack',
  'JobApplyAI': 'AI & ML',
  'TrackWise': 'Backend',
  'TempShare': 'Full Stack',
  'DSA Journey': 'Full Stack',
  'Silchar Otakus': 'Websites',
  'Website Automation': 'Backend',
  'PlaceExtract': 'Tools',
  'SimpleMemo': 'Tools',
  'Aureon Web Studio': 'Websites',
  'NewsAI': 'Backend',
  'InFace / FRAS': 'AI & ML',
  'E-commerce Platform': 'Full Stack',
  'POS & Inventory': 'Full Stack',
  'CV Extractor': 'Tools',
  'SMS Spam Detection': 'AI & ML',
  'Face Mask Detection': 'AI & ML',
  'OpenAI Summarizer': 'AI & ML',
  'Office Countdown': 'Tools',
  'Interview Scheduling Demo': 'Tools',
}

export default function ProjectCatalog({ projects }: { projects: Project[] }) {
  const [category, setCategory] = useState<Category>('All')
  const visible = projects.filter(p => category === 'All' || projectCategories[p.title] === category)
  const featured = visible.filter(p => !p.compact)
  const more = visible.filter(p => p.compact)

  return (
    <>
      <div className="catalog-controls">
        <div className="catalog-filters" role="group" aria-label="Filter projects by category">
          {categories.map(c => (
            <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
        <p className="catalog-count" role="status">{visible.length} {visible.length === 1 ? 'project' : 'projects'}</p>
      </div>
      {featured.length > 0 && <div className="cards">
        {featured.map(p => <ProjectCard key={p.title} project={p} reveal={false} />)}
      </div>}
      {more.length > 0 && <section className={featured.length ? "project-group" : "catalog-more"} aria-labelledby="catalog-more-heading">
        <h2 id="catalog-more-heading" className="project-group-title">{featured.length ? 'More projects' : 'Projects'}</h2>
        <div className="project-archive">{more.map(p => (
          <article key={p.title} className="project-entry" data-analytics-project={p.title}>
            <span className="project-entry-label">{p.label}</span>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
            <div className="tg">{p.tags.map(t => <span key={t}>{t}</span>)}</div>
            <ProjectLinks project={p} />
          </article>
        ))}</div>
      </section>}
      {!visible.length && <p className="catalog-count">No projects in this category.</p>}
    </>
  )
}
