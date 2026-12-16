import type {getAnalytics} from '@/lib/analytics-db'
import type {Period} from '@/lib/analytics-range'
import {periodQuery} from '@/lib/analytics-range'
import AutoRefresh from './AutoRefresh'
import TrafficChart from './TrafficChart'
import BreakdownTabs from './BreakdownTabs'
import styles from './overview.module.css'

type Data=Awaited<ReturnType<typeof getAnalytics>>
const pageNames:Record<string,string>={'/':'Home','/projects':'Projects','/resume':'Resume'}
const fmt=(n:number)=>n.toLocaleString('en-IN')
const dateFmt=new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const timeFmt=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true})
const dateLabel=(date:string)=>dateFmt.format(new Date(date+'T00:00:00Z'))
const rangeLabel=(from:string,to:string)=>from===to?dateLabel(from):`${dateLabel(from)} – ${dateLabel(to)}`
function duration(seconds:number|null){
  if(seconds===null)return '—'
  const n=Math.round(seconds)
  return n<60?n+'s':n<3600?Math.floor(n/60)+'m '+n%60+'s':Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m'
}
function Delta({value,previous}:{value:number|null;previous:number|null}){
  if(value===null||previous===null||previous===0)return null
  const change=Math.round((value-previous)/previous*100)
  return <span className={`${styles.delta} ${change>0?styles.up:change<0?styles.down:styles.neutral}`} title="Change vs previous period">{change>0?'↑ +':change<0?'↓ ':''}{change}%</span>
}
function Stat({label,value,previous,display,detail,primary=false}:{label:string;value:number|null;previous?:number|null;display?:string;detail:string;primary?:boolean}){
  return <section className={`${styles.stat} ${primary?styles.primaryStat:''}`}>
    <span className={styles.statLabel}>{label}</span>
    <div className={styles.statValue}><strong>{display??(value===null?'—':fmt(value))}</strong>{previous!==undefined&&<Delta value={value} previous={previous}/>}</div>
    <span className={styles.statDetail}>{detail}</span>
  </section>
}
export default function OverviewView({period:p,data,today,updatedAt}:{period:Period;data:Data|null;today:string;updatedAt:string}){
  const topPage=data?.pages[0]
  const hasBaseline=!!data&&(data.previous.views>0||data.previous.visits>0||data.previous.downloads>0||data.previous.hire>0||(data.previous.avgSeconds??0)>0)
  return <main className={styles.page}>
    <div className={styles.shell}>
      <div className={styles.topbar}>
        <a className={styles.brand} href="/">byraju<span>.</span></a>
        <nav aria-label="Analytics navigation" className={styles.navigation}><a href="/admin/analytics" aria-current="page">Overview</a><a href="/admin/analytics/sessions">Sessions</a></nav>
        <form action="/api/analytics/auth" method="post"><input type="hidden" name="action" value="logout"/><button className={styles.signout} type="submit">Sign out</button></form>
      </div>
      <div className={styles.heading}><h1>Analytics<span>.</span></h1><AutoRefresh updated={timeFmt.format(new Date(updatedAt))} zone="IST" compact/></div>
      <section className={styles.filters} aria-label="Report filters">
        <div className={styles.filterTop}>
          <nav className={styles.ranges} aria-label="Reporting period">{[7,30,90].map(d=><a key={d} href={`?days=${d}`} aria-current={p.preset===d?'page':undefined}>{d} days</a>)}</nav>
          <a className={styles.export} aria-label="Export analytics as CSV" href={`/admin/analytics/export?${periodQuery(p)}`}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/></svg>CSV</a>
        </div>
        <details className={styles.customRange} open={!p.preset||p.invalid||undefined}>
          <summary><span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/></svg>{rangeLabel(p.from,p.to)}</span><span className={styles.customLabel}>Custom range <span aria-hidden="true">⌄</span></span></summary>
          <form className={styles.dateForm} action="/admin/analytics" method="get" data-date-form>
            <label>From<input type="date" name="from" defaultValue={p.from} min="2000-01-01" max={today} required/></label>
            <label>To<input type="date" name="to" defaultValue={p.to} min="2000-01-01" max={today} required/></label>
            <button type="submit">Apply</button>
          </form>
        </details>
      </section>
      {p.invalid&&<p className={styles.alert} role="alert">Choose a date range of up to 366 days. Showing the last {p.days} days instead.</p>}
      <div className={styles.sectionHeader}><h2>Overview</h2><span>{p.days} {p.days===1?'day':'days'} · UTC</span></div>
      <div className={styles.comparison}>Compared with {rangeLabel(p.previousFrom,p.previousTo)}{data&&!hasBaseline?' · No comparison baseline':''}</div>
      {!data?<p role="alert" className={styles.alert}>Traffic data is temporarily unavailable. <a href={`?${periodQuery(p)}`}>Refresh</a></p>:<>
        <div className={styles.stats}>
          <Stat label="Page views" value={data.views} previous={data.previous.views} detail="Public page opens" primary/>
          <Stat label="Estimated visits" value={data.visits} previous={data.previous.visits} detail="Browser-tab visits"/>
          <Stat label="Resume downloads" value={data.downloads} previous={data.previous.downloads} detail="Download button clicks"/>
          <Stat label="Avg. time spent" value={data.avgSeconds} previous={data.previous.avgSeconds} display={duration(data.avgSeconds)} detail={`${fmt(data.durationSamples)} measured views`}/>
          <Stat label="Hire Me clicks" value={data.hire} previous={data.previous.hire} detail="Contact CTA clicks"/>
          <Stat label="Top page" value={null} display={topPage?pageNames[topPage.name]??topPage.name:'—'} detail={topPage?fmt(topPage.views)+' views':'No traffic yet'}/>
        </div>
        <TrafficChart timeline={data.timeline}/>
        <BreakdownTabs data={data}/>
      </>}
      <details className={styles.notes}><summary>About analytics data <span aria-hidden="true">⌄</span></summary><p>Report days use UTC; refresh times and session timestamps use IST. Percentage changes compare equal-length periods; a missing comparison means no previous baseline for that metric. Visits are estimates, not unique people. Resume downloads count button clicks, not completed PDF saves. Visible time excludes hidden tabs and is estimated from measured views; some sends may be missed. City and state data are approximate, with buckets below 3 views combined for privacy. New metrics cannot be backfilled. <a href="/privacy">Privacy details</a></p></details>
    </div>
  </main>
}
