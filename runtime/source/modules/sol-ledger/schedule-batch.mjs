import {clone,canonical,digest,ledgerSourceVersion,validId,validTime} from './ledger.mjs';
import {validPlan,MIN_DELAY,MAX_DELAY} from '../sol-bugs/random-candidate/random-scheduler.mjs';
import {CHECKPOINT_CAPACITY,LEGACY_CHECKPOINT_CAPACITY,checkpointQueue,isCheckpointQueue} from './checkpoint-queue.mjs';
const hash=v=>'sha256:'+digest(canonical(v));
const same=(a,b)=>canonical(a)===canonical(b);
const insist=(v,e)=>{if(!v)throw Error(e);};
const sha=v=>typeof v==='string'&&/^sha256:[a-f0-9]{64}$/.test(v);
const keys=(v,k)=>v&&same(Object.keys(v).sort(),[...k].sort());
export function retireCheckpointArchive(archive,retention) {
 if(archive.scheduleRestore){
  (archive.scheduleRetentionHistory??=[]).push({retention:clone(archive.scheduleRetention),restore:clone(archive.scheduleRestore)});
  delete archive.scheduleRestore;
 }
 archive.scheduleRetention=retention;
}
function validateWindowRetention(ledger,archive,retention) {
 const source=ledgerSourceVersion(ledger,retention.sourceUid,retention.sourceRevision),window=source?.checkpointWindowClosure;
 const baseline=window&&ledgerSourceVersion(ledger,window.baseline?.uid,window.baseline?.revision);
 const index=ledger.records.findIndex(record=>record.uid===retention.sourceUid);
 insist(keys(retention,['version','kind','sourceUid','sourceRevision'])&&retention.version===1&&source?.revision===retention.sourceRevision
  &&keys(window,['version','baseline','cutoff','archives'])&&window.version===1&&baseline&&baseline.revision===window.baseline.revision
  &&(source.kind==='return'?baseline.kind==='death'&&baseline.uid===source.deathUid:
    baseline.uid===source.parentUid||baseline.uid===source.uid&&source.nativeContinuation?.previousRevision===baseline.revision)
  &&validTime(window.cutoff)&&(source.kind==='return'?window.cutoff<baseline.gameTime:window.cutoff<=source.gameTime)
  &&Array.isArray(window.archives)&&new Set(window.archives).size===window.archives.length&&window.archives.includes(archive.archiveId)
  &&(archive.createdAtSequence<=index||baseline.uid===source.uid&&archive.createdAtSequence===index+1),'checkpoint-window-retention-unproven');
 const restore=archive.scheduleRestore,current=ledger.records[index];
 if(restore)insist(keys(restore,['version','kind','sourceUid','generationEventId','prefixUid','stateRevision'])
  &&restore.version===1&&restore.kind==='native-regenerate-replay-restore'&&restore.sourceUid===source.uid
  &&current?.retirement?.kind==='native-regenerate-delete'&&current.retirement.generationEventId===restore.generationEventId
  &&current.retirement.prefixUid===restore.prefixUid&&restore.prefixUid===source.parentUid&&restore.stateRevision===archive.stateRef.digest,
  'checkpoint-window-replay-restore-unproven');
 insist(!ledger.records.some((event,i)=>event.kind==='return'&&event.targetArchiveId===archive.archiveId
  &&i>=index&&(!restore||i===index)),'checkpoint-window-return-initiated-after-closure');
}
export function drawScheduleDelay(crypto) {
 insist(typeof crypto?.getRandomValues==='function','schedule-native-entropy-unavailable');
 const range=MAX_DELAY-MIN_DELAY+1,limit=Math.floor(2**32/range)*range,draws=[];
 let value;do{const bytes=new Uint32Array(1);crypto.getRandomValues(bytes);value=bytes[0];draws.push(value);}while(value>=limit);
 return {delaySeconds:MIN_DELAY+value%range,entropyRevision:hash(draws)};
}
export function validateScheduleTicket(t) {
 if(t?.version===2){
  insist(keys(t,['version','kind','id','requestId','source','span','sequence','time','fromPlan','nextPlan','previousRevision','producerStateRevision','jumpRole'])
   &&t.kind==='owner-jump-checkpoint'&&validId(t.id)&&validId(t.requestId)&&validTime(t.time)&&Number.isSafeInteger(t.sequence)&&t.sequence>=0
   &&['start','middle','end'].includes(t.jumpRole)&&validPlan(t.fromPlan)&&validPlan(t.nextPlan)&&sha(t.producerStateRevision)
   &&(t.previousRevision===null||sha(t.previousRevision)),'jump-checkpoint-ticket-invalid');
  return true;
 }
 insist(keys(t,['version','kind','id','requestId','source','span','sequence','time','fromPlan','nextPlan','entropyRevision','previousRevision','producerStateRevision',...(t?.duelExit?['duelExit']:[])])
  &&t.version===1&&t.kind==='owner-schedule-target'&&validId(t.id)&&validId(t.requestId)
  &&Number.isSafeInteger(t.sequence)&&t.sequence>=0
  &&(t.previousRevision===null||sha(t.previousRevision)),'schedule-target-ticket-invalid');
 return validateScheduleDraft(t);
}
function validateScheduleDraft(t) {
 insist(validTime(t.time)&&validPlan(t.fromPlan)&&validPlan(t.nextPlan)
  &&(t.time===t.fromPlan.targetTime||t.duelExit&&t.time>t.fromPlan.targetTime)&&t.nextPlan.baseTime===t.time
  &&sha(t.entropyRevision)&&sha(t.producerStateRevision),'schedule-target-clock-or-plan-invalid');
 if(t.duelExit){const d=t.duelExit;
  insist(keys(d,['version','kind','dueTime','observedStart','exitTime','previousDeferred','checks'])&&d.version===1&&d.kind==='same-source-cold-duel-exit'
   &&d.dueTime===t.fromPlan.targetTime&&d.exitTime===t.time&&typeof d.previousDeferred==='boolean'&&Array.isArray(d.checks)&&d.checks.length>0
   &&d.observedStart===d.checks[0].time&&d.observedStart>=d.dueTime&&d.checks.at(-1).time===d.exitTime
   &&d.checks.at(-1).duel===false&&d.checks.at(-1).stateRevision===t.producerStateRevision
   &&(d.checks[0].duel||d.previousDeferred&&d.observedStart>d.dueTime)
   &&d.checks.every((c,i)=>keys(c,['time','duel','stateRevision'])&&validTime(c.time)&&typeof c.duel==='boolean'&&sha(c.stateRevision)
    &&(i===d.checks.length-1?!c.duel:c.duel)&&(!i||d.checks[i-1].time<c.time)),'schedule-duel-exit-unproven');
 }
 return true;
}
export function validateScheduleBatchBinding(a) {
 const b=a.completeCertificate?.scheduleBinding;if(!b)return true;
 const t=b.ticket,p=a.anchor?.protocolReceipt;
 validateScheduleTicket(t);
 const jump=b.jump;
 insist(keys(b,['version','kind','batchId','ticket','targetCount','chainRevision','tailPlan','initialPlan','initialDeferred','tailDeferred','sourceStateRevision','sourceExecutionRevision','sourceProjection','initialSlotRevision','queueRevision',...(jump?['jump']:[])])
  &&[1,2].includes(b.version)&&(!jump||b.version===2)&&b.kind==='owner-atomic-schedule-chain'&&validId(b.batchId)&&Number.isSafeInteger(b.targetCount)&&b.targetCount>0
  &&typeof b.initialDeferred==='boolean'&&typeof b.tailDeferred==='boolean'&&(!t.duelExit||t.duelExit.previousDeferred===b.initialDeferred)&&t.sequence<b.targetCount&&validPlan(b.tailPlan)&&validPlan(b.initialPlan)&&sha(b.chainRevision)&&sha(b.sourceStateRevision)
  &&sha(b.sourceExecutionRevision)&&keys(b.sourceProjection,projectionFields)&&sha(b.initialSlotRevision)&&sha(b.queueRevision)&&t.requestId===p?.requestId&&same(t.source,a.anchor.source)&&same(t.span,a.anchor.span)
  &&t.time===a.gameTime&&t.producerStateRevision===a.completeCertificate.producerStateRevision
  &&a.scheduleTransition?.planRevision===hash(t.nextPlan)
  &&(!a.completeCertificate.sourceCompletion||a.completeCertificate.sourceCompletion.sourceStateRevision===b.sourceStateRevision&&a.completeCertificate.sourceCompletion.stateRevision===b.sourceExecutionRevision)
  &&(t.sequence!==0||same(t.fromPlan,b.initialPlan)&&t.previousRevision===null)
  &&(t.sequence!==b.targetCount-1||same(t.nextPlan,b.tailPlan))
  &&(jump?t.version===2&&(t.jumpRole==='start'
    ?a.anchor.scope==='pre-jump'&&p.baseTime===jump.startTime:a.completeCertificate.jumpRestoreBinding?.target?.baseTime===jump.startTime):t.version===1),
   'schedule-batch-archive-binding-invalid');
 return true;
}
const slotNumber=a=>{const m=/^档(\d+)$/.exec(a?.stateRef?.key??'');if(!m)throw Error('schedule-slot-number-unproven');return Number(m[1]);};
function assignCheckpoint(queue, checkpoint, capacity, evicted, replaceSameTime) {
 const number=checkpoint.存档楼层号,key='档'+number;
 const superseded=replaceSameTime?queue.filter(q=>q?.检查点时间===checkpoint.检查点时间):[];
 const retained=superseded.length?queue.filter(q=>!superseded.includes(q)):queue;
 const next=[checkpoint,...retained];
 for(const drop of [...superseded,...next.slice(capacity)])if(drop)evicted.push({key:'档'+drop.存档楼层号,byKey:key});
 return Array.from({length:capacity},(_,i)=>next[i]??null);
}
export function replaySlotShift({priorQueue,batchNumbers,batchTimes=[],capacity=CHECKPOINT_CAPACITY,replaceSameTime=false}) {
 insist(isCheckpointQueue(priorQueue)&&(capacity!==LEGACY_CHECKPOINT_CAPACITY||priorQueue.length===capacity),'schedule-prior-queue-unproven');
 const prior=priorQueue.filter(Boolean).map(q=>q.存档楼层号);
 insist(prior.every(n=>Number.isSafeInteger(n)&&n>0),'schedule-prior-queue-number-invalid');
 // 分配来源是 slot 计数（stageScheduledQueue 内 ++pending.计数），不是 max(旧队列)+1：
 // 原生队列重整可释放未来槽而不降低计数，起点只能取自真实签发本身，故只要求批次号为未占用的新号且批内连续。
 const issued=new Set(prior);
 insist(Array.isArray(batchNumbers)&&batchNumbers.length>0
  &&batchNumbers.every((n,i)=>Number.isSafeInteger(n)&&n>0&&!issued.has(n)&&(i===0||n===batchNumbers[i-1]+1)),'schedule-batch-slot-sequence-unproven');
 let queue=clone(priorQueue);const evicted=[];
 for(const [i,number] of batchNumbers.entries())
  queue=assignCheckpoint(queue,{存档楼层号:number,检查点时间:batchTimes[i]},capacity,evicted,replaceSameTime);
 return {survivors:queue.filter(Boolean).map(q=>'档'+q.存档楼层号),evicted};
}
function retentionSlotShift(ledger,b) {
 const group=ledger.archives.filter(x=>x.completeCertificate?.scheduleBinding?.batchId===b.batchId)
  .sort((x,y)=>x.completeCertificate.scheduleBinding.ticket.sequence-y.completeCertificate.scheduleBinding.ticket.sequence);
 return replaySlotShift({priorQueue:b.sourceProjection.检查点队列.value,batchNumbers:group.map(slotNumber),batchTimes:group.map(a=>a.gameTime),
  capacity:b.version===1?LEGACY_CHECKPOINT_CAPACITY:CHECKPOINT_CAPACITY,replaceSameTime:!!b.jump}).evicted;
}
export function jumpCheckpointPoints({startTime,endTime,drafts,initialPlan}) {
 insist(validTime(startTime)&&validTime(endTime)&&startTime<endTime&&Array.isArray(drafts)&&validPlan(initialPlan),'jump-checkpoint-span-invalid');
 let current=initialPlan,previous;
 const planIds=new Set([initialPlan.id]);
 for(const draft of drafts){
  insist(same(draft.fromPlan,current)&&draft.time>=startTime&&draft.time<=endTime&&(!previous||previous<draft.time),'jump-checkpoint-schedule-chain-invalid');
  insist(keys(draft,['time','fromPlan','nextPlan','producerStateRevision','entropyRevision',...(draft.duelExit?['duelExit']:[])]),
   'jump-checkpoint-draft-invalid');
  validateScheduleDraft(draft);
  insist(!planIds.has(draft.nextPlan.id),'jump-checkpoint-duplicate-schedule-id');
  planIds.add(draft.nextPlan.id);
  previous=draft.time;current=draft.nextPlan;
 }
 const middle=drafts.filter(d=>d.time>startTime&&d.time<endTime).slice(-2);
 const points=[{time:startTime,jumpRole:'start'},...middle.map(d=>({time:d.time,jumpRole:'middle'})),{time:endTime,jumpRole:'end'}];
 return points.map(point=>{
  const due=drafts.find(d=>d.time===point.time);
  const fromPlan=drafts.findLast(d=>d.time<point.time)?.nextPlan??initialPlan;
  return {...point,fromPlan,nextPlan:point.jumpRole==='start'?fromPlan:due?.nextPlan??fromPlan};
 });
}
export function validateScheduleChains(ledger) {
 const groups=new Map();
 for(const a of ledger.archives){const b=a.completeCertificate?.scheduleBinding;if(!b)continue;validateScheduleBatchBinding(a);
  if(!groups.has(b.batchId))groups.set(b.batchId,[]);groups.get(b.batchId).push(a);}
 for(const archives of groups.values()){
  archives.sort((a,b)=>a.completeCertificate.scheduleBinding.ticket.sequence-b.completeCertificate.scheduleBinding.ticket.sequence);
  const first=archives[0].completeCertificate.scheduleBinding,tickets=archives.map(a=>a.completeCertificate.scheduleBinding.ticket);
  const jump=first.jump;
  insist(archives.length===first.targetCount&&(jump||new Set(tickets.map(t=>t.nextPlan.id)).size===tickets.length),'schedule-chain-count-or-id-invalid');
  if(jump){
   insist(keys(jump,['startTime','endTime','drafts']),'jump-checkpoint-batch-shape-invalid');
   const points=jumpCheckpointPoints({...jump,initialPlan:first.initialPlan});
   insist(points.length===tickets.length&&points.every((p,i)=>same(p,Object.fromEntries(Object.keys(p).map(k=>[k,tickets[i][k]]))))
    &&tickets.every(ticket=>ticket.jumpRole==='start'||!jump.drafts.some(d=>d.time===ticket.time)
     ||jump.drafts.some(d=>d.time===ticket.time&&d.producerStateRevision===ticket.producerStateRevision))
    &&jump.drafts.every(d=>!d.duelExit||d.duelExit.previousDeferred===first.initialDeferred),'jump-checkpoint-batch-points-invalid');
  }
  // All allocated archives remain in compact history after release; the backend
  // counter follows that history, independently of the currently restored queue.
  const prior=ledger.archives.slice(0,ledger.archives.indexOf(archives[0]));
  const highWater=prior.length?Math.max(...prior.map(slotNumber)):0;
  insist(archives.every((a,i)=>slotNumber(a)===highWater+i+1),'schedule-allocated-slot-order-unproven');
  for(let i=0;i<archives.length;i++){const a=archives[i],b=a.completeCertificate.scheduleBinding,t=b.ticket;
   const {ticket:ignored,...common}=b,{ticket:ignoredFirst,...firstCommon}=first;
   insist(same(common,firstCommon)&&t.sequence===i&&b.targetCount===first.targetCount&&b.chainRevision===first.chainRevision&&same(b.initialPlan,first.initialPlan)
    &&same(b.tailPlan,first.tailPlan)&&b.sourceStateRevision===first.sourceStateRevision&&b.queueRevision===first.queueRevision
    &&same(a.commitOrder,archives[0].commitOrder)&&(!i||(jump||same(t.fromPlan,tickets[i-1].nextPlan))&&t.previousRevision===hash(tickets[i-1])),'schedule-chain-link-unproven');
  }
  insist(hash(tickets)===first.chainRevision,'schedule-chain-revision-unproven');
 }
 for(const a of ledger.archives){for(const h of a.scheduleRetentionHistory??[]){
   insist(keys(h,['retention','restore']),'schedule-retention-history-invalid');
   const shadow={...ledger,archives:ledger.archives.map(x=>x===a?{...x,scheduleRetention:h.retention,scheduleRestore:h.restore,scheduleRetentionHistory:[]}:({...x,scheduleRetentionHistory:[]}))};
   validateScheduleChains(shadow);
  }
  const r=a.scheduleRetention;if(!r){insist(!a.scheduleRestore,'schedule-restore-without-retention');continue;
  }
  if(r.kind==='death-window-eviction'){validateWindowRetention(ledger,a,r);continue;}
  const by=ledger.archives.find(x=>x.archiveId===r.byArchiveId),b=by?.completeCertificate?.scheduleBinding;
  const validateRestore=proof=>{const source=ledger.records.find(x=>x.uid===proof?.sourceUid),prefix=ledger.records.find(x=>x.uid===proof?.prefixUid);
    insist(keys(proof,['version','kind','sourceUid','generationEventId','prefixUid','stateRevision'])&&proof.version===1&&proof.kind==='native-regenerate-replay-restore'
      &&source?.retirement?.kind==='native-regenerate-delete'&&source.retirement.generationEventId===proof.generationEventId&&source.retirement.prefixUid===proof.prefixUid&&prefix
      &&proof.stateRevision===a.stateRef.digest&&by?.retirement?.sourceUid===source.uid&&by.retirement.generationEventId===proof.generationEventId
      &&b.sourceProjection.检查点队列.value.some(q=>q?.存档楼层号===slotNumber(a)),'schedule-replay-restore-unproven');};
  if(a.scheduleRestore)validateRestore(a.scheduleRestore);

  const 序可证=Number.isSafeInteger(by?.createdAtSequence)&&Number.isSafeInteger(a.createdAtSequence);
  insist(keys(r,['version','kind','byArchiveId','batchId'])&&r.version===1&&r.kind===(b?.version===1?'three-slot-eviction':'checkpoint-queue-eviction')
   &&b&&b.batchId===r.batchId&&b.sourceProjection?.检查点队列?.present===true
   &&ledger.archives.indexOf(by)>ledger.archives.indexOf(a)
   &&retentionSlotShift(ledger,b).some(e=>e.key===a.stateRef.key&&e.byKey===by.stateRef.key)
   &&!ledger.records.some((e,i)=>e.kind==='return'&&e.targetArchiveId===a.archiveId&&!(序可证&&i>=a.createdAtSequence&&i<by.createdAtSequence)&&!(a.scheduleRestore&&i>ledger.records.findIndex(x=>x.uid===a.scheduleRestore.sourceUid))),'schedule-retention-unproven');
 }
 return true;
}
// Same newest-first queue/count/delete behavior as the existing checkpoint transaction.
// Only retained checkpoints keep full trees; transient targets use the same archive store.
export function stageScheduledQueue({state,slot,entries,replaceSameTime=false}) {
 const final=clone(state),pending=clone(slot),system=final.顶层.死亡回归系统;
 insist(pending&&typeof pending.快照==='object'&&Number.isSafeInteger(pending.计数)&&pending.计数>=0
  &&isCheckpointQueue(system.检查点队列),'schedule-queue-base-unproven');
 let queue=checkpointQueue(system.检查点队列);const targets=[],evicted=[];
 for(const entry of entries){const {sample,ticket}=entry;validateScheduleTicket(ticket);
  insist(sample.time===ticket.time&&hash(sample.state)===ticket.producerStateRevision,'schedule-queue-sample-mismatch');
  insist(Number.isSafeInteger(pending.计数+1),'schedule-slot-counter-exhausted');
  const number=++pending.计数,key='档'+number;
  insist(!Object.hasOwn(pending.快照,key),'schedule-slot-already-occupied');
  const archiveState=clone(sample.state);archiveState.顶层.死亡回归系统.随机排期=clone(ticket.nextPlan);
  pending.快照[key]=archiveState;
  const previousEvictionCount=evicted.length;
  queue=assignCheckpoint(queue,{检查点时间:sample.time,存档楼层号:number,剧情阶段标记:sample.state.顶层._派生?.剧情阶段||'',
    地点:sample.state.顶层.地点||'',场景摘要:entry.sceneSummary||'',备注:''},CHECKPOINT_CAPACITY,evicted,replaceSameTime);
  for(const {key:removed} of evicted.slice(previousEvictionCount))delete pending.快照[removed];
  targets.push({...entry,key,archiveState});
 }
 const tail=entries.at(-1)?.ticket;insist(tail,'scheduled-targets-empty');
 system.检查点队列=queue;system.最后写入检查点时间=tail.time;system.当前激活存档下标=0;system.随机排期=clone(tail.nextPlan);
 pending.随机排期={version:1,current:clone(tail.nextPlan),pending:null,duelDeferred:false};
 pending.死亡次数=Number(final.主角.死亡次数)||0;pending.连续死亡窗口截止时间=system.连续死亡窗口截止时间||null;pending.当前激活存档下标=0;
 const keys=Object.keys(pending.快照);insist(keys.length<=CHECKPOINT_CAPACITY&&same(keys.sort(),queue.filter(Boolean).map(q=>'档'+q.存档楼层号).sort()),'schedule-queue-retention-unproven');
 return {state:final,slot:pending,targets,evicted};
}

