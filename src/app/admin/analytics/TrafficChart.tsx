'use client'
import {useState} from 'react'
import styles from './overview.module.css'
type Day={date:string;views:number;visits:number}
type Point=Day & {end:string}
const fmt=(n:number)=>n.toLocaleString('en-IN')
const dayLabel=(day:string)=>new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',day:'numeric',month:'short'}).format(new Date(day+'T00:00:00Z'))
function pointLabel(point:Point){return point.date===point.end?dayLabel(point.date):dayLabel(point.date)+' – '+dayLabel(point.end)}
export function groupTimeline(days:Day[]){
  const step=days.length>180?30:days.length>90?14:days.length>14?7:1
  const points:Point[]=[]
  for(let i=0;i<days.length;i+=step){
    const group=days.slice(i,i+step)
    points.push({date:group[0].date,end:group[group.length-1].date,views:group.reduce((n,d)=>n+d.views,0),visits:group.reduce((n,d)=>n+d.visits,0)})
  }
  return {points,step}
}
function upperBound(max:number){
  if(max<=4)return 4
  const magnitude=10**Math.floor(Math.log10(max/4))
  return Math.ceil(max/(4*magnitude))*4*magnitude
}
export default function TrafficChart({timeline}:{timeline:Day[]}){
  const {points,step}=groupTimeline(timeline)
  const [chosen,setChosen]=useState<string|null>(null)
  const active=points.find(p=>p.date===chosen)??points.at(-1)
  const max=upperBound(Math.max(0,...points.flatMap(p=>[p.views,p.visits])))
  const views=timeline.reduce((s,d)=>s+d.views,0),visits=timeline.reduce((s,d)=>s+d.visits,0)
  const tickCount=points.length>10?4:Math.min(4,points.length)
  const tickIndices=new Set(Array.from({length:tickCount},(_,i)=>tickCount===1?0:Math.round(i*(points.length-1)/(tickCount-1))))
  return <section className={styles.chartCard} aria-label="Traffic over time">
    <div className={styles.chartHeader}><div><h2>Traffic over time</h2><span>{step===1?'Daily':step+'-day groups'} · UTC</span></div><div className={styles.legend}><span><i/>Views</span><span><i/>Est. visits</span></div></div>
    <div className={styles.chartSelection} aria-live="polite">
      <div><span>{active?pointLabel(active):'Selected period'}</span><strong>{active?fmt(active.views):'0'} <small>views</small></strong></div>
      <div><strong>{active?fmt(active.visits):'0'} <small>visits</small></strong></div>
    </div>
    <div className={styles.chartArea}>
      <div className={styles.yAxis} aria-hidden="true">{[max,max*3/4,max/2,max/4,0].map(tick=><span key={tick}>{fmt(tick)}</span>)}</div>
      <div className={styles.plotWrap}>
        <div className={styles.plot} aria-label="Choose a period to inspect its counts">
          {points.map(p=><button key={p.date} type="button" className={styles.barGroup} aria-pressed={active?.date===p.date} onClick={()=>setChosen(p.date)} onFocus={()=>setChosen(p.date)} title={`${pointLabel(p)}: ${fmt(p.views)} views, ${fmt(p.visits)} visits`} aria-label={`${pointLabel(p)}: ${fmt(p.views)} views, ${fmt(p.visits)} estimated visits`}>
            <span className={styles.viewsBar} style={{height:`${p.views/max*100}%`}}/><span className={styles.visitsBar} style={{height:`${p.visits/max*100}%`}}/>
          </button>)}
        </div>
        <div className={styles.xAxis} aria-hidden="true">{points.map((p,i)=><span key={p.date}>{tickIndices.has(i)?dayLabel(p.date):''}</span>)}</div>
      </div>
    </div>
    <div className={styles.chartFooter}><span>{fmt(views)} total views · {fmt(visits)} estimated visits</span><span>{views?'Select a bar for details':'No recorded views'}</span></div>
    <details className={styles.dailyDetails}><summary>Daily breakdown <span aria-hidden="true">⌄</span></summary>
      <div className={styles.tableScroll}><table className={styles.dailyTable}><thead><tr><th scope="col">Date (UTC)</th><th scope="col">Views</th><th scope="col">Est. visits</th></tr></thead><tbody>{timeline.map(d=><tr key={d.date}><td>{d.date}</td><td>{fmt(d.views)}</td><td>{fmt(d.visits)}</td></tr>)}</tbody></table></div>
    </details>
  </section>
}
