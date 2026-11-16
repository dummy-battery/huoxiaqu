import {copy,validPlan,SCHEDULE_KEY} from './random-scheduler.mjs';
// Operates only on the batch already prepared by the existing three-slot save transaction.
// Does not allocate archive ids, clone a second full-state warehouse, save or notify.
export function attachScheduleToPreparedBatch({records,archiveKey,liveState,reservation}) {
  const slot=records?.[0]?.chat_metadata?.死亡回归存档;
  const snapshot=slot?.快照?.[archiveKey],plan=reservation?.nextPlan;
  if(!slot||!snapshot||!liveState||!validPlan(plan)||snapshot.顶层?.时间!==reservation.archiveTime
    ||plan.baseTime!==reservation.archiveTime)throw Error('prepared-archive-schedule-unproven');
  const head=liveState.顶层?.死亡回归系统?.检查点队列?.[0];
  if('档'+head?.存档楼层号!==archiveKey||head?.检查点时间!==reservation.archiveTime)throw Error('prepared-three-slot-head-unproven');
  snapshot.顶层.死亡回归系统[SCHEDULE_KEY]=copy(plan);
  liveState.顶层.死亡回归系统[SCHEDULE_KEY]=copy(plan);
  slot[SCHEDULE_KEY]={version:1,current:copy(plan),pending:null,duelDeferred:false};
  return {scheduleId:plan.id,archiveKey};
}
// Called inside the existing death restore projection/transaction, before ledger hashes it.
export function restoreScheduleFromArchive({snapshot,restoredState,pendingSlot}) {
  const plan=snapshot?.顶层?.死亡回归系统?.[SCHEDULE_KEY];
  if(!validPlan(plan)||plan.baseTime!==snapshot.顶层.时间)throw Error('archive-schedule-unproven');
  if(!pendingSlot||!restoredState?.顶层?.死亡回归系统)throw Error('restore-projection-unproven');
  restoredState.顶层.死亡回归系统[SCHEDULE_KEY]=copy(plan);
  pendingSlot[SCHEDULE_KEY]={version:1,current:copy(plan),pending:null,duelDeferred:false};
  return copy(plan);
}
