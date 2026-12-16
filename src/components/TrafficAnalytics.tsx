'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { ACTIONS, PUBLIC_PAGES, referrerSource, type Action, type PublicPage, type TrackEvent } from '@/lib/analytics-model'
import { browserSession, trackingAllowed } from '@/lib/analytics-session'

function send(event:TrackEvent | {type:'leave';page:PublicPage}, beacon=false) {
  if(!trackingAllowed())return
  const sessionId=browserSession()
  const body=JSON.stringify(sessionId?{...event,sessionId}:event)
  if(beacon&&navigator.sendBeacon?.('/api/analytics/collect',new Blob([body],{type:'application/json'}))) return
  void fetch('/api/analytics/collect',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,credentials:'same-origin'}).catch(()=>{})
}

export default function TrafficAnalytics(){
  const path=usePathname()
  const lastSent=useRef<string|null>(null)
  useEffect(()=>{
    if(!PUBLIC_PAGES.includes(path as PublicPage)){lastSent.current=null;return}
    const page=path as PublicPage
    if(!trackingAllowed())return
    if(lastSent.current===path)return
    let active=false,started:number|null=null,remainder=0,sampled=false
    const begin=()=>{if(active&&started===null&&document.visibilityState==='visible')started=performance.now()}
    const flush=()=>{
      if(started!==null){remainder+=Math.max(0,Math.min(60000,performance.now()-started));started=null}
      const seconds=Math.min(60,Math.floor(remainder/1000))
      if(seconds>0){send({type:'duration',page,seconds,sample:!sampled},true);sampled=true;remainder-=seconds*1000}
    }
    const leave=()=>{flush();if(active)send({type:'leave',page},true)}
    const visibility=()=>{if(document.visibilityState==='visible')begin();else flush()}
    const tick=()=>{if(started!==null){flush();begin()}}
    const timer=window.setTimeout(()=>{
      if(lastSent.current===path)return
      lastSent.current=path
      const date=new Date().toISOString().slice(0,10)
      let visit=false
      try{visit=sessionStorage.getItem('byraju.analytics.day')!==date;if(visit)sessionStorage.setItem('byraju.analytics.day',date)}catch{}
      send({type:'view',page,visit,source:referrerSource(document.referrer,location.hostname)})
      active=true;begin()
    },850)
    const onClick=(e:MouseEvent)=>{
      if(!e.isTrusted||!(e.target instanceof Element)||(e.type==='auxclick'&&e.button!==1))return
      const link=e.target.closest('a,button,[data-analytics-action]')
      let action=link?.getAttribute('data-analytics-action') as Action|undefined
      // Include social links elsewhere on the portfolio, e.g. project GitHub links.
      if(!action&&link instanceof HTMLAnchorElement){
        try{
          const url=new URL(link.href,location.href)
          if(url.protocol==='https:'&&['linkedin.com','www.linkedin.com','lnkd.in'].includes(url.hostname))action='linkedin'
          else if(url.protocol==='https:'&&['github.com','www.github.com'].includes(url.hostname))action='github'
          else if(url.hash==='#contact'&&/hire me/i.test(link.textContent??''))action='hire_me'
        }catch{}
      }
      if(action&&ACTIONS.includes(action)) send({type:'action',page,action},true)
    }
    const interval=window.setInterval(tick,30000)
    document.addEventListener('click',onClick,true)
    document.addEventListener('auxclick',onClick,true)
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',leave)
    window.addEventListener('pageshow',begin)
    return ()=>{
      window.clearTimeout(timer);window.clearInterval(interval);flush()
      document.removeEventListener('click',onClick,true)
      document.removeEventListener('auxclick',onClick,true)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('pagehide',leave);window.removeEventListener('pageshow',begin)
    }
  },[path])
  return null
}
