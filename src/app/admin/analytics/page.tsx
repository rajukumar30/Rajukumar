import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { configured, COOKIE, verifySession } from '@/lib/analytics-auth'
import { getAnalytics } from '@/lib/analytics-db'
import { parsePeriod, periodQuery } from '@/lib/analytics-range'
import AutoRefresh from './AutoRefresh'
import { ACTIONS, ACTION_LABELS } from '@/lib/analytics-model'
import styles from './analytics.module.css'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const metadata: Metadata = {
  title:'Private Analytics | byraju.',
  robots:{index:false,follow:false,nocache:true},
}
type Props = {searchParams: Promise<{days?: string; from?: string; to?: string; error?: string}>}
type Bucket = {name:string;views:number;visits:number}
const PAGE_NAMES: Record<string,string> = {'/':'Home','/projects':'Projects','/resume':'Resume'}
const fmt = (n:number) => n.toLocaleString('en-IN')

function Logo() {
  return <a className={styles.logo} href="/">byraju<span>.</span></a>
}
function Panel({title, items, metric='views', units}:{title:string;items:Bucket[];metric?:'views'|'visits';units?:string}) {
  const shown = items.slice(0,12)
  const max = Math.max(1,...shown.map(r=>r[metric]))
  return <section className={styles.card}>
    <div className={styles.panelTitle}><h2>{title}</h2><span>{units ?? (metric === 'views' ? 'Page views' : 'Est. visits')}</span></div>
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
function Delta({value,previous}:{value:number|null;previous:number|null}){
  if(value===null||previous===null||previous===0)return <small className={styles.delta}>No comparison baseline</small>
  const change=Math.round((value-previous)/previous*100)
  return <small className={change>0?styles.up:change<0?styles.down:styles.delta}>{change>0?'+':''}{change}% vs previous period</small>
}
function duration(seconds:number|null){
  if(seconds===null)return '—'
  const n=Math.round(seconds)
  return n<60?n+'s':Math.floor(n/60)+'m '+n%60+'s'
}
function Stat({label,value,previous,display,detail}:{label:string;value:number|null;previous:number|null;display?:string;detail:string}){
  return <section className={styles.stat}><span>{label}</span><strong>{display??(value===null?'—':fmt(value))}</strong><Delta value={value} previous={previous}/><small>{detail}</small></section>
}
export default async function AnalyticsPage({searchParams}:Props){
  const query=await searchParams
  const cookieStore=await cookies()
  if(!verifySession(cookieStore.get(COOKIE)?.value))return <Login error={query.error}/>
  const p=parsePeriod(query)
  const today=new Date().toISOString().slice(0,10)
  let data:Awaited<ReturnType<typeof getAnalytics>>|null=null
  try{data=await getAnalytics(p)}catch{}
  const step=p.days>90?7:1
  const points=[]
  for(let i=0;data&&i<data.timeline.length;i+=step){
    const group=data.timeline.slice(i,i+step)
    points.push({date:group[0].date,end:group.at(-1)?.date,views:group.reduce((s,d)=>s+d.views,0),visits:group.reduce((s,d)=>s+d.visits,0)})
  }
  const peak=Math.max(1,...points.map(d=>d.views))
  const topPage=data?.pages[0]
  return <main className={styles.dashboard}>
    <div className={styles.shell}>
      <div className={styles.top}><Logo/><form action="/api/analytics/auth" method="post"><input type="hidden" name="action" value="logout"/><button className={styles.logout} type="submit">Sign out</button></form></div>
      <div className={styles.heading}>
        <div><h1>Analytics<span>.</span></h1><p>Portfolio traffic &amp; engagement · Private owner dashboard</p></div>
        <div className={styles.dashboardActions}><a className={styles.sessionLink} href="/admin/analytics/sessions">Visitor sessions →</a><AutoRefresh updated={new Date().toISOString().slice(11,16)}/></div>
      </div>
      <section className={styles.filters} aria-label="Report filters">
        <nav className={styles.ranges} aria-label="Reporting period">{[7,30,90].map(d=><a key={d} href={`?days=${d}`} aria-current={p.preset===d?'page':undefined}>{d} days</a>)}</nav>
        <form className={styles.dateForm} action="/admin/analytics" method="get" data-date-form>
          <label>From<input type="date" name="from" defaultValue={p.from} min="2000-01-01" max={today} required/></label>
          <label>To<input type="date" name="to" defaultValue={p.to} min="2000-01-01" max={today} required/></label>
          <button className={styles.control} type="submit">Apply</button>
        </form>
        <a className={styles.export} href={`/admin/analytics/export?${periodQuery(p)}`}>↓ Export CSV</a>
      </section>
      {p.invalid&&<p className={styles.alert} role="alert">Choose a valid date range of up to 366 days. Showing the last 30 days instead.</p>}
      <p className={styles.comparison}>{p.from} to {p.to} · Compared with {p.previousFrom} to {p.previousTo} (UTC)</p>
      {!data?<p role="alert" className={styles.alert}>Traffic data is temporarily unavailable. <a href={`?${periodQuery(p)}`}>Refresh</a></p>:<>
      <div className={styles.stats}>
        <Stat label="Page views" value={data.views} previous={data.previous.views} detail="Public page opens"/>
        <Stat label="Estimated visits" value={data.visits} previous={data.previous.visits} detail="Browser-tab visits per day"/>
        <Stat label="Resume downloads" value={data.downloads} previous={data.previous.downloads} detail="Download button clicks"/>
        <Stat label="Average time spent" value={data.avgSeconds} previous={data.previous.avgSeconds} display={duration(data.avgSeconds)} detail={`Visible time · ${fmt(data.durationSamples)} measured views`}/>
        <Stat label="Hire Me clicks" value={data.hire} previous={data.previous.hire} detail="Contact CTA clicks"/>
        <section className={styles.stat}><span>Top page</span><strong className={styles.topPage}>{topPage?PAGE_NAMES[topPage.name]??topPage.name:'—'}</strong><small>{topPage?fmt(topPage.views)+' page views':'No traffic yet'}</small></section>
      </div>
      <section className={styles.card}>
        <div className={styles.panelTitle}><h2>Traffic over time</h2><span>{step===7?'7-day groups':'Daily'} · UTC</span></div>
        <div className={styles.legend}><span><i/>Page views</span><span><i/>Estimated visits</span></div>
        <div className={styles.chart} role="img" aria-label={`Page views and estimated visits over ${p.days} days; ${fmt(data.views)} views, ${fmt(data.visits)} estimated visits`}>
          {points.map(day=><div key={day.date} className={styles.barCol} title={`${day.date}${step>1?' to '+day.end:''}: ${day.views} views, ${day.visits} estimated visits`}><div className={styles.bar} style={{height:day.views===0?'2px':`${Math.max(2,day.views/peak*100)}%`}}/><div className={styles.visitBar} style={{height:day.visits===0?'0px':`${Math.max(2,day.visits/peak*100)}%`}}/></div>)}
        </div>
        <div className={styles.chartLabels}><time>{p.from}</time><span>{data.views?`Peak: ${peak} views`:'No views yet'}</span><time>{p.to}</time></div>
      </section>
      <h2 className={styles.sectionHeading}>Engagement &amp; acquisition</h2>
      <div className={styles.panels}>
        <Panel title="Actions" items={ACTIONS.map(a=>data.actions.find(r=>r.name===ACTION_LABELS[a])??{name:ACTION_LABELS[a],views:0,visits:0}).sort((a,b)=>b.views-a.views)} units="Clicks"/>
        <Panel title="Traffic sources" items={data.sources} metric="visits"/>
        <Panel title="Pages" items={data.pages}/>
        <Panel title="Devices" items={data.devices}/>
        <Panel title="Browsers" items={data.browsers}/>
        <Panel title="Operating systems" items={data.os}/>
      </div>
      <h2 className={styles.sectionHeading}>Visitor locations</h2>
      <div className={styles.panels}>
        <Panel title="Top cities" items={data.cities}/>
        <Panel title="States / regions" items={data.regions}/>
        <Panel title="Top countries" items={data.countries}/>
      </div>
      <div className={styles.note}>Cities and regions are approximate network-based locations; buckets with fewer than 3 views are grouped. Visits are estimates, not unique people. Download counts measure button clicks, not completed PDF saves. Visible-time estimates exclude hidden tabs and are based on measured page views; some sends may be missed. New metrics start with this update, not retroactively. <a href="/privacy">Privacy details</a></div>
      </>}
    </div>
  </main>
}
