/** Only fixed portfolio categories are accepted. Never collect arbitrary text or pointer coordinates. */
export const SECTIONS=['home','about','skills','process','projects','experience','contact','resume'] as const
export const NAV_TARGETS=['home','about','skills','process','projects','experience','contact','resume','all_projects','privacy'] as const
export const PROJECTS=['Orvilo','JobApplyAI','TrackWise','TempShare','DSA Journey','Silchar Otakus','Website Automation','PlaceExtract','SimpleMemo','Aureon Web Studio','NewsAI','InFace / FRAS','E-commerce Platform','POS & Inventory','CV Extractor','SMS Spam Detection','Face Mask Detection','OpenAI Summarizer','Office Countdown','Interview Scheduling Demo'] as const
export const SCROLL_MILESTONES=[25,50,75,100] as const
export const SECTION_LABELS:Record<string,string>={home:'Home',about:'About',skills:'Skills',process:'Process',projects:'Projects',experience:'Experience',contact:'Contact',resume:'Resume',all_projects:'All projects',privacy:'Privacy'}
export const IDLE_MS=30_000
export const ACTIVITY_CAP=500
export const BATCH_CAP=24
export type Activity =
  | {kind:'section';target:typeof SECTIONS[number];seconds:number}
  | {kind:'attention';active:number;idle:number;background:number}
  | {kind:'scroll';percent:typeof SCROLL_MILESTONES[number]}
  | {kind:'project_view'|'project_click';target:typeof PROJECTS[number]}
  | {kind:'navigation';target:typeof NAV_TARGETS[number]}
  | {kind:'card_drag';seconds:number}
export type ActivityEntry=Activity & {agoMs:number}
export type RecordedActivity={id:string;time:string;page:string;activity:Activity}
const within=(value:unknown,max:number):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=max
const includes=(list:readonly string[],value:unknown):value is string=>typeof value==='string'&&list.includes(value)

