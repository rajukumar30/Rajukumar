import {DurableObject} from 'cloudflare:workers';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export class VisitTimer extends DurableObject {
 async arm(id,leaving){
  const previous=await this.ctx.storage.get('state');
  await this.ctx.storage.put('state',{id,created:previous?.created??Date.now(),version:crypto.randomUUID()});
  const due=Date.now()+(leaving?50000:65000);
  const existing=await this.ctx.storage.getAlarm();
  if(existing===null||existing>due)await this.ctx.storage.setAlarm(due);
 }
 async alarm(){
  const state=await this.ctx.storage.get('state');if(!state)return;
  if(Date.now()-state.created>26*60*60000){await this.ctx.storage.delete('state');return;}
  await this.ctx.storage.setAlarm(Date.now()+120000);
  const response=await fetch('https://www.byraju.in/api/analytics/session-summary',{method:'POST',headers:{authorization:'Bearer '+this.env.SCHEDULER_SECRET,'content-type':'application/json'},body:JSON.stringify({sessionId:state.id})});
  if(!response.ok)throw new Error('Summary endpoint unavailable');
  const result=await response.json();
  const current=await this.ctx.storage.get('state');
  if(result.nextMs===null){
   if(current?.version===state.version){await this.ctx.storage.deleteAlarm();await this.ctx.storage.delete('state');}
   return;
  }
  const next=Date.now()+Math.min(120000,Math.max(5000,Number(result.nextMs)||60000));
  const a=await this.ctx.storage.getAlarm();if(a===null||a>next)await this.ctx.storage.setAlarm(next);
 }
}
export default {
 async fetch(request,env){
  if(!env.SCHEDULER_SECRET||request.method!=='POST'||request.headers.get('authorization')!=='Bearer '+env.SCHEDULER_SECRET)return new Response(null,{status:403});
  let body;try{const raw=await request.text();if(raw.length>256)return new Response(null,{status:413});body=JSON.parse(raw);}catch{return new Response(null,{status:400});}
  if(!uuid.test(body?.sessionId??''))return new Response(null,{status:400});
  await env.VISIT_TIMER.getByName(body.sessionId).arm(body.sessionId,body.leaving===true);
  return new Response(null,{status:204});
 }
};
