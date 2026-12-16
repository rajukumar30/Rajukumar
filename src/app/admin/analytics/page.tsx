import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { configured, COOKIE, verifySession } from '@/lib/analytics-auth'
import { getAnalytics } from '@/lib/analytics-db'
import styles from './analytics.module.css'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const metadata: Metadata = {
  title:'Private Analytics | byraju.',
  robots:{index:false,follow:false,nocache:true},
}
type Props = {searchParams: Promise<{days?: string; error?: string}>}
type Bucket = {name:string;views:number;visits:number}
const PAGE_NAMES: Record<string,string> = {'/':'Home','/projects':'Projects','/resume':'Resume'}
const fmt = (n:number) => n.toLocaleString('en-IN')

function Logo() {
  return <a className={styles.logo} href="/">byraju<span>.</span></a>
}
function Panel({title, items, metric='views'}:{title:string;items:Bucket[];metric?:'views'|'visits'}) {
  const shown = items.slice(0,12)
  const max = Math.max(1,...shown.map(r=>r[metric]))
  return <section className={styles.card}>
    <div className={styles.panelTitle}><h2>{title}</h2><span>{metric === 'views' ? 'Page views' : 'Est. visits'}</span></div>
    {shown.length ? <div className={styles.ranks}>
      {shown.map(row=><div className={styles.rank} key={row.name}>
        <div><span>{PAGE_NAMES[row.name] ?? row.name}</span><strong>{fmt(row[metric])}</strong></div>
        <div className={styles.track}><span style={{width:`${row[metric]/max*100}%`}} /></div>
      </div>)}
    </div> : <p className={styles.empty}>No data for this period.</p>}
    {items.length>12 && <p className={styles.note}>Showing top 12.</p>}
  </section>
}
function Login({error}:{error?:string}) {
  const errors: Record<string,string> = {invalid:'Incorrect password. Try again.',limited:'Too many login attempts. Please wait 10 minutes.',unavailable:'Analytics is temporarily unavailable.'}
  return <main className={styles.loginPage}>
    <Logo/>
    <section className={styles.login}>
      <div className={styles.lock} aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>
      </div>
      <h1>Private analytics<span>.</span></h1>
      <p>Enter your owner password to view portfolio traffic.</p>
      {!configured() ? <p role="status" className={styles.alert}>Owner login is not configured.</p> :
      <form action="/api/analytics/auth" method="post" className={styles.form}>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required maxLength={256} autoComplete="current-password" placeholder="Enter your password"/>
        {error && errors[error] && <p role="alert" className={styles.alert}>{errors[error]}</p>}
        <button type="submit">Sign in</button>
      </form>}
      <a className={styles.back} href="/">Back to portfolio</a>
    </section>
  </main>
}
export default async function AnalyticsPage({searchParams}: Props) {
  const query=await searchParams
  const cookieStore=await cookies()
  if (!verifySession(cookieStore.get(COOKIE)?.value)) return <Login error={query.error}/>
  const days = query.days === '7' ? 7 : query.days === '90' ? 90 : 30
  let data: Awaited<ReturnType<typeof getAnalytics>> | null = null
  try { data=await getAnalytics(days) } catch {}
  const peak=Math.max(1,...(data?.timeline.map(d=>d.views)??[]))
  const topPage=data?.pages[0]
  return <main className={styles.dashboard}>
    <div className={styles.shell}>
      <div className={styles.top}><Logo/><form action="/api/analytics/auth" method="post"><input type="hidden" name="action" value="logout"/><button className={styles.logout} type="submit">Sign out</button></form></div>
      <div className={styles.heading}>
        <div><h1>Analytics<span>.</span></h1><p>Portfolio traffic · Private owner dashboard</p></div>
        <nav className={styles.ranges} aria-label="Reporting period">{[7,30,90].map(d=><a key={d} href={`?days=${d}`} aria-current={days===d?'page':undefined}>{d} days</a>)}</nav>
      </div>
      {!data ? <p role="alert" className={styles.alert}>Traffic data is temporarily unavailable. <a href={`?days=${days}`}>Refresh</a></p> : <>
      <div className={styles.stats}>
        <section className={styles.stat}><span>Page views</span><strong>{fmt(data.views)}</strong><small>All counted public page opens</small></section>
        <section className={styles.stat}><span>Estimated visits</span><strong>{fmt(data.visits)}</strong><small>Browser-tab visits per day</small></section>
        <section className={styles.stat}><span>Top page</span><strong className={styles.topPage}>{topPage ? PAGE_NAMES[topPage.name] ?? topPage.name : '—'}</strong><small>{topPage ? fmt(topPage.views)+' page views' : 'No traffic yet'}</small></section>
      </div>
      <section className={styles.card}>
        <div className={styles.panelTitle}><h2>Traffic over time</h2><span>Daily · UTC</span></div>
        <div className={styles.chart} role="img" aria-label={`Daily page views over ${days} days; ${fmt(data.views)} total`}>
          {data.timeline.map(day=><div key={day.date} className={styles.barCol} title={`${day.date}: ${day.views} views, ${day.visits} estimated visits`}><div className={styles.bar} style={{height:day.views===0?'2px':`${Math.max(2,day.views/peak*100)}%`}}/></div>)}
        </div>
        <div className={styles.chartLabels}><time>{data.timeline[0].date}</time><span>{data.views ? `Peak: ${peak} views` : 'No views yet'}</span><time>{data.timeline.at(-1)?.date}</time></div>
      </section>
      <div className={styles.panels}>
        <Panel title="Top cities" items={data.cities}/>
        <Panel title="Top countries" items={data.countries}/>
        <Panel title="Pages" items={data.pages}/>
        <Panel title="Traffic sources" items={data.sources} metric="visits"/>
      </div>
      <div className={styles.note}>Approximate network-based cities; fewer than 3 views in a city are grouped for privacy. Visits are estimates, not unique people. Referrers can be missing. Data starts when analytics is enabled. <a href="/privacy">Privacy details</a></div>
      </>}
    </div>
  </main>
}
