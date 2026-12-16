import type { VisitorSession } from '@/lib/analytics-session-db'
import type { SessionFilter } from '@/lib/analytics-session'
import { SESSION_FILTERS } from '@/lib/analytics-session'
import { ACTION_LABELS, type Action } from '@/lib/analytics-model'
import AutoRefresh from '../AutoRefresh'
import s from './sessions.module.css'

type Query={hours:number;filter:SessionFilter;page:number;window:string}
type Result={sessions:VisitorSession[];hasMore:boolean}|null
const timeFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true})
const dateFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'})
const updateFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true})
const countries=new Intl.DisplayNames(['en'],{type:'region'})
const pageNames:Record<string,string>={'/':'Home','/projects':'Projects','/resume':'Resume'}
const countryName=(country:string)=>{try{return country==='Unknown'?'Location unknown':countries.of(country)??country}catch{return country}}
const duration=(seconds:number)=>seconds>=3600?`${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`:seconds>=60?`${Math.floor(seconds/60)}m ${seconds%60}s`:`${seconds}s`
const filterLabel=(filter:string)=>filter==='all'?'All sessions':filter==='engaged'?'Any click':ACTION_LABELS[filter as Action]??filter
const shortAction=(action:Action)=>action==='resume_download'?'Resume download':action==='resume_open'?'Resume PDF':ACTION_LABELS[action]
function DeviceIcon({device}:{device:string}){
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {device==='Desktop'?<><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>:device==='Tablet'?<><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M11 18.5h2"/></>:device==='Mobile'?<><rect x="8" y="2.5" width="8" height="19" rx="2"/><path d="M11 18.5h2"/></>:<><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></>}
  </svg>
}
function VisitorCard({item,expanded}:{item:VisitorSession;expanded:boolean}){
  const views=item.events.filter(e=>e.kind==='view').length
  const clicks=item.events.filter(e=>e.kind==='action')
  const unique=Array.from(new Set(clicks.map(e=>e.action).filter((a):a is Action=>!!a)))
  return <details className={s.session} open={expanded||undefined}>
    <summary className={s.summary}>
      <div className={s.identity}>
        <div className={s.avatar}><DeviceIcon device={item.device}/></div>
        <div className={s.identityText}><strong>Session <span>{item.id.slice(0,8).toUpperCase()}</span></strong><span className={s.meta}>{countryName(item.country)} · {item.device}</span></div>
      </div>
      <div className={s.metrics}>
        <div><strong>{views}</strong><span>Views</span></div>
        <div><strong>{clicks.length}</strong><span>Clicks</span></div>
        <div><strong>{duration(item.seconds)}</strong><span>Visible time</span></div>
      </div>
      <div className={s.last}><span>Last activity</span><strong>{timeFormat.format(new Date(item.lastSeen))}</strong><time dateTime={item.lastSeen}>{dateFormat.format(new Date(item.lastSeen))}</time></div>
      {unique.length>0&&<div className={s.tags} aria-label="Clicked actions">{unique.map(a=><span key={a}>{shortAction(a)}</span>)}</div>}
      <div className={s.disclosure}><span className={s.showTimeline}>View activity</span><span className={s.hideTimeline}>Hide activity</span><span className={s.eventCount}>{item.events.length} {item.events.length===1?'event':'events'}</span><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
    </summary>
    <div className={s.details}>
      <div className={s.detailHeader}><h3>Activity timeline</h3><span>IST</span></div>
      <p className={s.started}>Started {dateFormat.format(new Date(item.started))} · {timeFormat.format(new Date(item.started))}</p>
      <ol className={s.timeline}>
        {item.events.map((e,i)=>{
          const date=dateFormat.format(new Date(e.time))
          const showDate=date!==dateFormat.format(new Date(i===0?item.started:item.events[i-1].time))
          return <li key={e.id} className={s.event}>
            {showDate&&<div className={s.day}>{date}</div>}
            <div className={s.eventRow}>
              <span className={e.kind==='action'?s.actionDot:s.viewDot} aria-hidden="true"/>
              <div className={s.eventText}><strong>{e.kind==='action'&&e.action?shortAction(e.action)+' clicked':'Viewed '+(pageNames[e.page]??e.page)}</strong><small>{e.kind==='action'?'On '+(pageNames[e.page]??e.page):'Page view'}</small></div>
              <time dateTime={e.time}>{timeFormat.format(new Date(e.time))}</time>
            </div>
          </li>
        })}
      </ol>
      {item.eventCount>=100&&<p className={s.empty}>Activity recording capped at 100 events for this session.</p>}
    </div>
  </details>
}

export default function SessionView({q,result,updatedAt}:{q:Query;result:Result;updatedAt:string}){
  const query=(page:number,window=q.window,filter=q.filter)=>`?window=${window}&filter=${filter}&page=${page}`
  return <main className={s.page}>
    <div className={s.shell}>
      <div className={s.topbar}>
        <a className={s.back} href="/admin/analytics"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m11.5 5-5 5 5 5M7 10h9" strokeLinecap="round" strokeLinejoin="round"/></svg>Overview</a>
        <a className={s.brand} href="/">byraju<span>.</span></a>
        <form action="/api/analytics/auth" method="post"><input type="hidden" name="action" value="logout"/><button className={s.signout} type="submit">Sign out</button></form>
      </div>
      <div className={s.heading}>
        <h1>Visitor sessions<span>.</span></h1>
        <AutoRefresh updated={updateFormat.format(new Date(updatedAt))} zone="IST" compact/>
      </div>
      <section className={s.toolbar} aria-label="Session filters">
        <nav className={s.periods} aria-label="Session report period">{(['24h','7d','30d'] as const).map(v=><a key={v} href={query(1,v)} aria-current={q.window===v?'page':undefined}>{v==='24h'?'24 hours':v==='7d'?'7 days':'30 days'}</a>)}</nav>
        <form className={s.filterForm} action="/admin/analytics/sessions" method="get" data-date-form>
          <input type="hidden" name="window" value={q.window}/>
          <label htmlFor="filter">Activity</label>
          <select id="filter" name="filter" defaultValue={q.filter}>{SESSION_FILTERS.map(f=><option key={f} value={f}>{filterLabel(f)}</option>)}</select>
          <button type="submit">Apply</button>
        </form>
      </section>
      <div className={s.sectionHeader}><h2>Recent sessions</h2><span>{result?`${result.sessions.length} shown`:'—'} · IST{q.page>1?` · Page ${q.page}`:''}</span></div>
      {!result?<p role="alert" className={s.alert}>Session activity is temporarily unavailable. <a href={query(q.page)}>Refresh</a></p>:result.sessions.length?<div className={s.sessions}>{result.sessions.map(item=><VisitorCard key={item.id} item={item} expanded={result.sessions.length===1}/>)}</div>:<div className={s.emptyCard}><h3>No matching sessions</h3><p>Activity will appear here as visitors open your portfolio. Try a different time range or activity filter.</p></div>}
      {result&&(q.page>1||result.hasMore)&&<div className={s.pagination}>{q.page>1?<a href={query(q.page-1)}>← Previous</a>:<span/>}{result.hasMore&&q.page<500&&<a href={query(q.page+1)}>Next →</a>}</div>}
      <details className={s.notes}><summary>About this data <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4" strokeLinecap="round"/></svg></summary><p>Sessions use short-lived random IDs, expire after 30 minutes of inactivity or 24 hours, and do not identify a person. Timestamps are server receipt times; rapid events may arrive out of order. Country is approximate; state and city remain aggregate-only. Visible time estimates exclude background tabs and are not the interval between the first and last event. Session details are available for up to 30 days. <a href="/privacy">Privacy details</a></p></details>
    </div>
  </main>
}
