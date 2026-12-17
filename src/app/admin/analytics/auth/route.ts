import { setVisitAlerts } from '@/lib/analytics-visit-alert'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { configured, COOKIE, cookieOptions, validNewPassword } from '@/lib/analytics-auth'
import { allowedOrigin } from '@/lib/analytics-model'
import { authenticated, changePassword, limit, recoveryConfigured, requestReset, resetPassword, signIn, signOut, signOutAll } from '@/lib/analytics-owner'
export const runtime='nodejs'
export const dynamic='force-dynamic'
function back(request:Request,path='/admin/analytics',status?:string){
  const url=new URL(path,request.url)
  if(status)url.searchParams.set('status',status)
  const res=NextResponse.redirect(url,303);res.headers.set('Cache-Control','private, no-store');res.headers.set('Referrer-Policy','no-referrer');return res
}
function clear(res:NextResponse){res.cookies.set(COOKIE,'',cookieOptions(0));return res}
export async function POST(request:Request){
  if(!allowedOrigin(request)){
    // Do not log origins, request bodies, reset tokens or credentials.
    console.warn('analytics auth rejected: origin check failed')
    return new Response('Request rejected. Open the admin page directly and try again.',{status:403,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}})
  }
  if(Number(request.headers.get('content-length')??0)>4096)return new Response(null,{status:413})
  let path='/admin/analytics'
  try{
    const body=await request.text();if(body.length>4096)return new Response(null,{status:413})
    const form=new URLSearchParams(body)
    const action=form.get('action')??'login'
    const token=(await cookies()).get(COOKIE)?.value
    if(action==='logout'){await signOut(token);return clear(back(request))}
    if(!configured())return back(request,path,'unavailable')
    if(action==='reset_request'){
      path='/admin/analytics/reset'
      if(!recoveryConfigured())return back(request,path,'recovery_unavailable')
      if(!await limit('reset_request'))return back(request,path,'limited')
      return back(request,path,await requestReset()?'sent':'delivery_failed')
    }
    if(action==='reset'){
      path='/admin/analytics/reset'
      if(!await limit('reset_submit'))return back(request,path,'limited')
      const password=form.get('password')??''
      if(!validNewPassword(password)||password!==form.get('confirm'))return back(request,path,'invalid_password')
      if(!await resetPassword(form.get('token')??'',password))return back(request,path,'expired')
      return clear(back(request,'/admin/analytics','reset_success'))
    }
    if(action==='change'||action==='logout_all'||action==='visit_alerts'){
      path='/admin/analytics/security'
      if(!token||!await authenticated(token))return clear(back(request,'/admin/analytics'))
      if(action==='visit_alerts'){
        const enabled=form.get('enabled')
        if(enabled!=='true'&&enabled!=='false')return back(request,path,'alerts_error')
        return back(request,path,await setVisitAlerts(token,enabled==='true')?'alerts_saved':'alerts_error')
      }
      if(action==='logout_all')return await signOutAll(token)?clear(back(request,'/admin/analytics','signed_out')):back(request,path,'unavailable')
      if(!await limit('change'))return back(request,path,'limited')
      const password=form.get('password')??''
      if(!validNewPassword(password)||password!==form.get('confirm'))return back(request,path,'invalid_password')
      if(!await changePassword(token,form.get('current')??'',password))return back(request,path,'invalid_current')
      return clear(back(request,'/admin/analytics','changed'))
    }
    if(action!=='login')return new Response(null,{status:400})
    if(!await limit('login'))return back(request,path,'limited')
    const result=await signIn(form.get('password')??'',form.get('remember')==='on')
    if(!result)return back(request,path,'invalid')
    const res=back(request);res.cookies.set(COOKIE,result.token,cookieOptions(result.lifetime));return res
  }catch{console.warn('analytics auth operation failed');return back(request,path,'unavailable')}
}
