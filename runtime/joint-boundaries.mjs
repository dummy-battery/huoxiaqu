import {canonical,digest} from './source/modules/sol-ledger/ledger.mjs';
import {pickColdEndpointMode} from './source/modules/sol-save/cold-candidate/browser-kernel.mjs';
import {seconds,gameTime} from './source/modules/sol-bugs/random-candidate/random-scheduler.mjs';

export const missingJoint=(reason,details={})=>({ok:false,code:'UNIMPLEMENTED',reason,ruleException:false,...details});
export const isDuel=state=>state?.顶层?.童话事件?.绝望童话事件?.阶段==='决战'||state?.顶层?.童话事件?.阶段==='决战';
const copy=structuredClone;
const phasePaths=[['顶层','童话事件','绝望童话事件','阶段'],['顶层','童话事件','阶段']];
const read=(value,path)=>path.reduce((v,key)=>v?.[key],value);
function assignedPhase(entry){
 const path=entry?.路径;
 if(!Array.isArray(path))return null;
 for(const full of phasePaths){
  if(path.length>full.length||!path.every((key,i)=>key===full[i]))continue;
  const phase=read(entry.值,full.slice(path.length));
  if(typeof phase==='string')return phase;
 }
 return null;
}

// This consumes an execution log. Accepted input alone never certifies an exit.
export function executedDuelExit({endpoint,plan,fromTime}){
 if(!Array.isArray(endpoint?.executionLog)||!plan?.events)return missingJoint('ACTUAL_DUEL_EXECUTION_LOG_REQUIRED');
 const candidates=[];
 for(const executed of endpoint.executionLog){
  if(executed.kind!=='input'||executed.time<fromTime)continue;
  const event=plan.events.find(e=>e.id===executed.id&&e.time===executed.time);
  if(!event||canonical(event.entry.路径)!==canonical(executed.path))continue;
  const phase=assignedPhase(event.entry);
  if(phase!==null&&phase!=='决战')candidates.push({time:executed.time,eventId:event.id,phase,
   executionLogDigest:'sha256:'+digest(canonical(endpoint.executionLog)),source:copy(plan.source),requestId:plan.requestId});
 }
 candidates.sort((a,b)=>a.time.localeCompare(b.time));
 return candidates.length?{ok:true,...candidates[0],candidates}:{ok:true,time:null,candidates:[],reason:'NO_EXECUTED_DUEL_EXIT'};
}

export function schedulerHorizon(endpoint,plan,verifiedDeath){
 if(endpoint?.kind!=='death-truncation')return {ok:true,endTime:endpoint?.jumpConsumption?.kind==='jump-consumed-intent-target'?endpoint.time:plan.endTime};
 if(verifiedDeath?.confirmed!==true||verifiedDeath.alive!==false||verifiedDeath.time!==endpoint.time)
  return missingJoint('ACTUAL_DEATH_TRUNCATION_GATE_REQUIRED');
 const t=seconds(endpoint.time),start=seconds(plan.baseTime);
 if(t===null||start===null||t<start)return missingJoint('ACTUAL_DEATH_CLOCK_INVALID');
 // This is only an inclusive scheduler bound; no state is sampled at this artificial second.
 return {ok:true,endTime:t===start?null:gameTime(t-1),deathTime:endpoint.time};
}

export function deathStateWithCommittedCheckpointLeaves({endpoint,liveState,commits}){
 const dead=copy(endpoint.state);
 if(commits.length){
  const source=liveState?.顶层?.死亡回归系统,target=dead.顶层?.死亡回归系统;
  if(!source||!target)throw Error('PREDEATH_CHECKPOINT_LEAVES_UNAVAILABLE');
  for(const key of ['检查点队列','最后写入检查点时间','当前激活存档下标','随机排期']){
   if(Object.hasOwn(source,key))target[key]=copy(source[key]);else delete target[key];
  }
 }
 return dead;
}

