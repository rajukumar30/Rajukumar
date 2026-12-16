import type { PublicPage, Source } from './analytics-model'

type VisitDetails = {
  startedAt: string | Date
  city: string | null
  country: string
  region: string | null
  device: string
  browser: string
  os: string
  page: PublicPage
  source: Source
  todaySessions: number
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
export function visitEmail(v:VisitDetails){
  const started=new Date(v.startedAt)
  const date=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(started)
  const time=new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZone:'Asia/Kolkata'}).format(started)+' IST'
  const country=countryName(v.country)
  const city=v.city||'Not available'
  const region=v.region||'Not available'
  const page=pageNames[v.page]
  const count=Number.isSafeInteger(v.todaySessions)&&v.todaySessions>=0?v.todaySessions.toLocaleString('en-IN'):'—'
  const source=v.source==='Direct / unknown'?'Direct / unreported':v.source
  const subject='New portfolio visit · byraju.'
  const privacy='Location is a network estimate and may differ from the visitor’s actual city. Sessions are anonymous browser-tab visits, not unique people.'
  const text=[
    'byraju. | Portfolio analytics',
    'New portfolio visit', '',
    'Time: '+date+' · '+time,
    'City (approximate): '+city,
    'State / region (approximate): '+region,
    'Country: '+country,
    'Device: '+v.device,
    'Browser: '+v.browser,
    'Operating system: '+v.os,
    'Page opened: '+page+' ('+v.page+')',
    'Traffic source: '+source,
    'Sessions started today (IST): '+count,
    '', 'View visitor activity: '+dashboard,
    '', privacy, 'Notification settings: '+settings
  ].join('\n')
  const row=(label:string,value:string)=>`<tr><td width="42%" valign="top" style="padding:11px 10px 11px 0;border-bottom:1px solid #e6e6e6;font-size:13px;line-height:20px;color:#666666;">${escapeHtml(label)}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid #e6e6e6;text-align:right;font-size:14px;line-height:20px;color:#171717;font-weight:600;overflow-wrap:anywhere;">${escapeHtml(value)}</td></tr>`
  const section=(label:string,rows:string)=>`<tr><td style="padding:22px 22px 0;"><h2 style="margin:0 0 5px;font-size:15px;line-height:21px;color:#171717;font-weight:700;">${escapeHtml(label)}</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">${rows}</table></td></tr>`
  // Table-based structure, no remote images, scripts, or web fonts. Inline styles
  // and a plain-text fallback keep the message readable in mobile mail clients.
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escapeHtml(subject)}</title><style>html,body{margin:0;padding:0;width:100%}table{border-spacing:0}a{color:inherit} @media only screen and (max-width:480px){.outer{padding:0!important}.header{padding:21px 20px!important}.headline{font-size:27px!important}.content{padding:22px 20px!important}} @media(prefers-color-scheme:dark){.canvas{background:#0b0b0b!important}.email-card{background:#181818!important;border-color:#333!important}.detail td{color:#f1f1f1!important;border-color:#343434!important}.detail h2{color:#fff!important}.muted{color:#b5b5b5!important}.summary{background:#252525!important;color:#f8f8f8!important;border-color:#454545!important}.count{color:#ff716b!important}.foot{color:#b5b5b5!important}}</style></head>
<body style="margin:0;padding:0;background:#f3f3f3;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;" class="canvas">
<div style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">A new anonymous visit was recorded on byraju.in.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="canvas" bgcolor="#f3f3f3"><tr><td align="center" class="outer" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="560" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-card" bgcolor="#ffffff" style="max-width:560px;border:1px solid #dedede;border-radius:16px;overflow:hidden;background:#ffffff;">
<tr><td class="header" bgcolor="#111111" style="background:#111111;padding:25px 24px 23px;border-top:4px solid #ff4039;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-size:29px;line-height:34px;font-weight:900;letter-spacing:-1.8px;color:#ffffff;">byraju<span style="color:#ff4039;">.</span></td><td align="right" style="font-size:12px;line-height:18px;color:#c9c9c9;">Portfolio analytics</td></tr></table>
<h1 class="headline" style="font-size:30px;line-height:35px;letter-spacing:-1px;color:#ffffff;margin:24px 0 8px;font-weight:800;">New portfolio visit<span style="color:#ff4039;">.</span></h1>
<p style="margin:0;color:#c9c9c9;font-size:13px;line-height:20px;">${escapeHtml(date)} &middot; ${escapeHtml(time)}</p>
</td></tr>
<tr><td class="content" style="padding:22px 22px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="summary" bgcolor="#fff1ef" style="background:#fff1ef;border:1px solid #f5d5d2;border-radius:10px;"><tr><td style="padding:16px;color:#191919;"><div class="muted" style="font-size:12px;line-height:18px;color:#664744;">Sessions started today (IST)</div><div class="count" style="font-size:30px;line-height:34px;font-weight:800;letter-spacing:-1px;color:#c72420;">${escapeHtml(count)}</div></td></tr></table></td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="detail">
${section('Visit details',row('Page opened',page+' ('+v.page+')')+row('Traffic source',source))}
${section('Location · approximate',row('City',city)+row('State / region',region)+row('Country',country))}
${section('Device & browser',row('Device',v.device)+row('Browser',v.browser)+row('Operating system',v.os))}
</table></td></tr>
<tr><td style="padding:25px 22px 20px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" bgcolor="#e6332c" style="border-radius:9px;background:#e6332c;"><a href="${dashboard}" style="display:block;padding:15px 16px;font-weight:700;font-size:15px;line-height:20px;color:#ffffff;text-decoration:none;">View visitor activity &rarr;</a></td></tr></table><p class="muted" style="margin:15px 0 0;color:#666666;font-size:12px;line-height:19px;">${escapeHtml(privacy)}</p></td></tr>
<tr><td class="foot" style="padding:17px 22px;border-top:1px solid #e6e6e6;color:#666666;font-size:12px;line-height:19px;">Private notification from <strong>byraju.in</strong><br><a href="${settings}" style="color:inherit;text-decoration:underline;">Manage visit notifications</a></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`
  return {subject,text,html}
}
