import type { Metadata } from 'next'
import { getSite } from '@/lib/content'
import Header from '@/components/Header'
import Contact from '@/components/Contact'
import Footer from '@/components/Footer'
import styles from './resume.module.css'

export const metadata: Metadata = {
  title: 'Resume | Raju Kumar',
  description: 'View and download Raju Kumar’s software engineering resume.',
}

const PDF = '/Raju_Kumar_Resume.pdf'
const PREVIEW = '/resume-preview.png'

export default function ResumePage() {
  const site = getSite()
  const homeLinks = (links: typeof site.menu) => links.map(link => ({
    ...link,
    href: link.href.startsWith('#') && link.href !== '#contact' ? '/' + link.href : link.href,
  }))
  return (
    <>
      <Header brand={site.brand.name} menu={homeLinks(site.menu)} cta={site.cta.label} homeHref="/" />
      <main className={styles.page} id="top">
        <div className={styles.content}>
          <a href="/" className={styles.back}>Back to home</a>
          <div className={styles.heading}>
            <div>
              <h1>My Resume<span>.</span></h1>
              <p>Raju Kumar · Software Engineer</p>
            </div>
            <div className={styles.actions}>
              <a className={styles.secondary} href={PDF} data-analytics-action="resume_open" target="_blank" rel="noopener noreferrer">Open PDF</a>
              <a className={styles.download} href={PDF} download="Raju_Kumar_Resume.pdf" data-analytics-action="resume_download">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12m-4-4 4 4 4-4M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
                </svg>
                Download PDF
              </a>
            </div>
          </div>
          <div className={styles.document}>
            <div className={styles.filebar}>
              <span>Raju_Kumar_Resume.pdf</span>
              <span>1 page · PDF</span>
            </div>
            <object className={styles.pdf} data={PDF + '#view=FitH'} type="application/pdf" aria-label="Raju Kumar’s resume PDF">
              <a href={PDF} data-analytics-action="resume_open" target="_blank" rel="noopener noreferrer"><img src={PREVIEW} width={1370} height={1937} alt="Resume preview. Open the PDF to read the full text and access clickable links." /></a>
            </object>
            <a href={PDF} data-analytics-action="resume_open" target="_blank" rel="noopener noreferrer" className={styles.mobilePreview} aria-label="Open full-size resume PDF">
              <img src={PREVIEW} width={1370} height={1937} alt="Raju Kumar’s single-page software engineer resume. Tap to open the full PDF." />
            </a>
          </div>
        </div>
      </main>
      <footer className="site-end">
        <Contact contact={site.contact} links={homeLinks(site.footer.links)} />
        <Footer footer={site.footer} />
      </footer>
    </>
  )
}
