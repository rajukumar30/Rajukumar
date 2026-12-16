export type EmailReportStatus='pending'|'accepted'|'rejected'|'unconfirmed'|'failed'|'quota_skipped'
export type EmailReport={
  key:string
  kind:'checkpoint'|'final'
  checkpoint:number
  createdAt:string
  completedAt:string|null
  subject:string|null
  httpStatus:number|null
  status:EmailReportStatus
}
export const reportKey=(final:boolean,checkpoint:number,observed:number)=>final?'final-'+observed:'update-'+checkpoint
// A transport timeout or server error cannot prove that an email was not sent.
export const providerReportStatus=(httpStatus:number):EmailReportStatus=>httpStatus>=200&&httpStatus<300?'accepted':httpStatus>=400&&httpStatus<500?'rejected':'unconfirmed'
export const emailReportStatusLabel=(status:EmailReportStatus)=>{
  switch(status){
    case 'accepted':return 'Provider accepted'
    case 'rejected':return 'Provider rejected'
    case 'unconfirmed':return 'Outcome unconfirmed'
    case 'failed':return 'Failed before sending'
    case 'quota_skipped':return 'Skipped · daily limit'
    default:return 'Pending / outcome not recorded'
  }
}
