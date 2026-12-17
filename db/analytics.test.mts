import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import { createHash, randomBytes, scryptSync } from 'node:crypto'
import { aggregateRows, engagementRows, deviceCategories, allowedOrigin, isTrackEvent, referrerSource } from '../src/lib/analytics-model.ts'
import { configured, newSession, verifyPassword, verifySession } from '../src/lib/analytics-auth.ts'
import { parsePeriod, csvCell } from '../src/lib/analytics-range.ts'
const event={page:'/resume',visit:true,source:'LinkedIn'} as const
assert(isTrackEvent(event))
assert(!isTrackEvent({...event,page:'/admin/analytics'}))
assert(!isTrackEvent({...event,source:'https://example.com/secret'}))
assert(!isTrackEvent({...event,visit:'yes'}))
assert.equal(referrerSource('https://www.linkedin.com/jobs/view/1?secret=abc','www.byraju.in'),'LinkedIn')
assert.equal(referrerSource('https://notlinkedin.com/?private=1','www.byraju.in'),'Other external')
assert.equal(referrerSource('https://www.byraju.in/projects','www.byraju.in'),'Direct / unknown')
assert.equal(referrerSource('https://www.google.co.in/search?q=secret','www.byraju.in'),'Google')
const geo=aggregateRows(event,new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-country-region':'UP','x-vercel-ip-city':'Greater%20Noida','x-forwarded-for':'192.0.2.123'}))
assert.equal(geo.find(row=>row.kind==='city')?.label,'Greater Noida, UP, IN')
assert(!JSON.stringify(geo).includes('192.0.2.123'))
assert.equal(aggregateRows({...event,visit:false},new Headers()).some(r=>r.kind==='source'),false)
assert.equal(aggregateRows(event,new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'<script>hello</script>'})).find(r=>r.kind==='city')?.label,'Unknown city')
assert(allowedOrigin(new Request('https://www.byraju.in/api',{headers:{origin:'https://www.byraju.in','sec-fetch-site':'same-origin'}})))
assert(!allowedOrigin(new Request('https://www.byraju.in/api',{headers:{origin:'https://other.example'}})))
const password='test-only-password-for-unit-tests'
const salt=randomBytes(16)
process.env.ANALYTICS_ADMIN_PASSWORD_HASH=salt.toString('hex')+':'+scryptSync(password,salt,32).toString('hex')
process.env.ANALYTICS_SESSION_SECRET=randomBytes(48).toString('hex')
process.env.ANALYTICS_DATABASE_URL='postgresql://test-only'
assert(configured())
assert(verifyPassword(password))
assert(!verifyPassword('wrong'))
const session=newSession()
assert(verifySession(session))
assert(!verifySession(undefined))
assert(!verifySession(session.slice(0,-1)+(session.endsWith('0')?'1':'0')))
assert(!verifySession('9999999999.'+'0'.repeat(32)+'.'+'0'.repeat(64)))
delete process.env.ANALYTICS_SESSION_SECRET
assert(!verifySession(session))
console.log('PASS: event validation, referrer minimization, location sanitization, no IP data, origin checks and password/session integrity.')

