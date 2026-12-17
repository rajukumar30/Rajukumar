import { ACTION_LABELS, ACTIONS, type Action, type PublicPage, type Source } from './analytics-model.ts'

import {reportLocation,type LocationEstimate,type LocationStatus} from './analytics-location-model.ts'
import {visitReference,reportReference,formatShortNumber,formatShortReference,type ShortReportReference} from './analytics-visit-reference.ts'
import {activityLabel,activityCategory,activitySummaryRows,summarizeActivity,interactionSummaryRows,type RecordedActivity} from './analytics-activity.ts'

type VisitDetails = {
  startedAt: string | Date
  city: string | null
  country: string
  region: string | null
  locationStatus?:LocationStatus
  locationEstimate?:LocationEstimate|null
  device: string
  browser: string
  os: string
  page: PublicPage
  source: Source
  todaySessions: number
  summary?: { final:boolean; checkpoint:number; lastActivity:string; visibleSeconds:number; events:{time:string;kind:'view'|'action';page:PublicPage;action:Action|null}[]; activity?:RecordedActivity[]; activityCapped?:boolean }
}
const dashboard='https://www.byraju.in/admin/analytics/sessions'
const settings='https://www.byraju.in/admin/analytics/security'
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!))
const pageNames:Record<PublicPage,string>={'/':'Home','/projects':'Projects','/resume':'Resume'}
function countryName(code:string){
  if(!/^[A-Z]{2}$/.test(code))return 'Not available'
  try{return new Intl.DisplayNames(['en'],{type:'region',fallback:'none'}).of(code)||code}catch{return code}
}
export function analyticsSender(verifiedSender:string){
  // Keep the verified email address exactly the same, change only the display name.
  const email=verifiedSender.match(/<([^<>]+)>\s*$/)?.[1]?.trim()??verifiedSender.trim()
  return /^[^\s<>@]+@[^\s<>@]+$/.test(email)?'byraju Analytics <'+email+'>':verifiedSender
}
export function visitEmail(v:VisitDetails,sessionId:string,short?:ShortReportReference){
  const started=new Date(v.startedAt)
  const date=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(started)
  const time=new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZone:'Asia/Kolkata'}).format(started)+' IST'
  const report=reportLocation(v.locationEstimate,{country:v.country,city:v.city,region:v.region},v.locationStatus)
  const country=countryName(report.country)
  const city=report.city||'Not available'
  const region=report.region||'Not available'
  const locationStatus=report.reliability
  const page=pageNames[v.page]
  const count=Number.isSafeInteger(v.todaySessions)&&v.todaySessions>=0?v.todaySessions.toLocaleString('en-IN'):'—'
  const source=v.source==='Direct / unknown'?'Direct / unreported':v.source
  const summary=v.summary
  const heading=summary?(summary.final?'Visit summary':'Visit activity update'):'New portfolio visit'
  const reference=visitReference(sessionId)
  const formatTime=(value:string|Date)=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'medium'}).format(new Date(value))+' IST'
  const duration=(n:number)=>n<60?n+'s':Math.floor(n/60)+'m '+(n%60)+'s'
  const views=summary?.events.filter(e=>e.kind==='view')??[]
  const clicks=summary?.events.filter(e=>e.kind==='action')??[]
  const activity=summary?.activity??[]
  const engagement=summarizeActivity(activity)
  const otherClickCount=clicks.length
  const clickCount=otherClickCount+engagement.projectClickCount+engagement.navigationClickCount
  // Keep the subject short and safe even for a malformed legacy location.
  const location=(report.metroArea||report.city||report.region||(country==='Not available'?'':country)).replace(/[\p{C}\p{Zl}\p{Zp}|]/gu,' ').replace(/\s+/g,' ').trim().slice(0,36)
  const reportType=summary?(summary.final?'Final':summary.checkpoint*10+'-min update'):'New visit'
  const shortVisit=short?formatShortReference(short.visit):null
  const shortReport=short?formatShortReference(short.report):null
  const subjectParts=short?['[byraju.] Visit #'+formatShortNumber(short.visit.number),short.visit.day+' UTC',
    reportType+' #'+formatShortNumber(short.report.number)+(short.report.day!==short.visit.day?' · '+short.report.day+' UTC':'')]:
    ['[byraju.] Visit #'+reference,reportType]
  if(location)subjectParts.push(location+(report.fallback?' (unverified)':' (est.)'))
  else subjectParts.push('Location unknown')
  if(summary?.final){
    subjectParts.push(duration(summary.visibleSeconds)+' visible',clickCount+' '+(clickCount===1?'click':'clicks'))
    if(!short)subjectParts.push('Report #'+reportReference(sessionId,summary.lastActivity))
  }
  const subject=subjectParts.join(' | ')
  const pageCounts=Object.entries(pageNames).map(([path,name])=>[name,String(views.filter(e=>e.page===path).length)] as [string,string]).filter(([,n])=>n!=='0')
  const actionCounts=ACTIONS.map(action=>[ACTION_LABELS[action],String(clicks.filter(e=>e.action===action).length)] as [string,string]).filter(([,n])=>n!=='0')
  const activityRows=activitySummaryRows(activity)
  const interactionRows=interactionSummaryRows(activity)
  const projectRows=interactionRows.filter(([label])=>label.startsWith('Project link'))
  const navigationRows=interactionRows.filter(([label])=>label.startsWith('Navigation'))
  const timelineDay=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'})
  const timelineClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
  const timeline=[
    ...(summary?.events.map(e=>({time:e.time,label:e.kind==='view'?'Opened '+pageNames[e.page]:e.action?'Clicked '+ACTION_LABELS[e.action]:'Click',context:e.kind==='view'?'Page opened':'Action click · '+pageNames[e.page],interaction:e.kind==='action'}))??[]),
    ...activity.map(e=>({time:e.time,label:activityLabel(e.activity),context:activityCategory(e.activity)+' · '+(pageNames[e.page as PublicPage]??e.page),interaction:['project_click','navigation','card_drag'].includes(e.activity.kind)}))
  ].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)).map(e=>({...e,day:timelineDay.format(new Date(e.time)),clock:timelineClock.format(new Date(e.time))}))
  const reportSourceName=(source:'vercel'|'dbip')=>source==='vercel'?'Vercel':'DB-IP'
  const estimateRows:[string,string][]=[]
  if(report.metroArea)estimateRows.push(['Shared network area',report.metroArea+' (city not confirmed)'])
  for(const candidate of [report.displayEstimate,report.alternativeEstimate]){
    if(candidate)estimateRows.push([reportSourceName(candidate.source)+' estimate',[...new Set([candidate.city,candidate.region,countryName(candidate.country)].filter(Boolean))].join(', ')])
  }
  const locationRows:[string,string][]=[
    ['City (approximate)',city],['State / region (approximate)',region],['Country',country],
    ['Location reliability',locationStatus],['Displayed location',report.basis],...estimateRows,['Data reference','DB-IP City Lite']
  ]
  const limitNote=summary?.activityCapped?'Activity recording has approached its session limit; later entries may be missing.':''
  const details:[string,string][]=summary?[
    ['Visit reference','#'+reference],['Session started',formatTime(v.startedAt)],['Last observed activity',formatTime(summary.lastActivity)],
    ['Estimated visible time',duration(summary.visibleSeconds)],['Page views',String(views.length)],['Recorded click events',String(clickCount)],['Project link clicks',String(engagement.projectClickCount)],['Navigation clicks',String(engagement.navigationClickCount)],['Other action clicks',String(otherClickCount)],
    ['Entry page',page+' ('+v.page+')'],['Traffic source',source]
  ]:[['Visit reference','#'+reference],['Page opened',page+' ('+v.page+')'],['Traffic source',source]]
  if(shortVisit&&shortReport)details.unshift(['Visit number',shortVisit],['Report number',shortReport])
  const status=summary?(summary.final?'Estimated departure summary · based on last activity':summary.checkpoint*10+' minute checkpoint · activity so far'):''

  const privacy='Location is a network estimate and may differ from the visitor’s actual city. Sessions are anonymous browser-tab visits, not unique people. Departure and visible time are estimates; a visitor may resume the session.'
  const text=[
    'byraju. | Portfolio analytics',
    heading, status, '',
    'Time: '+date+' · '+time,
    ...locationRows.map(([k,val])=>k+': '+val),
    'Reference: https://db-ip.com',
    'Device: '+v.device,
    'Browser: '+v.browser,
    'Operating system: '+v.os,
    ...details.map(([k,val])=>k+': '+val),
    ...(summary?['','Project link clicks:',...(projectRows.length?projectRows.map(([k,val])=>k+': '+val):['None recorded']),'','Navigation clicks:',...(navigationRows.length?navigationRows.map(([k,val])=>k+': '+val):['None recorded']),'','Other action clicks:',...(actionCounts.length?actionCounts.map(([k,val])=>k+': '+val):['None recorded']),'','Pages opened:',...pageCounts.map(([k,val])=>k+': '+val),'','Engagement details (visibility is not a click):',...activityRows.map(([k,val])=>k+': '+val),'','Activity timeline (IST):',...timeline.flatMap((e,i)=>[...(i===0||e.day!==timeline[i-1].day?[e.day+' · IST']:[]),e.clock+' — '+e.label+' · '+e.context]),limitNote]:[]),
    'Sessions started today (IST): '+count,
    '', 'View visitor activity: '+dashboard,
    '', privacy, 'Notification settings: '+settings
  ].join('\n')
  const row=(label:string,value:string)=>`<tr><td width="42%" valign="top" style="padding:11px 10px 11px 0;border-bottom:1px solid #e6e6e6;font-size:13px;line-height:20px;color:#666666;">${escapeHtml(label)}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid #e6e6e6;text-align:right;font-size:14px;line-height:20px;color:#171717;font-weight:600;overflow-wrap:anywhere;">${escapeHtml(value)}</td></tr>`
  const timelineRows=timeline.map((e,i)=>
    (i===0||e.day!==timeline[i-1].day?`<tr><td colspan="2" style="padding:12px 0 8px;border-bottom:1px solid #dedede;font-size:12px;line-height:18px;font-weight:700;color:#666666;">${escapeHtml(e.day)} &middot; IST</td></tr>`:'')+
    `<tr><td width="76" valign="top" style="padding:11px 9px 11px 0;border-bottom:1px solid #e6e6e6;white-space:nowrap;font-size:12px;line-height:19px;font-variant-numeric:tabular-nums;color:#666666;">${escapeHtml(e.clock)}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid #e6e6e6;font-size:13px;line-height:19px;color:#171717;font-weight:${e.interaction?'700':'400'};">${escapeHtml(e.label)}<div class="muted" style="color:#777777;font-size:11px;line-height:16px;font-weight:400;margin-top:3px;">${escapeHtml(e.context)}</div></td></tr>`
  ).join('')
  const section=(label:string,rows:string)=>`<tr><td style="padding:22px 22px 0;"><h2 style="margin:0 0 5px;font-size:15px;line-height:21px;color:#171717;font-weight:700;">${escapeHtml(label)}</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">${rows}</table></td></tr>`
  // Table-based structure, no remote images, scripts, or web fonts. Inline styles
  // and a plain-text fallback keep the message readable in mobile mail clients.
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escapeHtml(subject)}</title><style>html,body{margin:0;padding:0;width:100%}table{border-spacing:0}a{color:inherit} @media only screen and (max-width:480px){.outer{padding:0!important}.header{padding:21px 20px!important}.headline{font-size:27px!important}.content{padding:22px 20px!important}} @media(prefers-color-scheme:dark){.canvas{background:#0b0b0b!important}.email-card{background:#181818!important;border-color:#333!important}.detail td{color:#f1f1f1!important;border-color:#343434!important}.detail h2{color:#fff!important}.muted{color:#b5b5b5!important}.summary{background:#252525!important;color:#f8f8f8!important;border-color:#454545!important}.count{color:#ff716b!important}.foot{color:#b5b5b5!important}}</style></head>
<body style="margin:0;padding:0;background:#f3f3f3;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;" class="canvas">
<div style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">An anonymous portfolio session report from byraju.in.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="canvas" bgcolor="#f3f3f3"><tr><td align="center" class="outer" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="560" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-card" bgcolor="#ffffff" style="max-width:560px;border:1px solid #dedede;border-radius:16px;overflow:hidden;background:#ffffff;">
<tr><td class="header" bgcolor="#111111" style="background:#111111;padding:25px 24px 23px;border-top:4px solid #ff4039;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-size:29px;line-height:34px;font-weight:900;letter-spacing:-1.8px;color:#ffffff;">byraju<span style="color:#ff4039;">.</span></td><td align="right" style="font-size:12px;line-height:18px;color:#c9c9c9;">Portfolio analytics</td></tr></table>
<h1 class="headline" style="font-size:30px;line-height:35px;letter-spacing:-1px;color:#ffffff;margin:24px 0 8px;font-weight:800;">${escapeHtml(heading)}<span style="color:#ff4039;">.</span></h1>
<p style="margin:0;color:#c9c9c9;font-size:13px;line-height:20px;">${escapeHtml(date)} &middot; ${escapeHtml(time)}</p>${status?`<p style="margin:6px 0 0;color:#c9c9c9;font-size:12px;line-height:18px;">${escapeHtml(status)}</p>`:''}
</td></tr>
<tr><td class="content" style="padding:22px 22px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="summary" bgcolor="#fff1ef" style="background:#fff1ef;border:1px solid #f5d5d2;border-radius:10px;"><tr><td style="padding:16px;color:#191919;"><div class="muted" style="font-size:12px;line-height:18px;color:#664744;">Sessions started on ${escapeHtml(date)} (IST)</div><div class="count" style="font-size:30px;line-height:34px;font-weight:800;letter-spacing:-1px;color:#c72420;">${escapeHtml(count)}</div></td></tr></table></td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="detail">
${section('Visit details',details.map(([k,val])=>row(k,val)).join(''))}
${summary?section('Project link clicks',projectRows.length?projectRows.map(([k,val])=>row(k.replace('Project link · ',''),val)).join(''):row('Project clicks','None recorded')):''}
${summary?section('Navigation clicks',navigationRows.length?navigationRows.map(([k,val])=>row(k.replace('Navigation · ',''),val)).join(''):row('Navigation','None recorded')):''}
${summary?section('Other action clicks',actionCounts.length?actionCounts.map(([k,val])=>row(k,val)).join(''):row('Other actions','None recorded')):''}
${summary?section('Pages opened',pageCounts.length?pageCounts.map(([k,val])=>row(k,val)).join(''):row('Page views','None recorded')):''}
${activityRows.length?section('Engagement details',activityRows.map(([k,val])=>row(k,val)).join('')):''}
${section('Location · approximate',locationRows.map(([k,val])=>row(k,val)).join(''))}
${section('Device & browser',row('Device',v.device)+row('Browser',v.browser)+row('Operating system',v.os))}
${summary?section('Activity timeline (IST)',timelineRows||row('Activity','None recorded')):''}
${limitNote?section('Recording limit',row('Note',limitNote)):''}
</table></td></tr>
<tr><td style="padding:25px 22px 20px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" bgcolor="#e6332c" style="border-radius:9px;background:#e6332c;"><a href="${dashboard}" style="display:block;padding:15px 16px;font-weight:700;font-size:15px;line-height:20px;color:#ffffff;text-decoration:none;">View visitor activity &rarr;</a></td></tr></table><p class="muted" style="margin:15px 0 0;color:#666666;font-size:12px;line-height:19px;">${escapeHtml(privacy)}</p></td></tr>
<tr><td class="foot" style="padding:17px 22px;border-top:1px solid #e6e6e6;color:#666666;font-size:12px;line-height:19px;">Private notification from <strong>byraju.in</strong><br><a href="https://db-ip.com" style="color:inherit;text-decoration:underline;">IP Geolocation by DB-IP</a><br><a href="${settings}" style="color:inherit;text-decoration:underline;">Manage visit notifications</a></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`
  return {subject,text,html}
}
