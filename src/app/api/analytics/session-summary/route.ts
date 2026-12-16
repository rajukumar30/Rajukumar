import {timingSafeEqual} from 'node:crypto'
import {processSessionEmail} from '@/lib/analytics-visit-alert'
import {validSessionId} from '@/lib/analytics-session'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export async function POST(request:Request){
 const secret=process.env.ANALYTICS_SCHEDULER_SECRET
 const received=request.headers.get('authorization')??''
 const expected='Bearer '+secret
 const a=Buffer.from(received),b=Buffer.from(expected)
 if(!secret||a.length!==b.length||!timingSafeEqual(a,b))return new Response(null,{status:403})
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return new Response(null,{status:403})
 try{
  const raw=await request.text();if(raw.length>256)return new Response(null,{status:413})
  const {sessionId}=JSON.parse(raw)
  if(!validSessionId(sessionId))return new Response(null,{status:400})
  return Response.json({nextMs:await processSessionEmail(sessionId)},{headers:{'Cache-Control':'no-store'}})
 }catch{return new Response(null,{status:503})}
}
