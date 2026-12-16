import { after } from 'next/server'
import { noteSessionActivity } from '@/lib/analytics-visit-alert'
import { aggregateRows, engagementRows, allowedOrigin, isTrackEvent, approximateRegion, deviceCategories, PUBLIC_PAGES, type PublicPage } from '@/lib/analytics-model'
import { recordCounts } from '@/lib/analytics-db'
import { validSessionId } from '@/lib/analytics-session'
import { validateBatch } from '@/lib/analytics-activity'
import { recordActivity } from '@/lib/analytics-activity-db'
import { estimateLocation } from '@/lib/analytics-location'
import { recordSession } from '@/lib/analytics-session-db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function response(status: number) {
  return new Response(null, { status, headers:{'Cache-Control':'no-store'} })
}

export async function POST(request: Request) {
  const receivedAt=new Date().toISOString()
  if (!allowedOrigin(request)) return response(403)
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return response(204)
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') return response(204)
  const agent = request.headers.get('user-agent') ?? ''
  if (!agent || /bot\b|crawler|spider|headless|curl\/|wget\/|preview|facebookexternalhit/i.test(agent)) return response(204)
  if (!request.headers.get('content-type')?.startsWith('application/json')) return response(415)
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > 8192) return response(413)
  try {
    const body = await request.text()
    if (body.length > 8192) return response(413)
    const event: unknown = JSON.parse(body)
    if(typeof event==='object'&&event!==null&&(event as {type?:unknown}).type==='activity'){
      const v=event as {page?:PublicPage;sessionId?:unknown;events?:unknown}
      const events=validateBatch(v.events)
      if(!events||!validSessionId(v.sessionId)||!PUBLIC_PAGES.includes(v.page as PublicPage))return response(400)
      const page=v.page as PublicPage,id=v.sessionId
      if(await recordActivity(id,page,events,receivedAt)){
        const {browser,os}=deviceCategories(agent)
        after(async()=>{try{await noteSessionActivity(id,{type:'activity',page},{region:approximateRegion(request.headers),browser,os},receivedAt)}catch{}})
      }
      return response(204)
    }
    if(body.length>1024)return response(413)
    const leaving=typeof event==='object'&&event!==null&&(event as {type?:unknown}).type==='leave'&&PUBLIC_PAGES.includes((event as {page?:PublicPage}).page as PublicPage)
    if (!leaving&&!isTrackEvent(event)) return response(400)
    const id=(event as {sessionId?:unknown}).sessionId
    if(id!==undefined&&!validSessionId(id))return response(400)
    const region=approximateRegion(request.headers)
    const {browser,os}=deviceCategories(agent)
    const context={region,browser,os}
    if(leaving){
      if(!validSessionId(id))return response(400)
      const page=(event as {page:PublicPage}).page
      after(async()=>{try{await noteSessionActivity(id,{type:'leave',page},context,receivedAt)}catch{}})
      return response(204)
    }
    if(!isTrackEvent(event))return response(400)
    const location=event.type==='action'||event.type==='duration'?undefined:estimateLocation(request.headers)
    if(location)context.region={country:location.country,code:location.regionCode,label:location.region}
    await recordCounts(event.type === 'action' || event.type === 'duration' ? [] : aggregateRows(event,request.headers,location), engagementRows(event,request.headers,location))
    if(validSessionId(id)){try{
      await recordSession(id,event,request.headers,receivedAt,location)
      after(async()=>{try{await noteSessionActivity(id,event,context,receivedAt)}catch{/* Email never affects analytics collection. */}})
    }catch{ /* Aggregate traffic stays available even if the session log fails. */ }}
    return response(204)
  } catch { return response(503) }
}
