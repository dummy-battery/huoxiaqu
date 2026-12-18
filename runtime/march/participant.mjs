import {createColdMechanicalKernel} from '../source/modules/sol-save/cold-candidate/browser-kernel.mjs';
import {createColdMarchBusiness,createMarchReducer} from './reducer.mjs';
import {createPureNotifications} from './notifications.mjs';
import {captureLedgerBase} from '../source/modules/sol-timed-input/ledger-base.mjs';
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
export function createIntegratedMarchPreparation({owner,getContext,schema,lodash,readText,revokeCommittedIntents}) {
 let generation=0,last=null;const attempted=new Set(),tickets=new Map();
 const remember=(type,result)=>{
  const base=captureLedgerBase(getContext,owner,{generationType:type});
  if(!base.isCurrent())return {ok:false,reason:'march-prepared-source-expired'};
  const ctx=getContext();last={type,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),base:canonical(base.base),source:canonical(base.sourceContext)};
  return result;
 };
 const prepare=async ({type})=>{
  last=null;
  // The existing readonly base verifier supports protected sources without
  // granting consumer write authority. Do not gate their no-op on readPreparation.
  let readonly;
  try {readonly=captureLedgerBase(getContext,owner,{generationType:type});}catch(error){return {ok:false,reason:'march-readonly-base-unproven:'+error.message};}
  const top=readonly.base?.顶层;
  if (['continue','regenerate','swipe'].includes(type)) {
   return remember(type,{ok:true,noOp:true,readonlyAuthenticated:true});
  }
  if(readonly.isCurrent()&&!top?.地图系统?.移动状态&&!top?._派生?.$行军控制&&!top?._派生?.$剧情通知?.行军)return remember(type,{ok:true,noOp:true,readonlyAuthenticated:true});
  const api=owner.getConsumerApiV1(),pre=api?.readPreparation?.();if(!pre?.available||!api.current())return {ok:false,reason:'march-owner-preparation-unavailable'};
  const source=pre.sourceLease,ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId();
  const current=()=>api.current()&&getContext().chat===chat&&getContext().chatMetadata===metadata&&owner.checkSourceLease(source);
  const state=chat[source.index]?.variables?.[source.swipeId??0]?.stat_data;
  if(!state?.顶层?.地图系统?.移动状态&&!state?.顶层?._派生?.$行军控制&&!state?.顶层?._派生?.$剧情通知?.行军)return remember(type,{ok:true,noOp:true});
  if(canonical(readonly.base)!==canonical(state))return {ok:false,reason:'march-preparation-source-differs-from-capture-base'};
  const text=readText();if(typeof text!=='string')return {ok:false,reason:'march-input-source-unavailable'};
  const ticket=type==='normal'&&text.trim()?{文本:text.trim(),代次:++generation,聊天:chatId,元数据:metadata,前缀:chat.map(message=>({消息:message,页:message.swipe_id??0})),用户楼:chat.length}:null;
  if(ticket)tickets.set(ticket.代次,ticket);
  const inputCurrent=(t,submitted=false)=>{if(!t||tickets.get(t.代次)!==t||!current()||t.前缀.some((p,i)=>chat[i]!==p.消息||(chat[i]?.swipe_id??0)!==p.页))return false;const u=chat[t.用户楼];return !submitted||u?.is_user===true&&u.is_system!==true&&typeof u.mes==='string'&&u.mes.trim()===t.文本;};
  const view=metadata.成就状态;if(!view||typeof view!=='object'||Array.isArray(view))return {ok:false,reason:'march-achievement-view-unavailable'};
  const key=canonical([source.uid,source.revision,pre.baseStateRevision,pre.baseLedgerRevision]);if(attempted.has(key))return {ok:false,reason:'march-operation-already-attempted'};
  const attribution={聊天:chatId,线:state.顶层._派生.时间线状态.当前序号,楼:source.index,页:source.swipeId??0};
  function calculate(base,achievementView){
   const kernel=createColdMechanicalKernel({lodash,context:{chat,chatMetadata:metadata,chatId},achievementView});
   const notices=createPureNotifications({attribution,pendingIds:[]});
   try {const deps={...kernel.readMarchDependencies(),...notices,移动现上下文:()=>getContext(),生成前归属:c=>({聊天:c.getCurrentChatId()}),行军输入票据:tickets,行军输入仍在:inputCurrent};
    const next=createMarchReducer(deps)(base,{类型:type,聊天:chatId,行军输入:ticket}, {楼号:source.index,页号:source.swipeId??0});
    // Original reset emits {}; materialize only this known schema default object.
    if(next.顶层.跳跃时间&&canonical(next.顶层.跳跃时间.跳跃前位置快照)==='{}')next.顶层.跳跃时间.跳跃前位置快照=structuredClone(schema.parse(next).顶层.跳跃时间.跳跃前位置快照);
    return {state:next,intents:notices.readIntents()};
   }finally{kernel.retire();}
  }
  const preview=calculate(state,structuredClone(view));
  if(canonical(schema.parse(preview.state))!==canonical(preview.state))return {ok:false,reason:'march-schema-not-preserved'};
  if(!current()||canonical(api.readPreparation())!==canonical(pre))return {ok:false,reason:'march-preview-baseline-changed'};
  if(canonical(preview.state)===canonical(state))return remember(type,{ok:true,noOp:true});
  attempted.add(key);const operationId=owner.mint('march-preparation');
  const result=await api.commit({...pre,operationId,prepare(tx){
   if(!current())throw Error('march-owner-expired');
   const row=tx.records[source.index+1],entry=tx.ledger.records.find(r=>r.uid===source.uid);
   if(entry?.kind!=='ordinary'||entry.retirement||source.index!==tx.records.length-2||row.is_user||row.is_system||tx.ledger.frontierUid!==source.uid)throw Error('march-ordinary-frontier-required');
   if(canonical(tx.records[0].chat_metadata.成就状态)!==canonical(view))throw Error('march-achievement-view-changed');
   const old=row.variables[source.swipeId??0].stat_data,next=calculate(old,structuredClone(tx.records[0].chat_metadata.成就状态));
   if(canonical(next)!==canonical(preview)||canonical(schema.parse(next.state))!==canonical(next.state)||next.state.顶层.时间!==old.顶层.时间)throw Error('march-preview-or-schema-changed');
   row.variables[source.swipeId??0].stat_data=next.state;tx.completeSource(source.index,next.state,tx.ledger.currentState.timelineId,'ordinary',source.eventId);
   return {kind:'march-preparation',intents:next.intents};
  }});
  if(result.status!=='committed')return {ok:false,status:result.status,reason:result.reason};
  const back=await api.readResult({operationId,sourceUid:source.uid});if(back.status!=='committed'||!api.current())return {ok:false,status:'unknown',reason:'march-readback-unproven'};
  try {
   if(typeof revokeCommittedIntents!=='function'||await revokeCommittedIntents({receipt:back.receipt,intents:back.receipt.result.intents})!==true)return {ok:false,status:'unknown',reason:'march-ticket-revocation-unconfirmed'};
  }catch(error){return {ok:false,status:'unknown',reason:'march-ticket-revocation-unconfirmed'};}
  return remember(type,{ok:true,committed:true});
 };
 prepare.verifyCaptureProof=proof=>{
  const ctx=getContext();return !!last&&owner.alive()&&ctx.chat===last.chat&&ctx.chatMetadata===last.metadata&&ctx.getCurrentChatId()===last.chatId
   &&proof?.generationType===last.type&&canonical(proof.base)===last.base&&canonical(proof.initialSourceContext)===last.source;
 };
 prepare.readStorySegment = proof => {
  const state = structuredClone(proof.base);
  const {chatMetadata} = getContext();
  const kernel = createColdMechanicalKernel({lodash,achievementView:chatMetadata.成就状态});
  try {
   const deps = kernel.readMarchDependencies(), original = state.顶层._派生?.$行军控制?.本段;
   deps.可安全跳跃至计算(state);
   const end = original?.起 === state.顶层.时间 ? original.止 : null;
   return createColdMarchBusiness({ ...deps, 移动现上下文: getContext,
     生成前归属: ctx => ({ 聊天: ctx.getCurrentChatId() }) }).算行军本段(state, end);
  } finally { kernel.retire(); }
 };
 return Object.freeze(prepare);
}
