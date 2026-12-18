import {canonical,digest,clone} from './ledger.mjs';
const hash=v=>'sha256:'+digest(canonical(v));
const same=(a,b)=>canonical(a)===canonical(b);
const insist=(v,e)=>{if(!v)throw Error(e);};
const empty=v=>v==null||v===''||Array.isArray(v)&&v.length===0;
const at=(state,path)=>path.reduce((v,k)=>v?.[k],state)??null;

// Pure construction/checking is not issuance. Only the fixed cold session's
// private independently executed target map grants prepared proof authority.
export function createJumpTargetBinding({record,plan,state,executionLog,natural,effectIntents,sourceId}) {
 const j=record?.jumpConsumed;
 insist(j?.version===1&&j.request?.跳跃状态==='请求中'&&j.request.目标时间===plan.endTime,'actual-jump-intent-required');
 insist(record.completed===true&&state.顶层.时间>=plan.baseTime&&state.顶层.时间<=plan.endTime,'jump-target-clock-unproven');
 const targetTime=state.顶层.时间;
 const actions=j.actions.map((a,i)=>{
  insist(a.time<=targetTime&&a.cleared===true&&empty(at(state,a.path)),'jump-consumed-action-residue');
  const payloadDigest=hash(a.before),scope={inputCursor:a.inputCursor,ordinal:i,path:a.path};
  return {id:hash({requestId:plan.requestId,source:plan.source,scope,payloadDigest}),time:a.time,path:clone(a.path),payloadDigest,inputCursor:clone(a.inputCursor),cleared:true};
 });
 const feeds=j.feeds.map((f,i)=>{
  insist(f.start<=targetTime&&Number.isFinite(f.minutes)&&f.minutes>0&&f.minutes<=1440,'jump-fed-day-unproven');
  return {id:hash({requestId:plan.requestId,source:plan.source,index:i,start:f.start,minutes:f.minutes}),index:i,start:f.start,minutes:f.minutes,
   beforeDigest:hash(f.before),afterDigest:hash(f.after)};
 });
 insist(new Set(feeds.map(f=>f.start)).size===feeds.length,'jump-day-consumed-twice');
 const executedCursor=executionLog.filter(e=>e.kind==='input'||e.kind==='provider').map(e=>({kind:e.kind,id:e.id,time:e.time}));
 insist(executedCursor.every(e=>e.time<=targetTime)&&same(executedCursor.filter(e=>e.kind==='input').map(e=>e.id),record.acceptedEventCursor),'jump-execution-cursor-mismatch');
 return {version:1,kind:'jump-consumed-intent-target',sourceId,requestId:plan.requestId,source:clone(plan.source),span:clone(plan.span),baseTime:plan.baseTime,targetTime,
  intentDigest:hash(j.request),stateDigest:hash(state),actions,feeds,executedCursor,naturalDigest:hash(natural??null),
  effectIntentsDigest:hash(effectIntents??[]),restorePolicy:'reset-old-jump-no-resume'};
}
export function verifyJumpTargetBinding({actual,expected,record,plan,state,executionLog,natural,effectIntents,sourceId}) {
 try {const rebuilt=createJumpTargetBinding({record,plan,state,executionLog,natural,effectIntents,sourceId});
  insist(expected&&same(actual,expected)&&same(actual,rebuilt),'same-session-jump-target-unproven');return {ok:true,binding:clone(rebuilt)};
 }catch(e){return {ok:false,code:e.message};}
}
export function makeJumpArchiveBinding({target,archive,producerState}) {
 insist(target&&target.stateDigest===hash(producerState)&&target.targetTime===archive.state.顶层.时间,'jump-archive-target-unproven');
 return {version:1,kind:'jump-consumed-intent-archive',archiveId:archive.archiveId,archiveKey:archive.stateRef.key,
  producerStateRevision:hash(producerState),finalStateRevision:archive.stateRef.digest,target:clone(target)};
}
export function verifyJumpRestoreProjection({archive,archived,restored}) {
 const binding=archive.completeCertificate?.jumpRestoreBinding;
 if(!binding)return {ok:true,required:false};
 insist(binding.archiveId===archive.archiveId&&binding.archiveKey===archive.stateRef.key&&binding.finalStateRevision===hash(archived)
  &&binding.target.targetTime===archived.顶层.时间&&binding.target.restorePolicy==='reset-old-jump-no-resume','jump-restore-archive-binding-mismatch');
 const jump=restored.顶层?.跳跃时间;
 insist(restored.顶层.时间===archived.顶层.时间&&jump?.跳跃状态==='未跳跃'&&jump.目标时间===null&&jump.跳跃前时间===null
  &&jump.跳跃分钟数===0&&jump.可安全跳跃至===null&&jump.跳跃打断原因===null&&same(jump.跳跃前位置快照,{})&&same(jump.限制因素列表,[])&&jump.最小限制因素==='','old-jump-restore-reset-unproven');
 insist(binding.target.actions.every(a=>empty(at(restored,a.path))),'consumed-jump-action-resurrected');
 const derived=restored.顶层?._派生;
 insist(!derived?.跳跃补给&&!derived?.本轮睡眠&&!derived?.跳跃稳定水源,'consumed-jump-intent-resurrected');
 // Feed is already part of the archived inventory/nutrition tree. Restoring
 // neither calls feeding nor transfers old intent into a new timeline.
 insist(same(restored.主角.背包,archived.主角.背包)&&restored.主角.能量===archived.主角.能量&&restored.主角.水分===archived.主角.水分
  &&same(restored.主角.饮食?.最近三天饮食??null,archived.主角.饮食?.最近三天饮食??null),'consumed-jump-feed-state-changed');
 return {ok:true,required:true,archiveId:archive.archiveId,targetTime:binding.target.targetTime,intentDigest:binding.target.intentDigest,
  executedCursor:clone(binding.target.executedCursor),feedCursor:binding.target.feeds.map(f=>f.id),actionCursor:binding.target.actions.map(a=>a.id),restorePolicy:binding.target.restorePolicy};
}
