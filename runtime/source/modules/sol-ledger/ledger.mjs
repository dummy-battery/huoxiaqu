import {validateScheduleBatchBinding,validateScheduleChains} from './schedule-batch.mjs';
import {validateSourceCompletion} from './source-completion.mjs';
export const LEDGER_KEY = 'deathReturnLedger';
export const ID_KEY = 'deathReturnPrompt';
export const clone = value => { canonical(value); return JSON.parse(JSON.stringify(value)); };
export function canonical(value, ancestors=new Set()) {
  if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
  if(typeof value==='number') {if(!Number.isFinite(value))throw Error('nonfinite-json-value');return JSON.stringify(value);}
  if(typeof value!=='object')throw Error('non-json-value');
  if(ancestors.has(value))throw Error('cyclic-json-value');
  if(!Array.isArray(value)&&Object.prototype.toString.call(value)!=='[object Object]')throw Error('nonplain-json-value');
  ancestors.add(value);
  try {
    if(Array.isArray(value)) {
      const result=[];for(let i=0;i<value.length;i++){if(!Object.hasOwn(value,i))throw Error('sparse-json-array');result.push(canonical(value[i],ancestors));}
      return '['+result.join(',')+']';
    }
    return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k],ancestors)).join(',')+'}';
  }finally{ancestors.delete(value);}
}
// Portable synchronous SHA-256: provider must not create a Promise or use Node APIs.
export function digest(text) {
  const bytes = new TextEncoder().encode(text), len = bytes.length;
  const data = new Uint8Array(Math.ceil((len + 9) / 64) * 64);
  data.set(bytes); data[len] = 128;
  const view = new DataView(data.buffer);
  view.setUint32(data.length - 8, Math.floor(len / 0x20000000));
  view.setUint32(data.length - 4, (len * 8) >>> 0);
  const primes = [], initial = [], constants = [];
  for (let n = 2; primes.length < 64; n++) {
    if (primes.some(p => n % p === 0)) continue;
    primes.push(n); constants.push((Math.cbrt(n) % 1 * 0x100000000) >>> 0);
    if (initial.length < 8) initial.push((Math.sqrt(n) % 1 * 0x100000000) >>> 0);
  }
  const h = initial, w = new Uint32Array(64), rot = (n, bits) => (n >>> bits) | (n << (32 - bits));
  for (let offset = 0; offset < data.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + (rot(a,7)^rot(a,18)^(a>>>3)) + w[i - 7] + (rot(b,17)^rot(b,19)^(b>>>10))) >>> 0;
    }
    let [a,b,c,d,e,f,g,j] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (j + (rot(e,6)^rot(e,11)^rot(e,25)) + ((e&f)^((~e)&g)) + constants[i] + w[i]) >>> 0;
      const t2 = ((rot(a,2)^rot(a,13)^rot(a,22)) + ((a&b)^(a&c)^(b&c))) >>> 0;
      j=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
    }
    [a,b,c,d,e,f,g,j].forEach((v,i) => h[i]=(h[i]+v)>>>0);
  }
  return h.map(v => v.toString(16).padStart(8,'0')).join('');
}
export const validId = v => typeof v === 'string' && /^[A-Za-z0-9_.:-]{1,160}$/.test(v);
export const validInt = v => Number.isSafeInteger(v) && v >= 0;
export function validTime(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(v)) return false;
  const [y,m,d,h,min,s] = v.match(/\d+/g).map(Number);
  const leap = y%4===0 && (y%100!==0 || y%400===0);
  return y>=1 && m>=1 && m<=12 && d>=1 && d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1] && h<24 && min<60 && s<60;
}
const insist = (condition, reason) => { if (!condition) throw Error(reason); };
export function messageProof(message) {
  insist(message && typeof message.mes === 'string', 'source-message-missing');
  const swipeId = message.swipe_id ?? null;
  insist(swipeId === null || validInt(swipeId), 'source-swipe-invalid');
  if (Array.isArray(message.swipes) && swipeId !== null) insist(message.swipes[swipeId] === message.mes, 'selected-swipe-content-mismatch');
  const isUser = message.is_user === true, isSystem = message.is_system === true;
  const ignored = Boolean(message.extra?.[Symbol.for('ignore')]), narrator = message.extra?.type === 'narrator';
  return {revision:'sha256:'+digest(canonical({mes:message.mes,swipeId,isUser,isSystem,ignored,narrator})),swipeId,sourceMes:message.mes,isUser,isSystem,ignored,narrator};
}
export function stateProof(state, timelineId) {
  for(const key of ['顶层','主角','角色','敌人']) insist(state?.[key]&&typeof state[key]==='object'&&!Array.isArray(state[key]),'complete-state-root-missing:'+key);
  insist(state.顶层.开局配置?.是否已开始===true,'state-not-started');
  insist(state && validTime(state.顶层?.时间) && validInt(timelineId), 'state-time-or-timeline-unproven');
  insist(state.顶层?._派生?.时间线状态?.当前序号 === timelineId, 'state-timeline-mismatch');
  canonical(state);
  return {gameTime:state.顶层.时间,timelineId};
}
function pointReceipt(anchor,archive,source,before) {
  const p=anchor.protocolReceipt,span=anchor.span;
  const preJump=anchor.scope==='pre-jump';
  const baseline=p?.committedReceipt;
  const baseProven=preJump?p?.kind==='trusted-pre-jump-baseline'&&p.gameTime===p.baseTime
    &&baseline?.purpose==='trusted-input-baseline'&&baseline.frontierUid===span?.beforeUid&&canonical(baseline.source)===canonical(anchor.source)
    :p?.inputComplete===true&&p.stateComplete===true&&p.producer==='cold'&&Array.isArray(p.unresolved)&&p.unresolved.length===0
      &&Array.isArray(p.eventCursor)&&p.eventCursor.every(validId)&&Array.isArray(p.coverage)&&p.coverage.length>0&&p.locationProof;
  insist(p?.schemaVersion===1&&validId(p.requestId)&&p.baseTime===span?.startTime&&p.gameTime===archive.gameTime
    &&baseProven&&p.committedReceipt?.confirmed===true&&p.committedReceipt.layer==='server-readback'
    &&p.committedReceipt.kind==='input-baseline'&&p.committedReceipt.requestId===p.requestId
    &&p.committedReceipt.baseTime===p.baseTime&&validId(p.committedReceipt.batchId)
    &&p.committedReceipt.stateDigest===(before?.stateRevision??(before?.kind==='return'?before.revision:null))
    &&canonical(p.source)===canonical(anchor.source)&&canonical(p.span)===canonical(span),'timed-state-proof-missing');
  insist(source.swipeId===anchor.source.swipeId&&span.beforeUid===archive.frontierUid&&span.afterUid===source.uid
    &&validTime(span.startTime)&&validTime(span.endTime)&&span.startTime<=archive.gameTime&&archive.gameTime<=span.endTime
    &&span.startTime<span.endTime&&(span.beforeUid!==span.afterUid||validId(span.beforeRevision)&&span.beforeRevision!==source.revision)&&(span.beforeRevision?source.nativeContinuation?.previousRevision===span.beforeRevision&&before?.uid===source.uid&&before.revision===span.beforeRevision:source.parentUid===span.beforeUid)
    &&source.timelineId===archive.timelineId,'exact-snapshot-causal-span-unproven');
  if(archive.completeCertificate?.sourceCompletion)validateSourceCompletion(archive,source);
  else {
    const cert=archive.completeCertificate;
    const actualEnd=cert?.scheduleBinding?.jump?.endTime??(cert?.jumpRestoreBinding?source.gameTime:null);
    insist(actualEnd
      ?validTime(actualEnd)&&actualEnd<=span.endTime&&actualEnd===source.gameTime&&archive.gameTime<=actualEnd
      :source.gameTime===span.endTime,'exact-snapshot-causal-span-unproven');
  }
}
export function completeAliveState(state,timelineId) {
  for(const key of ['顶层','主角','角色','敌人']) insist(state?.[key]&&typeof state[key]==='object'&&!Array.isArray(state[key]),'complete-state-root-missing:'+key);
  insist(state.顶层.开局配置?.是否已开始===true&&state.主角.生命状态==='存活','snapshot-not-started-or-not-alive');
  return stateProof(state,timelineId);
}
export function slowDeathNarrativeState(state,chatId=null) {
  const line=state?.顶层?._派生?.时间线状态?.当前序号;
  return ['死亡','感染转化'].includes(state?.主角?.生命状态)&&Number(state?.主角?.健康)<=0&&Number.isSafeInteger(line)&&line>=1
    &&(state?.顶层?._派生?.$剧情通知?.事件||[]).some(e=>e?.类型==='缓慢死亡'&&e.线===line&&typeof e.身份==='string'&&e.身份&&typeof e.聊天==='string'&&e.聊天&&(chatId===null||e.聊天===chatId));
}
export function slowDeathAwaitingNarrative(state,chatId=null) {
  return slowDeathNarrativeState(state,chatId)&&(state.顶层._派生.$剧情通知.事件||[]).some(e=>e?.类型==='缓慢死亡'&&e.线===state.顶层._派生.时间线状态.当前序号&&(chatId===null||e.聊天===chatId));
}
export function completeOrdinaryState(state,timelineId,chatId) {
  if(slowDeathNarrativeState(state,chatId)) {for(const key of ['顶层','主角','角色','敌人'])insist(state?.[key]&&typeof state[key]==='object'&&!Array.isArray(state[key]),'complete-state-root-missing:'+key);insist(state.顶层.开局配置?.是否已开始===true,'pending-death-not-started');return stateProof(state,timelineId);}
  return completeAliveState(state,timelineId);
}
export function ledgerDigest(ledger) {
  const copy = clone(ledger); delete copy.receipt;
  return 'sha256:'+digest(canonical(copy));
}
const revisionHash=value=>'sha256:'+digest(canonical(value));
const shaRevision=v=>typeof v==='string'&&/^sha256:[a-f0-9]{64}$/.test(v);
function priorPlan(p) {
  return p?.version===1&&typeof p.id==='string'&&p.id.length>0&&p.id.length<=256
    &&validTime(p.baseTime)&&validTime(p.targetTime)&&Number.isSafeInteger(p.delaySeconds)
    &&p.delaySeconds>=72000&&p.delaySeconds<=86400
    &&Date.parse(p.targetTime.replace(' ','T')+'Z')-Date.parse(p.baseTime.replace(' ','T')+'Z')===p.delaySeconds*1000
    &&canonical(Object.keys(p).sort())===canonical(['baseTime','delaySeconds','id','targetTime','version']);
}
// Structural metadata only. The owner still verifies the actual persisted tree.
export function validateScheduleTransitionMetadata(a) {
  const t=a.scheduleTransition;if(t===undefined)return true;
  const p=a.anchor?.protocolReceipt;
  insist(canonical(Object.keys(t).sort())===canonical(['archiveKey','finalStateRevision','gameTime','participant','planRevision','priorSchedule',
    'producerStateRevision','protocolRevision','requestId','source','version'])
    &&a.anchor?.type==='exact-snapshot'&&t.version===1&&t.participant==='random-schedule-only-v1'
    &&t.archiveKey===a.stateRef?.key&&t.requestId===p?.requestId&&canonical(t.source)===canonical(a.anchor.source)
    &&t.gameTime===a.gameTime&&t.protocolRevision===revisionHash(p)&&t.finalStateRevision===a.stateRef.digest
    &&shaRevision(t.producerStateRevision)&&shaRevision(t.planRevision)
    &&typeof t.priorSchedule?.present==='boolean'
    &&canonical(Object.keys(t.priorSchedule).sort())===canonical(t.priorSchedule.present?['present','value']:['present'])
    &&(!t.priorSchedule.present||t.priorSchedule.value===null||priorPlan(t.priorSchedule.value)),
    'snapshot-transition-metadata-invalid');
  return true;
}
export function validateCompleteCertificate(a) {
  const c=a.completeCertificate,p=a.anchor?.protocolReceipt;
  if(a.anchor?.scope==='pre-jump'){
    insist(c?.version===1&&c.kind==='owner-jump-baseline-v1'&&c.archiveId===a.archiveId&&c.archiveKey===a.stateRef.key
      &&c.producerStateRevision===p.committedReceipt?.stateDigest&&c.protocolRevision===revisionHash(p)
      &&c.finalStateRevision===a.stateRef.digest&&c.scheduleRevision===revisionHash(a.scheduleTransition)
      &&c.sourceVersions?.version===1&&shaRevision(c.sourceVersions?.scheduleBatch)
      &&c.scheduleBinding?.jump&&c.scheduleBinding.ticket?.jumpRole==='start','jump-baseline-certificate-invalid');
    validateScheduleBatchBinding(a);
    return true;
  }
  const fields=['version','kind','archiveId','archiveKey','timelineId','requestId','source','span','baseTime','gameTime','commitOrder',
    'producerStateRevision','finalStateRevision','protocolRevision','inputDigest','baseDigest','inputBaselineRevision','producerProofRevision',
    'recordDigest','contextDigest','randomDigest','clockMs','eventCursor','providerCursor','executionLogDigest','providers',
    'providerEvidenceRevision','aliveGateRevision','sourceVersions','scheduleRevision'];
  if(c?.scheduleBinding!==undefined){fields.push('scheduleBinding');insist(shaRevision(c.sourceVersions?.scheduleBatch),'schedule-module-version-unproven');validateScheduleBatchBinding(a);}
  if(c?.jumpRestoreBinding!==undefined)fields.push('jumpRestoreBinding');
  if(c?.sourceCompletion!==undefined){fields.push('sourceCompletion');insist(shaRevision(c.sourceVersions?.sourceCompletion),'death-source-module-version-unproven');}
  insist(c&&canonical(Object.keys(c).sort())===canonical(fields.sort()),'complete-certificate-fields-invalid');
  if(c.jumpRestoreBinding){const b=c.jumpRestoreBinding,t=b.target;
    insist(canonical(Object.keys(b).sort())===canonical(['version','kind','archiveId','archiveKey','producerStateRevision','finalStateRevision','target'].sort())
     &&b.version===1&&b.kind==='jump-consumed-intent-archive'&&b.archiveId===a.archiveId&&b.archiveKey===a.stateRef.key
     &&b.producerStateRevision===c.producerStateRevision&&b.finalStateRevision===a.stateRef.digest,'jump-archive-certificate-invalid');
    insist(t?.version===1&&t.kind==='jump-consumed-intent-target'&&t.sourceId===c.sourceVersions.coldSourceId&&t.requestId===c.requestId
     &&canonical(t.source)===canonical(c.source)&&canonical(t.span)===canonical(c.span)&&t.baseTime===c.baseTime&&t.targetTime===c.gameTime&&t.stateDigest===c.producerStateRevision
     &&t.restorePolicy==='reset-old-jump-no-resume'&&shaRevision(t.intentDigest)&&shaRevision(t.naturalDigest)&&shaRevision(t.effectIntentsDigest)
     &&Array.isArray(t.actions)&&t.actions.every(x=>shaRevision(x.id)&&shaRevision(x.payloadDigest)&&x.cleared===true&&x.time<=t.targetTime)
     &&Array.isArray(t.feeds)&&t.feeds.every((x,i)=>shaRevision(x.id)&&shaRevision(x.beforeDigest)&&shaRevision(x.afterDigest)&&x.index===i&&x.start<=t.targetTime&&x.minutes>0&&x.minutes<=1440)
     &&new Set(t.feeds.map(x=>x.start)).size===t.feeds.length&&Array.isArray(t.executedCursor)&&t.executedCursor.every(x=>['input','provider'].includes(x.kind)&&validId(x.id)&&x.time<=t.targetTime),'jump-target-certificate-invalid');
    const keys=(v,k)=>canonical(Object.keys(v).sort())===canonical(k.sort());
    insist(keys(t,['version','kind','sourceId','requestId','source','span','baseTime','targetTime','intentDigest','stateDigest','actions','feeds','executedCursor','naturalDigest','effectIntentsDigest','restorePolicy'])
      &&t.actions.every(x=>keys(x,['id','time','path','payloadDigest','inputCursor','cleared'])&&validTime(x.time)&&Array.isArray(x.path)&&x.path.length===3&&x.path[0]==='顶层'&&x.path[1]==='_派生'&&Array.isArray(x.inputCursor)&&x.inputCursor.every(validId))
      &&t.feeds.every(x=>keys(x,['id','index','start','minutes','beforeDigest','afterDigest'])&&validTime(x.start))
      &&t.executedCursor.every(x=>keys(x,['kind','id','time'])&&validTime(x.time)),'jump-certificate-fields-invalid');
  }
  insist(c&&a.anchor?.type==='exact-snapshot'&&c.version===1&&c.kind==='owner-complete-snapshot-v1'
    &&c.archiveId===a.archiveId&&c.archiveKey===a.stateRef.key&&c.timelineId===a.timelineId
    &&c.requestId===p.requestId&&c.baseTime===p.baseTime&&c.gameTime===a.gameTime
    &&canonical(c.source)===canonical(a.anchor.source)&&canonical(c.span)===canonical(a.anchor.span)
    &&canonical(c.commitOrder)===canonical(a.commitOrder)&&c.finalStateRevision===a.stateRef.digest
    &&c.protocolRevision===revisionHash(p)&&c.baseDigest===p.committedReceipt.stateDigest
    &&c.inputBaselineRevision===revisionHash(p.committedReceipt)
    &&c.producerStateRevision===(a.scheduleTransition?.producerStateRevision??a.stateRef.digest)
    &&c.scheduleRevision===(a.scheduleTransition?revisionHash(a.scheduleTransition):null),
    'complete-certificate-archive-binding-invalid');
  for(const key of ['producerStateRevision','finalStateRevision','inputDigest','baseDigest','inputBaselineRevision',
    'producerProofRevision','recordDigest','contextDigest','randomDigest','executionLogDigest','aliveGateRevision','providerEvidenceRevision'])
    insist(shaRevision(c[key]),'complete-certificate-digest-invalid:'+key);
  insist(Number.isSafeInteger(c.clockMs)&&c.clockMs>=0&&Array.isArray(c.eventCursor)&&c.eventCursor.every(validId)
    &&canonical(c.eventCursor)===canonical(p.eventCursor)&&Array.isArray(c.providerCursor)&&c.providerCursor.every(validId),
    'complete-certificate-cursors-invalid');
  insist(c.providerEvidenceRevision===revisionHash({providers:c.providers,providerCursor:c.providerCursor,executionLogDigest:c.executionLogDigest}),
    'complete-certificate-provider-binding-invalid');
  insist(c.sourceVersions?.version===1&&shaRevision(c.sourceVersions.coldSourceId)
    &&['kernel','requestEvidence','schema','timedCapture','timedController','timedPlan','providerModule'].every(k=>shaRevision(c.sourceVersions[k]))
    &&c.providers&&Object.entries(c.sourceVersions.providers).length===4
    &&Object.entries(c.sourceVersions.providers).every(([k,v])=>/^[a-f0-9]{64}$/.test(v)&&c.providers[k]===v),
    'complete-certificate-source-versions-invalid');
  validateScheduleTransitionMetadata(a);canonical(c);return true;
}
export function appendMessage(ledger, {message, uid, state, timelineId, kind='ordinary', sourceEvent}) {
  insist(validId(uid) && ['ordinary','checkpoint','death','input'].includes(kind), 'message-kind-or-id-invalid');
  insist(!ledger.records.some(r=>r.uid===uid), 'duplicate-message-uid');
  const proof = messageProof(message), clock = stateProof(state,timelineId);
  insist(!proof.ignored && validId(sourceEvent), 'message-source-event-unproven');
  const {sourceMes,...identity}=proof;
  const record = {uid,...identity,gameTime:clock.gameTime,timelineId,kind,parentUid:ledger.frontierUid,
    visibility:proof.isSystem?'system-filtered':'visible',sourceEvent,committed:true};
  const sourceUid=proof.isUser?(ledger.currentState?.sourceUid??null):uid;
  const returnUid=proof.isUser?(ledger.currentState?.returnUid??null):null;
  record.stateRevision='sha256:'+digest(canonical(state));record.stateSourceUid=sourceUid;record.stateReturnUid=returnUid;
  ledger.records.push(record); ledger.frontierUid=uid;
  ledger.currentState={gameTime:clock.gameTime,timelineId,stateRevision:'sha256:'+digest(canonical(state)),sourceUid,returnUid};
  if (!proof.isUser && !proof.isSystem && !proof.ignored && ['ordinary','death','checkpoint'].includes(kind) && ledger.pendingNarrative) {
    const event=ledger.records.find(r=>r.uid===ledger.pendingNarrative.returnUid);
    event.narrativeStatus='generated';event.sceneMessageUid=uid;
    record.sceneForReturnUid=event.uid;
    ledger.pendingNarrative=null;
  }
  return record;
}
export function appendArchive(ledger, archive) {
  insist(validId(archive.archiveId) && !ledger.archives.some(a=>a.archiveId===archive.archiveId), 'archive-id-invalid-or-duplicate');
  const records = new Map(ledger.records.map(r=>[r.uid,r]));
  insist(records.has(archive.createdAfterUid) && records.has(archive.frontierUid), 'archive-frontier-missing');
  const clock=completeAliveState(archive.state,archive.timelineId), anchor=clone(archive.anchor);
  const source=ledgerSourceVersion(ledger,anchor.source?.uid ?? anchor.messageUid,anchor.source?.revision??anchor.revision);
  insist(source && source.revision===(anchor.source?.revision ?? anchor.revision), 'archive-source-revision-mismatch');
  if (anchor.type==='whole-message' && anchor.span==='whole') {
    insist(source.uid===archive.frontierUid && source.kind==='checkpoint' && clock.gameTime===source.gameTime && clock.timelineId===source.timelineId, 'whole-message-not-exact-frontier');
  } else if (anchor.type==='exact-snapshot' && ['point','pre-jump'].includes(anchor.scope)) {
    pointReceipt(anchor,{...archive,...clock},source,anchor.span?.beforeRevision?ledgerSourceVersion(ledger,anchor.span.beforeUid,anchor.span.beforeRevision):records.get(anchor.span?.beforeUid));
  } else throw Error('anchor-type-unsupported');
  const current = new Set(); let walk=ledger.frontierUid;
  while(walk!==null) { insist(records.has(walk)&&!current.has(walk),'archive-current-chain-invalid');current.add(walk);walk=records.get(walk).parentUid; }
  insist(current.has(archive.frontierUid) && current.has(archive.createdAfterUid),'archive-not-current-causal-prefix');
  insist(archive.stateRef?.backend==='死亡回归存档'&&/^档\d+$/.test(archive.stateRef.key)&&archive.stateRef.digest==='sha256:'+digest(canonical(archive.state)),'archive-state-reference-unproven');
  const {state,...metadata}=clone(archive);
  insist(typeof archive.state.顶层.地点==='string'&&archive.state.顶层.地点.trim(),'archive-location-unproven');
  ledger.archives.push({...metadata,gameTime:clock.gameTime,timelineId:clock.timelineId,location:archive.state.顶层.地点,anchor,committed:true,createdAtSequence:ledger.records.length});
}
export function appendReturn(ledger, {uid,deathUid,targetArchiveId,restoredState,timelineId,restoreReceipt}) {
  const death=ledger.records.find(r=>r.uid===deathUid), archive=ledger.archives.find(a=>a.archiveId===targetArchiveId);
  insist(validId(uid)&&!ledger.records.some(r=>r.uid===uid)&&death?.kind==='death'&&ledger.frontierUid===deathUid,'return-death-frontier-unproven');
  insist(archive && archivePrecedesDeath(archive,death,ledger.records.indexOf(death),ledger),'return-target-not-committed-before-death');
  insist(restoreReceipt?.confirmed===true&&restoreReceipt.layer==='server-readback'&&validId(restoreReceipt.batchId)
    &&restoreReceipt.archiveId===targetArchiveId&&restoreReceipt.deathUid===deathUid
    &&restoreReceipt.restoredRevision==='sha256:'+digest(canonical(restoredState)), 'restore-commit-unproven');
  if(archive.completeCertificate?.jumpRestoreBinding)insist(restoreReceipt.jumpRestoreBindingRevision===revisionHash(archive.completeCertificate.jumpRestoreBinding)
    &&restoreReceipt.jumpRestorePolicy==='reset-old-jump-no-resume','jump-restore-target-ownership-unproven');
  const clock=completeAliveState(restoredState,timelineId);
  const maximum=Math.max(...ledger.records.map(r=>r.timelineId));
  insist(clock.gameTime===archive.gameTime&&timelineId>maximum,'return-clock-or-new-timeline-invalid');
  ledger.records.push({uid,revision:restoreReceipt.restoredRevision,swipeId:null,isUser:false,isSystem:false,ignored:false,narrator:true,
    gameTime:clock.gameTime,timelineId,kind:'return',parentUid:archive.frontierUid,visibility:'virtual',messageUid:null,
    deathUid,targetArchiveId,committed:true,narrativeStatus:'pending',sceneMessageUid:null,restoreReceipt:clone(restoreReceipt)});
  ledger.frontierUid=uid;ledger.currentState={gameTime:clock.gameTime,timelineId,stateRevision:restoreReceipt.restoredRevision,sourceUid:null,returnUid:uid};
  ledger.pendingNarrative={returnUid:uid,archiveId:targetArchiveId,status:'pending-generation'};
}
// A same-floor point requires an earlier confirmed batch, never array equality alone.
function archivePrecedesDeath(archive,death,index,ledger=null) {
  if(archive.createdAtSequence<=index)return true;
  if(death.nativeContinuation&&ledger&&archive.createdAtSequence===index+1&&archive.commitOrder?.ledgerRevision<=death.deathTransition?.priorCommit?.ledgerRevision){
    const revision=archive.anchor.source?.revision??archive.anchor.revision;let cursor=death;const seen=new Set();
    while(cursor.nativeContinuation){const key=nativeVersionKey(cursor.uid,cursor.nativeContinuation.previousRevision,cursor.swipeId),v=ledger.nativeVersions?.[key];if(!v||v.newRevision!==cursor.revision||seen.has(key))break;seen.add(key);if(v.record.revision===revision&&archive.commitOrder.ledgerRevision<=v.priorCommit.ledgerRevision)return true;cursor=v.record;}
  }
  const prior=death.deathTransition?.priorCommit,order=archive.commitOrder;
  return archive.createdAtSequence===index+1&&archive.anchor.type==='exact-snapshot'
    &&archive.createdAfterUid===death.uid&&archive.anchor.source?.uid===death.uid
    &&archive.timelineId===death.timelineId&&archive.gameTime<death.gameTime
    &&order&&validId(order.batchId)&&validInt(order.ledgerRevision)&&order.ledgerRevision>0
    &&prior&&validId(prior.batchId)&&validId(prior.digest)&&validInt(prior.ledgerRevision)
    &&order.ledgerRevision<=prior.ledgerRevision;
}
export function completeCommittedSource(ledger,{uid,message,state,timelineId,kind,priorCommit,priorState=null}) {
  const r=ledger.records.find(r=>r.uid===uid),proof=messageProof(message),clock=stateProof(state,timelineId);
  insist(r?.kind==='ordinary'&&!r.retirement&&!r.isUser&&!r.isSystem&&r.uid===ledger.frontierUid
    &&proof.revision===r.revision&&proof.swipeId===r.swipeId&&clock.gameTime===r.gameTime&&clock.timelineId===r.timelineId
    &&['ordinary','death'].includes(kind),'committed-endpoint-source-unproven');
  insist(priorCommit?.ledgerRevision===ledger.revision&&validId(priorCommit.batchId)&&validId(priorCommit.digest)
    &&priorCommit.digest===ledger.receipt?.digest&&priorCommit.batchId===ledger.receipt?.batchId,'committed-endpoint-batch-unproven');
  if(kind==='death') {
    insist(['死亡','感染转化'].includes(state.主角.生命状态),'death-endpoint-not-dead');
    const archives=ledger.archives.filter(a=>!a.retirement&&a.createdAfterUid===uid);
    const deliveredSlowDeath=slowDeathNarrativeState(priorState,ledger.chatId)&&!slowDeathAwaitingNarrative(priorState,ledger.chatId)
      &&r.stateRevision==='sha256:'+digest(canonical(priorState))&&canonical(priorState)===canonical(state);
    insist((archives.length>0||deliveredSlowDeath)&&archives.every(a=>a.anchor.type==='exact-snapshot'&&a.anchor.source?.uid===uid
      &&a.timelineId===timelineId&&a.gameTime<clock.gameTime&&a.commitOrder?.ledgerRevision<=priorCommit.ledgerRevision),'same-source-archive-not-strictly-before-death');
    r.deathTransition={fromKind:'ordinary',priorStateRevision:r.stateRevision,priorCommit:clone(priorCommit)};
  } else completeOrdinaryState(state,timelineId,ledger.chatId);
  r.kind=kind;r.stateRevision='sha256:'+digest(canonical(state));
  ledger.currentState={gameTime:clock.gameTime,timelineId,stateRevision:r.stateRevision,sourceUid:uid,returnUid:null};
  return r;
}
export const nativeVersionKey=(uid,revision,swipeId)=>'sha256:'+digest(canonical([uid,revision,swipeId]));
export function ledgerSourceVersion(ledger,uid,revision) {
  const current=ledger.records.find(r=>r.uid===uid);if(!revision||current?.revision===revision)return current;
  const versions=Object.values(ledger.nativeVersions??{}).filter(v=>v.record.uid===uid&&v.record.revision===revision);return versions.length===1?versions[0].record:undefined;
}
export function nativeVersionBody(ledger,value){const chain=[],seen=new Set();let v=value;while(v){const key=nativeVersionKey(v.record.uid,v.record.revision,v.record.swipeId);insist(!seen.has(key)&&typeof v.body?.text==='string','native-version-body-unproven');seen.add(key);chain.push(v.body.text);if(v.body.base===null)break;const parent=ledger.nativeVersions?.[v.body.base];insist(parent&&v.body.base===nativeVersionKey(v.record.uid,v.record.nativeContinuation?.previousRevision,v.record.swipeId),'native-version-body-parent-unproven');v=parent;}insist(v?.body.base===null,'native-version-body-root-unproven');return chain.reverse().join('');}
export function ledgerVersionMessage(ledger,uid,revision) {const versions=Object.values(ledger.nativeVersions??{}).filter(v=>v.record.uid===uid&&v.record.revision===revision);return versions.length===1?{...clone(versions[0].message),mes:nativeVersionBody(ledger,versions[0])}:undefined;}
export function validateNativeVersions(ledger) {
  for(const [key,v] of Object.entries(ledger.nativeVersions??{})){
    const p=messageProof(ledgerVersionMessage(ledger,v.record.uid,v.record.revision)),r=v.record;
    insist(key===nativeVersionKey(r.uid,r.revision,r.swipeId)&&p.revision===r.revision&&p.swipeId===r.swipeId&&!p.isUser&&!p.isSystem&&!p.ignored
      &&v.message.extra?.[ID_KEY]?.uid===r.uid&&v.message.extra[ID_KEY].revision===r.revision
      &&'sha256:'+digest(canonical(v.message.variables?.[p.swipeId??0]?.stat_data))===r.stateRevision
      &&v.priorCommit.confirmed===true&&v.priorCommit.layer==='server-readback'&&validInt(v.priorCommit.ledgerRevision)&&v.priorCommit.ledgerRevision>0&&v.priorCommit.ledgerRevision<=ledger.revision&&validId(v.priorCommit.batchId)&&validId(v.priorCommit.digest)
      &&validId(v.requestId)&&validId(v.newRevision),'native-version-certificate-unproven');
  }
  for(const current of ledger.records){let record=current;const seen=new Set();while(record.nativeContinuation){
    const edge=record.nativeContinuation,key=nativeVersionKey(record.uid,edge.previousRevision,record.swipeId),prior=ledger.nativeVersions?.[key];
    insist(edge.version===1&&validId(edge.requestId)&&prior&&prior.newRevision===record.revision&&prior.record.uid===record.uid&&prior.record.swipeId===record.swipeId
      &&prior.record.stateRevision===edge.baseStateRevision&&prior.record.gameTime===edge.baseTime&&prior.requestId===edge.requestId&&!seen.has(key),'native-version-parent-unproven');seen.add(key);record=prior.record;
  }}
}

