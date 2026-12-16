'use client'
import {useEffect,useState,useTransition} from 'react'
import {useRouter} from 'next/navigation'
import styles from './analytics.module.css'
export default function AutoRefresh({updated}:{updated:string}){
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
  return <div className={styles.refresh}>
    <span className={styles.updated} aria-live="polite">{pending?'Refreshing…':`Updated ${updated} UTC`}</span>
    <button type="button" className={styles.control} aria-pressed={enabled} onClick={()=>setEnabled(v=>!v)}><i className={enabled?styles.live:styles.paused}/>Auto-refresh {enabled?'on':'off'}</button>
    <button type="button" className={styles.control} disabled={pending} onClick={()=>startTransition(()=>router.refresh())}>Refresh</button>
  </div>
}
