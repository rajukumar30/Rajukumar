import { NextResponse } from 'next/server'
import { allowedOrigin } from '@/lib/analytics-model'
import { POST as ownerAuth } from '@/app/admin/analytics/auth/route'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export async function POST(request:Request){
  if(!allowedOrigin(request))return new Response(null,{status:403})
  // Old cached forms must not silently clear revocable sessions without revoking them.
  if(Number(request.headers.get('content-length')??0)>4096)return new Response(null,{status:413})
  const clone=request.clone()
  const body=await clone.text()
  if(body.length>4096)return new Response(null,{status:413})
  if(new URLSearchParams(body).get('action')==='logout')return NextResponse.redirect(new URL('/admin/analytics/security',request.url),303)
  return ownerAuth(request)
}
