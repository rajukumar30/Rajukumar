import { authenticated } from '@/lib/analytics-owner'
import { cookies } from 'next/headers'
import { COOKIE } from '@/lib/analytics-auth'
import { getAnalytics } from '@/lib/analytics-db'
import { csvCell, parsePeriod } from '@/lib/analytics-range'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}
export async function GET(request:Request){
  if(!await authenticated((await cookies()).get(COOKIE)?.value)) return new Response('Unauthorized',{status:401,headers})
  const params=new URL(request.url).searchParams
  const p=parsePeriod({days:params.get('days')??undefined,from:params.get('from')??undefined,to:params.get('to')??undefined})
  if(p.invalid)return new Response('Invalid date range',{status:400,headers})
  try{
    const d=await getAnalytics(p)
    const rows:(string|number)[][]=[
      ['Portfolio analytics',p.from,p.to,'UTC'],
      ['Metric','Current period','Previous period'],
      ['Page views',d.views,d.previous.views],['Estimated visits',d.visits,d.previous.visits],
      ['Resume download button clicks',d.downloads,d.previous.downloads],['Hire Me clicks',d.hire,d.previous.hire],
      ['Average visible seconds per measured page view',d.avgSeconds===null?'Unavailable':Math.round(d.avgSeconds),d.previous.avgSeconds===null?'Unavailable':Math.round(d.previous.avgSeconds)],
      ['Measured page views',d.durationSamples,d.previous.durationSamples],
      [],['Date','Page views','Estimated visits'],...d.timeline.map(r=>[r.date,r.views,r.visits])
    ]
    for(const [name,items,metric] of [
      ['Pages',d.pages,'views'],['Sources',d.sources,'visits'],['Countries',d.countries,'views'],['States / regions',d.regions,'views'],['Cities',d.cities,'views'],
      ['Devices',d.devices,'views'],['Browsers',d.browsers,'views'],['Operating systems',d.os,'views'],['Engagement actions',d.actions,'views'],
    ] as const){ rows.push([], [name,metric==='visits'?'Estimated visits':name==='Engagement actions'?'Clicks':'Page views'],...items.map(r=>[r.name,r[metric]])) }
    const csv='\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')
    return new Response(csv,{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="byraju-analytics-${p.from}-to-${p.to}.csv"`}})
  }catch{return new Response('Analytics temporarily unavailable',{status:503,headers})}
}