export function confirmedReturnConsumerRevision(event,display,receipt,revision,ledgerRevision) {
  return event?.kind==='return'&&event.committed===true&&display?.returnUid===event.uid
    &&receipt?.kind==='owner-consumer-result-v1'&&receipt.confirmed===true&&receipt.layer==='server-readback'&&receipt.committed===true
    &&validId(receipt.operationId)&&validId(receipt.batchId)&&receipt.source?.uid===display.uid&&receipt.source.revision===display.revision
    &&receipt.source.swipeId===display.swipeId&&receipt.resultStateRevision===revision&&/^sha256:[a-f0-9]{64}$/.test(revision??'')
    &&/^sha256:[a-f0-9]{64}$/.test(receipt.baseStateRevision??'')&&/^sha256:[a-f0-9]{64}$/.test(receipt.baseLedgerDigest??'')
    &&validInt(receipt.baseLedgerRevision)&&validInt(receipt.ledgerRevision)&&receipt.ledgerRevision>receipt.baseLedgerRevision&&receipt.ledgerRevision<=ledgerRevision;
}
export function validateLedger(ledger) {
  validateNativeVersions(ledger);
  insist(ledger?.schemaVersion===1&&typeof ledger.chatId==='string'&&ledger.chatId&&validInt(ledger.revision)
    &&ledger.genesis?.kind==='new-opening-confirmation'&&validId(ledger.genesis.eventId),'ledger-root-unproven');
  const ids=new Map(); let frontier=null, maxLine=-1;
  for (const r of ledger.records) {
    insist(validId(r.uid)&&validId(r.revision)&&!ids.has(r.uid)&&validTime(r.gameTime)&&validInt(r.timelineId)&&r.committed===true,'record-identity-or-clock-invalid');
    insist(r.parentUid===null?ids.size===0:ids.has(r.parentUid),'record-parent-invalid');
    if(r.kind==='return') {
      const a=ledger.archives.find(a=>a.archiveId===r.targetArchiveId), death=ids.get(r.deathUid);
      insist(r.visibility==='virtual'&&r.messageUid===null&&a?.committed===true&&a.frontierUid===r.parentUid
        &&death?.kind==='death'&&frontier===r.deathUid&&r.timelineId>maxLine&&r.gameTime===a.gameTime
        &&r.restoreReceipt?.confirmed===true&&r.restoreReceipt.layer==='server-readback'
        &&archivePrecedesDeath(a,death,ledger.records.indexOf(death),ledger),'return-proof-invalid');
      if(a.completeCertificate?.jumpRestoreBinding)insist(r.restoreReceipt.jumpRestoreBindingRevision===revisionHash(a.completeCertificate.jumpRestoreBinding)
       &&r.restoreReceipt.jumpRestorePolicy==='reset-old-jump-no-resume','jump-return-ownership-invalid');
    } else insist(['ordinary','checkpoint','death','input'].includes(r.kind)&&r.parentUid===frontier
      &&(r.swipeId===null||validInt(r.swipeId))&&validId(r.sourceEvent),'record-source-or-frontier-invalid');
    if(r.retirement)insist(['ordinary','checkpoint'].includes(r.kind)&&!r.isUser&&!r.isSystem&&r.retirement.kind==='native-regenerate-delete'
      &&validId(r.retirement.generationEventId)&&r.retirement.sourcePath==='script.js:4340-4360'
      &&r.retirement.prefixUid===r.parentUid,'retirement-certificate-invalid');
    if(r.deathTransition)insist(r.kind==='death'&&r.deathTransition.fromKind==='ordinary'
      &&validId(r.deathTransition.priorStateRevision)&&validInt(r.deathTransition.priorCommit?.ledgerRevision)
      &&r.deathTransition.priorCommit.ledgerRevision<ledger.revision&&validId(r.deathTransition.priorCommit.batchId)
      &&validId(r.deathTransition.priorCommit.digest),'death-transition-certificate-invalid');
    maxLine=Math.max(maxLine,r.timelineId);ids.set(r.uid,r);frontier=r.retirement?r.parentUid:r.uid;
  }
  insist(ledger.records.length>0&&frontier===ledger.frontierUid,'ledger-frontier-invalid');
  const displayIds=new Set();
  for(const d of ledger.displaySources??[]){
    const event=ids.get(d.returnUid);
    insist(validId(d.uid)&&!ids.has(d.uid)&&!displayIds.has(d.uid)&&validId(d.revision)&&d.isSystem===true&&!d.isUser&&!d.ignored&&event?.kind==='return','display-source-invalid');
    displayIds.add(d.uid);
    if(d.retirement)insist(d.retirement.kind==='native-regenerate-marker-delete'&&validId(d.retirement.generationEventId)
      &&d.retirement.prefixUid===event.uid&&d.retirement.stateSourceUid===event.deathUid&&event.restoreSourceUid===event.deathUid
      &&(d.retirement.stateRevision===event.revision||confirmedReturnConsumerRevision(event,d,d.retirement.consumerReceipt,d.retirement.stateRevision,ledger.revision)),'display-retirement-invalid');
  }
  const current=ledger.currentState,mechanical=ids.get(current?.returnUid);
  insist(validTime(current?.gameTime)&&validInt(current.timelineId)&&validId(current.stateRevision)
    &&(validId(current.sourceUid)||(current.sourceUid===null&&mechanical?.kind==='return'&&mechanical.revision===current.stateRevision
      &&mechanical.gameTime===current.gameTime&&mechanical.timelineId===current.timelineId)),'current-state-reference-invalid');
  if(ledger.pendingNarrative) {
    const pending=ledger.pendingNarrative, r=ids.get(pending.returnUid);
    insist(r?.kind==='return'&&pending.archiveId===r.targetArchiveId&&pending.status==='pending-generation','pending-narrative-invalid');
  }
  for(const event of ledger.records.filter(r=>r.kind==='return')) {
    if(event.narrativeStatus==='pending') insist(event.sceneMessageUid===null&&ledger.pendingNarrative?.returnUid===event.uid,'pending-scene-reference-invalid');
    else {
      const scene=ids.get(event.sceneMessageUid);let walk=scene?.parentUid;
      while(walk!==null&&walk!==event.uid&&ids.has(walk)&&ids.get(walk).isUser)walk=ids.get(walk).parentUid;
      insist(event.narrativeStatus==='generated'&&['ordinary','death','checkpoint'].includes(scene?.kind)&&!scene.isUser&&!scene.isSystem&&!scene.ignored&&scene.sceneForReturnUid===event.uid&&walk===event.uid,'generated-scene-reference-invalid');
    }
  }
  for(const a of ledger.archives) {
    validateScheduleTransitionMetadata(a);
    if(a.completeCertificate!==undefined)validateCompleteCertificate(a);
    if(a.commitOrder)insist(validInt(a.commitOrder.ledgerRevision)&&a.commitOrder.ledgerRevision>0
      &&a.commitOrder.ledgerRevision<=ledger.revision&&validId(a.commitOrder.batchId),'archive-commit-order-invalid');
    if(a.retirement){const r=ids.get(a.retirement.sourceUid);
      insist(r?.retirement&&canonical(r.retirement)===canonical((({sourceUid,...rest})=>rest)(a.retirement))
        &&a.createdAfterUid===r.uid&&(a.anchor.source?.uid??a.anchor.messageUid)===r.uid
        &&!ledger.records.some(e=>e.kind==='return'&&e.targetArchiveId===a.archiveId),'archive-retirement-invalid');}
    insist(validId(a.archiveId)&&a.committed===true&&validInt(a.createdAtSequence)&&a.createdAtSequence>0&&a.createdAtSequence<=ledger.records.length,'archive-sequence-invalid');
    insist(validTime(a.gameTime)&&validInt(a.timelineId)&&ids.has(a.frontierUid)&&ids.has(a.createdAfterUid)
      &&a.stateRef?.backend==='死亡回归存档'&&/^档\d+$/.test(a.stateRef.key)&&validId(a.stateRef.digest),'archive-reference-invalid');
    const source=ledgerSourceVersion(ledger,a.anchor.source?.uid??a.anchor.messageUid,a.anchor.source?.revision??a.anchor.revision),prefix=ledger.records.slice(0,a.createdAtSequence).map(r=>r.uid===source?.uid?source:r);
    insist(prefix.some(r=>r.uid===a.frontierUid)&&source&&source.revision===(a.anchor.source?.revision??a.anchor.revision),'archive-source-certificate-invalid');
    const prefixMap=new Map(prefix.map(r=>[r.uid,r]));let walk=prefix.at(-1).uid;const chain=new Set();
    while(walk!==null){insist(prefixMap.has(walk)&&!chain.has(walk),'archive-prefix-invalid');chain.add(walk);walk=prefixMap.get(walk).parentUid;}
    insist(chain.has(a.frontierUid)&&chain.has(a.createdAfterUid),'archive-prefix-not-current');
    if(a.anchor.type==='whole-message')insist(a.anchor.span==='whole'&&source.kind==='checkpoint'&&a.frontierUid===source.uid&&a.gameTime===source.gameTime&&a.timelineId===source.timelineId,'whole-anchor-invalid');
    else {
      insist(a.anchor.type==='exact-snapshot'&&['point','pre-jump'].includes(a.anchor.scope)
        &&(a.anchor.scope!=='pre-jump'||a.completeCertificate?.kind==='owner-jump-baseline-v1'),'point-anchor-invalid');
      pointReceipt(a.anchor,a,source,a.anchor.span?.beforeRevision?ledgerSourceVersion(ledger,a.anchor.span.beforeUid,a.anchor.span.beforeRevision):ids.get(a.anchor.span?.beforeUid));
    }
  }
  insist(new Set(ledger.archives.map(a=>a.archiveId)).size===ledger.archives.length,'duplicate-archive');
  validateScheduleChains(ledger);
  return true;
}
