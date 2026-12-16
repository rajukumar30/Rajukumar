'use client'
import {useEffect,useState} from 'react'
import {OPTOUT_KEY,SESSION_KEY} from '@/lib/analytics-session'
export default function AnalyticsPreference(){
  const [disabled,setDisabled]=useState(false)
  const [ready,setReady]=useState(false)
  const [browserBlocked,setBrowserBlocked]=useState(false)
  const [error,setError]=useState(false)
  useEffect(()=>{
    const nav=navigator as Navigator & {globalPrivacyControl?:boolean}
    setBrowserBlocked(!!nav.globalPrivacyControl||nav.doNotTrack==='1')
    try{setDisabled(localStorage.getItem(OPTOUT_KEY)==='1')}catch{setError(true)}
    setReady(true)
  },[])
  function toggle(checked:boolean){
    try{
      if(checked){localStorage.setItem(OPTOUT_KEY,'1');sessionStorage.removeItem(SESSION_KEY);sessionStorage.removeItem('byraju.analytics.day')}
      else localStorage.removeItem(OPTOUT_KEY)
      setDisabled(checked);setError(false)
    }catch{setError(true)}
  }
  return <div style={{marginTop:16,padding:16,border:'1px solid currentColor',borderRadius:10}}>
    <label style={{display:'flex',alignItems:'center',gap:10,cursor:ready&&!browserBlocked?'pointer':'default'}}>
      <input type="checkbox" checked={disabled||browserBlocked} disabled={!ready||browserBlocked} onChange={e=>toggle(e.target.checked)}/>
      <span>Disable portfolio analytics in this browser</span>
    </label>
    <p style={{fontSize:13,marginTop:8}} aria-live="polite">{browserBlocked?'Analytics is disabled by your browser privacy signal.':error?'Your browser did not allow saving the preference. Enable Do Not Track or Global Privacy Control instead.':disabled?'Analytics is disabled for future activity in this browser.':'This preference applies to future activity in this browser.'}</p>
  </div>
}
