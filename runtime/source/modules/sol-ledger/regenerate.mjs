import {CHECKPOINT_CAPACITY,isCheckpointQueue} from './checkpoint-queue.mjs';
import {createArchiveBeforeImage,restoreArchiveBeforeImage} from './archive-before-image.mjs';
import {verifyReplayStore,pruneReplay,restoreReplayArchive} from './replay.mjs';
import {clone,canonical,digest,completeAliveState,validId,validTime} from './ledger.mjs';
const insist=(v,e)=>{if(!v)throw Error(e);};
// Same wire contract as random-candidate/transaction-participant; no drawing or scheduling.
function planProof(p){
  insist(p?.version===1&&validId(p.id)&&validTime(p.baseTime)&&validTime(p.targetTime)
    &&Number.isSafeInteger(p.delaySeconds)&&p.delaySeconds>=72000&&p.delaySeconds<=86400
    &&Date.parse(p.targetTime)-Date.parse(p.baseTime)===p.delaySeconds*1000,'regenerate-prefix-schedule-unproven');
}
export function prepareRegenerateUndo({records,ctx,ledger,source,saveSchedulePrefix=false}){
  const prefix=ledger.records.find(r=>r.uid===source.parentUid);
  insist(prefix?.isUser||prefix?.kind==='return','regenerate-undo-prefix-unproven');
  const old=ctx.chatMetadata.deathReturnRegenerateUndo;
  if(old)insist(old.version===2&&old.replay&&!old.evicted,'regenerate-undo-version-unproven');
  const undo=old?clone(old):{version:2,sourceUid:source.uid,sourceRevision:source.revision,sourceSwipeId:source.swipeId,prefixUid:prefix.uid,replay:{}};
  insist(undo.sourceUid===source.uid&&undo.sourceRevision===source.revision&&undo.sourceSwipeId===source.swipeId&&undo.prefixUid===prefix.uid,'regenerate-undo-source-conflict');
  if(old)insist(ledger.regenerateUndoDigest==='sha256:'+digest(canonical(old)),'regenerate-undo-commit-unproven');
  const restore=prefix.kind==='return'?prefix:ledger.records.find(r=>r.uid===prefix.stateReturnUid);
  const m=ctx.chat.find(m=>m.extra?.deathReturnPrompt?.uid===(prefix.stateSourceUid??restore?.restoreSourceUid));
  const state=m?.variables?.[m.swipe_id??0]?.stat_data;
  insist(state&&'sha256:'+digest(canonical(state))===(prefix.stateRevision??prefix.revision),'regenerate-undo-prefix-state-changed');
  const queue=state.顶层.死亡回归系统?.检查点队列;
  insist(isCheckpointQueue(queue),'regenerate-undo-prefix-queue-unproven');
  for(const q of queue.filter(Boolean)){
    const key='档'+q.存档楼层号;
    if(records[0].chat_metadata.死亡回归存档.快照[key])continue;
    const a=ledger.archives.find(a=>!a.retirement&&a.stateRef.key===key),recipe=records[0].chat_metadata.deathReturnArchiveReplay?.entries[a?.archiveId];
    insist(a,'regenerate-replay-before-image-missing');
    const retained=undo.replay[key];
    if(retained){
      insist(retained.archiveId===a.archiveId&&retained.digest===a.stateRef.digest
        &&(retained.kind==='signed-page-before-image'||retained.replayRevision===a.replayRevision),'regenerate-replay-before-image-changed');
      continue;
    }
    if(recipe&&a.replayRevision==='sha256:'+digest(canonical(recipe)))undo.replay[key]={archiveId:a.archiveId,replayRevision:a.replayRevision,digest:a.stateRef.digest};
    else {
      insist(a.anchor.type==='whole-message'||a.anchor.scope==='pre-jump','regenerate-replay-before-image-missing');
      undo.replay[key]=createArchiveBeforeImage(ctx,ledger,a,ctx.chatMetadata.死亡回归存档.快照[key]);
    }
  }
  insist(Object.keys(undo.replay).length<=CHECKPOINT_CAPACITY,'regenerate-undo-capacity-exceeded');
  if(saveSchedulePrefix&&!undo.schedulePrefix){
    const journal=ctx.chatMetadata.死亡回归存档?.随机排期;
    insist(journal?.version===1&&journal.pending===null&&typeof journal.duelDeferred==='boolean','UNIMPLEMENTED:regenerate-schedule-authenticated-before-image-missing');
    planProof(journal.current);
    insist(canonical(journal.current)===canonical(state.顶层.死亡回归系统.随机排期),'regenerate-prefix-metadata-plan-conflict');
    if(ledger.scheduleJournalDigest)insist(ledger.scheduleJournalDigest==='sha256:'+digest(canonical(journal)),'regenerate-schedule-preimage-readback-unproven');
    undo.schedulePrefix=clone(journal);
  }
  records[0].chat_metadata.deathReturnRegenerateUndo=undo;
  ledger.regenerateUndoDigest='sha256:'+digest(canonical(undo));
  pruneReplay(records[0].chat_metadata,ledger,Object.values(undo.replay).map(x=>x.archiveId));
  return undo;
}
export async function captureRegenerate({ctx,ledger,source,prefix,archives,lodash,validateState}){
  const restore=prefix.kind==='return'?prefix:ledger.records.find(r=>r.uid===prefix.stateReturnUid);
  const m=ctx.chat.find(m=>m.extra?.deathReturnPrompt?.uid===(prefix.stateSourceUid??restore?.restoreSourceUid));
  const state=m?.variables?.[m.swipe_id??0]?.stat_data;
  completeAliveState(state,prefix.timelineId);
  insist('sha256:'+digest(canonical(state))===(prefix.stateRevision??prefix.revision),'regenerate-prefix-state-unproven');
  const slot=ctx.chatMetadata.死亡回归存档,system=state.顶层.死亡回归系统;
  insist(slot&&isCheckpointQueue(system?.检查点队列),'regenerate-prefix-queue-unproven');
  const removedKeys=archives.map(a=>a.stateRef.key);
  const undo=ctx.chatMetadata.deathReturnRegenerateUndo;
  if(undo)insist(undo.version===2&&undo.sourceUid===source.uid&&undo.sourceRevision===source.revision&&undo.sourceSwipeId===source.swipeId
    &&undo.prefixUid===prefix.uid&&ledger.regenerateUndoDigest==='sha256:'+digest(canonical(undo))&&Object.keys(undo.replay).length<=CHECKPOINT_CAPACITY,'regenerate-undo-certificate-changed');
  verifyReplayStore(ctx.chatMetadata,ledger,ctx);
  const evicted={};
  const queue=clone(system.检查点队列);
  for(const q of queue.filter(Boolean)){
    const key='档'+q.存档楼层号,a=ledger.archives.find(a=>!a.retirement&&!archives.includes(a)&&a.stateRef.key===key);
    const ref=undo?.replay?.[key];
    if(!slot.快照?.[key])insist(a&&ref?.archiveId===a.archiveId&&ref.digest===a.stateRef.digest
      &&(ref.kind==='signed-page-before-image'||ref.replayRevision===a.replayRevision),'regenerate-replay-reference-unproven');
    const tree=slot.快照?.[key]??(ref.kind==='signed-page-before-image'
      ?restoreArchiveBeforeImage(ctx,ledger,a,ref):await restoreReplayArchive({ctx,ledger,archive:a,lodash,validateState}));
    insist(a&&!removedKeys.includes(key)&&tree,'regenerate-prefix-archive-evicted');
    completeAliveState(tree,a.timelineId);
    insist('sha256:'+digest(canonical(tree))===a.stateRef.digest&&tree.顶层.时间===q.检查点时间,'regenerate-prefix-archive-changed');
    if(!slot.快照?.[key])evicted[key]=clone(tree);
  }
  const last=ctx.chat.at(-1).variables?.[ctx.chat.at(-1).swipe_id??0]?.stat_data?.顶层?.死亡回归系统;
  const affectedQueue=last?.检查点队列;
  if(archives.length)insist(Array.isArray(affectedQueue)&&affectedQueue.filter(Boolean).some(q=>removedKeys.includes('档'+q.存档楼层号)),'regenerate-source-queue-unproven');
  for(const a of archives){const tree=slot.快照?.[a.stateRef.key];
    if(tree)insist('sha256:'+digest(canonical(tree))===a.stateRef.digest,'regenerate-new-archive-changed');}
  let schedule=null;
  const duel=s=>s.顶层.童话事件?.阶段==='决战'||s.顶层.童话事件?.绝望童话事件?.阶段==='决战';
  if(slot.随机排期){
    planProof(system.随机排期);planProof(last.随机排期);
    const pending=slot.随机排期.pending;
    if(pending){
      insist([2,3].includes(pending.version)&&pending.kind==='owner-schedule-reservation'&&canonical(pending.source)===canonical({uid:source.uid,revision:source.revision,swipeId:source.swipeId})
        &&pending.endpointRevision===source.stateRevision&&source.uid===ledger.frontierUid&&ledger.scheduleJournalDigest==='sha256:'+digest(canonical(slot.随机排期)),'regenerate-pending-source-unproven');
      insist(undo?.schedulePrefix&&ledger.regenerateUndoDigest==='sha256:'+digest(canonical(undo)),'UNIMPLEMENTED:regenerate-schedule-authenticated-before-image-missing');
      insist(undo.schedulePrefix.version===1&&undo.schedulePrefix.pending===null&&typeof undo.schedulePrefix.duelDeferred==='boolean'
        &&canonical(undo.schedulePrefix.current)===canonical(system.随机排期)&&canonical(pending.initialPlan)===canonical(system.随机排期)
        &&pending.initialDeferred===undo.schedulePrefix.duelDeferred,'regenerate-pending-prefix-certificate-unproven');
      schedule=clone(undo.schedulePrefix);
    }else {

    insist(slot.随机排期.version===1&&canonical(slot.随机排期.current)===canonical(last.随机排期)
      &&slot.随机排期.pending===null&&typeof slot.随机排期.duelDeferred==='boolean'
      &&(!slot.随机排期.duelDeferred||duel(ctx.chat.at(-1).variables[ctx.chat.at(-1).swipe_id??0].stat_data)&&last.随机排期.targetTime<=ctx.chat.at(-1).variables[ctx.chat.at(-1).swipe_id??0].stat_data.顶层.时间),'regenerate-schedule-owned-slot-changed');
    schedule={version:1,current:clone(system.随机排期),pending:null,duelDeferred:duel(state)&&system.随机排期.targetTime<=state.顶层.时间};
    }
  }
  return {removedKeys,evicted,sourceUid:source.uid,prefixUid:prefix.uid,queue,schedule,activeIndex:system.当前激活存档下标??0,
    windowDeadline:system.连续死亡窗口截止时间??null,
    expectedSlot:canonical(slot),restoredArchiveIds:Object.keys(evicted).map(key=>ledger.archives.find(a=>a.stateRef.key===key&&!a.retirement).archiveId)};
}
export function applyRegenerate(records,rollback){
  const slot=records[0].chat_metadata.死亡回归存档;
  insist(canonical(slot)===rollback.expectedSlot,'regenerate-slot-changed');
  // Preserve counters, third-party keys, all unrelated metadata, and history certificates.
  for(const key of rollback.removedKeys)delete slot.快照[key];
  for(const [key,tree] of Object.entries(rollback.evicted))slot.快照[key]=clone(tree);
  slot.当前激活存档下标=rollback.activeIndex;
  slot.连续死亡窗口截止时间=rollback.windowDeadline;
  if(rollback.schedule)slot.随机排期=clone(rollback.schedule);
  delete records[0].chat_metadata.deathReturnRegenerateUndo;
}