assert(isTrackEvent({type:'action',page:'/resume',action:'resume_download'}))
assert(!isTrackEvent({type:'action',page:'/resume',action:'custom_url'}))
assert(isTrackEvent({type:'duration',page:'/',seconds:30,sample:true}))
assert(!isTrackEvent({type:'duration',page:'/',seconds:61,sample:true}))
assert(!isTrackEvent({type:'duration',page:'/',seconds:1.5,sample:false}))
assert(!isTrackEvent({...event,type:'unknown'}))
assert.equal(deviceCategories('Mozilla/5.0 (Linux; Android 12; Mobile) Chrome/130.0').device,'Mobile')
assert.equal(deviceCategories('Mozilla/5.0 (Linux; Android 12) Chrome/130.0').device,'Tablet')
assert.equal(deviceCategories('Windows NT 10.0 Chrome/130.0 Edg/130.0').browser,'Edge')
assert.equal(deviceCategories('iPhone CriOS/120 Mobile Safari/604').browser,'Chrome')
assert.equal(engagementRows(event,new Headers({'user-agent':'Windows NT 10.0 Chrome/130.0','x-vercel-ip-country':'IN','x-vercel-ip-country-region':'UP'})).find(r=>r.kind==='region')?.label,'Uttar Pradesh, IN')
assert.equal(engagementRows({type:'action',page:'/resume',action:'resume_download'},new Headers())[0].value,1)
assert.equal(engagementRows({type:'duration',page:'/',seconds:30,sample:true},new Headers())[0].samples,1)
assert.equal(engagementRows({type:'duration',page:'/',seconds:30,sample:false},new Headers())[0].samples,0)
const p=parsePeriod({from:'2026-12-10',to:'2026-12-16'},'2026-12-16')
assert.equal(p.days,7)
assert.equal(p.previousFrom,'2026-12-03')
assert.equal(p.previousTo,'2026-12-09')
assert(parsePeriod({from:'2026-02-30',to:'2026-03-01'},'2026-12-16').invalid)
assert(parsePeriod({from:'2024-01-01',to:'2026-12-16'},'2026-12-16').invalid)
assert(parsePeriod({from:'2026-12-10',to:'2026-12-17'},'2026-12-16').invalid)
assert.equal(csvCell('=SUM(1,2)'), `"'=SUM(1,2)"`)
console.log('PASS: engagement types, device and region categorization, duration samples, date validation, period comparison and CSV safety.')

import { validSessionId, nextSession, SESSION_IDLE_MS, SESSION_MAX_MS, sessionFilters } from '../src/lib/analytics-session.ts'
const first='2684a42c-1310-4703-8e31-4beb2bad233c'
const second='62bd9298-9684-4889-908e-21719ce2b06e'
assert(validSessionId(first))
assert(!validSessionId('user@example.com'))
assert(!validSessionId('00000000-0000-0000-0000-000000000000'))
const initial=nextSession(null,1000,()=>first)
assert.equal(initial.id,first)
const same=nextSession(initial,2000,()=>second)
assert.equal(same.id,first)
assert.equal(same.last,2000)
assert.equal(nextSession(same,2000+SESSION_IDLE_MS,()=>second).id,second)
assert.equal(nextSession({...initial,last:1000+SESSION_MAX_MS-1000},1000+SESSION_MAX_MS,()=>second).id,second)
assert.equal(nextSession({...initial,last:5000},3000,()=>second).id,second)
assert.deepEqual(sessionFilters({window:'24h',filter:'whatsapp',page:'2'}),{hours:24,filter:'whatsapp',page:2,window:'24h'})
assert.deepEqual(sessionFilters({window:'invalid',filter:'raw url',page:'0'}),{hours:168,filter:'all',page:1,window:'7d'})
console.log('PASS: random session identifier validation, reuse, expiry, and report filters.')

import { approximateCity } from '../src/lib/analytics-model.ts'
assert.equal(approximateCity(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'Greater%20Noida'})),'Greater Noida')
assert.equal(approximateCity(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'Bengaluru'})),'Bengaluru')
assert.equal(approximateCity(new Headers({'x-vercel-ip-city':'Noida'})),null)
assert.equal(approximateCity(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'<script>bad</script>'})),null)
assert.equal(approximateCity(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'a'.repeat(81)})),null)
assert.equal(approximateCity(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'%E0%A4%A'})),null)
assert.equal(approximateCity(new Headers({'x-vercel-ip-country':'IN'})),null)
console.log('PASS: coarse session city validation, unknown and malformed city handling.')

