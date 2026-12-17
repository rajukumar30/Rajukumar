'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { ACTIONS, PUBLIC_PAGES, referrerSource, type Action, type PublicPage, type TrackEvent } from '@/lib/analytics-model'
import { browserSession, trackingAllowed } from '@/lib/analytics-session'
import { attentionTime, BATCH_CAP, SCROLL_MILESTONES, NAV_TARGETS, PROJECTS, type Activity, type ActivityEntry, type SECTIONS } from '@/lib/analytics-activity'

type Section=typeof SECTIONS[number]
type Queued={event:Activity;at:number}
const sectionIds:Record<string,Section>={top:'home',about:'about',skills:'skills',process:'process',work:'projects',experience:'experience',contact:'contact'}
function send(event:TrackEvent | {type:'leave';page:PublicPage} | {type:'activity';page:PublicPage;events:ActivityEntry[]}, sessionId:string|undefined, beacon=false) {
  if(!trackingAllowed())return
  if(event.type==='activity'&&!sessionId)return
  const body=JSON.stringify(sessionId?{...event,sessionId}:event)
  if(beacon&&navigator.sendBeacon?.('/api/analytics/collect',new Blob([body],{type:'application/json'})))return
  void fetch('/api/analytics/collect',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,credentials:'same-origin'}).catch(()=>{})
}