// The gateway owns session identity and proof signing. This module only asks
// that same session for dynamically expanding, independently executed targets.
export function createJointTargets({session,endpoint,initialValidation,lodash,validateState,isCurrent,toPoint,evidence,verifyComplete}){
 const times=new Set(),plans=new Map(),samples=new Map();let validation=initialValidation,failure=null;
 return {
  plans,samples,
  get validation(){return validation;},
  get failure(){return failure;},
  async sample(time){
   if(!isCurrent())return {ok:false,code:'STALE_REQUEST'};
   if(samples.has(time))return samples.get(time);
   if(endpoint.kind==='death-truncation'&&time>=endpoint.time)return missingJoint('DEATH_FIRST_NO_SAME_TIME_ARCHIVE',{deathTime:endpoint.time});
   times.add(time);
   const predeath=endpoint.kind==='death-truncation';
   if(predeath&&typeof session.certifyPreDeathTargets!=='function'){
    failure=missingJoint('PUBLISHED_SAME_SESSION_PREDEATH_INTERFACE_UNAVAILABLE',{time});return failure;
   }
   const deathRecordBefore=predeath?canonical(endpoint.record):null;
   const sealed=await (predeath?session.certifyPreDeathTargets({death:endpoint,targets:[...times].sort(),lodash,validateState})
    :session.certifyTargets({targets:[...times].sort(),lodash,validateState}));
   evidence.push({stage:'dynamic-target-certification',time,targets:[...times].sort(),ok:sealed.ok,code:sealed.code,
    requestId:initialValidation.plan.requestId,baseTime:initialValidation.plan.baseTime});
   if(!sealed.ok){failure=missingJoint(endpoint.kind==='death-truncation'?'PREDEATH_SESSION_TARGET_CERTIFICATION_UNAVAILABLE':'ACTUAL_ROUND_RECORD_SEAL_FAILED',{actualCode:sealed.code,time});return failure;}
   validation=sealed.validation;
   if(canonical(validation.plan.base)!==canonical(initialValidation.plan.base)||validation.plan.baseTime!==initialValidation.plan.baseTime||
      validation.plan.requestId!==initialValidation.plan.requestId||canonical(validation.plan.source)!==canonical(initialValidation.plan.source))
    {failure=missingJoint('DYNAMIC_TARGET_CHANGED_ORIGINAL_BASE',{time});return failure;}
   const frozen=sealed.kernelOptions,record=endpoint.record;
   if(!predeath&&(!frozen||!record||canonical(frozen.randomTape)!==canonical(record.random)||frozen.clockMs!==record.clockMs)){
    failure=missingJoint('DYNAMIC_TARGET_CHANGED_FROZEN_ENTROPY',{time});return failure;
   }
   if(!validation.plan.boundaries.some(b=>b.checkpoint&&b.time===time)){
    failure=missingJoint('DYNAMIC_TARGET_BOUNDARY_CERTIFICATE_MISSING',{time});return failure;
   }
   evidence.push({stage:'dynamic-target-frozen-entropy',time,clockMs:record.clockMs,
    randomTapeDigest:'sha256:'+digest(canonical(record.random)),inputBaseline:copy(validation.inputBaselineReceipt)});
   let sample;
   let v;
   if(predeath){
    sample=sealed.samples?.find(s=>s.time===time);v=validation;plans.set(time,v);
    if(!sample){failure=missingJoint('PUBLISHED_PREDEATH_TARGET_SAMPLE_MISSING',{time});return failure;}
    if(canonical(endpoint.record)!==deathRecordBefore||endpoint.endpointProduced!==false||endpoint.record.completed===true||
     sample?.record?.clockMs!==record.clockMs||!Array.isArray(sample?.record?.random)||
     sample.record.random.some((draw,i)=>canonical(draw)!==canonical(record.random[i]))){
     failure=missingJoint('PREDEATH_PREFIX_CHANGED_ORIGINAL_DEATH_OR_ENTROPY',{time});return failure;
    }
    evidence.push({stage:'same-session-predeath-independent-prefix',time,baseTime:v.plan.baseTime,requestId:v.plan.requestId,
     deathRecordUnchanged:true,endpointProduced:false,completeSnapshot:sample.completeSnapshot===true});
   }else{
    if(typeof session.createFreshKernel!=='function'){
     failure=missingJoint('PUBLISHED_INDEPENDENT_TARGET_KERNEL_UNAVAILABLE',{time});return failure;
    }
    const fresh=session.createFreshKernel(lodash);v=fresh.validation;plans.set(time,v);
    evidence.push({stage:'independent-kernel-created',time,requestId:v.plan.requestId,baseTime:v.plan.baseTime});
    try{
     if(!v?.ok||canonical(v.plan)!==canonical(validation.plan)){
      failure=missingJoint('INDEPENDENT_TARGET_KERNEL_CERTIFICATE_MISMATCH',{time});return failure;
     }
     sample=await fresh.kernel[pickColdEndpointMode(initialValidation.plan)==='jump'?'sampleRegisteredJump':'sampleRegisteredPrefix'](v,time,{...fresh.config,isCurrent,validateState});
    }
    finally{fresh.kernel.retire();evidence.push({stage:'independent-kernel-retired',time});}
   }
   evidence.push({stage:'actual-cold-target',time,result:sample});
   if(sample?.completeSnapshot!==true){failure=missingJoint('ACTUAL_FULL_PREPARED_SAMPLE_UNAVAILABLE',{time,actualCode:sample?.code,evidencePending:copy(sample?.evidencePending??[])});return sample??failure;}
   if(sample.jumpConsumption||pickColdEndpointMode(initialValidation.plan)==='jump'){
    const consumed=typeof session.verifyJumpContinuation==='function'?session.verifyJumpContinuation(sample,v.plan):{ok:false,code:'PUBLISHED_JUMP_VERIFIER_UNAVAILABLE'};
    evidence.push({stage:'actual-target-jump-consumption',time,result:consumed,sameColdSession:true});
    if(!consumed.ok){failure=missingJoint('ACTUAL_TARGET_JUMP_CONSUMPTION_UNPROVEN',{time,actualCode:consumed.code});return failure;}
   }
   const point=toPoint(sample,v.plan);samples.set(time,point);return point;
  },
  verifyBoundary(sample){const time=sample?.gameTime??sample?.time;
   return sample?.ok===true&&plans.get(time)?.plan.boundaries.some(b=>b.checkpoint&&b.time===time)===true;},
  verifyComplete(sample){return verifyComplete({phase:'prepared',sample,plan:plans.get(sample?.gameTime??sample?.time)?.plan,
   protocolReceipt:sample?.protocolReceipt,state:sample?.state})===true;},
  deathGate(sample){return session.verifyAliveGate(sample,plans.get(sample?.gameTime??sample?.time));},
  async findDuelEnd(fromTime){const exit=executedDuelExit({endpoint,plan:initialValidation.plan,fromTime});
   evidence.push({stage:'actual-duel-exit-log',fromTime,result:exit});
   if(!exit.ok)throw Error(exit.reason);
   for(const candidate of exit.candidates){
    if(endpoint.kind==='death-truncation'&&candidate.time>=endpoint.time)return null;
    const sample=await this.sample(candidate.time);
    if(!sample?.ok||sample.mechanicalComplete!==true)throw Error('ACTUAL_DUEL_EXIT_SAMPLE_UNPROVEN');
    if(!isDuel(sample.state)&&sample.executionLog.some(e=>e.kind==='input'&&e.id===candidate.eventId&&e.time===candidate.time)){
     evidence.push({stage:'actual-duel-exit-state',time:candidate.time,eventId:candidate.eventId,
      stateDigest:'sha256:'+digest(canonical(sample.state)),baseTime:initialValidation.plan.baseTime});
     return candidate.time;
    }
   }
   return null;},
 };
}

export function readJumpContinuation(endpoint){
 const log=endpoint?.executionLog;
 const cursor=Array.isArray(log)?log.filter(e=>e.kind==='input'||e.kind==='provider').map(e=>({kind:e.kind,id:e.id,time:e.time})):[];
 // Execution cursors are evidence, but no existing log proves remaining jump
 // intent ownership across restore. Do not manufacture a continuation state.
 return {ok:false,code:'UNIMPLEMENTED',reason:'TARGET_SAMPLE_OR_HISTORIC_OWNER_JUMP_BINDING_REQUIRED',executedCursor:copy(cursor),
  natural:copy(endpoint?.proof?.natural??null)};
}
