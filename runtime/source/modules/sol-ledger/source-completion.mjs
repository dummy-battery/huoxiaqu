import {verifyScheduleSourceProjection} from './schedule-batch.mjs';
import {clone,canonical,digest,validTime,validId} from './ledger.mjs';
const hash=v=>'sha256:'+digest(canonical(v));
const sha=v=>typeof v==='string'&&/^sha256:[a-f0-9]{64}$/.test(v);
// Only the existing random schedule leaf is excluded; all death state remains bound.
export function sourceExecutionStateRevision(state) {
 const copy=clone(state);
 if(!copy.顶层?.死亡回归系统)throw Error('source-execution-state-root-missing');
 delete copy.顶层.死亡回归系统.随机排期;
 return hash(copy);
}
export function validateSourceCompletion(archive,source) {
 const c=archive.completeCertificate,b=c?.sourceCompletion,p=archive.anchor?.protocolReceipt,s=archive.anchor?.span;
 const fields=['version','kind','requestId','source','span','requestedEndTime','actualEndTime','timelineId','stateRevision','sourceStateRevision','recordRevision','executionLogRevision','deathGateRevision','eventCursor','candidateSourceId'];
 if(!b||canonical(Object.keys(b).sort())!==canonical(fields.sort())||b.version!==1||b.kind!=='cold-death-truncation-source'
  ||b.requestId!==p?.requestId||!validId(b.requestId)||canonical(b.source)!==canonical(archive.anchor.source)
  ||canonical(b.span)!==canonical(s)||b.requestedEndTime!==s.endTime||!validTime(b.actualEndTime)
  ||!(s.startTime<=archive.gameTime&&archive.gameTime<b.actualEndTime&&b.actualEndTime<=b.requestedEndTime)
  ||b.timelineId!==archive.timelineId||source.timelineId!==b.timelineId||source.gameTime!==b.actualEndTime
  ||b.source.uid!==source.uid||b.source.revision!==source.revision||b.source.swipeId!==source.swipeId
  ||source.stateRevision!==b.sourceStateRevision||(s.beforeRevision?source.nativeContinuation?.previousRevision!==s.beforeRevision:source.parentUid!==s.beforeUid)||b.candidateSourceId!==c.sourceVersions.coldSourceId
  ||!['stateRevision','sourceStateRevision','recordRevision','executionLogRevision','deathGateRevision','candidateSourceId'].every(k=>sha(b[k]))
  ||!Array.isArray(b.eventCursor)||!b.eventCursor.every(validId))throw Error('death-source-completion-unproven');
 return true;
}
export function verifySourceCompletionState(archive,source,state,returned=null) {
 validateSourceCompletion(archive,source);
 const b=archive.completeCertificate.sourceCompletion;
 if(returned){
  if(source.kind!=='death'||source.deathTransition?.priorStateRevision!==b.sourceStateRevision
    ||returned.kind!=='return'||returned.deathUid!==source.uid||returned.restoreReceipt?.confirmed!==true
    ||returned.restoreReceipt.layer!=='server-readback'||returned.restoreReceipt.restoredRevision!==returned.revision
    ||hash(state)!==returned.revision||state.顶层.时间!==returned.gameTime
    ||state.顶层._派生.时间线状态.当前序号!==returned.timelineId||state.主角.生命状态!=='存活')
    throw Error('death-source-return-projection-unproven');
  return true;
 }
 if(hash(state)!==b.sourceStateRevision||!['死亡','感染转化'].includes(state?.主角?.生命状态)||state.顶层.时间!==b.actualEndTime
  ||state.顶层?._派生?.时间线状态?.当前序号!==b.timelineId||(!archive.completeCertificate.scheduleBinding&&sourceExecutionStateRevision(state)!==b.stateRevision))
  throw Error('death-source-actual-state-mismatch');
 if(archive.completeCertificate.scheduleBinding)verifyScheduleSourceProjection(state,archive.completeCertificate.scheduleBinding);
 return true;
}