import {hashPassword,validNewPassword,opaqueToken,validOpaqueToken,tokenDigest,rememberedLifetime} from '../src/lib/analytics-auth.ts'
process.env.ANALYTICS_SESSION_SECRET='dummy-test-secret-only-for-auth-verification'
const newPassword='correct-horse-test-only-2026'
assert(!validNewPassword('short'))
assert(validNewPassword(newPassword))
const hashed=hashPassword(newPassword)
assert(hashed.startsWith('scrypt2:'))
assert(verifyPassword(newPassword,hashed))
assert(!verifyPassword('incorrect',hashed))
const opaque=opaqueToken()
assert(validOpaqueToken(opaque))
assert.notEqual(opaque,opaqueToken())
assert.notEqual(tokenDigest(opaque,'session'),tokenDigest(opaque,'reset'))
assert.equal(rememberedLifetime,30*24*60*60)
console.log('PASS: updated password hashing, token randomness and purpose separation, 30-day session duration.')

import { approximateRegion } from '../src/lib/analytics-model.ts'
import { visitEmail, analyticsSender } from '../src/lib/analytics-visit-email.ts'
assert.deepEqual(approximateRegion(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-country-region':'HR'})),{country:'IN',code:'HR',label:'Haryana'})
assert.equal(approximateRegion(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-country-region':'<x>'})).label,null)
const sampleEmail=visitEmail({startedAt:'2026-12-16T15:19:52Z',city:'Faridabad & <test>',country:'IN',region:'Haryana',device:'Mobile',browser:'Chrome',os:'Android',page:'/',source:'Direct / unknown',todaySessions:3},first)
assert(sampleEmail.html.includes('Faridabad &amp; &lt;test&gt;'))
assert(!sampleEmail.html.includes('Faridabad & <test>'))
assert(sampleEmail.html.includes('Sessions started on 16 Dec 2026 (IST)'))
assert(sampleEmail.text.includes('Country: India'))
assert(sampleEmail.text.includes('8:49:52 pm IST')||sampleEmail.text.includes('8:49:52 PM IST'))
assert(sampleEmail.text.includes('Browser: Chrome'))
assert(sampleEmail.text.includes('State / region (approximate): Haryana'))
assert.equal(analyticsSender('byraju Security <security@mail.byraju.in>'),'byraju Analytics <security@mail.byraju.in>')
console.log('PASS: branded alert escaping, India region/country labels, IST, plain text, sender address preservation.')

import {summaryDecision} from '../src/lib/analytics-session-email-timing.ts'
const base={started:0,lastSeen:0,leave:null,lastCheckpoint:0,finalSeen:null,now:0}
assert.equal(summaryDecision({...base,now:120000}).kind,'final')
assert.equal(summaryDecision({...base,now:600000,lastSeen:590000}).kind,'update')
assert.equal(summaryDecision({...base,now:600000,lastSeen:590000,lastCheckpoint:1}).kind,'wait')
assert.equal(summaryDecision({...base,now:45000,leave:0}).kind,'final')
assert.equal(summaryDecision({...base,now:120000,finalSeen:0}).kind,'stop')
assert.equal(summaryDecision({...base,now:200000,lastSeen:190000,finalSeen:0}).kind,'wait')
const report=visitEmail({startedAt:'2026-12-16T15:19:52Z',city:'Faridabad',country:'IN',region:'Haryana',device:'Mobile',browser:'Chrome',os:'Android',page:'/',source:'Direct / unknown',todaySessions:3,summary:{final:true,checkpoint:0,lastActivity:'2026-12-16T15:20:52Z',visibleSeconds:60,events:[{time:'2026-12-16T15:19:52Z',kind:'view',page:'/',action:null},{time:'2026-12-16T15:20:00Z',kind:'action',page:'/',action:'resume_download'}]}},first)
assert(report.subject.startsWith('[byraju.] Visit #'))
assert(report.subject.includes(' | Final | '))
assert(report.html.includes('Resume download button'))
assert(report.html.includes('Activity timeline (IST)'))
assert(report.text.includes('Estimated visible time: 1m 0s'))
console.log('PASS: ten-minute checkpoints, departure grace, missing departure fallback, resumed activity and session report.')

import {validateActivity,validateBatch,attentionTime,summarizeActivity,activityLabel,PROJECTS,NAV_TARGETS,BATCH_CAP,type RecordedActivity} from '../src/lib/analytics-activity.ts'
assert.deepEqual(validateActivity({kind:'section',target:'skills',seconds:12,agoMs:100,secret:'not stored'}),{kind:'section',target:'skills',seconds:12,agoMs:100})
assert.equal(validateActivity({kind:'section',target:'<script>',seconds:12,agoMs:0}),null)
assert.equal(validateActivity({kind:'section',target:'home',seconds:61,agoMs:0}),null)
assert.equal(validateActivity({kind:'attention',active:60,idle:1,background:0,agoMs:0}),null)
assert.equal(validateActivity({kind:'attention',active:0,idle:0,background:1801,agoMs:0}),null)
assert.equal(validateActivity({kind:'scroll',percent:42,agoMs:0}),null)
assert.equal(validateActivity({kind:'card_drag',seconds:4,agoMs:-1}),null)
assert.equal(validateActivity({kind:'project_click',target:'https://private.example',agoMs:0}),null)
assert.equal(validateBatch(Array(BATCH_CAP+1).fill({kind:'scroll',percent:25,agoMs:0})),null)
assert.equal(validateBatch([{kind:'scroll',percent:25,agoMs:0},{kind:'bad',agoMs:0}]),null)
for(const title of PROJECTS)assert(validateActivity({kind:'project_view',target:title,agoMs:0}))
for(const target of NAV_TARGETS)assert(validateActivity({kind:'navigation',target,agoMs:0}))
assert.deepEqual(attentionTime(25_000,35_000,0),{active:5000,idle:5000})
assert.deepEqual(attentionTime(45_000,50_000,0),{active:0,idle:5000})
assert.deepEqual(attentionTime(20_000,25_000,23_000),{active:5000,idle:0})
const detail:RecordedActivity[]=[
 {id:'1',time:'2026-12-16T15:19:55Z',page:'/',activity:{kind:'section',target:'about',seconds:12}},
 {id:'2',time:'2026-12-16T15:20:10Z',page:'/',activity:{kind:'card_drag',seconds:3}},
 {id:'3',time:'2026-12-16T15:20:15Z',page:'/',activity:{kind:'attention',active:15,idle:5,background:0}},
 {id:'4',time:'2026-12-16T15:20:20Z',page:'/',activity:{kind:'scroll',percent:75}},
 {id:'5',time:'2026-12-16T15:20:21Z',page:'/',activity:{kind:'project_view',target:'Orvilo'}},
 {id:'6',time:'2026-12-16T15:20:22Z',page:'/',activity:{kind:'navigation',target:'resume'}},
 {id:'7',time:'2026-12-16T15:20:23Z',page:'/projects',activity:{kind:'project_click',target:'TrackWise'}},
]
const stats=summarizeActivity(detail)
assert.equal(stats.sections.about,12);assert.equal(stats.dragSeconds,3);assert.equal(stats.drags,1);assert.equal(stats.scroll,75)
assert.equal(stats.active,15);assert.equal(stats.idle,5);assert.deepEqual(stats.projects,['Orvilo']);assert.deepEqual(stats.projectClicks,['TrackWise'])
assert.equal(activityLabel(detail[1].activity),'ID card drag · 3s interaction')
const advancedReport=visitEmail({startedAt:'2026-12-16T15:19:52Z',city:'Faridabad',country:'IN',region:'Haryana',device:'Mobile',browser:'Chrome',os:'Android',page:'/',source:'Direct / unknown',todaySessions:2,summary:{final:true,checkpoint:0,lastActivity:'2026-12-16T15:20:52Z',visibleSeconds:60,events:[{time:'2026-12-16T15:19:52Z',kind:'view',page:'/',action:null},{time:'2026-12-16T15:20:00Z',kind:'action',page:'/',action:'resume_download'}],activity:detail}},first)
for(const part of ['ID card drag','About visible time','75%','Orvilo','TrackWise','Estimated active time','Clicked navigation: Resume']){assert(advancedReport.html.includes(part));assert(advancedReport.text.includes(part))}
assert(advancedReport.text.indexOf('About · 12s visible')<advancedReport.text.indexOf('Clicked Resume download button'))
assert(advancedReport.text.indexOf('Clicked Resume download button')<advancedReport.text.indexOf('ID card drag · 3s interaction'))
console.log('PASS: detailed event allowlists, sanitization, batch bounds, attention intervals, summary and chronological emails.')

import { sourceLocation, reconcileLocation, vercelLocation, locationStatusLabel, reportLocation } from '../src/lib/analytics-location-model.ts'
const loc=(city:string|null,region:string|null,code:string|null=null,country='IN')=>sourceLocation(country,city,code,region)
const faridabad=loc('Faridabad','Haryana','HR')
const noida=loc('Noida','Uttar Pradesh','UP')
const aizawl=loc('Aizawl','Mizoram','MZ')
const dibrugarh=loc('Dibrugarh','Assam','AS')
const differentStates=reconcileLocation(faridabad,noida)
assert.deepEqual(differentStates,{country:'IN',city:null,region:null,regionCode:'',status:'country-match',displayEstimate:{...faridabad,source:'vercel'},alternativeEstimate:{...noida,source:'dbip'},metroArea:'Delhi NCR'})
assert.equal(reconcileLocation(aizawl,dibrugarh).status,'country-match')
const greaterNoida=loc('Greater Noida','Uttar Pradesh')
assert.deepEqual(reconcileLocation(noida,greaterNoida),{country:'IN',city:null,region:'Uttar Pradesh',regionCode:'UP',status:'region-match',displayEstimate:{...noida,source:'vercel'},alternativeEstimate:{...greaterNoida,source:'dbip'},metroArea:'Delhi NCR'})
assert.equal(reconcileLocation(noida,loc('noida','Uttar Pradesh')).status,'city-match')
assert.equal(reconcileLocation(noida,loc('Noida','Haryana')).status,'country-match')
assert.equal(reconcileLocation(noida,loc('Noida',null,null,'US')).status,'country-conflict')
assert.equal(reconcileLocation(noida,null).status,'vercel-only')
assert.equal(reconcileLocation(loc(null,null,null,'Unknown'),noida).status,'dbip-only')
assert.equal(reconcileLocation(loc(null,null,null,'Unknown'),null).status,'unavailable')
assert.equal(reconcileLocation(loc('Bhubaneswar','Odisha','OD'),loc('Bhubaneswar','Orissa')).status,'city-match')
assert.equal(reconcileLocation(loc('Los Angeles','CA','CA','US'),loc('Los Angeles','California',null,'US')).status,'city-match')
assert.equal(sourceLocation('IN','<script>',null,'<script>').city,null)
assert.equal(vercelLocation(new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-country-region':'MZ','x-vercel-ip-city':'Aizawl'})).region,'Mizoram')
assert.equal(aggregateRows(event,new Headers({'x-vercel-ip-city':'Faridabad'}),differentStates).find(r=>r.kind==='city')?.label,'Unknown city')
assert.equal(engagementRows(event,new Headers({'x-vercel-ip-country-region':'HR'}),differentStates).find(r=>r.kind==='region')?.label,'Unknown region')
assert.match(locationStatusLabel(differentStates.status),/Only country agrees/)
assert(!JSON.stringify(aggregateRows(event,new Headers(),differentStates)).includes('Faridabad'))
console.log('PASS: location agreement, Indian cross-state conflicts, state fallback, international regions, one-source and unknown fallbacks, resolved aggregates.')

import { visitReference, reportReference } from '../src/lib/analytics-visit-reference.ts'
const emailFixture={startedAt:'2026-12-16T15:19:52Z',city:'Noida',country:'IN',region:'Uttar Pradesh',device:'Mobile',browser:'Chrome',os:'Android',page:'/' as const,source:'Direct / unknown' as const,todaySessions:3}
const summaryFixture={final:true,checkpoint:0,lastActivity:'2026-12-16T15:24:24.000Z',visibleSeconds:272,events:[{time:'2026-12-16T15:20:00Z',kind:'action' as const,page:'/' as const,action:'resume_download' as const}]}
const finalEmail=visitEmail({...emailFixture,summary:summaryFixture},first)
const another=visitEmail({...emailFixture,summary:summaryFixture},second)
const update10=visitEmail({...emailFixture,summary:{...summaryFixture,final:false,checkpoint:1}},first)
const update20=visitEmail({...emailFixture,summary:{...summaryFixture,final:false,checkpoint:2}},first)
const resumed=visitEmail({...emailFixture,summary:{...summaryFixture,lastActivity:'2026-12-16T15:24:24.001Z'}},first)
assert.equal(new Set([finalEmail,another,update10,update20,resumed].map(m=>m.subject)).size,5)
assert.equal(visitReference(first),visitReference(first))
assert.notEqual(visitReference(first),visitReference(second))
for(const email of [finalEmail,update10,update20,resumed]){
  assert(email.subject.includes('Visit #'+visitReference(first)))
  assert(email.text.includes('Visit reference: #'+visitReference(first)))
  assert(email.html.includes('#'+visitReference(first)))
  assert(!JSON.stringify(email).includes(first))
}
assert(finalEmail.subject.includes('Report #'+reportReference(first,summaryFixture.lastActivity)))
assert(finalEmail.subject.includes('Noida (est.) | 4m 32s visible | 1 click'))
assert(update10.subject.includes('10-min update'))
assert(update20.subject.includes('20-min update'))
const uncertain=visitEmail({...emailFixture,city:null,region:null,country:'Unknown',summary:summaryFixture},first)
assert(uncertain.subject.includes('Location unknown'))
const malformed=visitEmail({...emailFixture,city:'Noida\r\nBCC: fake|text',summary:summaryFixture},first)
assert(!/[\r\n]/.test(malformed.subject))
assert(!malformed.subject.includes('fake|text'))
console.log('PASS: unique stable visit references, distinct checkpoint/final/resumed subjects, readable estimates, and no raw UUID or header line breaks.')

import {reportKey,providerReportStatus,emailReportStatusLabel} from '../src/lib/analytics-email-report.ts'
assert.equal(reportKey(false,1,900001),'update-1')
assert.equal(reportKey(false,1,900002),'update-1')
assert.notEqual(reportKey(true,1,900001),reportKey(true,1,900002))
assert.equal(providerReportStatus(200),'accepted')
assert.equal(providerReportStatus(202),'accepted')
assert.equal(providerReportStatus(400),'rejected')
assert.equal(providerReportStatus(429),'rejected')
assert.equal(providerReportStatus(503),'unconfirmed')
assert.match(emailReportStatusLabel('accepted'),/Provider accepted/)
assert.match(emailReportStatusLabel('pending'),/outcome not recorded/)
assert.match(emailReportStatusLabel('quota_skipped'),/daily limit/)
console.log('PASS: notification report keys, provider outcomes and honest audit labels.')

const countryConflict=reconcileLocation(noida,loc('Boston','Massachusetts','MA','US'))
assert.equal(countryConflict.country,'Unknown')
assert.equal(countryConflict.city,null)
assert.deepEqual(countryConflict.displayEstimate,{...noida,source:'vercel'})
const shown=reportLocation(countryConflict,{country:'Unknown',city:null,region:null})
assert.equal(shown.city,'Noida')
assert.equal(shown.country,'IN')
assert.equal(shown.region,'Uttar Pradesh')
assert.equal(shown.reliability,'Country estimates disagree')
assert.equal(shown.basis,'Vercel network estimate (unverified)')
assert(shown.fallback)
assert.equal(reportLocation(reconcileLocation(loc(null,null,null),aizawl),{country:'Unknown',city:null,region:null}).basis,'DB-IP network estimate (unverified)')
assert.equal(reportLocation(reconcileLocation(noida,loc('Noida','Uttar Pradesh')),{country:'Unknown',city:null,region:null}).fallback,false)
assert.equal(reportLocation({...countryConflict,displayEstimate:undefined},{country:'Unknown',city:null,region:null}).basis,'Earlier disagreement; source estimate not retained')
const fallbackEmail=visitEmail({...emailFixture,city:null,region:null,country:'Unknown',locationStatus:countryConflict.status,locationEstimate:countryConflict,summary:summaryFixture},first)
assert(fallbackEmail.subject.includes('Noida (unverified)'))
assert(fallbackEmail.text.includes('City (approximate): Noida'))
assert(fallbackEmail.text.includes('State / region (approximate): Uttar Pradesh'))
assert(fallbackEmail.text.includes('Country: India'))
assert(fallbackEmail.text.includes('Country estimates disagree'))
assert(fallbackEmail.html.includes('Vercel network estimate (unverified)'))
assert.equal(aggregateRows(event,new Headers(),countryConflict).find(x=>x.kind==='country')?.bucket,'Unknown')
assert.equal(aggregateRows(event,new Headers(),countryConflict).find(x=>x.kind==='city')?.label,'Unknown city')
assert.equal(engagementRows(event,new Headers(),countryConflict).find(x=>x.kind==='region')?.label,'Unknown region')
assert(JSON.stringify(countryConflict).length<1024)
console.log('PASS: country/city disagreement preserves a labeled display estimate, conservative aggregates, legacy and email rendering.')

import {formatShortNumber,formatShortReference} from '../src/lib/analytics-visit-reference.ts'
assert.equal(formatShortNumber(1),'001')
assert.equal(formatShortNumber(80),'080')
assert.throws(()=>formatShortNumber(1000))
assert.throws(()=>formatShortNumber(0))
const smallVisit={day:'2026-12-16',number:7}
const shortUpdate=visitEmail({...emailFixture,summary:{...summaryFixture,final:false,checkpoint:1}},first,{visit:smallVisit,report:{day:'2026-12-16',number:9}})
const shortFinal=visitEmail({...emailFixture,summary:summaryFixture},first,{visit:smallVisit,report:{day:'2026-12-16',number:10}})
const nextDayFinal=visitEmail({...emailFixture,summary:summaryFixture},first,{visit:smallVisit,report:{day:'2026-12-17',number:10}})
const differentVisit=visitEmail({...emailFixture,summary:summaryFixture},second,{visit:{day:'2026-12-17',number:7},report:{day:'2026-12-17',number:10}})
assert(shortUpdate.subject.includes('Visit #007 | 2026-12-16 UTC | 10-min update #009'))
assert(shortFinal.subject.includes('Visit #007 | 2026-12-16 UTC | Final #010'))
assert(nextDayFinal.subject.includes('Final #010 · 2026-12-17 UTC'))
assert.equal(new Set([shortUpdate,shortFinal,nextDayFinal,differentVisit].map(x=>x.subject)).size,4)
assert(!shortFinal.subject.includes(visitReference(first)))
assert(shortFinal.text.includes('Visit number: '+formatShortReference(smallVisit)))
assert(shortFinal.text.includes('Visit reference: #'+visitReference(first)))
console.log('PASS: 3-digit visit and report numbers, stable daily visit reference, UTC rollover and no long subject identifier.')

// Regression: three cards appeared on screen, only one actual project link click.
const exampleActivity:typeof detail=[
  {id:'1',time:'2026-12-17T02:12:35Z',page:'/',activity:{kind:'project_view',target:'Orvilo'}},
  {id:'2',time:'2026-12-17T02:12:36Z',page:'/',activity:{kind:'project_click',target:'Orvilo'}},
  {id:'3',time:'2026-12-17T02:12:39Z',page:'/',activity:{kind:'project_view',target:'JobApplyAI'}},
  {id:'4',time:'2026-12-17T02:12:40Z',page:'/',activity:{kind:'project_view',target:'TrackWise'}},
  {id:'5',time:'2026-12-17T02:12:42Z',page:'/',activity:{kind:'navigation',target:'resume'}},
  {id:'6',time:'2026-12-17T02:12:43Z',page:'/',activity:{kind:'attention',active:3,idle:0,background:0}},
]
const delhiNoida=reconcileLocation(loc('Delhi','Delhi','DL'),noida)
assert.equal(delhiNoida.metroArea,'Delhi NCR')
assert.equal(delhiNoida.city,null)
assert.equal(delhiNoida.alternativeEstimate?.city,'Noida')
assert.equal(reconcileLocation(aizawl,dibrugarh).metroArea,undefined)
assert.equal(reconcileLocation(aizawl,dibrugarh).alternativeEstimate?.city,'Dibrugarh')
assert.equal(reconcileLocation(noida,loc('Noida','Haryana')).metroArea,undefined)
const screenshotEmail=visitEmail({...emailFixture,startedAt:'2026-12-17T02:12:26Z',locationEstimate:delhiNoida,summary:{final:true,checkpoint:0,lastActivity:'2026-12-17T02:12:54Z',visibleSeconds:25,events:[
  {time:'2026-12-17T02:12:26Z',kind:'view',page:'/',action:null},
  {time:'2026-12-17T02:12:44Z',kind:'view',page:'/resume',action:null},
  {time:'2026-12-17T02:12:51Z',kind:'action',page:'/',action:'linkedin'}
],activity:exampleActivity}},first,{visit:{day:'2026-12-17',number:1},report:{day:'2026-12-17',number:1}})
assert.equal(summarizeActivity(exampleActivity).projectClickCount,1)
assert.equal(summarizeActivity(exampleActivity).navigationClickCount,1)
assert(screenshotEmail.subject.includes('Delhi NCR (unverified) | 25s visible | 3 clicks'))
assert(screenshotEmail.text.includes('Project link clicks:\nProject link · Orvilo: 1'))
assert(screenshotEmail.text.includes('Project cards visible (not clicks): Orvilo, JobApplyAI, TrackWise'))
assert(!screenshotEmail.text.includes('Clicked project link: JobApplyAI'))
assert(!screenshotEmail.text.includes('Clicked project link: TrackWise'))
assert(screenshotEmail.text.includes('DB-IP estimate: Noida, Uttar Pradesh, India'))
assert(screenshotEmail.text.includes('Vercel estimate: Delhi, India'))
assert(screenshotEmail.text.includes('07:42:36 — Clicked project link: Orvilo'))
assert(screenshotEmail.text.includes('07:42:39 — Project card visible: JobApplyAI'))
assert(!screenshotEmail.text.includes('0s idle, 0s background'))
assert(screenshotEmail.html.includes('white-space:nowrap'))
assert.equal(screenshotEmail.text.split('Activity timeline (IST):')[1].match(/17 Dec 2026 · IST/g)?.length,1)
console.log('PASS: screenshot reproduction, distinct project exposures/clicks, separate navigation and action counts, compact timeline and source estimates.')

// The recovery form must retain the browser's same-origin Origin header.
// Null origins must never bypass auth CSRF validation.
const resetPageSource=readFileSync(new URL('../src/app/admin/analytics/reset/page.tsx',import.meta.url),'utf8')
assert.match(resetPageSource,/referrer:'same-origin'/)
const authRequest=(origin:string,site='same-origin')=>new Request('https://www.byraju.in/admin/analytics/auth',{method:'POST',headers:{origin,'sec-fetch-site':site}})
assert(allowedOrigin(authRequest('https://www.byraju.in')))
assert(!allowedOrigin(authRequest('null')))
assert(!allowedOrigin(authRequest('https://other.example','cross-site')))
assert(!allowedOrigin(authRequest('https://www.byraju.in','cross-site')))
console.log('PASS: reset page preserves same-origin form Origin; null and cross-site auth requests remain rejected.')
