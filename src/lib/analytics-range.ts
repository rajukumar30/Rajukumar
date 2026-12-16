export type Period = {from:string;to:string;days:number;previousFrom:string;previousTo:string;preset?:7|30|90;invalid:boolean}
const DAY=86400000
export function dateShift(date:string, amount:number) {
  return new Date(Date.parse(date+'T00:00:00Z')+amount*DAY).toISOString().slice(0,10)
}
export function validDate(date:unknown):date is string {
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const ts=Date.parse(date+'T00:00:00Z')
  return Number.isFinite(ts)&&new Date(ts).toISOString().slice(0,10)===date
}
export function parsePeriod(query:{days?:unknown;from?:unknown;to?:unknown}, today=new Date().toISOString().slice(0,10)):Period {
  const preset=query.days==='7'?7:query.days==='90'?90:30
  const custom=query.from!==undefined||query.to!==undefined
  if(validDate(query.from)&&validDate(query.to)&&query.from>='2000-01-01'&&query.to<=today&&query.from<=query.to){
    const days=(Date.parse(query.to)-Date.parse(query.from))/DAY+1
    if(days<=366) return {from:query.from,to:query.to,days,previousFrom:dateShift(query.from,-days),previousTo:dateShift(query.from,-1),invalid:false}
  }
  const from=dateShift(today,1-preset)
  return {from,to:today,days:preset,previousFrom:dateShift(from,-preset),previousTo:dateShift(from,-1),preset,invalid:custom}
}
export function periodQuery(p:Period){return p.preset?'days='+p.preset:'from='+p.from+'&to='+p.to}
export function csvCell(value:string|number) {
  let str=String(value)
  if(typeof value==='string' && /^[\s]*[=+\-@]/.test(str)) str="'"+str
  return '"'+str.replace(/"/g,'""')+'"'
}