const projectionFields=['检查点队列','最后写入检查点时间','当前激活存档下标'];
export function sourceProjectionBefore(state) {
 const root=state.顶层.死亡回归系统;
 return Object.fromEntries(projectionFields.map(k=>[k,Object.hasOwn(root,k)?{present:true,value:clone(root[k])}:{present:false}]));
}
export function executionRevision(state) {
 const s=clone(state);delete s.顶层.死亡回归系统.随机排期;return hash(s);
}
export function verifyScheduleSourceProjection(state,b) {
 const s=clone(state),root=s.顶层.死亡回归系统;
 insist(keys(b.sourceProjection,projectionFields)&&hash(state)===b.sourceStateRevision
  &&same(root.随机排期,b.tailPlan)&&hash(root.检查点队列)===b.queueRevision,'schedule-source-final-unproven');
 for(const k of projectionFields){const p=b.sourceProjection[k];
  insist(keys(p,p?.present?['present','value']:['present'])&&typeof p.present==='boolean','schedule-source-prior-field-invalid');
  if(p.present)root[k]=clone(p.value);else delete root[k];
 }
 insist(executionRevision(s)===b.sourceExecutionRevision,'schedule-source-other-field-changed');return true;
}
export function makeBatchScheduleTransition({producerState,state,protocolReceipt,key,ticket}) {
 validateScheduleTicket(ticket);
 const original=clone(producerState),root=original.顶层.死亡回归系统;
 const priorSchedule=Object.hasOwn(root,'随机排期')?{present:true,value:clone(root.随机排期)}:{present:false};
 root.随机排期=clone(ticket.nextPlan);
 insist(same(original,state)&&hash(producerState)===ticket.producerStateRevision&&state.顶层.时间===ticket.time,'schedule-target-changed-other-fields');
 return {version:1,participant:'random-schedule-only-v1',archiveKey:key,requestId:protocolReceipt.requestId,
  source:clone(protocolReceipt.source),gameTime:state.顶层.时间,protocolRevision:hash(protocolReceipt),
  producerStateRevision:hash(producerState),finalStateRevision:hash(state),planRevision:hash(ticket.nextPlan),priorSchedule};
}