export function validateActivity(value:unknown):ActivityEntry|null{
  if(!value||typeof value!=='object')return null
  const v=value as Record<string,unknown>
  if(!within(v.agoMs,60_000))return null
  const agoMs=v.agoMs
  switch(v.kind){
    case 'section': return includes(SECTIONS,v.target)&&within(v.seconds,60)&&v.seconds>0?{kind:v.kind,target:v.target as typeof SECTIONS[number],seconds:v.seconds,agoMs}:null
    case 'attention': return within(v.active,60)&&within(v.idle,60)&&within(v.background,1800)&&v.active+v.idle<=60&&v.active+v.idle+v.background>0?{kind:v.kind,active:v.active,idle:v.idle,background:v.background,agoMs}:null
    case 'scroll': return SCROLL_MILESTONES.includes(v.percent as typeof SCROLL_MILESTONES[number])?{kind:v.kind,percent:v.percent as typeof SCROLL_MILESTONES[number],agoMs}:null
    case 'project_view': case 'project_click': return includes(PROJECTS,v.target)?{kind:v.kind,target:v.target as typeof PROJECTS[number],agoMs}:null
    case 'navigation': return includes(NAV_TARGETS,v.target)?{kind:v.kind,target:v.target as typeof NAV_TARGETS[number],agoMs}:null
    case 'card_drag': return within(v.seconds,600)?{kind:v.kind,seconds:v.seconds,agoMs}:null
    default:return null
  }
}
export function validateBatch(value:unknown):ActivityEntry[]|null{
  if(!Array.isArray(value)||value.length===0||value.length>BATCH_CAP)return null
  const result=value.map(validateActivity)
  return result.every((v):v is ActivityEntry=>v!==null)?result:null
}
export function activityLabel(a:Activity):string{
  switch(a.kind){
    case 'section':return SECTION_LABELS[a.target]+' · '+a.seconds+'s visible'
    case 'attention':return 'Time sample · '+[a.active?a.active+'s active':'',a.idle?a.idle+'s idle':'',a.background?a.background+'s background':''].filter(Boolean).join(', ')
    case 'scroll':return 'Reached '+a.percent+'% scroll depth'
    case 'project_view':return 'Project card visible: '+a.target
    case 'project_click':return 'Clicked project link: '+a.target
    case 'navigation':return 'Clicked navigation: '+SECTION_LABELS[a.target]
    case 'card_drag':return 'ID card drag · '+a.seconds+'s interaction'
  }
}
export function activityCategory(a:Activity):string{
  switch(a.kind){
    case 'project_click':return 'Project link click'
    case 'navigation':return 'Navigation click'
    case 'card_drag':return 'Card interaction'
    case 'project_view':return 'Visibility only'
    case 'section':return 'Section visibility'
    case 'scroll':return 'Scroll milestone'
    case 'attention':return 'Time estimate'
  }
}
export function summarizeActivity(events:RecordedActivity[]){
  const sections:Record<string,number>={}
  const projects=new Set<string>(),projectClicks=new Set<string>()
  const projectClickCounts:Record<string,number>={},navigationCounts:Record<string,number>={}
  let active=0,idle=0,background=0,drags=0,dragSeconds=0,scroll=0,samples=0
  const scrollByPage:Record<string,number>={}
  for(const {activity:a,page} of events){
    if(a.kind==='section')sections[a.target]=(sections[a.target]??0)+a.seconds
    if(a.kind==='attention'){active+=a.active;idle+=a.idle;background+=a.background;samples++}
    if(a.kind==='card_drag'){drags++;dragSeconds+=a.seconds}
    if(a.kind==='scroll'){scroll=Math.max(scroll,a.percent);scrollByPage[page]=Math.max(scrollByPage[page]??0,a.percent)}
    if(a.kind==='project_view')projects.add(a.target)
    if(a.kind==='project_click'){projectClicks.add(a.target);projectClickCounts[a.target]=(projectClickCounts[a.target]??0)+1}
    if(a.kind==='navigation')navigationCounts[a.target]=(navigationCounts[a.target]??0)+1
  }
  return {sections,projects:[...projects],projectClicks:[...projectClicks],projectClickCounts,navigationCounts,projectClickCount:Object.values(projectClickCounts).reduce((a,b)=>a+b,0),navigationClickCount:Object.values(navigationCounts).reduce((a,b)=>a+b,0),active,idle,background,drags,dragSeconds,scroll,scrollByPage,samples}
}
export function interactionSummaryRows(events:RecordedActivity[]):[string,string][]{
  const a=summarizeActivity(events)
  return [
    ...Object.entries(a.projectClickCounts).map(([name,n])=>['Project link · '+name,String(n)] as [string,string]),
    ...Object.entries(a.navigationCounts).map(([name,n])=>['Navigation · '+SECTION_LABELS[name],String(n)] as [string,string])
  ]
}
export function activitySummaryRows(events:RecordedActivity[]):[string,string][]{
  const a=summarizeActivity(events)
  const rows:[string,string][]=[]
  if(a.samples)rows.push(['Estimated active time',a.active+'s'],['Estimated visible idle time',a.idle+'s'],['Observed background time',a.background+'s'])
  for(const [section,seconds] of Object.entries(a.sections))rows.push([SECTION_LABELS[section]+' visible time',seconds+'s'])
  for(const [page,depth] of Object.entries(a.scrollByPage))rows.push(['Scroll depth · '+page,depth+'%'])
  if(a.drags)rows.push(['ID card drags',String(a.drags)],['ID card interaction duration',a.dragSeconds+'s'])
  if(a.projects.length)rows.push(['Project cards visible (not clicks)',a.projects.join(', ')])
  return rows
}
/** Divide a foreground interval at the last-input idle threshold. */
export function attentionTime(start:number,end:number,lastInput:number){
  const elapsed=Math.max(0,Math.min(60_000,end-start))
  const active=Math.max(0,Math.min(elapsed,lastInput+IDLE_MS-start))
  return {active,idle:elapsed-active}
}
