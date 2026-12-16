import { authenticated } from '@/lib/analytics-owner'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE } from '@/lib/analytics-auth'
import { getSessions } from '@/lib/analytics-session-db'
import { sessionFilters } from '@/lib/analytics-session'
import SessionView from './SessionView'

export const dynamic='force-dynamic'
export const runtime='nodejs'
export const metadata:Metadata={title:'Visitor Sessions | byraju.',robots:{index:false,follow:false,nocache:true}}
type Props={searchParams:Promise<{window?:string;filter?:string;page?:string}>}
export default async function SessionsPage({searchParams}:Props){
  if(!await authenticated((await cookies()).get(COOKIE)?.value))redirect('/admin/analytics')
  const q=sessionFilters(await searchParams)
  let result:Awaited<ReturnType<typeof getSessions>>|null=null
  try{result=await getSessions(q.hours,q.filter,q.page)}catch{}
  return <SessionView q={q} result={result} updatedAt={new Date().toISOString()}/>
}
