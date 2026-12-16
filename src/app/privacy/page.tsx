import type { Metadata } from 'next'
import AnalyticsPreference from './AnalyticsPreference'

export const metadata: Metadata = {title:'Privacy | Raju Kumar',description:'How byraju.in measures anonymous website traffic.'}

export default function PrivacyPage() {
  return (
    <main style={{maxWidth:720,margin:'0 auto',padding:'80px 24px',minHeight:'100svh'}}>
      <a href="/" style={{color:'var(--mute)',textDecoration:'underline'}}>Back to portfolio</a>
      <h1 style={{fontSize:'clamp(38px,8vw,64px)',fontFamily:'Outfit,sans-serif',margin:'24px 0'}}>Privacy<span style={{color:'var(--red)'}}>.</span></h1>
      <p style={{marginBottom:16}}>This portfolio uses first-party analytics to understand how often its public pages are opened, which pages are popular and the broad areas visitors come from.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>What is collected</h2>
      <p>Daily aggregate page views, estimated visits, public page paths, traffic-source categories, and approximate country, state/region and city inferred by the hosting platform from network information. We also count clicks on portfolio contact, social and résumé buttons, broad device/browser/operating-system categories, and estimated time with a portfolio page visible. The analytics database does not store raw IP addresses, names, email addresses, GPS coordinates, full referrer URLs, persistent visitor identifiers, raw user-agent strings or tracking across websites. Low-volume city and regional counts are grouped when reporting.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Temporary session activity</h2>
      <p>A random, short-lived browser-tab session ID groups the timestamped opens of public portfolio pages and clicks on portfolio links and contact buttons. Session records include broad device category, approximate network-derived country and city (when available), and estimated visible time. State/region, browser and operating-system categories are not stored in individual session records. City estimates may reflect a network gateway or VPN rather than the visitor’s actual location. Session IDs rotate after 30 minutes of inactivity or 24 hours and are not used to identify a person. Detailed session records are accessible only to the portfolio owner for up to 30 days and expired records are removed during analytics activity or owner report access. Aggregate statistics are retained separately.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Visit notifications</h2>
      <p>When enabled, the portfolio may send a limited notification to the owner’s private inbox via an email delivery provider for a new anonymous session. It includes the visit time, public page, coarse city/state or region/country when available, broad device, browser and operating-system categories, categorized traffic source, and the day’s aggregate session count. It does not include raw IP addresses, names, contact details, session IDs or activity histories. These email copies are separate from the 30-day database retention period. You can disable future analytics using the controls below.</p>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Privacy controls</h2>
      <p>Analytics does not use tracking cookies. A temporary date marker and short-lived random ID in browser-tab session storage estimate visits and group activity. Global Privacy Control and Do Not Track signals are respected. The hosting platform may process standard network data to deliver the site.</p>
      <AnalyticsPreference/>
      <h2 style={{fontSize:20,margin:'24px 0 10px'}}>Questions</h2>
      <p>Contact <a href="mailto:byraju.dev@gmail.com" style={{textDecoration:'underline'}}>byraju.dev@gmail.com</a> for questions about the analytics.</p>
    </main>
  )
}