export default function TrafficAnalytics(){
  const path=usePathname()
  useEffect(()=>{
    if(!PUBLIC_PAGES.includes(path as PublicPage)||!trackingAllowed())return
    const page=path as PublicPage
    let started=false,sessionId:string|undefined,last=performance.now(),lastInput=last,hiddenAt:number|null=null
    let visibleMs=0,activeMs=0,idleMs=0,sampled=false,section:Section|null=null,sectionMs=0
    let queue:Queued[]=[],lastFlush=last
    const milestones=new Set<number>(),seenProjects=new Set<string>()
    const projectSince=new Map<string,number>()
    const visible=()=>document.visibilityState==='visible'
    const emit=(event:TrackEvent|{type:'leave';page:PublicPage},beacon=false)=>send(event,sessionId,beacon)
    const announce=()=>{
      const date=new Date().toISOString().slice(0,10)
      let visit=false
      try{visit=sessionStorage.getItem('byraju.analytics.day')!==date;if(visit)sessionStorage.setItem('byraju.analytics.day',date)}catch{}
      emit({type:'view',page,visit,source:referrerSource(document.referrer,location.hostname)})
    }
    const reset=(now:number)=>{
      visibleMs=activeMs=idleMs=sectionMs=0;section=null;sampled=false;queue=[]
      milestones.clear();seenProjects.clear();projectSince.clear()
      last=lastInput=lastFlush=now
    }
    const refreshSession=(now:number)=>{
      const next=browserSession()
      if(next!==sessionId){
        sessionId=next;reset(now);announce()
        return false
      }
      return true
    }
    const flushQueue=()=>{
      if(!queue.length)return
      const now=performance.now(),events=queue.splice(0,BATCH_CAP).map(({event,at})=>({...event,agoMs:Math.max(0,Math.min(60_000,Math.round(now-at)))})) as ActivityEntry[]
      send({type:'activity',page,events},sessionId,true)
      if(queue.length)flushQueue()
    }
    const add=(event:Activity,at=performance.now())=>{
      if(!started||!trackingAllowed())return
      queue.push({event,at})
      if(queue.length>=BATCH_CAP)flushQueue()
    }
    const flushSection=()=>{
      const seconds=Math.min(60,Math.floor(sectionMs/1000))
      if(section&&seconds>0){add({kind:'section',target:section,seconds});sectionMs-=seconds*1000}
    }
    const flushTime=()=>{
      const seconds=Math.min(60,Math.floor(visibleMs/1000))
      if(seconds>0){emit({type:'duration',page,seconds,sample:!sampled},true);sampled=true;visibleMs-=seconds*1000}
      const active=Math.min(60,Math.floor(activeMs/1000)),idle=Math.min(60-active,Math.floor(idleMs/1000))
      if(active+idle>0){add({kind:'attention',active,idle,background:0});activeMs-=active*1000;idleMs-=idle*1000}
      flushSection()
    }
    const chooseSection=():Section|null=>{
      const y=innerHeight/2
      // Prefer nested Skills/Experience when both they and the parent are in view.
      for(const id of ['skills','experience','contact','process','work','about','top']){
        const el=document.getElementById(id);if(!el)continue
        const r=el.getBoundingClientRect()
        if(r.top<=y&&r.bottom>=y&&r.right>0&&r.left<innerWidth)return id==='top'&&page!=='/'?(page==='/projects'?'projects':'resume'):sectionIds[id]
      }
      return null
    }
    const account=(now:number,wasVisible:boolean)=>{
      if(started&&wasVisible&&trackingAllowed()){
        const elapsed=Math.max(0,Math.min(60_000,now-last))
        const times=attentionTime(now-elapsed,now,lastInput)
        visibleMs+=elapsed;activeMs+=times.active;idleMs+=times.idle;sectionMs+=elapsed
      }
      last=now
    }
    const measure=(now:number)=>{
      const next=chooseSection()
      if(next!==section){flushSection();section=next;sectionMs=0}
      const max=document.documentElement.scrollHeight-innerHeight
      if(max>8){
        const depth=Math.max(0,Math.min(100,100*window.scrollY/max))
        for(const percent of SCROLL_MILESTONES)if(depth>=percent-(percent===100?0.5:0)&&!milestones.has(percent)){
          milestones.add(percent);add({kind:'scroll',percent},now)
        }
      }
      for(const el of document.querySelectorAll<HTMLElement>('[data-analytics-project]')){
        const title=el.dataset.analyticsProject as typeof PROJECTS[number]
        if(!PROJECTS.includes(title)||seenProjects.has(title))continue
        const r=el.getBoundingClientRect(),intersection=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0))
        const onScreen=r.height>0&&r.right>0&&r.left<innerWidth&&intersection>=Math.min(r.height,innerHeight)*0.5&&getComputedStyle(el).opacity!=='0'
        if(!onScreen){projectSince.delete(title);continue}
        if(!projectSince.has(title))projectSince.set(title,now)
        else if(now-projectSince.get(title)!>=1000){seenProjects.add(title);projectSince.delete(title);add({kind:'project_view',target:title},now)}
      }
    }
    const tick=()=>{
      if(!started||!visible()||hiddenAt!==null||!trackingAllowed())return
      const now=performance.now()
      account(now,true);measure(now)
      if(now-lastFlush>=15_000){
        refreshSession(now);flushTime();flushQueue();lastFlush=now
      }
    }
    const input=(e:Event)=>{
      if(!e.isTrusted||!started||!visible())return
      const now=performance.now();account(now,true);lastInput=now
    }
    const visibility=()=>{
      if(!started)return
      const now=performance.now()
      if(!visible()){
        if(hiddenAt!==null)return
        account(now,true);flushTime();flushQueue()
        hiddenAt=now;projectSince.clear()
      }else if(hiddenAt!==null){
        const background=Math.min(1800,Math.floor((now-hiddenAt)/1000))
        if(refreshSession(now)&&background>0)add({kind:'attention',active:0,idle:0,background},now)
        hiddenAt=null;last=lastInput=now;measure(now);flushQueue()
      }
    }
    const leave=()=>{
      if(!started)return
      if(hiddenAt===null){account(performance.now(),visible());flushTime()}
      flushQueue();emit({type:'leave',page},true)
    }
    const resume=()=>{if(visible()&&hiddenAt===null){const now=performance.now();refreshSession(now);last=now}}
    const timer=window.setTimeout(()=>{
      if(!trackingAllowed())return
      started=true;sessionId=browserSession();last=lastInput=lastFlush=performance.now()
      announce()
      if(visible())measure(last);else hiddenAt=last
    },850)
    const onClick=(e:MouseEvent)=>{
      if(!e.isTrusted||!(e.target instanceof Element)||(e.type==='auxclick'&&e.button!==1)||!started)return
      const link=e.target.closest('a,button,[data-analytics-action]')
      let action=link?.getAttribute('data-analytics-action') as Action|undefined
      if(link instanceof HTMLAnchorElement){
        const title=link.closest<HTMLElement>('[data-analytics-project]')?.dataset.analyticsProject as typeof PROJECTS[number]
        if(PROJECTS.includes(title)){add({kind:'project_click',target:title});flushQueue();return}
        try{
          const url=new URL(link.href,location.href)
          if(!action){
            if(url.protocol==='https:'&&['linkedin.com','www.linkedin.com','lnkd.in'].includes(url.hostname))action='linkedin'
            else if(url.protocol==='https:'&&['github.com','www.github.com'].includes(url.hostname))action='github'
            else if(url.hash==='#contact'&&/hire me/i.test(link.textContent??''))action='hire_me'
          }
          if(!action&&url.origin===location.origin){
            const target=url.hash?sectionIds[url.hash.slice(1)]:url.pathname==='/'?'home':url.pathname==='/projects'?'all_projects':url.pathname==='/resume'?'resume':url.pathname==='/privacy'?'privacy':undefined
            if(target&&NAV_TARGETS.includes(target))add({kind:'navigation',target})
          }
        }catch{}
      }
      if(action&&ACTIONS.includes(action))emit({type:'action',page,action},true)
      flushQueue()
    }
    const drag=(event:Event)=>{
      const seconds=(event as CustomEvent<{seconds:unknown}>).detail?.seconds
      if(typeof seconds==='number'&&Number.isInteger(seconds)&&seconds>=0&&seconds<=600){add({kind:'card_drag',seconds});flushQueue()}
    }
    const timerId=window.setInterval(tick,1000)
    for(const event of ['pointerdown','pointermove','keydown','wheel','touchstart'])window.addEventListener(event,input,{passive:true,capture:true})
    document.addEventListener('click',onClick,true)
    document.addEventListener('auxclick',onClick,true)
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',leave)
    window.addEventListener('pageshow',resume)
    window.addEventListener('byraju:card-drag',drag)
    return ()=>{
      clearTimeout(timer);clearInterval(timerId)
      if(started&&hiddenAt===null){account(performance.now(),visible());flushTime()}
      flushQueue()
      for(const event of ['pointerdown','pointermove','keydown','wheel','touchstart'])window.removeEventListener(event,input,true)
      document.removeEventListener('click',onClick,true);document.removeEventListener('auxclick',onClick,true)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('pagehide',leave);window.removeEventListener('pageshow',resume)
      window.removeEventListener('byraju:card-drag',drag)
    }
  },[path])
  return null
}
