import { NextResponse } from 'next/server'
import { configured, verifyPassword, newSession, COOKIE, cookieOptions, sessionLifetime } from '@/lib/analytics-auth'
import { allowedOrigin } from '@/lib/analytics-model'
import { allowLoginAttempt } from '@/lib/analytics-db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function back(request: Request, error?: string) {
  const url = new URL('/admin/analytics', request.url)
  if (error) url.searchParams.set('error',error)
  const response = NextResponse.redirect(url,303)
  response.headers.set('Cache-Control','no-store')
  return response
}
export async function POST(request: Request) {
  if (!allowedOrigin(request)) return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}})
  if (Number(request.headers.get('content-length') ?? 0)>2048) return new Response(null,{status:413})
  try {
    const body = await request.text()
    if (body.length>2048) return new Response(null,{status:413})
    const form = new URLSearchParams(body)
    if (form.get('action')==='logout') {
      const res=back(request)
      res.cookies.set(COOKIE,'',cookieOptions(0))
      return res
    }
    if (!configured()) return back(request,'unavailable')
    if (!await allowLoginAttempt()) return back(request,'limited')
    const password=form.get('password') ?? ''
    if (!verifyPassword(password)) return back(request,'invalid')
    const res=back(request)
    res.cookies.set(COOKIE,newSession(),cookieOptions(sessionLifetime))
    return res
  } catch { return back(request,'unavailable') }
}
