'use client'
import {useId,useState,type KeyboardEvent} from 'react'
import type {Bucket,getAnalytics} from '@/lib/analytics-db'
import {ACTIONS,ACTION_LABELS} from '@/lib/analytics-model'
import styles from './overview.module.css'
type Data=Awaited<ReturnType<typeof getAnalytics>>
const fmt=(n:number)=>n.toLocaleString('en-IN')
const pageNames:Record<string,string>={'/':'Home','/projects':'Projects','/resume':'Resume'}
const tabs=['Engagement','Location','Technology'] as const
type Tab=typeof tabs[number]
function Breakdown({title,items,metric='views',units,wide=false}:{title:string;items:Bucket[];metric?:'views'|'visits';units?:string;wide?:boolean}){
  const sorted=[...items].sort((a,b)=>b[metric]-a[metric])
  const shown=sorted.slice(0,12)
  const remaining=sorted.slice(12)
  const total=items.reduce((n,r)=>n+r[metric],0)
  const row=(item:Bucket,i:number)=>{
    const percent=total?item[metric]/total*100:0
    return <li className={styles.breakdownRow} key={item.name+'-'+i}>
      <div className={styles.breakdownInfo}><span>{pageNames[item.name]??item.name}</span><div><strong>{fmt(item[metric])}</strong>{total>0&&<small>{percent.toFixed(percent>0&&percent<1?1:0)}%</small>}</div></div>
      <div className={styles.meter} aria-hidden="true"><i style={{width:`${percent}%`}}/></div>
    </li>
  }
  return <section className={`${styles.breakdownCard} ${wide?styles.wideCard:''}`}>
    <div className={styles.breakdownHeader}><h3>{title}</h3><span>{units??(metric==='visits'?'Est. visits':'Views')}{total>0?' · '+fmt(total):''}</span></div>
    {shown.length?<ul className={styles.breakdownList}>{shown.map(row)}</ul>:<p className={styles.empty}>No recorded data for this period.</p>}
    {remaining.length>0&&<details className={styles.moreRows}><summary>Show {remaining.length} more</summary><ul className={styles.breakdownList}>{remaining.map(row)}</ul></details>}
  </section>
}
export default function BreakdownTabs({data}:{data:Data}){
  const [selected,setSelected]=useState<Tab>('Engagement')
  const id=useId()
  const switchTab=(event:KeyboardEvent<HTMLButtonElement>,tab:Tab)=>{
    let i=tabs.indexOf(tab)
    if(event.key==='ArrowRight')i=(i+1)%tabs.length
    else if(event.key==='ArrowLeft')i=(i+tabs.length-1)%tabs.length
    else if(event.key==='Home')i=0
    else if(event.key==='End')i=tabs.length-1
    else return
    event.preventDefault()
    setSelected(tabs[i]);document.getElementById(id+'-'+tabs[i])?.focus()
  }
  const actions=ACTIONS.map(a=>data.actions.find(r=>r.name===ACTION_LABELS[a])??{name:ACTION_LABELS[a],views:0,visits:0})
  return <section className={styles.breakdowns}>
    <div className={styles.sectionHeader}><h2>Breakdowns</h2></div>
    <div className={styles.breakdownTabs} role="tablist" aria-label="Analytics breakdowns">{tabs.map(tab=><button type="button" key={tab} id={id+'-'+tab} role="tab" aria-selected={selected===tab} aria-controls={id+'-panel'} tabIndex={selected===tab?0:-1} onClick={()=>setSelected(tab)} onKeyDown={e=>switchTab(e,tab)}>{tab}</button>)}</div>
    <div role="tabpanel" id={id+'-panel'} aria-labelledby={id+'-'+selected} className={styles.breakdownGrid}>
      {selected==='Engagement'?<><Breakdown title="Actions" items={actions} units="Clicks" wide/><Breakdown title="Traffic sources" items={data.sources} metric="visits"/><Breakdown title="Pages" items={data.pages}/></>:selected==='Location'?<><Breakdown title="Countries" items={data.countries}/><Breakdown title="States / regions" items={data.regions}/><Breakdown title="Cities" items={data.cities}/></>:<><Breakdown title="Devices" items={data.devices}/><Breakdown title="Browsers" items={data.browsers}/><Breakdown title="Operating systems" items={data.os}/></>}
    </div>
  </section>
}
