import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, verifySession } from '@/lib/analytics-auth'
import { getSessions, type VisitorSession } from '@/lib/analytics-session-db'
import { sessionFilters, SESSION_FILTERS } from '@/lib/analytics-session'
import { ACTION_LABELS, type Action } from '@/lib/analytics-model'
import AutoRefresh from '../AutoRefresh'
import styles from '../analytics.module.css'
import s from './sessions.module.css'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export const metadata:Metadata={title:'Visitor Sessions | byraju.',robots:{index:false,follow:false,nocache:true}}
type Props={searchParams:Promise<{window?:string;filter?:string;page?:string}>}
const timeFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true})
const dateFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'})
const countries=new Intl.DisplayNames(['en'],{type:'region'})
const pageNames:Record<string,string>={'/':'Home','/projects':'Projects','/resume':'Resume'}
const countryName=(country:string)=>{try{return country==='Unknown'?'Location unknown':countries.of(country)??country}catch{return country}}
const duration=(seconds:number)=>seconds>=3600?`${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`:seconds>=60?`${Math.floor(seconds/60)}m ${seconds%60}s`:`${seconds}s`
const filterLabel=(filter:string)=>filter==='all'?'All sessions':filter==='engaged'?'Any click':ACTION_LABELS[filter as Action]??filter
function VisitorCard({item,expanded}:{item:VisitorSession;expanded:boolean}){
  const views=item.events.filter(e=>e.kind==='view').length
  const clicks=item.events.filter(e=>e.kind==='action')
  const unique=Array.from(new Set(clicks.map(e=>e.action).filter((a):a is Action=>!!a)))
  return <details className={s.session} open={expanded||undefined}>
    <summary className={s.summary}>
      <div className={s.avatar} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2.2a7.5 7.5 0 0 1 15 0V21"/></svg>
      </div>
      <div className={s.identity}><strong>Session {item.id.slice(0,8).toUpperCase()}</strong><span>{countryName(item.country)} · {item.device}</span><div className={s.tags}>{unique.length?unique.map(a=><span key={a}>{ACTION_LABELS[a]}</span>):<span className={s.muted}>No clicks yet</span>}</div></div>
      <div className={s.metric}><strong>{views}</strong><span>Views</span></div>
      <div className={s.metric}><strong>{clicks.length}</strong><span>Clicks</span></div>
      <div className={s.metric}><strong>{duration(item.seconds)}</strong><span>Visible time</span></div>
      <div className={s.last}><strong>{timeFormat.format(new Date(item.lastSeen))}</strong><span>{dateFormat.format(new Date(item.lastSeen))} · IST</span></div>
      <span className={s.chevron} aria-hidden="true">⌄</span>
    </summary>
    <div className={s.details}>
      <div className={s.detailHeader}><h3>Activity timeline</h3><span>Started {dateFormat.format(new Date(item.started))}, {timeFormat.format(new Date(item.started))} IST</span></div>
      <ol className={s.timeline}>
        {item.events.map(e=><li key={e.id}>
          <span className={e.kind==='action'?s.actionDot:s.viewDot}/>
          <div><time dateTime={e.time}>{timeFormat.format(new Date(e.time))}</time><span className={s.eventDate}>{dateFormat.format(new Date(e.time))}</span></div>
          <div><strong>{e.kind==='action'&&e.action?ACTION_LABELS[e.action]+' clicked':'Viewed '+(pageNames[e.page]??e.page)}</strong><small>{e.kind==='action'?'On '+(pageNames[e.page]??e.page):'Page view'}</small></div>
        </li>)}
      </ol>
      {item.eventCount>=100&&<p className={s.empty}>Activity recording capped at 100 events for this session.</p>}
    </div>
  </details>
}
export default async function SessionsPage({searchParams}:Props){
  if(!verifySession((await cookies()).get(COOKIE)?.value))redirect('/admin/analytics')
  const q=sessionFilters(await searchParams)
  let result:Awaited<ReturnType<typeof getSessions>>|null=null
  try{result=await getSessions(q.hours,q.filter,q.page)}catch{}
  const query=(page:number,window=q.window,filter=q.filter)=>`?window=${window}&filter=${filter}&page=${page}`
  return <main className={styles.dashboard}>
    <div className={styles.shell}>
      <div className={styles.top}><a href="/" className={styles.logo}>byraju<span>.</span></a><form action="/api/analytics/auth" method="post"><input type="hidden" name="action" value="logout"/><button className={styles.logout} type="submit">Sign out</button></form></div>
      <a className={s.back} href="/admin/analytics">← Analytics overview</a>
      <div className={styles.heading}>
        <div><h1>Visitor sessions<span>.</span></h1><p>See page views and clicks from the same browser-tab session.</p></div>
        <AutoRefresh updated={new Date().toISOString().slice(11,16)}/>
      </div>
      <div className={styles.filters}>
        <nav className={styles.ranges} aria-label="Session report period">{(['24h','7d','30d'] as const).map(v=><a key={v} href={query(1,v)} aria-current={q.window===v?'page':undefined}>{v==='24h'?'24 hours':v==='7d'?'7 days':'30 days'}</a>)}</nav>
        <form className={s.filterForm} action="/admin/analytics/sessions" method="get" data-date-form>
          <input type="hidden" name="window" value={q.window}/>
          <label htmlFor="filter">Filter activity</label>
          <select id="filter" name="filter" defaultValue={q.filter}>{SESSION_FILTERS.map(f=><option key={f} value={f}>{filterLabel(f)}</option>)}</select>
          <button type="submit" className={styles.control}>Apply</button>
        </form>
        <span className={s.timezone}>Event timestamps · IST (UTC+5:30)</span>
      </div>
      <div className={s.sectionHeader}><h2>Recent sessions</h2><span>{result?.sessions.length??0} shown · Page {q.page}</span></div>
      {!result?<p role="alert" className={styles.alert}>Session activity is temporarily unavailable. <a href={query(q.page)}>Refresh</a></p>:result.sessions.length?<div className={s.sessions}>{result.sessions.map((item,i)=><VisitorCard key={item.id} item={item} expanded={i===0}/>)}</div>:<div className={s.emptyCard}><h3>No matching sessions yet</h3><p>New visits and clicks will appear here as they are recorded. Older aggregate traffic cannot be converted into session activity.</p></div>}
      {result&&<div className={s.pagination}>{q.page>1?<a className={styles.control} href={query(q.page-1)}>← Previous</a>:<span/>}{result.hasMore&&q.page<500&&<a className={styles.control} href={query(q.page+1)}>Next →</a>}</div>}
      <p className={styles.note}>Sessions use short-lived random IDs, expire after 30 minutes of inactivity or 24 hours, and do not identify a person. Timestamps are server receipt times; rapid events may arrive out of order. Country is approximate; state and city remain aggregate-only. Time is estimated visible page time, not the interval between the first and last event. Session details are available for up to 30 days. <a href="/privacy">Privacy details</a></p>
    </div>
  </main>
}
