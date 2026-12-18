import {clone,canonical,digest,validateScheduleTransitionMetadata} from './ledger.mjs';
import {validPlan} from '../sol-bugs/random-candidate/random-scheduler.mjs';
const hash=value=>'sha256:'+digest(canonical(value));
const exactPlan=plan=>validPlan(plan)&&plan.id.length<=256
  &&canonical(Object.keys(plan).sort())===canonical(['baseTime','delaySeconds','id','targetTime','version']);
function scheduleSlot(state) {
  const root=state?.顶层?.死亡回归系统;
  if(!root||typeof root!=='object')throw Error('snapshot-schedule-root-unproven');
  return root;
}
// Only this one leaf may differ from the producer's exact target tree.
export function makeScheduleTransition({producerState,state,protocolReceipt,key,liveState,slot}) {
  const original=clone(producerState),root=scheduleSlot(original),final=scheduleSlot(state),plan=final.随机排期;
  const priorSchedule=Object.hasOwn(root,'随机排期')?{present:true,value:clone(root.随机排期)}:{present:false};
  if(priorSchedule.present&&priorSchedule.value!==null&&!exactPlan(priorSchedule.value))throw Error('snapshot-prior-schedule-unproven');
  if(!exactPlan(plan)||plan.baseTime!==state.顶层.时间||producerState.顶层.时间!==state.顶层.时间
    ||canonical(plan)!==canonical(scheduleSlot(liveState).随机排期??null)
    ||canonical(slot?.随机排期)!==canonical({version:1,current:plan,pending:null,duelDeferred:false}))
    throw Error('snapshot-schedule-participant-unproven');
  root.随机排期=clone(plan);
  if(canonical(original)!==canonical(state))throw Error('snapshot-participant-changed-other-fields');
  return {version:1,participant:'random-schedule-only-v1',archiveKey:key,
    requestId:protocolReceipt.requestId,source:clone(protocolReceipt.source),gameTime:state.顶层.时间,
    protocolRevision:hash(protocolReceipt),producerStateRevision:hash(producerState),
    finalStateRevision:hash(state),planRevision:hash(plan),priorSchedule};
}
export function producerStateForArchive(archive,state) {
  validateScheduleTransitionMetadata(archive);
  const proof=archive.scheduleTransition;
  if(!proof)return state;
  const receipt=archive.anchor?.protocolReceipt,plan=scheduleSlot(state).随机排期;
  const inherited=archive.completeCertificate?.scheduleBinding?.jump;
  if(proof.version!==1||proof.participant!=='random-schedule-only-v1'||proof.archiveKey!==archive.stateRef.key
    ||proof.requestId!==receipt?.requestId||canonical(proof.source)!==canonical(archive.anchor.source)
    ||proof.protocolRevision!==hash(receipt)||proof.gameTime!==archive.gameTime
    ||proof.finalStateRevision!==archive.stateRef.digest||hash(state)!==proof.finalStateRevision
    ||!exactPlan(plan)||(inherited?plan.baseTime>archive.gameTime:plan.baseTime!==archive.gameTime)||hash(plan)!==proof.planRevision
    ||typeof proof.priorSchedule?.present!=='boolean'
    ||proof.priorSchedule.present&&proof.priorSchedule.value!==null&&!exactPlan(proof.priorSchedule.value))throw Error('snapshot-transition-certificate-invalid');
  const original=clone(state),root=scheduleSlot(original);
  if(proof.priorSchedule.present)root.随机排期=clone(proof.priorSchedule.value);else delete root.随机排期;
  if(hash(original)!==proof.producerStateRevision)throw Error('snapshot-producer-state-revision-mismatch');
  return original;
}
