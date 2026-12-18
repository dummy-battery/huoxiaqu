import {clone,canonical,digest,ledgerSourceVersion} from './ledger.mjs';
import {validateSourceCompletion} from './source-completion.mjs';
import {includesJumpCompletionFloor} from './return-visibility.mjs';

// Converts the one compact persistent DAG to the actual three-layer consumer wire shape.
export function projectProviderCertificate({ledger,live,request,leaseId,currentState,resolveArchive,filteredEvidence,mechanicalSources=new Set()}) {
  const requestByUid=new Map(request.map(r=>[r.uid,r]));
  const pending=ledger.pendingNarrative, inputUid=request.at(-1)?.isUser&&request.at(-1).uid===ledger.frontierUid?request.at(-1).uid:null;
  const sourceRecords=new Map(ledger.records.map(record=>[record.uid,record]));
  const oldWhole=a=>a.anchor.type==='whole-message'&&sourceRecords.get(a.anchor.messageUid)?.revision!==a.anchor.revision;
  const frontierFor=a=>a.anchor.type==='exact-snapshot'||oldWhole(a)?'anchor:'+a.archiveId:a.frontierUid;
  const archiveRecords=new Map();
  const archives=ledger.archives.filter(a=>!a.retirement).map(a=>{
    archiveRecords.set(a.archiveId,a);
    const base={archiveId:a.archiveId,stateRevision:a.stateRef.digest,committed:true,createdAfterId:a.createdAfterUid,frontierId:frontierFor(a)};
    if(oldWhole(a)){const v=ledgerSourceVersion(ledger,a.anchor.messageUid,a.anchor.revision);if(!v)throw Error('archive-native-version-missing');return {...base,anchor:{type:'exact-snapshot',anchorId:frontierFor(a),exact:true,committed:true,captureId:a.archiveId,ledgerRevision:ledger.revision,sourceMessageUid:v.uid,sourceRevision:v.revision,sourceSwipeId:v.swipeId,spanStartTime:a.gameTime,spanEndTime:a.gameTime,sourceSpan:'version-whole',snapshotMes:'【已提交历史版本状态锚点】\n'+canonical({archiveId:a.archiveId,gameTime:a.gameTime,location:a.location,stateRevision:a.stateRef.digest}),frontierBeforeId:v.parentUid,gameTime:a.gameTime,timelineId:a.timelineId,location:a.location}};}
    if(a.anchor.type==='whole-message')return {...base,anchor:{type:'whole-message',span:'whole',messageUid:a.anchor.messageUid,revision:a.anchor.revision,location:a.location}};
    const anchor=a.anchor,span=anchor.span;
    // The public span end is the certified effective end: a death-truncated source commits its own actualEndTime
    // in the private certificate while the anchor span keeps the requested end. Reuse the strict leaf, never rewrite it.
    const sourceVersion=ledgerSourceVersion(ledger,anchor.source.uid,anchor.source.revision);
    let publicSpanEnd=a.completeCertificate?.scheduleBinding?.jump?.endTime
      ??(a.completeCertificate?.jumpRestoreBinding?sourceVersion.gameTime:span.endTime);
    const completion=a.completeCertificate?.sourceCompletion;
    if(completion){validateSourceCompletion(a,sourceVersion);publicSpanEnd=completion.actualEndTime;}
    const snapshotMes='【已提交快照来源证书；完整恢复状态见末尾唯一锚点】\n'+canonical({archiveId:a.archiveId,gameTime:a.gameTime,location:a.location,stateRevision:a.stateRef.digest});
    const sourceSpan=includesJumpCompletionFloor(a,sourceRecords.get(anchor.source.uid))?'whole':'mixed';
    return {...base,anchor:{type:'exact-snapshot',anchorId:frontierFor(a),exact:true,committed:true,
      captureId:anchor.protocolReceipt.requestId,ledgerRevision:ledger.revision,
      sourceMessageUid:anchor.source.uid,sourceRevision:anchor.source.revision,sourceSwipeId:anchor.source.swipeId,
      spanStartTime:span.startTime,spanEndTime:publicSpanEnd,sourceSpan,snapshotMes,
      frontierBeforeId:span.beforeUid,gameTime:a.gameTime,timelineId:a.timelineId,location:a.location}};
  });
  const records=[], postSourceFrontiers=new Map();
  for(const r of ledger.records) {
    if(r.retirement)continue;
    if(r.kind==='return') {
      const a=ledger.archives.find(a=>a.archiveId===r.targetArchiveId);
      records.push({eventId:r.uid,revision:r.revision,swipeId:null,isUser:false,gameTime:r.gameTime,timelineId:r.timelineId,
        kind:'return',parentId:frontierFor(a),visibility:'request-only',committed:true,targetArchiveId:r.targetArchiveId,deathUid:r.deathUid,
        narrativeStatus:r.narrativeStatus,sceneMessageUid:r.sceneMessageUid});
      continue;
    }
    const pointArchives=archives.filter(a=>a.anchor.type==='exact-snapshot'&&a.anchor.sourceMessageUid===r.uid);
    let parentId=postSourceFrontiers.get(r.parentUid)??r.parentUid;
    function appendSnapshot(a) {
      // Capture sequence is the trusted append order. No global game-time ordering occurs.
      a.anchor.frontierBeforeId=parentId;
      records.push({anchorId:a.frontierId,revision:archiveRecords.get(a.archiveId).stateRef.digest,swipeId:null,isUser:false,
        gameTime:a.anchor.gameTime,timelineId:a.anchor.timelineId,kind:'checkpoint',parentId,visibility:'request-only',sourceMes:a.anchor.snapshotMes});
      parentId=a.frontierId;
    }
    for(const a of pointArchives)if(a.anchor.sourceSpan!=='whole')appendSnapshot(a);
    const m=live.get(r.uid),kind=r.kind==='input'&&r.uid!==inputUid?'ordinary':r.kind;
    const record={uid:r.uid,storyUid:r.storyUid??r.uid,revision:r.revision,swipeId:r.swipeId,isUser:r.isUser,gameTime:r.gameTime,timelineId:r.timelineId,kind,parentId,
      visibility:m?r.visibility:'ignored',hidden:m?.is_system===true,sourceMes:m?(requestByUid.get(r.uid)?.mes??''):''};
    if(!m&&kind!=='ordinary')throw Error('deleted-boundary-or-input');
    if(mechanicalSources.has(r.uid)){
      delete record.sourceMes;record.promptDisposition='mechanical-source';
    }else if(record.hidden&&['checkpoint','death'].includes(kind)) {
      record.sourceMes=kind==='death'?'【已确认死亡边界】':'【已确认存档边界】';
      record.restore={reason:'signed-boundary',revision:r.revision};
    }
    records.push(record);
    parentId=r.uid;
    for(const a of pointArchives)if(a.anchor.sourceSpan==='whole')appendSnapshot(a);
    if(parentId!==r.uid)postSourceFrontiers.set(r.uid,parentId);
  }
  let targetSnapshot=null;
  if(pending){const a=ledger.archives.find(a=>a.archiveId===pending.archiveId),event=ledger.records.find(r=>r.uid===pending.returnUid);
    resolveArchive(a); // Verify the original archive; never send its old tree as the restored state.
    const revision='sha256:'+digest(canonical(currentState));
    if(revision!==event.revision||revision!==ledger.currentState.stateRevision||currentState.顶层.时间!==a.gameTime
      ||currentState.顶层._派生?.时间线状态?.当前序号!==event.timelineId||ledger.currentState.gameTime!==a.gameTime)throw Error('pending-restored-state-unproven');
    const jump=a.completeCertificate?.scheduleBinding?.jump;
    const jumpStartTime=jump&&a.gameTime>jump.startTime&&!includesJumpCompletionFloor(a,sourceRecords.get(a.anchor.source?.uid))
      ?jump.startTime:null;
    targetSnapshot={archiveId:a.archiveId,complete:true,committed:true,stateRevision:revision,gameTime:a.gameTime,location:currentState.顶层.地点,timelineId:event.timelineId,
      ...(jumpStartTime?{jumpStartTime}:{}),
      originArchive:{archiveId:a.archiveId,stateRevision:a.stateRef.digest,gameTime:a.gameTime,timelineId:a.timelineId},
      restored:{returnEventId:event.uid,stateRevision:revision,gameTime:a.gameTime,timelineId:event.timelineId,batchId:event.restoreReceipt.batchId},state:clone(currentState)};}
  const versionSources=Object.values(ledger.nativeVersions??{}).map(v=>({...clone(v.record),position:records.findIndex(r=>r.uid===v.record.uid),nodeId:v.record.uid}));
  return {versionSources,schemaVersion:1,available:true,chatId:ledger.chatId,leaseId,ledgerRevision:ledger.revision,request:clone(request),records,archives,
    omittedSources:[...mechanicalSources,...(ledger.displaySources??[]).filter(r=>!r.retirement).map(r=>r.uid)],
    frontierUid:ledger.frontierUid,frontierId:postSourceFrontiers.get(ledger.frontierUid)??ledger.frontierUid,
    inputUid,targetSnapshot,narrativeTarget:pending?{archiveId:pending.archiveId,eventId:pending.returnUid}:null};
}
