import {replayVersionsCompatible} from './replay-compatibility.mjs';
import {createReplayEvidence,replayProducer,assertCompactReplayEvidence} from './replay.mjs';
import {drawScheduleDelay,stageScheduledQueue,sourceProjectionBefore,executionRevision,verifyScheduleSourceProjection} from './schedule-batch.mjs';
import {validPlan,seconds,gameTime} from '../sol-bugs/random-candidate/random-scheduler.mjs';
import * as ledger from './ledger.mjs';
import {producerStateForArchive} from './snapshot-transition.mjs';
import {openColdRequestEvidence} from '../sol-save/cold-candidate/browser-kernel.mjs';
import * as providerModule from '../sol-save/cold-candidate/provider-input.mjs';
import {SOURCE_VERSIONS} from './source-versions.mjs';
import {makeJumpArchiveBinding,verifyJumpRestoreProjection} from './jump-binding.mjs';
const {clone,canonical,digest,validateCompleteCertificate}=ledger;
const hash=v=>'sha256:'+digest(canonical(v));
const same=(a,b)=>canonical(a)===canonical(b);
const insist=(v,e)=>{if(!v)throw Error(e);};

// This gateway owns creation, not public registration. The original session
// object and its verifier methods are never returned to the caller.
export function createCompleteSnapshotVerifier({getOwner,getContext,host,persistScheduleJournal}) {
 const sessions=new Map(),scheduleBatches=new Map(),replays=new Map(),unconfirmedReservations=new Map();
 async function openRequest({timed}={}) {
  const id=timed?.inspect?.()?.requestId,existing=sessions.get(id);
  if(existing) {
   if(existing.timed!==timed||!existing.session.current())return {ok:false,code:'EXISTING_COLD_REQUEST_STALE'};
   return existing.facade;
  }
  const session=await openColdRequestEvidence({owner:getOwner(),getContext,timed,ledger,providerModule});
  if(!session.ok)return session;
  const capture=session.readCaptureProof();
  insist(typeof id==='string'&&id&&capture.requestId===id,'cold-request-identity-missing');
  const facade={ok:true};
  for(const name of ['computeEndpoint','certifyTargets','certifyPreDeathTargets','verifyDeathTruncation','createFreshKernel','bindProviderJournal','readCaptureProof',
   'readProducerProof','verifyProducerProof','verifyAliveGate','verifyJumpContinuation','seal','current','retire'])
   facade[name]=(...args)=>session[name](...args);
  facade.certifyScheduledTargets=(args)=>certifyScheduledTargets(session,args);
  Object.freeze(facade);
  for(const previous of sessions.values())previous.session.retire();sessions.clear();
  sessions.set(id,{session,facade,timed});return facade;
 }
 async function certifyScheduledTargets(session,{lodash,validateState}={}) {
  try {
   insist(session.current(),'schedule-session-stale');
   const endpoint=session.readScheduleEndpoint(),plan=endpoint.plan,entry=scheduleBatches.get(plan.requestId);
   if(entry){insist(entry.session===session&&same(entry.endpoint.state,endpoint.state),'schedule-retry-endpoint-changed');return entry.facade;}
   const initialPlan=session.capture.base.顶层.死亡回归系统?.随机排期;
   let initialSlot=clone(getContext().chatMetadata.死亡回归存档);
   const journal=initialSlot?.随机排期;
   insist(validPlan(initialPlan)&&journal?.version===1&&same(journal.current,initialPlan)&&typeof journal.duelDeferred==='boolean'
     &&(initialPlan.targetTime>=plan.baseTime||journal.duelDeferred),'schedule-native-base-unproven');
   const pending=journal.pending??unconfirmedReservations.get(plan.requestId);
   if(pending)insist(pending.version===2&&pending.kind==='owner-schedule-reservation'&&same(pending.initialPlan,initialPlan)
    &&Array.isArray(pending.drafts)&&pending.drafts.length>0,'schedule-pending-journal-unproven');
   const isDuel=state=>state.顶层.童话事件?.阶段==='决战'||state.顶层.童话事件?.绝望童话事件?.阶段==='决战';
   const probes=new Map();let cert=null;
   const within=time=>endpoint.death?time<endpoint.time:time<=endpoint.time;
   async function sample(time){
    if(probes.has(time))return probes.get(time);
    insist(time>=plan.baseTime&&within(time),'schedule-probe-outside-alive-prefix');
    const times=[...probes.keys(),time].sort();
    cert=await (endpoint.death?session.certifyPreDeathTargets({death:endpoint.deathResult,targets:times,lodash,validateState})
     :session.certifyTargets({targets:times,lodash,validateState}));
    insist(cert.ok,'schedule-target-certification:'+cert.code);
    let result;
    if(endpoint.death)result=cert.samples.find(s=>s.time===time);
    else {const fresh=session.createFreshKernel(lodash);
     try{result=await fresh.kernel[plan.base.顶层.跳跃时间?.跳跃状态==='请求中'?'sampleRegisteredJump':'sampleRegisteredPrefix'](fresh.validation,time,{...fresh.config,validateState});}
     finally{fresh.kernel.retire();}}
    insist(result?.ok&&result.completeSnapshot&&result.time===time,'schedule-complete-target-replay-unproven');
    prepared({sample:result,plan:cert.validation.plan,state:result.state,protocolReceipt:result.protocolReceipt});probes.set(time,result);return result;
   }
   const drafts=[],chosen=[];let fromPlan=clone(initialPlan),deferred=false;
   while(within(fromPlan.targetTime)){
    let time=fromPlan.targetTime<plan.baseTime?plan.baseTime:fromPlan.targetTime;
    if(!within(time))break;
    let actual=await sample(time),duelExit;
    const checked=[{time,duel:isDuel(actual.state),stateRevision:hash(actual.state)}];
    if(isDuel(actual.state)){
     const boundaries=[...new Set([...plan.events.map(e=>e.time),endpoint.time])].filter(t=>t>time&&within(t)).sort();
     let exit=null;
     for(const boundary of boundaries){const at=await sample(boundary);checked.push({time:boundary,duel:isDuel(at.state),stateRevision:hash(at.state)});
      if(!isDuel(at.state)){exit=at;break;}}
     if(!exit){deferred=true;break;}actual=exit;time=exit.time;
    }
    if(time!==fromPlan.targetTime)duelExit={version:1,kind:'same-source-cold-duel-exit',dueTime:fromPlan.targetTime,
     observedStart:checked[0].time,exitTime:time,previousDeferred:journal.duelDeferred,checks:checked};
    let draft=pending?.drafts[drafts.length];
    if(draft)insist(same(draft.fromPlan,fromPlan)&&draft.time===time&&validPlan(draft.nextPlan)&&draft.nextPlan.baseTime===time
      &&!!draft.duelExit===!!duelExit,'schedule-pending-target-changed');
    else {insist(!pending,'schedule-pending-chain-changed');const draw=drawScheduleDelay(host.crypto),nextPlan={version:1,id:host.crypto.randomUUID(),baseTime:time,
     delaySeconds:draw.delaySeconds,targetTime:gameTime(seconds(time)+draw.delaySeconds)};
     draft={time,fromPlan:clone(fromPlan),nextPlan,entropyRevision:draw.entropyRevision,...(duelExit?{duelExit}:{})};}
    draft={...clone(draft),...(duelExit?{duelExit}:{} )};
    drafts.push(clone(draft));chosen.push(actual);fromPlan=clone(draft.nextPlan);
   }
   if(pending)insist(drafts.length===pending.drafts.length,'schedule-pending-chain-incomplete');
   if(!chosen.length){
    if(endpoint.death)return {ok:false,code:'DEATH_FIRST',provenDeath:true,time:endpoint.time};
    insist(deferred&&isDuel(endpoint.state),'no-scheduled-target-before-endpoint');
    const value={version:1,current:clone(initialPlan),pending:null,duelDeferred:true};
    const saved=await persistScheduleJournal({session,endpoint,value});insist(saved?.ok,'schedule-duel-journal:'+saved?.reason);
    const facade={ok:true,code:'DUEL_DEFERRED',ruleException:true,samples:[],endpointCommitted:true};
    scheduleBatches.set(plan.requestId,{session,endpoint,facade});return facade;
   }
   // Issue all chosen points against the final same-source validation. Earlier
   // boundary probes may have resealed the target set, never the input base.
   for(let i=0;i<chosen.length;i++){
    const time=chosen[i].time;
    if(endpoint.death)chosen[i]=cert.samples.find(s=>s.time===time);
    else {const fresh=session.createFreshKernel(lodash);
     try{chosen[i]=await fresh.kernel[plan.base.顶层.跳跃时间?.跳跃状态==='请求中'?'sampleRegisteredJump':'sampleRegisteredPrefix'](fresh.validation,time,{...fresh.config,validateState});}
     finally{fresh.kernel.retire();}}
    insist(chosen[i]?.completeSnapshot&&!isDuel(chosen[i].state),'schedule-chosen-point-unproven');
   }
   // One compact journal owns all entropy for this atomic target batch. Retrying
   // after reload/regenerate reuses these actual plans rather than redrawing.
   const value={version:1,current:clone(initialPlan),pending:{version:2,kind:'owner-schedule-reservation',initialPlan:clone(initialPlan),drafts:clone(drafts)},duelDeferred:journal.duelDeferred};
   unconfirmedReservations.set(plan.requestId,clone(value.pending));
   const targetPlan=cert.validation.plan,tickets=[],completions=new Map();
   for(let i=0;i<chosen.length;i++){
    const actual=chosen[i];prepared({sample:actual,plan:targetPlan,state:actual.state,protocolReceipt:actual.protocolReceipt});
    const recipe=await createReplayEvidence({basis:session.exportReplayBasis(actual,targetPlan),sample:actual,plan:targetPlan,ctx:getContext(),lodash,validateState,readVersionState:getOwner().readNativeContinue?.()?.replayState});
    replays.set(hash(actual.protocolReceipt),recipe);
    const completion=session.readDeathSourceCompletion({sample:actual,plan:targetPlan,state:endpoint.state});
    insist(completion.ok||completion.code==='NOT_PREDEATH_TARGET','same-session-death-source-unverified');
    completions.set(hash(actual.protocolReceipt),completion);
    tickets.push({version:1,kind:'owner-schedule-target',id:host.crypto.randomUUID(),requestId:targetPlan.requestId,
     source:clone(targetPlan.source),span:clone(targetPlan.span),sequence:i,...drafts[i],previousRevision:i?hash(tickets[i-1]):null,producerStateRevision:hash(actual.state)});
   }
   const batch={version:1,batchId:host.crypto.randomUUID(),tickets:clone(tickets),chainRevision:hash(tickets)};
   const facade={...cert,samples:chosen,scheduleBatch:batch};
   value.pending.source=clone(targetPlan.source);value.pending.endpointRevision=hash(endpoint.state);
   value.pending.batch=clone(batch);value.pending.initialDeferred=journal.duelDeferred;value.pending.tailDeferred=deferred;
   value.pending.targets=chosen.map(actual=>({recipe:clone(replays.get(hash(actual.protocolReceipt))),replayRevision:hash(replays.get(hash(actual.protocolReceipt))),
    evidence:Object.fromEntries(['protocolReceipt','producerProof','deathGateReceipt','jumpConsumption','eventCursor','providerCursor'].filter(k=>actual[k]!==undefined).map(k=>[k,clone(actual[k])])),
    completion:clone(completions.get(hash(actual.protocolReceipt)))}));
   assertCompactReplayEvidence(value.pending);
   const saved=await persistScheduleJournal({session,endpoint,value});insist(saved?.ok,'schedule-reservation-journal:'+saved?.reason);
   unconfirmedReservations.delete(plan.requestId);
   insist(session.current(),'schedule-session-stale-after-journal');initialSlot=clone(getContext().chatMetadata.死亡回归存档);
   scheduleBatches.set(plan.requestId,{session,endpoint,initialSlot,initialPlan:clone(initialPlan),initialDeferred:journal.duelDeferred,tailDeferred:deferred,tickets,batch,facade,plan:targetPlan,
    confirmedJournal:saved,completions});return facade;
  }catch(e){return {ok:false,code:e.message};}
 }
 async function recoverScheduledTargets({lodash,validateState}={}) {
  try {
   const owner=getOwner(),ctx=getContext(),lease=owner.acquireLoadedScheduleSourceLease(ctx.chat.length-1);
   const initialSlot=clone(ctx.chatMetadata.死亡回归存档),p=initialSlot.随机排期.pending;
   assertCompactReplayEvidence(p);
   insist(p?.version===2&&p.kind==='owner-schedule-reservation'&&Array.isArray(p.targets)&&p.targets.length===p.drafts.length
    &&same(p.source,{uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId})&&p.batch.tickets.length===p.targets.length
    &&p.batch.chainRevision===hash(p.batch.tickets)&&typeof p.initialDeferred==='boolean'&&typeof p.tailDeferred==='boolean','loaded-reservation-shape-unproven');
   const state=clone(ctx.chat.at(-1).variables[lease.swipeId??0].stat_data);
   insist(hash(state)===p.endpointRevision&&same(state.顶层.死亡回归系统.随机排期,p.initialPlan),'loaded-reservation-endpoint-changed');
   const samples=[],completions=new Map();let plan;
   for(let i=0;i<p.targets.length;i++){
    const target=p.targets[i],ticket=p.batch.tickets[i],e=target.evidence,recipe=target.recipe;
    insist(target.replayRevision===hash(recipe),'loaded-reservation-replay-changed');
    const replay=await replayProducer({recipe,ctx,lodash,validateState,returnSample:true});
    if(plan)insist(same(plan,replay.plan),'loaded-reservation-input-changed');else plan=replay.plan;
    const proof=e.producerProof,gate=e.deathGateReceipt,r=e.protocolReceipt;
    insist(same(plan.source,p.source)&&plan.requestId===ticket.requestId&&ticket.sequence===i&&ticket.time===recipe.targetTime,'loaded-reservation-target-unproven');
    const draft={time:ticket.time,fromPlan:ticket.fromPlan,nextPlan:ticket.nextPlan,entropyRevision:ticket.entropyRevision,...(ticket.duelExit?{duelExit:ticket.duelExit}:{})};
    insist(same(draft,p.drafts[i])&&proof.completeSnapshot===true&&proof.mechanicalComplete===true
     &&proof.candidateSourceId===SOURCE_VERSIONS.coldSourceId&&proof.gameTime===recipe.targetTime&&proof.baseTime===plan.baseTime
     &&same(proof.source,plan.source)&&same(proof.span,plan.span)&&proof.requestId===plan.requestId
     &&proof.stateDigest===recipe.producerStateRevision&&proof.recordDigest===recipe.recordDigest&&proof.contextDigest===recipe.originalContextDigest
     &&proof.randomDigest===hash(recipe.randomTape)&&proof.clockMs===recipe.clockMs
     &&proof.inputDigest===hash({...(({boundaries,locationProofs,...input})=>input)(plan)})
     &&proof.inputBaselineReceipt?.schemaVersion===1&&proof.inputBaselineReceipt.kind==='input-baseline'
     &&proof.inputBaselineReceipt.confirmed===true&&proof.inputBaselineReceipt.layer==='server-readback'
     &&proof.inputBaselineReceipt.purpose==='trusted-input-baseline'&&proof.inputBaselineReceipt.requestId===plan.requestId
     &&proof.inputBaselineReceipt.baseTime===plan.baseTime&&proof.inputBaselineReceipt.stateDigest===hash(plan.base)
     &&same(proof.inputBaselineReceipt.source,plan.source)&&proof.inputBaselineReceipt.frontierUid===plan.frontierUid
     &&(plan.span?.beforeRevision?getOwner().verifyNativeContinuationSpan(plan.span,plan.source):getContext().chatMetadata.deathReturnLedger.records.find(r=>r.uid===p.source.uid)?.parentUid===plan.frontierUid)
     &&proof.protocolReceiptDigest===hash(r)&&r.gameTime===ticket.time&&same(r.source,p.source)&&same(r.span,plan.span)
     &&gate.confirmed&&gate.alive&&gate.producerProofDigest===hash(proof)&&gate.stateDigest===recipe.producerStateRevision
     &&gate.executionLogDigest===recipe.executionLogDigest&&same(gate.eventCursor,recipe.eventCursor)&&same(gate.providerCursor,recipe.providerCursor)
     &&same(e.eventCursor,recipe.eventCursor)&&same(e.providerCursor,recipe.providerCursor)
     &&(!e.jumpConsumption||proof.jumpBindingRevision===hash(e.jumpConsumption)),'loaded-reservation-proof-changed');
    const sample={...replay.result,...clone(e),ok:true,kind:'prepared-point',completeSnapshot:true,state:clone(replay.result.preparedState),time:recipe.targetTime};
    samples.push(sample);completions.set(hash(r),clone(target.completion));replays.set(hash(r),clone(recipe));
   }
   insist(plan&&same(p.initialPlan,p.drafts[0].fromPlan),'loaded-reservation-plan-unproven');
   const current=()=>{try{return owner.alive()&&owner.checkSourceLease(lease)&&same(getContext().chatMetadata.死亡回归存档,initialSlot)
    &&hash(getContext().chat.at(-1).variables[lease.swipeId??0].stat_data)===p.endpointRevision&&!!owner.readLiveSourceProof(lease.index);}catch{return false;}};
   let retired=false;const session={current:()=>!retired&&current(),retire:()=>{retired=true;}};
   const facade={ok:true,kind:'recovered-schedule-reservation',samples,validation:{ok:true,plan},scheduleBatch:clone(p.batch)};
   insist(session.current(),'loaded-reservation-owner-expired');
   sessions.set(plan.requestId,{session,facade,timed:null});
   scheduleBatches.set(plan.requestId,{session,endpoint:{state,time:state.顶层.时间,plan},initialSlot,initialPlan:clone(p.initialPlan),initialDeferred:p.initialDeferred,
    tailDeferred:p.tailDeferred,tickets:clone(p.batch.tickets),batch:facade.scheduleBatch,facade,plan,confirmedJournal:{confirmed:true,layer:'server-readback'},completions});
   return facade;
  }catch(e){return {ok:false,code:e.message};}
 }
  function stageScheduleBatch({scheduleBatch,state,slot,targets}) {
  const entry=[...scheduleBatches.values()].find(e=>e.batch===scheduleBatch);
  insist(entry&&entry.session.current()&&same(scheduleBatch.tickets,entry.tickets)&&scheduleBatch.chainRevision===hash(entry.tickets),'private-schedule-batch-required');
  insist(same(state,entry.endpoint.state)&&same(slot,entry.initialSlot)&&same(slot,getContext().chatMetadata.死亡回归存档)
   &&targets.length===entry.tickets.length&&targets.every((t,i)=>same(t.sample,entry.facade.samples[i])&&same(t.plan,entry.plan)
    &&same(t.producerState??t.sample.state,t.sample.state)&&same(t.protocolReceipt,t.sample.protocolReceipt)&&same(t.span,t.sample.protocolReceipt.span)),
   'scheduled-entry-fields-unproven');
  for(const target of targets)prepared({sample:target.sample,plan:target.plan,state:target.sample.state,protocolReceipt:target.protocolReceipt});
  const staged=stageScheduledQueue({state,slot,entries:targets.map((t,i)=>({...t,ticket:entry.tickets[i]}))});
  staged.slot.随机排期.duelDeferred=entry.tailDeferred;
  const common={version:1,kind:'owner-atomic-schedule-chain',batchId:entry.batch.batchId,targetCount:entry.tickets.length,
   initialDeferred:entry.initialDeferred,tailDeferred:entry.tailDeferred,chainRevision:hash(entry.tickets),tailPlan:clone(entry.tickets.at(-1).nextPlan),initialPlan:clone(entry.initialPlan),
   sourceStateRevision:hash(staged.state),sourceExecutionRevision:executionRevision(entry.endpoint.state),
   sourceProjection:sourceProjectionBefore(entry.endpoint.state),initialSlotRevision:hash(entry.initialSlot),
   queueRevision:hash(staged.state.顶层.死亡回归系统.检查点队列)};
  verifyScheduleSourceProjection(staged.state,common);
  return {...staged,targets:staged.targets.map(t=>({...t,scheduleBinding:{...clone(common),ticket:clone(t.ticket)}}))};
 }
  function prepared({sample,plan,state,protocolReceipt}) {
  insist(sample&&plan&&state&&protocolReceipt,'prepared-sample-plan-required');
  const session=sessions.get(plan.requestId)?.session;
  insist(session&&session.current(),'actual-cold-session-unavailable');
  const handoff=scheduleBatches.get(plan.requestId);
  if(handoff?.confirmedJournal){
   insist(handoff.confirmedJournal.confirmed===true&&handoff.confirmedJournal.layer==='server-readback'
    &&same(getContext().chatMetadata.死亡回归存档,handoff.initialSlot)&&same(plan,handoff.plan)
    &&handoff.facade.samples.some(actual=>same(sample,actual)&&same(state,actual.state)&&same(protocolReceipt,actual.protocolReceipt)),
    'confirmed-schedule-handoff-unproven');
   getOwner().readLiveSourceProof(getContext().chat.length-1);return session;
  }
  insist(same(sample.state,state)&&same(sample.protocolReceipt,protocolReceipt)
   &&sample.time===protocolReceipt.gameTime&&protocolReceipt.requestId===plan.requestId
   &&protocolReceipt.baseTime===plan.baseTime&&same(protocolReceipt.source,plan.source)
   &&same(protocolReceipt.span,plan.span),'prepared-entry-binding-mismatch');
  const gate=session.verifyAliveGate(sample,plan);
  insist(gate.confirmed&&gate.alive,'actual-cold-complete-proof-unverified');
  if(sample.jumpConsumption||plan.base.顶层.跳跃时间?.跳跃状态==='请求中')insist(session.verifyJumpContinuation(sample,plan).ok,'actual-jump-consumption-unverified');
  insist(hash(sample.record)===sample.producerProof.recordDigest,'prepared-record-binding-mismatch');
  const versions=sample.record?.providers;
  insist(sample.producerProof.candidateSourceId===SOURCE_VERSIONS.coldSourceId
   &&versions&&Object.entries(SOURCE_VERSIONS.providers).every(([k,v])=>versions[k]===v),'prepared-source-version-mismatch');
  return session;
 }
 function createProviderBatch({binding,providers,validateState,validateProviderWrite,gameTimeSchema}) {
  const entry=sessions.get(binding?.requestId),session=entry?.session;
  insist(session&&session.current(),'provider-cold-session-unavailable');
  const capture=session.readCaptureProof();
  insist(binding.baseTime===session.capture.base.顶层.时间&&binding.baseDigest===hash(session.capture.base)
   &&same(binding.source,capture.source),'provider-cold-session-binding-mismatch');
  return providerModule.createNativeProviderBatch({owner:getOwner(),getContext,host,binding,providers,
   validateState,validateProviderWrite,gameTimeSchema,digestState:hash,digestMetadata:hash});
 }
 function issue({sample,plan,archive,producerState,sourceState,scheduleBinding=null}) {
  const session=prepared({sample,plan,state:producerState,protocolReceipt:archive.anchor.protocolReceipt});
  const batch=scheduleBatches.get(plan.requestId);
  if(scheduleBinding){insist(batch?.session===session&&same(scheduleBinding.ticket,batch.tickets[scheduleBinding.ticket.sequence]),'private-schedule-ticket-required');verifyScheduleSourceProjection(sourceState,scheduleBinding);}
  const cached=batch?.confirmedJournal?batch.completions.get(hash(sample.protocolReceipt)):null;
  const completion=cached?.ok?{ok:true,binding:{...clone(cached.binding),sourceStateRevision:hash(sourceState)}}
   :cached??session.readDeathSourceCompletion({sample,plan,state:sourceState,...(scheduleBinding?{executionState:batch.endpoint.state}:{})});
  insist(completion.ok||completion.code==='NOT_PREDEATH_TARGET','same-session-death-source-unverified');
  insist(same(producerStateForArchive({...archive,gameTime:archive.state.顶层.时间},archive.state),producerState),'schedule-derived-producer-mismatch');
  const p=sample.producerProof,g=sample.deathGateReceipt,r=archive.anchor.protocolReceipt;
  const cert={version:1,kind:'owner-complete-snapshot-v1',archiveId:archive.archiveId,archiveKey:archive.stateRef.key,
   timelineId:archive.timelineId,requestId:p.requestId,source:clone(p.source),span:clone(p.span),
   baseTime:p.baseTime,gameTime:p.gameTime,commitOrder:clone(archive.commitOrder),
   producerStateRevision:p.stateDigest,finalStateRevision:archive.stateRef.digest,protocolRevision:hash(r),
   inputDigest:p.inputDigest,baseDigest:p.inputBaselineReceipt.stateDigest,inputBaselineRevision:hash(p.inputBaselineReceipt),
   producerProofRevision:hash(p),recordDigest:p.recordDigest,contextDigest:p.contextDigest,randomDigest:p.randomDigest,clockMs:p.clockMs,
   eventCursor:clone(sample.eventCursor),providerCursor:clone(sample.providerCursor),executionLogDigest:g.executionLogDigest,
   providers:clone(sample.record.providers),
   providerEvidenceRevision:hash({providers:sample.record.providers,providerCursor:sample.providerCursor,executionLogDigest:g.executionLogDigest}),
   aliveGateRevision:hash(g),sourceVersions:clone(SOURCE_VERSIONS),
   scheduleRevision:archive.scheduleTransition?hash(archive.scheduleTransition):null};
  if(scheduleBinding)cert.scheduleBinding=clone(scheduleBinding);
  if(completion.ok)cert.sourceCompletion=clone(completion.binding);
  if(sample.jumpConsumption)cert.jumpRestoreBinding=makeJumpArchiveBinding({target:sample.jumpConsumption,archive,producerState});
  validateCompleteCertificate({...archive,gameTime:archive.state.顶层.时间,completeCertificate:cert});
  return cert;
 }
 function committed({state,protocolReceipt,archiveCertificate,snapshotSaveReceipt}) {
  const owner=getOwner();
  insist(owner?.alive()&&archiveCertificate&&snapshotSaveReceipt,'committed-owner-evidence-required');
  // This is the non-recursive owner reader. Never call readCommittedArchive here.
  const actual=owner.readArchiveCommitEvidence(snapshotSaveReceipt,{archiveCertificate});
  insist(actual.ok,actual.reason??'committed-readback-unproven');
  validateCompleteCertificate(actual.archive);
  const cert=actual.archive.completeCertificate;
  insist(cert&&replayVersionsCompatible(cert.sourceVersions),'historical-complete-source-version-unproven');
  insist(same(protocolReceipt,actual.archive.anchor.protocolReceipt)&&same(state,actual.producerState)
   &&cert.producerStateRevision===hash(actual.producerState)&&cert.finalStateRevision===hash(actual.state),
   'committed-complete-state-binding-mismatch');
  if(cert.jumpRestoreBinding){const b=cert.jumpRestoreBinding;
   insist(b.producerStateRevision===hash(actual.producerState)&&b.finalStateRevision===hash(actual.state)
    &&b.target.stateDigest===hash(actual.producerState)&&b.target.sourceId===SOURCE_VERSIONS.coldSourceId,'committed-jump-binding-mismatch');}
  return true;
 }
 function verify(input={}) {
  try {if(input.phase==='committed')return committed(input);prepared(input);return true;}
  catch{return false;}
 }
 function dispose(){for(const entry of sessions.values())entry.session.retire();sessions.clear();scheduleBatches.clear();replays.clear();unconfirmedReservations.clear();}
 function readJumpRestoreBinding({key}) {
  try{const target=getOwner().readCommittedArchive(key),binding=target.archive.completeCertificate?.jumpRestoreBinding;
   insist(binding,'historic-jump-binding-unavailable');return {ok:true,binding:clone(binding),snapshotSaveReceipt:clone(target.snapshotSaveReceipt)};
  }catch(e){return {ok:false,code:e.message};}
 }
 function readReplay(sample){const recipe=replays.get(hash(sample.protocolReceipt));insist(recipe,'same-session-replay-evidence-unavailable');return clone(recipe);}
 return {openRequest,recoverScheduledTargets,createProviderBatch,verify,issue,stageScheduleBatch,readJumpRestoreBinding,readReplay,dispose};
}
