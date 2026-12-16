'use client'
import {useEffect,useState,useTransition} from 'react'
import {useRouter} from 'next/navigation'
import styles from './analytics.module.css'
export default function AutoRefresh({updated,zone='UTC',compact=false}:{updated:string;zone?:string;compact?:boolean}){
  const router=useRouter()
  const [enabled,setEnabled]=useState(true)
  const [pending,startTransition]=useTransition()
  useEffect(()=>{
    if(!enabled)return
    const timer=window.setInterval(()=>{
      if(document.visibilityState==='visible'&&!document.activeElement?.closest('[data-date-form]')) startTransition(()=>router.refresh())
    },60000)
    return ()=>window.clearInterval(timer)
  },[enabled,router])
  return <div className={compact?`${styles.refresh} ${styles.refreshCompact}`:styles.refresh}>
    <span className={styles.updated} aria-live="polite">{pending?'Refreshing…':`Updated ${updated} ${zone}`}</span>
    <button type="button" className={styles.control} aria-pressed={enabled} aria-label={enabled?'Auto-refresh enabled; pause':'Auto-refresh paused; enable'} onClick={()=>setEnabled(v=>!v)}><i className={enabled?styles.live:styles.paused}/>{compact?(enabled?'Auto on':'Auto off'):(enabled?'Auto-refresh on':'Auto-refresh off')}</button>
    <button type="button" className={styles.control} disabled={pending} onClick={()=>startTransition(()=>router.refresh())}>{compact?<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/></svg>:null}<span>Refresh</span></button>
  </div>
}
