import {reduceDelivery} from './extracted.mjs';
export function createNotificationConsumer({getConsumerApi,tickets,readSchemaContract,digest}){
 const unknown=new Set(),attempted=new Set();
 return Object.freeze({async consume(){
  const captured=tickets.readCurrentOutput();if(!captured)return tickets.inspect?.().selection==='none'?{status:'not-needed',committed:false,reason:'no-notification-selected'}:{status:'not-committed',reason:'notification-output-unavailable'};
  const {ticket,proof}=captured;
  const valid=()=>{const current=tickets.readOutputProof(ticket);return !!current&&JSON.stringify(current)===JSON.stringify(proof)&&tickets.verifyOutputProof(ticket,proof)===true;};
  if(!valid()||proof.version!==1||!proof.requestId||!proof.chatId||!Number.isSafeInteger(proof.timelineId)||proof.timelineId<1
   ||!Array.isArray(proof.selectedEvents)||!proof.selectedEvents.length||proof.selectedEvents.some(e=>!e?.身份)
   ||new Set(proof.selectedEvents.map(e=>e.身份)).size!==proof.selectedEvents.length)return {status:'not-committed',reason:'notification-output-unproven'};
  const api=getConsumerApi();if(api?.version!==1||!api.available||!api.current()||api.chatId!==proof.chatId||api.ownerLease!==proof.ownerLease)return {status:'not-committed',reason:'notification-owner-unavailable'};
  const pre=api.readPreparation(),source=proof.sourceLease,output=proof.output;
  const equalSource=s=>s&&source&&['uid','revision','swipeId','index','eventId','ownerLease'].every(k=>s[k]===source[k]);
  if(!pre.available||!equalSource(pre.sourceLease)||output?.uid!==source.uid||output.revision!==source.revision||output.index!==source.index||output.swipeId!==source.swipeId||!valid())return {status:'not-committed',reason:'notification-source-mismatch'};
  const operationId='notification:'+digest(JSON.stringify(['notification-delivery-v1',proof.requestId,proof.chatId,source.uid,source.revision,source.swipeId,proof.selectedEvents.map(e=>e.身份)]));
  const prior=await api.readResult({operationId,sourceUid:source.uid});
  if(prior.status==='committed'&&prior.receipt?.result?.kind==='notification-delivery-consumption'&&prior.receipt.result.requestId===proof.requestId)return {...prior,duplicate:true};
  if(unknown.has(operationId)||prior.status==='unknown'&&(prior.reason!=='consumer-receipt-superseded'||attempted.has(operationId)))return {...prior,status:'unknown',committed:false};
  if(!api.current()||!valid())return {status:'not-committed',reason:'notification-output-expired-after-read'};
  attempted.add(operationId);
  let result;
  try { result=await api.commit({...pre,operationId,prepare(tx){
   if(!api.current()||!valid())throw Error('notification-output-expired-before-prepare');
   const record=tx.records[source.index+1],ledger=tx.ledger,entry=ledger.records.find(r=>r.uid===source.uid);
   if(source.index!==tx.records.length-2||record?.is_user===true||record?.is_system===true||!entry||entry.kind!=='ordinary'||entry.retirement||ledger.frontierUid!==source.uid||ledger.currentState.sourceUid!==source.uid||ledger.currentState.timelineId!==proof.timelineId)throw Error('notification-output-source-protected');
   const state=record.variables?.[source.swipeId??0]?.stat_data;
   if(!state?.顶层||state.顶层._派生?.时间线状态?.当前序号!==proof.timelineId)throw Error('notification-state-timeline-mismatch');
   const next=reduceDelivery(state,proof,valid);
   const schema=readSchemaContract().schema;const parsed=schema.parse(next);
   const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
   if(canonical(parsed)!==canonical(next))throw Error('notification-schema-consumption-not-preserved');
   if(!valid()||!api.current())throw Error('notification-output-expired-before-complete');
   record.variables[source.swipeId??0].stat_data=next;
   tx.completeSource(source.index,next,proof.timelineId,'ordinary',source.eventId);
   return {kind:'notification-delivery-consumption',requestId:proof.requestId,eventIds:proof.selectedEvents.map(e=>e.身份),sourceUid:source.uid};
  }}); }catch(error){unknown.add(operationId);return {status:'unknown',committed:false,reason:'notification-commit-unconfirmed',error:String(error?.message||error)};}
  if(result.status==='unknown')unknown.add(operationId);
  return result;
 }});
}
