export interface Link { label: string; href: string }

export interface Stat {
  /** Numeric value that counts up when scrolled into view. Use `text` for static values. */
  value?: number
  /** Optional ISO date for a live elapsed-years statistic. */
  since?: string
  sinceUnit?: "years" | "months"
  decimals?: number
  suffix?: string
  text?: string
  label: string
}

export interface Project {
  art: 'performance' | 'invoice' | 'migration' | 'microservices'
  label: string
  title: string
  text: string
  tags: string[]
  footerLeft: string
  footerRight: string
  cover?: string
  compact?: boolean
  links?: Link[]
}

export interface ExperienceItem {
  period: string
  title: string
  org: string
  current?: boolean
  bullets?: string[]
  tags?: string[]
}

export interface SiteContent {
  meta: { title: string; description: string; themeColor: string; favicon: string }
  brand: { name: string; photo: string; photoAlt: string }
  menu: Link[]
  cta: { label: string }
  hero: {
    tag: string
    titlePrefix: string
    titleHighlight: string
    lead: string
    primaryCta: Link
    secondaryCta: Link
    reel: { playLabel: string; pauseLabel: string; durationMs: number; captions: string[] }
  }
  about: {
    title: string
    /** Wrap text in **double asterisks** to make it bold. */
    intro: string
    paragraphs: string[]
    stats: Stat[]
    techTitle: string
    tech: { icon: string; label: string }[]
    also: string
  }
  card: { label: string; role: string; name: string; title: string; id: string; hint: string }
  process: { pill: string; title: string; subtitle: string; closing: string; steps: { title: string; text: string }[] }
  projects: { tag: string; title: string; tagline: string; items: Project[] }
  experience: { tag: string; title: string; items: ExperienceItem[] }
  marquee: string[]
  contact: {
    available: string
    title: string
    text: string
    email: string
    phone: string
    phoneDisplay: string
    linkedin: string
    linkedinLabel: string
    github: string
    githubLabel: string
    instagram?: string
    handwritten: string
    location: string
  }
  footer: { tagline: string; links: Link[]; bigText: string; copyright: string; expertise: string[]; projectTitle: string; projectLink: string; statusTitle: string }
}

export interface ThemeConfig {
  colors: { primary: string; background: string; text: string; muted: string; card: string; line: string }
  paper: Record<'light' | 'dark', { background: string; text: string; muted: string }>
}
