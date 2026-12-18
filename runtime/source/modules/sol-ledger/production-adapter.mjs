import {verifyHistoricalRestoreRecords} from './historical-branch.mjs';
import {attachBranchBase} from './historical-branch.mjs';
import {deriveModuleContacts} from './module-derived-contacts.mjs';
import {readModuleSourceInput} from './module-input-receipts.mjs';
import {createOpeningMessageLifecycle} from './opening-message-lifecycle.mjs';
import {pruneReplay} from './replay.mjs';
import {makeBatchScheduleTransition,retireCheckpointArchive,verifyScheduleSourceProjection} from './schedule-batch.mjs';
import {encodeNativeRecords,canonicalNativeRecords,canonicalNativeOwnerReadbackRecords,canonicalHostSnapshot,syncNativeHost} from '../sol-save/cold-candidate/native-chat-codec.mjs';
import {randomSecond,gameTime,seconds} from '../sol-bugs/random-candidate/random-scheduler.mjs';
import {bindProductionNotificationOwnerFacade,createLedgerOwner} from '../../../../joint/owner.mjs';
import {captureRegenerate,applyRegenerate,prepareRegenerateUndo} from './regenerate.mjs';
import {clone,canonical,digest,messageProof,completeAliveState,LEDGER_KEY,ID_KEY,appendMessage,appendArchive,ledgerDigest,validateLedger,validTime} from './ledger.mjs';
import {slowDeathAwaitingNarrative,completeOrdinaryState} from './ledger.mjs';
import {validPlan} from '../sol-bugs/random-candidate/random-scheduler.mjs';
import {makeScheduleTransition} from './snapshot-transition.mjs';
import {createCompleteSnapshotVerifier} from './complete-snapshot.mjs';
import {verifyJumpRestoreProjection} from './jump-binding.mjs';
import {CHECKPOINT_CAPACITY,checkpointQueue,isCheckpointQueue} from './checkpoint-queue.mjs';

function expandOpeningCheckpointSlots(state) {
  const system=state?.顶层?.死亡回归系统;
  const queue=system?.检查点队列;
  if(isCheckpointQueue(queue)&&queue.length<CHECKPOINT_CAPACITY)system.检查点队列=checkpointQueue(queue);
}

export function verifyReturnContinueReadback(records, contract) {
  try {
    if (contract?.kind !== 'return-continue-commit' || !Array.isArray(records) || !records[0]?.chat_metadata)
      return {ok:false,reason:'return-continue-readback-contract-unproven'};
    const ledger=records[0].chat_metadata[LEDGER_KEY];
    validateLedger(ledger);
    const outputs=records.slice(1).filter(m=>m.extra?.[ID_KEY]?.uid===contract.outputUid);
    const events=ledger.records.filter(r=>r.uid===contract.narrativeUid);
    if(outputs.length!==1||events.length!==1)return {ok:false,reason:'return-continue-readback-identity-unproven'};
    const output=outputs[0], event=events[0], state=output.variables?.[output.swipe_id??0]?.stat_data;
    const actual={confirmed:true,outputUid:output.extra[ID_KEY].uid,outputBody:output.mes,
      outputProof:messageProof(output).revision,stateDigest:canonical(state),
      ledgerBatchId:ledger.receipt?.batchId,ledgerRevision:ledger.revision,ledgerDigest:ledgerDigest(ledger),
      narrativeUid:event.uid,narrativeStatus:event.narrativeStatus,sceneMessageUid:event.sceneMessageUid};
    if(output.is_user||output.is_system||ledger.pendingNarrative||ledger.receipt?.confirmed!==true
      ||ledger.receipt.layer!=='server-readback'||ledger.receipt.digest!==actual.ledgerDigest
      ||actual.narrativeStatus!=='generated'||actual.sceneMessageUid!==actual.outputUid
      ||['outputUid','outputBody','outputProof','stateDigest','narrativeUid','sceneMessageUid'].some(k=>actual[k]!==contract[k])
      ||['ledgerBatchId','ledgerRevision','ledgerDigest'].some(k=>Object.hasOwn(contract,k)&&actual[k]!==contract[k]))
      return {ok:false,reason:'return-continue-durable-readback-mismatch'};
    return {ok:true,returnContinue:actual};
  } catch { return {ok:false,reason:'return-continue-readback-records-invalid'}; }
}

const sync=syncNativeHost;
function verifyNewOpeningSource(g,ctx) {
  const current=ctx.chatMetadata?.[LEDGER_KEY];
  return g?.kind==='new-opening-confirmation'&&g.priorStarted===false&&g.chat===ctx.chat
    &&g.variable===ctx.chat[g.index]?.variables?.[ctx.chat[g.index]?.swipe_id??0]
    &&ctx.chat.length>0&&!ctx.chat.some(m=>m.is_user)
    &&ctx.chat.slice(1).every(m=>m.is_system&&m.extra?.回归存档点===true)
    &&(!current||g.replacesLedger===current&&current.genesis?.kind==='new-opening-confirmation'
      &&!current.pendingNarrative&&Array.isArray(current.records)
      &&current.records.every(r=>!r.isUser&&['checkpoint','ordinary'].includes(r.kind)));
}

export function createProductionLedger({host,element,getContext,isAlive,confirm,on,onFirst,pagehide,projectRestore,projectOpening,render,replayDependencies:initialReplayDependencies=null}) {
  let projection=null,external=null,owner,replayDependencies=initialReplayDependencies;
  const openingTickets=new WeakMap();
  const snapshots=createCompleteSnapshotVerifier({getOwner:()=>owner,getContext,host,persistScheduleJournal});
  const verifySnapshotProof=snapshots.verify;
  const uuid=prefix=>prefix+':'+host.crypto.randomUUID();
  function retireWindowCheckpoints({ledger,source,beforeRecord,cutoff,dropped,slot,priorSlot=slot}) {
    const retired=dropped.filter(Boolean).map(q=>{
      const key='档'+q.存档楼层号,tree=priorSlot.快照[key];
      const archive=ledger.archives.find(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.stateRef.key===key);
      if(!archive||!tree||archive.stateRef.digest!=='sha256:'+digest(canonical(tree)))throw Error('checkpoint-window-archive-source-unproven');
      return archive;
    });
    source.checkpointWindowClosure={version:1,baseline:{uid:beforeRecord.uid,revision:beforeRecord.revision},
      cutoff,archives:retired.map(a=>a.archiveId)};
    for(const archive of retired){
      delete slot.快照[archive.stateRef.key];
      retireCheckpointArchive(archive,{version:1,kind:'death-window-eviction',sourceUid:source.uid,sourceRevision:source.revision});
    }
    return true;
  }
  function closeCheckpointWindow({records,ctx,ledger,source,state,previousVersion=null}) {
    const after=state.顶层.死亡回归系统;
    if(after?.连续死亡窗口截止时间!==null||after.当前激活存档下标!==0||source.checkpointWindowClosure)return false;
    const beforeRecord=previousVersion?.record??ledger.records.find(r=>r.uid===source.parentUid);
    const returnEvent=ledger.records.find(r=>r.uid===beforeRecord?.stateReturnUid);
    const priorMessage=ctx.chat.find(m=>m.extra?.[ID_KEY]?.uid===(beforeRecord?.stateSourceUid??beforeRecord?.restoreSourceUid??returnEvent?.restoreSourceUid));
    const before=previousVersion?.state??priorMessage?.variables?.[priorMessage.swipe_id??0]?.stat_data;
    const system=before?.顶层?.死亡回归系统, cutoff=system?.连续死亡窗口截止时间, active=system?.当前激活存档下标;
    if(!Number.isSafeInteger(active)||active<0||!validTime(cutoff)||source.gameTime<cutoff)return false;
    const queue=system.检查点队列;
    if(!isCheckpointQueue(queue)||active>=queue.length||active>0&&!queue[active]
      ||'sha256:'+digest(canonical(before))!==(beforeRecord.stateRevision??beforeRecord.revision)
      ||canonical(after.检查点队列)!==canonical(checkpointQueue(queue.slice(active))))
      throw Error('checkpoint-window-closure-projection-unproven');
    const slot=records[0].chat_metadata.死亡回归存档;
    if(!retireWindowCheckpoints({ledger,source,beforeRecord,cutoff,dropped:queue.slice(0,active),slot}))return false;
    slot.连续死亡窗口截止时间=null;
    slot.当前激活存档下标=0;
    return true;
  }
  async function persistScheduleJournal({session,endpoint,value}) {
    if(!session.current()||!owner.alive())return {ok:false,reason:'schedule-journal-owner-expired'};
    const ctx=getContext(),index=ctx.chat.length-1,lease=owner.acquireSourceLease(index),birth=owner.birth(index);
    if(canonical(endpoint.plan.source)!==canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId}))return {ok:false,reason:'schedule-journal-source-changed'};
    return await owner.transaction(api=>{
      if(!session.current()||!owner.checkSourceLease(lease))throw Error('schedule-journal-owner-expired');
      const row=api.records[index+1];row.variables[lease.swipeId??0].stat_data=clone(endpoint.state);
      const existing=api.ledger.records.find(r=>r.uid===lease.uid);
      if(!existing)api.sign(index,endpoint.state,endpoint.state.顶层._派生.时间线状态.当前序号,'ordinary',birth.eventId);
      else if(existing.stateRevision!=='sha256:'+digest(canonical(endpoint.state)))throw Error('schedule-journal-endpoint-changed');
      const source=api.ledger.records.find(r=>r.uid===lease.uid);
      closeCheckpointWindow({records:api.records,ctx,ledger:api.ledger,source,state:endpoint.state});
      prepareRegenerateUndo({records:api.records,ctx,ledger:api.ledger,source,saveSchedulePrefix:true});
      api.records[0].chat_metadata.死亡回归存档.随机排期=clone(value);
      api.ledger.scheduleJournalDigest='sha256:'+digest(canonical(value));
      return {kind:'native-schedule-journal',sourceUid:lease.uid};
    });
  }
  function withProjection(ctx,fn) {
    if(projection)throw Error('nested-projection');projection=ctx;
    try{return fn();}finally{projection=null;}
  }
  function archiveRestoreJournal(archive,snapshot) {
    const plan=snapshot?.顶层?.死亡回归系统?.随机排期;
    const binding=archive.completeCertificate?.scheduleBinding;
    const inherited=binding?.jump&&canonical(plan)===canonical(binding.ticket.nextPlan);
    if(!validPlan(plan)||(inherited?plan.baseTime>archive.gameTime:plan.baseTime!==archive.gameTime))
      throw Error('archive-schedule-unproven');
    const tale=snapshot.顶层.童话事件;
    const duelDeferred=!!inherited&&plan.targetTime<=archive.gameTime&&(tale?.阶段==='决战'||tale?.绝望童话事件?.阶段==='决战');
    return {version:1,current:clone(plan),pending:null,duelDeferred};
  }
  function readRestoreSchedule(snapshot) {
    try {
      if(!projection)return null;
      const stateRevision='sha256:'+digest(canonical(snapshot));
      const ctx=getContext(),matches=ctx.chatMetadata[LEDGER_KEY].archives.filter(a=>!a.retirement&&(!a.scheduleRetention
        ||a.scheduleRestore)
        &&a.stateRef.digest===stateRevision&&a.gameTime===snapshot.顶层.时间);
      if(matches.length!==1)return null;
      const {archive,state}=owner.readCommittedArchive(matches[0].stateRef.key);
      return archiveRestoreJournal(archive,state);
    }catch{return null;}
  }
  // Called by the copied random restore source. Shape validity alone is insufficient.
  function verifyRestoreSchedule(plan,snapshot) {
    const journal=readRestoreSchedule(snapshot);
    return !!journal&&canonical(journal.current)===canonical(plan);
  }
  const adapter={prepareNativeContinueState({records,index,state}) {
    const sourceLease=owner.acquireSourceLease(index);
    return deriveSceneCards(records,index,state,sourceLease,sourceLease.chatId);
  },finishNativeContinueState({records,ledger,source,state,previousVersion}) {
    closeCheckpointWindow({records,ctx:getContext(),ledger,source,state,previousVersion});
  },host,element,getContext,isAlive,mint:uuid,on,onFirst,pagehide,withNativeSaveWindow:(owner,operation,still)=>{const window=element[Symbol.for('death-return-native-chat-save-window.v1')];if(typeof window!=='function')throw Error('native-save-window-provider-required');return window(owner,operation,still);},verifySnapshotProof,captureRegenerate:args=>captureRegenerate({...args,...replayDependencies}),applyRegenerate,onDispose:snapshots.dispose,
    sourceForSigning:(message,index,genesis)=>index===0&&genesis&&Array.isArray(message.swipes)&&Number.isSafeInteger(message.swipe_id)
      ?{...message,mes:message.swipes[message.swipe_id]}:message,
    verifyGenesis:verifyNewOpeningSource,
    async persist({records,still,openingReselect=false,historicalBranch=false}) {
      return await confirm({取上下文:getContext,仍有效:still,根窗口:host,
        允许追加楼层:records.slice(getContext().chat.length+1).map(m=>m.extra?.[ID_KEY]?.uid),
        验证历史恢复:historicalBranch?rows=>still()&&canonicalNativeRecords(rows)===canonicalNativeRecords(records)&&verifyHistoricalRestoreRecords(rows):undefined,
        允许移除楼层:openingReselect||historicalBranch?getContext().chat.slice(records.length-1).map(m=>m.extra?.[ID_KEY]?.uid):undefined,
        准备:batch=>{batch.splice(0,batch.length,...clone(records));}});
    },
    publishHistoricalBranch(ctx,records) {
      sync(ctx.chatMetadata,records[0].chat_metadata);
      ctx.chat.splice(0,ctx.chat.length,...clone(records.slice(1)));
    },
    prepareOpeningReselect(ctx) {
      const l=ctx.chatMetadata[LEDGER_KEY],front=ctx.chat[0],body=String(front?.mes??'');
      if(l?.genesis?.kind!=='new-opening-confirmation'||l.pendingNarrative||ctx.chat.some(m=>m.is_user)
        ||l.records.some(r=>!['checkpoint','ordinary'].includes(r.kind)||r.retirement)
        ||l.records.length!==ctx.chat.length||l.records.filter(r=>r.kind==='ordinary').length>1
        ||ctx.chatMetadata.死亡回归存档?.随机排期?.pending
        ||!front||front.is_user||!(body.includes('<!--开局前端-->')||body.includes('id="开局前端"')))
        throw Error('opening-reselect-window-closed');
      let end=1;
      while(end<ctx.chat.length&&ctx.chat[end].is_system&&ctx.chat[end].extra?.回归存档点===true)end++;
      if(end>2||ctx.chat.length>end+1||ctx.chat.slice(end).some(m=>m.is_system||m.extra?.开局开场白!==true)
        ||l.records.slice(0,end).some(r=>r.kind!=='checkpoint')||l.records.slice(end).some(r=>r.kind!=='ordinary'))
        throw Error('opening-reselect-window-closed');
      const baseline=ctx.chatMetadata.开局基线,main=baseline?.主角;
      if(!main||main.能量===undefined||main.水分===undefined||baseline.顶层?.开局配置?.是否已开始===true)
        throw Error('opening-reselect-baseline-unproven');
      const records=encodeNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat.slice(0,end)]);
      const md=records[0].chat_metadata;
      expandOpeningCheckpointSlots(md.开局基线);
      for(const key of [LEDGER_KEY,'死亡回归存档','deathReturnArchiveReplay','deathReturnRegenerateUndo','成就状态','小手机_死亡弹窗','小手机_回归锚点','小手机_更新','小手机_已弹窗','小手机_存档弹窗','小手机_羁绊基线','小手机_内容编辑失败','世界书开关状态'])delete md[key];
      for(const m of records.slice(1)) {
        delete m.extra?.[ID_KEY];
        for(const page of m.swipe_info??[])delete page.extra?.[ID_KEY];
        const variables=m.variables,selected=m.swipe_id??0;
        if(!variables||typeof variables!=='object'||!Number.isSafeInteger(selected)||selected<0)
          throw Error('opening-reselect-variable-pages-unproven');
        for(const key of Object.keys(variables))if(/^\d+$/.test(key))variables[key]={...variables[key],stat_data:clone(md.开局基线)};
        variables[selected]={...variables[selected],stat_data:clone(md.开局基线)};
      }
      return records;
    },
    publishOpeningReselect(ctx,records) {
      const count=records.length-1,old=ctx.chat.length;
      sync(ctx.chatMetadata,records[0].chat_metadata);
      for(let i=0;i<count;i++)sync(ctx.chat[i],records[i+1]);
      ctx.chat.splice(count);
      openingMessage.reset();
      // Only remove the old, durably discarded opening tail from native display.
      for(let i=count;i<old;i++)host.document.querySelector?.('#chat > .mes[mesid="'+i+'"]')?.remove();
    },
    async readback({records,still,contract=null,nativeTimedEffectsReadback=false}) {
      const ctx=getContext(),chatId=ctx.getCurrentChatId(),file=ctx.chatId,group=ctx.groupId!=null&&String(ctx.groupId)!=='';
      const avatar=ctx.characters?.[ctx.characterId]?.avatar;
      if(!still()||!file||(!group&&!avatar)||typeof ctx.getRequestHeaders!=='function')return {confirmed:false,reason:'reload-target-unproven'};
      const target=canonical({file,chatId,groupId:ctx.groupId??null,characterId:ctx.characterId??null,avatar:avatar??null});
      const check=()=>{const c=getContext();return still()&&canonical({file:c.chatId,chatId:c.getCurrentChatId(),groupId:c.groupId??null,characterId:c.characterId??null,avatar:c.characters?.[c.characterId]?.avatar??null})===target;};
      const response=await host.fetch(group?'/api/chats/group/get':'/api/chats/get',{method:'POST',cache:'no-store',headers:ctx.getRequestHeaders(),body:JSON.stringify(group?{id:file}:{avatar_url:avatar,file_name:file})});
      if(!check()||!response?.ok)return {confirmed:false,reason:'reload-readback-owner-or-http-failed'};
      const actual=await response.json();
      if(!check())return {confirmed:false,reason:'reload-readback-owner-failed'};
      const compare=nativeTimedEffectsReadback&&!contract?canonicalNativeOwnerReadbackRecords:canonicalNativeRecords;
      if(records.length&&compare(actual)!==compare(records))return {confirmed:false,reason:'reload-readback-mismatch',targetConfirmed:true,records:actual};
      if(contract){
        const proof=verifyReturnContinueReadback(actual,contract);
        if(!proof.ok)return {confirmed:false,reason:proof.reason,targetConfirmed:true,records:actual};
        return {confirmed:true,status:'confirmed',layer:'server-readback',records:actual,returnContinue:proof.returnContinue};
      }
      if(!records.length)return {confirmed:false,reason:'reload-readback-empty-expectation',targetConfirmed:true,records:actual};
      return {confirmed:true,status:'confirmed',layer:'server-readback',records:actual};
    },
    publish(ctx,records) {
      const oldLength=ctx.chat.length,oldHidden=ctx.chat.map(m=>m.is_system===true);
      sync(ctx.chatMetadata,records[0].chat_metadata);
      for(let i=0;i<oldLength;i++)sync(ctx.chat[i],records[i+1]);
      for(let i=oldLength;i<records.length-1;i++)ctx.chat.push(clone(records[i+1]));
      let visibilityChanged=false;
      for(let i=0;i<oldLength;i++)if(oldHidden[i]!==Boolean(ctx.chat[i].is_system)){
        const row=ctx.chat[i],expected=records[i+1];
        if(row.extra?.[ID_KEY]?.uid!==expected.extra?.[ID_KEY]?.uid)throw Error('visibility-publication-source-changed');
        for(const node of host.document.querySelectorAll?.('#chat > .mes[mesid="'+i+'"]')??[])node.setAttribute('is_system',String(row.is_system===true));
        visibilityChanged=true;
      }
      if(visibilityChanged)try{ctx.swipe?.refresh?.();}catch{console.warn('[死亡回归] 可见楼层按钮刷新失败');}
      for(let i=oldLength;i<ctx.chat.length;i++) {try{render(ctx.chat[i]);}catch(e){console.warn('[死亡回归] 已提交标记楼渲染失败');}}
    },
    readStateAtSend(ctx) {
      const c=ctx.chatMetadata[LEDGER_KEY]?.currentState;
      const m=ctx.chat.find(m=>m.extra?.[ID_KEY]?.uid===c?.sourceUid),state=m?.variables?.[m.swipe_id??0]?.stat_data;
      if(c.sourceUid===null){const r=ctx.chatMetadata[LEDGER_KEY].records.find(r=>r.uid===c.returnUid);const m=ctx.chat.find(m=>m.extra?.[ID_KEY]?.uid===r?.restoreSourceUid);const restored=m?.variables?.[m.swipe_id??0]?.stat_data;
        if(!restored||'sha256:'+digest(canonical(restored))!==c.stateRevision)throw Error('mechanical-current-state-source-unproven');return {state:restored,timelineId:c.timelineId};}
      if(!state||'sha256:'+digest(canonical(state))!==c.stateRevision)throw Error('user-send-state-source-unproven');
      return {state,timelineId:c.timelineId};
    },
    stageDeathEntry(owner,{index,birth,settlement}) {
      return owner.transaction(api=>{
        const row=api.records[index+1],page=row.swipe_id??0;
        row.variables[page]={...row.variables[page],stat_data:clone(settlement.state)};
        const ctx=getContext(),source=api.completeSource(index,settlement.state,settlement.clock.timelineId,'death',birth.eventId);
        closeCheckpointWindow({records:api.records,ctx,ledger:api.ledger,source,state:settlement.state});
        return source;
      });
    },
    async restoreEntry(owner,{index,settlement,deathUid,still,roundDeathCount}) {
      const ctx=getContext(),pendingCtx={...ctx,chat:encodeNativeRecords([{chat_metadata:ctx.chatMetadata},...ctx.chat]).slice(1),chatMetadata:clone(ctx.chatMetadata)};
      const pending=pendingCtx.chat[index].variables[pendingCtx.chat[index].swipe_id??0];
      const before=canonicalHostSnapshot(ctx.chatMetadata,ctx.chat);
      pending.stat_data=clone(settlement.state);
      withProjection(pendingCtx,()=>projectRestore(pending,pending.stat_data,false,roundDeathCount));
      if(canonicalHostSnapshot(ctx.chatMetadata,ctx.chat)!==before)throw Error('projection-touched-live-state');
      if(pendingCtx.chat.length!==ctx.chat.length+1)throw Error('restore-projection-marker-unproven');
      const marker=pendingCtx.chat.at(-1), restored=marker.variables?.[marker.swipe_id??0]?.stat_data;
      const timelineId=restored?.顶层?._派生?.时间线状态?.当前序号;
      completeAliveState(restored,timelineId);
      const slot=pendingCtx.__ledgerRestoreSlot;
      const archive=ctx.chatMetadata[LEDGER_KEY]?.archives.find(a=>a.stateRef.key==='档'+slot);
      if(!archive)throw Error('restore-target-ledger-certificate-missing');
      const target=owner.readCommittedArchive(archive.stateRef.key),archived=target.state;
      if(canonical(target.archive)!==canonical(archive))throw Error('restore-target-certificate-changed');
      const jumpRestore=verifyJumpRestoreProjection({archive,archived,restored});
      if(ctx.chatMetadata.死亡回归存档?.随机排期){
        const journal=archiveRestoreJournal(archive,archived);
        if(canonical(restored.顶层.死亡回归系统?.随机排期??null)!==canonical(journal.current)
          ||canonical(pendingCtx.chatMetadata.死亡回归存档.随机排期)!==canonical(journal))
          throw Error('restore-target-readback-schedule-mismatch');
      }
      const returnUid=uuid('return');
      return await owner.transaction(api=>{
        const death=api.ledger.records.find(r=>r.uid===deathUid);
        if(death?.kind!=='death'||api.ledger.frontierUid!==deathUid||death.stateRevision!=='sha256:'+digest(canonical(settlement.state)))
          throw Error('return-send-death-frontier-changed');
        const event=api.restore({uid:returnUid,deathUid:death.uid,targetArchiveId:archive.archiveId,restoredState:restored,timelineId,
          restoreReceipt:{confirmed:true,layer:'server-readback',batchId:api.batchId,archiveId:archive.archiveId,deathUid:death.uid,
            restoredRevision:'sha256:'+digest(canonical(restored)),targetCommit:clone(target.snapshotSaveReceipt),
            ...(jumpRestore.required?{jumpRestoreBindingRevision:'sha256:'+digest(canonical(archive.completeCertificate.jumpRestoreBinding)),jumpRestorePolicy:jumpRestore.restorePolicy}:{})}});
        const priorSystem=settlement.state.顶层.死亡回归系统,cutoff=priorSystem?.连续死亡窗口截止时间,active=priorSystem?.当前激活存档下标;
        const deathTime=restored.顶层.死亡回归系统?.本次死亡记录?.死亡时间;
        if(Number.isSafeInteger(active)&&active>0&&validTime(cutoff)&&(validTime(deathTime)?deathTime:death.gameTime)>cutoff) {
          const queue=priorSystem.检查点队列,actual=restored.顶层.死亡回归系统?.检查点队列;
          if(!isCheckpointQueue(queue)||active>=queue.length||!queue[active]||!Array.isArray(actual)
            ||actual.some(q=>q&&!queue.slice(active).some(before=>before?.存档楼层号===q.存档楼层号)))
            throw Error('return-window-closure-projection-unproven');
          retireWindowCheckpoints({ledger:api.ledger,source:event,beforeRecord:death,cutoff,dropped:queue.slice(0,active),
            slot:api.records[0].chat_metadata.死亡回归存档,priorSlot:ctx.chatMetadata.死亡回归存档});
        }
        api.records.at(-1).extra.huoxiaquReturnContext=clone(event.restoreReceipt.visibilityRestore);
        api.signDisplay(api.records.length-2,returnUid);
        return {returnUid,deathUid:death.uid,targetArchiveId:archive.archiveId,jumpRestore};
      },{operationStill:still,prepareBatch:batch=>{
        batch[0].chat_metadata=clone(pendingCtx.chatMetadata);
        batch.push(clone(marker));
      }});
    }};
  owner=createLedgerOwner(adapter);
  const openingMessage=createOpeningMessageLifecycle({host,element,getContext,owner,render});
  async function opening(variable) {
    const ctx=getContext(),matches=ctx.chat.flatMap((m,i)=>m.variables?.[m.swipe_id??0]===variable?[i]:[]);
    if(matches.length!==1)return {ok:false,reason:'opening-variable-source-not-unique'};
    const index=matches[0],config=variable.stat_data?.顶层?.开局配置;
    if(config?.是否已开始===true||variable.stat_data?.顶层?._派生?.开局确认!==true)return {ok:false,reason:'not-new-opening-confirmation'};
    const genesis={kind:'new-opening-confirmation',eventId:uuid('opening'),chat:ctx.chat,variable,index,priorStarted:false,replacesLedger:ctx.chatMetadata[LEDGER_KEY]??null};
    if(!adapter.verifyGenesis(genesis,ctx))return {ok:false,reason:'new-opening-source-unproven'};
    const pendingCtx={...ctx,chat:encodeNativeRecords([{chat_metadata:ctx.chatMetadata},...ctx.chat]).slice(1),chatMetadata:clone(ctx.chatMetadata)},pending=pendingCtx.chat[index].variables[pendingCtx.chat[index].swipe_id??0];
    if(typeof replayDependencies?.validateState!=='function')return {ok:false,reason:'opening-schema-validator-unavailable'};
    expandOpeningCheckpointSlots(pending.stat_data);
    expandOpeningCheckpointSlots(pendingCtx.chatMetadata.开局基线);
    const normalized=replayDependencies.validateState(pending.stat_data);
    if(normalized?.ok!==true||!normalized.state)return {ok:false,reason:'opening-schema-rejected'};
    pending.stat_data=clone(normalized.state);
    if(genesis.replacesLedger||!Object.hasOwn(pendingCtx.chatMetadata,'开局基线')) {
      const baseline=clone(pending.stat_data);
      (baseline.顶层._派生??={}).开局确认=false;
      baseline.顶层._派生.开局初始化结果={成功:false,失败原因:null};
      pendingCtx.chatMetadata.开局基线=baseline;
    }
    withProjection(pendingCtx,()=>projectOpening(pending,pending.stat_data));
    const state=pending.stat_data;
    completeAliveState(state,1);
    if(state.顶层._派生?.开局初始化结果?.成功!==true)return {ok:false,reason:'opening-projection-failed'};
    const cp=state.顶层.死亡回归系统?.检查点队列?.[0],key='档'+cp?.存档楼层号,archived=pendingCtx.chatMetadata.死亡回归存档?.快照?.[key];
    completeAliveState(archived,1);
    if(archived.顶层.时间!==state.顶层.时间)return {ok:false,reason:'opening-archive-clock-mismatch'};
    let plan=openingTickets.get(variable);
    if(!plan||plan.baseTime!==state.顶层.时间){const delaySeconds=randomSecond();plan={version:1,id:owner.mint('schedule'),baseTime:state.顶层.时间,targetTime:gameTime(seconds(state.顶层.时间)+delaySeconds),delaySeconds};openingTickets.set(variable,plan);}
    state.顶层.死亡回归系统.随机排期=clone(plan);
    (archived.顶层.死亡回归系统??={}).随机排期=clone(plan);
    const slot=pendingCtx.chatMetadata.死亡回归存档;
    slot.随机排期={version:1,current:clone(plan),pending:null,duelDeferred:false};
    if(slot.开局快照?.顶层)(slot.开局快照.顶层.死亡回归系统??={}).随机排期=clone(plan);
    const committed=await owner.transaction(api=>{
      let root;
      for(let i=0;i<pendingCtx.chat.length;i++) {
        const m=api.records[i+1];m.variables=m.variables??[];m.variables[m.swipe_id??0]={...m.variables[m.swipe_id??0],stat_data:clone(state)};
        root=api.sign(i,state,1,'checkpoint',genesis.eventId);
      }
      api.archive({archiveId:uuid('archive'),createdAfterUid:root.uid,frontierUid:root.uid,timelineId:1,state:archived,
        stateRef:{backend:'死亡回归存档',key,digest:'sha256:'+digest(canonical(archived))},anchor:{type:'whole-message',span:'whole',messageUid:root.uid,revision:root.revision}});
      return {genesisUid:root.uid};
    },{genesis,prepareBatch:batch=>{batch[0].chat_metadata=clone(pendingCtx.chatMetadata);for(let i=0;i<pendingCtx.chat.length;i++){
      const row=clone(pendingCtx.chat[i]);
      delete row.extra?.[ID_KEY];
      for(const page of row.swipe_info??[])delete page.extra?.[ID_KEY];
      batch[i+1]=row;
    }}});
    if(committed?.ok===true&&committed.confirmed===true)openingMessage.reset();
    return committed;
  }
  function deriveSceneCards(records,index,state,sourceLease,chatId) {
    const ctx=getContext(),message=records[index+1],live=ctx.chat[index];
    if(!owner.checkSourceLease(sourceLease)||sourceLease.index!==index||sourceLease.chatId!==chatId||ctx.getCurrentChatId()!==chatId)
      throw Error('scene-derived-source-lease-expired');
    const proof=owner.readLiveSourceProof(index);
    if(canonical(messageProof({...message,is_system:sourceLease.isSystem}))!==canonical(proof)
      ||message.name!==live.name||message.send_date!==live.send_date)throw Error('scene-derived-source-records-mismatch');
    const page=sourceLease.swipeId??0;
    message.variables[page]={...message.variables[page],stat_data:clone(state)};
    if(!sourceLease.isUser&&!sourceLease.isSystem){
      const plan=readModuleSourceInput(owner,{uid:sourceLease.uid,revision:sourceLease.revision,swipeId:sourceLease.swipeId},{optional:true});
      if(plan)deriveModuleContacts(records,index,chatId,{plan});
    }
    if(!owner.checkSourceLease(sourceLease))throw Error('scene-derived-source-lease-expired');
    return message.variables[page].stat_data;
  }
  async function restoreDeathOnSend({index,state,still,roundDeathCount}) {
    const idle=await owner.waitForOwnerOperation(still);
    if(idle?.ok!==true||!still())return {ok:false,reason:'return-send-source-changed'};
    const ctx=getContext();
    if(slowDeathAwaitingNarrative(state,ctx.getCurrentChatId()))return {ok:true};
    const ledger=ctx.chatMetadata[LEDGER_KEY],uid=ctx.chat[index]?.extra?.[ID_KEY]?.uid;
    const death=uid&&ledger?.records.find(r=>r.uid===uid);
    const revision='sha256:'+digest(canonical(state));
    if(death?.kind!=='death'||ledger.frontierUid!==uid||ledger.currentState?.sourceUid!==uid||death.stateRevision!==revision)
      return {ok:false,reason:'return-send-death-not-signed'};
    try {
      owner.readLiveSourceProof(index);
      return await adapter.restoreEntry(owner,{index,settlement:{state,clock:{timelineId:death.timelineId}},deathUid:uid,still,roundDeathCount});
    }catch(error){return {ok:false,reason:String(error.message)};}
  }
  async function commitEndpoint({sourceLease,state}) {
    if(!owner.checkSourceLease(sourceLease))return {ok:false,reason:'endpoint-source-lease-expired'};
    try {
      owner.readLiveSourceProof(sourceLease.index);
      const ctx=getContext(),l=ctx.chatMetadata[LEDGER_KEY],r=l.records.find(r=>r.uid===sourceLease.uid);
      const timelineId=state.顶层?._派生?.时间线状态?.当前序号,birth=owner.birth(sourceLease.index);
      const revision='sha256:'+digest(canonical(state)),dead=['死亡','感染转化'].includes(state.主角?.生命状态);
      if(dead&&r&&r.stateRevision===revision&&r.kind==='death')
        return {ok:true,duplicate:true,confirmed:true,layer:'server-readback',batchId:l.receipt.batchId};
      if(dead&&!slowDeathAwaitingNarrative(state,ctx.getCurrentChatId()))return await adapter.stageDeathEntry(owner,{index:sourceLease.index,birth,settlement:{state:clone(state),clock:{timelineId}}});
      completeOrdinaryState(state,timelineId,ctx.getCurrentChatId());
      const chatId=ctx.getCurrentChatId(),continuation=sourceLease.nativeContinuation?owner.readNativeContinue?.():null;
      if(sourceLease.nativeContinuation&&continuation?.index!==sourceLease.index)throw Error('endpoint-native-continue-expired');
      let finalState,committed;
      if(continuation)committed=await owner.completeNativeContinue(sourceLease.index,state);
      else {
        const preview=encodeNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat]);
        const projected=deriveSceneCards(preview,sourceLease.index,state,sourceLease,chatId);
        if(!dead&&r?.kind==='ordinary'&&r.stateRevision==='sha256:'+digest(canonical(projected))
          &&canonical(preview[0].chat_metadata.现场块状态?.可靠相遇??null)===canonical(ctx.chatMetadata.现场块状态?.可靠相遇??null))
          {sync(state,projected);return {ok:true,duplicate:true,confirmed:true,layer:'server-readback',batchId:l.receipt.batchId};}
        committed=await owner.transaction(api=>{
          if(!owner.checkSourceLease(sourceLease))throw Error('endpoint-source-lease-expired');
          finalState=deriveSceneCards(api.records,sourceLease.index,state,sourceLease,chatId);
          const source=api.completeSource(sourceLease.index,finalState,timelineId,'ordinary',birth.eventId);
          if(closeCheckpointWindow({records:api.records,ctx,ledger:api.ledger,source,state:finalState}))
            prepareRegenerateUndo({records:api.records,ctx,ledger:api.ledger,source});
          return source;
        });
      }
      if(committed.ok===true&&committed.confirmed===true&&committed.layer==='server-readback'){
        const now=getContext(),stored=now.chat[sourceLease.index]?.variables?.[sourceLease.swipeId??0]?.stat_data;
        if(!owner.checkSourceLease(sourceLease)||now.getCurrentChatId()!==chatId||now.chatMetadata[LEDGER_KEY]?.receipt?.batchId!==committed.batchId
          ||committed.result?.uid!==sourceLease.uid||committed.result?.stateRevision!=='sha256:'+digest(canonical(stored))
          ||finalState&&canonical(stored)!==canonical(finalState))return {...committed,ok:false,actualCommitted:true,reason:'endpoint-caller-publication-unproven'};
        sync(state,stored);
      }
      return committed;
    }catch(e){return {ok:false,reason:String(e.message)};}
  }
  function prepareCheckpoint(records,{index,state,key,protocolReceipt=null,span=null,producerState=null,sample=null,plan=null}) {
    return prepareCheckpointBatch(records,{index,state,targets:[{key,protocolReceipt,span,producerState,sample,plan}]});
  }
  // Strict only for this exact prepared/readback/published batch, before generic leases can be renewed.
  function prepareCheckpoints(records,{index,state,targets,scheduleBatch=null}) {
    if(!Array.isArray(targets)||targets.length<(scheduleBatch?1:2)||(!scheduleBatch&&new Set(targets.map(t=>t.key)).size!==targets.length)
      ||targets.some((t,i)=>!t.sample||!t.plan||!t.protocolReceipt||!t.span||i&&!(targets[i-1].sample.time<t.sample.time)
        ||canonical(t.protocolReceipt.source)!==canonical(targets[0].protocolReceipt.source)
        ||canonical(t.span)!==canonical(targets[0].span)||t.plan.requestId!==targets[0].plan.requestId))throw Error('checkpoint-target-batch-unproven');
    return prepareCheckpointBatch(records,{index,state,targets,scheduleBatch});
  }
  function prepareCheckpointBatch(records,{index,state,targets,scheduleBatch=null}) {
    let scheduled=null;
    const protocolReceipt=targets[0].protocolReceipt;

    if(external)throw Error('checkpoint-ledger-participant-in-flight');
    const ctx=getContext(),old=ctx.chatMetadata[LEDGER_KEY];
    if(!owner.alive()||!old)throw Error('checkpoint-ledger-unavailable');
    const sourceLease=owner.acquireSourceLease(index);
    if(sourceLease&&!owner.checkSourceLease(sourceLease))throw Error('checkpoint-source-lease-expired');
    const ledger=clone(old), message=records[index+1],timelineId=state.顶层?._派生?.时间线状态?.当前序号;
    if(canonical(message.variables?.[message.swipe_id??0]?.stat_data)!==canonical(state))throw Error('checkpoint-source-state-records-mismatch');
    if(scheduleBatch){
      scheduled=snapshots.stageScheduleBatch({scheduleBatch,state,slot:records[0].chat_metadata.死亡回归存档,targets});
      state=scheduled.state;targets=scheduled.targets;
      message.variables[message.swipe_id??0].stat_data=clone(state);
      records[0].chat_metadata.死亡回归存档=clone(scheduled.slot);
    }
    if(!scheduled&&protocolReceipt&&['死亡','感染转化'].includes(state.主角?.生命状态)){
      const schedule=v=>v?.顶层?.死亡回归系统?.随机排期??null;
      const original=targets[0].producerState??targets[0].sample?.state;
      if(canonical(schedule(original))!==canonical(schedule(state))){
        const participant=targets.find(t=>canonical(schedule(records[0].chat_metadata.死亡回归存档?.快照?.[t.key]))===canonical(schedule(state))
          &&canonical(schedule(t.producerState??t.sample?.state))!==canonical(schedule(state)));
        if(!participant)throw Error('death-source-schedule-participant-unproven');
        makeScheduleTransition({producerState:participant.producerState??participant.sample.state,
          state:records[0].chat_metadata.死亡回归存档.快照[participant.key],protocolReceipt:participant.protocolReceipt,key:participant.key,
          liveState:state,slot:records[0].chat_metadata.死亡回归存档});
      }
    }
    const beforeDerived=canonical(state);
    state=deriveSceneCards(records,index,state,sourceLease,ctx.getCurrentChatId());
    if(!protocolReceipt)for(const {key} of targets){
      const snapshots=records[0].chat_metadata.死亡回归存档?.快照;
      if(canonical(snapshots?.[key]??null)===beforeDerived&&canonical(state)!==beforeDerived){
        if(canonical(ctx.chatMetadata.死亡回归存档?.快照?.[key]??null)===beforeDerived)
          throw Error('scene-derived-whole-snapshot-freshness-unproven');
        snapshots[key]=clone(state);
      }
    }
    owner.applyNativeContinuation?.(records,ledger);
    const oldId=message.extra?.[ID_KEY];let r;
    if(oldId) {
      r=ledger.records.find(r=>r.uid===oldId.uid);
      if(!r||r.uid!==ledger.frontierUid||r.revision!==messageProof({...message,is_system:r.isSystem}).revision||(r.gameTime!==state.顶层.时间&&!r.nativeContinuation))throw Error('checkpoint-signed-frontier-mismatch');
      if(!protocolReceipt)r.kind='checkpoint';
      if(ledger.currentState.sourceUid!==r.uid)throw Error('checkpoint-current-state-source-mismatch');
      r.gameTime=state.顶层.时间;r.stateRevision='sha256:'+digest(canonical(state));ledger.currentState={...ledger.currentState,gameTime:r.gameTime,stateRevision:r.stateRevision};
    }else {
      const birth=owner.birth(index);
      const lease=owner.acquireSourceLease(index);if(!owner.checkSourceLease(lease))throw Error('checkpoint-source-lease-expired');
      r=appendMessage(ledger,{message:{...message,is_system:birth.proof.isSystem},uid:lease.uid,state,timelineId,kind:protocolReceipt?'ordinary':'checkpoint',sourceEvent:birth.eventId});
      if(birth.storyUid)r.storyUid=birth.storyUid;
      message.extra={...message.extra,[ID_KEY]:{uid:r.uid,revision:r.revision}};
      if(birth.branchBase)attachBranchBase(records,ledger,r,birth.branchBase,birth.pendingBranch);
    }
    const archiveBatchId=uuid('batch'),archiveIds=[];
    for(const {key,protocolReceipt=null,span=null,producerState=null,sample=null,plan=null,archiveState:scheduledState=null,scheduleBinding=null,ticket=null} of targets){
    const archiveState=scheduledState??records[0].chat_metadata.死亡回归存档?.快照?.[key];
    if(protocolReceipt&&['死亡','感染转化'].includes(state.主角?.生命状态)
      &&!(archiveState?.顶层?.时间<state.顶层.时间))throw Error('point-not-strictly-before-death');
    let scheduleTransition;
    if(protocolReceipt){
      const original=producerState??archiveState;
      if(verifySnapshotProof({protocolReceipt:clone(protocolReceipt),state:clone(original),sample,plan,phase:'prepared'})!==true)throw Error('complete-snapshot-proof-unverified');
      if(scheduled||canonical(original)!==canonical(archiveState))scheduleTransition=scheduled?makeBatchScheduleTransition({producerState:original,state:archiveState,protocolReceipt,key,ticket})
       :makeScheduleTransition({producerState:original,state:archiveState,protocolReceipt,key,liveState:state,slot:records[0].chat_metadata.死亡回归存档});
    }
    const anchor=protocolReceipt?{type:'exact-snapshot',scope:sample?.kind==='pre-jump-baseline'?'pre-jump':'point',source:{uid:r.uid,revision:r.revision,swipeId:r.swipeId},protocolReceipt,span}
      :{type:'whole-message',span:'whole',messageUid:r.uid,revision:r.revision};
    const frontier=protocolReceipt?span.beforeUid:r.uid;
    const archive={archiveId:uuid('archive'),createdAfterUid:r.uid,frontierUid:frontier,timelineId,state:archiveState,
      ...(scheduleTransition?{scheduleTransition}:{}),
      commitOrder:{ledgerRevision:ledger.revision+1,batchId:archiveBatchId},
      stateRef:{backend:'死亡回归存档',key,digest:'sha256:'+digest(canonical(archiveState))},anchor};
    if(protocolReceipt)archive.completeCertificate=snapshots.issue({sample,plan,archive,producerState:producerState??archiveState,sourceState:state,scheduleBinding});
    if(sample&&sample.kind!=='pre-jump-baseline'){const recipe=snapshots.readReplay(sample);archive.replayRevision='sha256:'+digest(canonical(recipe));
      const metadata=records[0].chat_metadata;metadata.deathReturnArchiveReplay??={version:2,entries:{}};metadata.deathReturnArchiveReplay.entries[archive.archiveId]=recipe;}
    appendArchive(ledger,archive);archiveIds.push(archive.archiveId);
    }
    if(scheduled)for(const eviction of scheduled.evicted){
      const evicted=ledger.archives.find(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.stateRef.key===eviction.key);
      const by=ledger.archives.find(a=>archiveIds.includes(a.archiveId)&&a.stateRef.key===eviction.byKey);
      if(!evicted||!by)throw Error('schedule-eviction-certificate-missing');
      retireCheckpointArchive(evicted,{version:1,kind:'checkpoint-queue-eviction',byArchiveId:by.archiveId,batchId:scheduleBatch.batchId});
    }
    prepareRegenerateUndo({records,ctx,ledger,source:r});
    if(ledger.scheduleJournalDigest)ledger.scheduleJournalDigest='sha256:'+digest(canonical(records[0].chat_metadata.死亡回归存档.随机排期));
    ledger.revision++;
    validateLedger(ledger);
    ledger.receipt={confirmed:true,layer:'server-readback',batchId:archiveBatchId,digest:ledgerDigest(ledger)};
    records[0].chat_metadata[LEDGER_KEY]=ledger;
    const preSnapshot=canonicalHostSnapshot(ctx.chatMetadata,ctx.chat),preRecords=canonicalNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat]);
    external={preSnapshot,preRecords,unknown:false,expected:canonicalNativeRecords(records),archiveId:archiveIds.at(-1),archiveIds,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),
      index,message:ctx.chat[index],variables:ctx.chat[index].variables,selected:ctx.chat[index].variables?.[ctx.chat[index].swipe_id??0],
      source:{uid:r.uid,revision:r.revision,swipeId:r.swipeId},sourceLease};owner.expectExternalBatch(records);
    return {archiveId:archiveIds.at(-1),archiveIds:clone(archiveIds)};
  }
  function checkCheckpointPublication(receipt) {
    try {
      const staged=external,ctx=getContext(),m=ctx.chat?.[staged?.index];
      if(!staged||!owner.alive()||ctx.chat!==staged.chat||ctx.chatMetadata!==staged.metadata||ctx.getCurrentChatId()!==staged.chatId
        ||m!==staged.message||m.variables!==staged.variables||m.variables?.[m.swipe_id??0]!==staged.selected
        ||receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==staged.expected
        ||canonicalNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat])!==staged.expected)return false;
      const id=m.extra?.[ID_KEY],record=ctx.chatMetadata[LEDGER_KEY]?.records.find(r=>r.uid===id?.uid);
      if(!record)return false;
      const proof=messageProof({...m,is_system:record.isSystem});
      if(id?.uid!==staged.source.uid||id.revision!==staged.source.revision||proof.revision!==staged.source.revision||proof.swipeId!==staged.source.swipeId)return false;
      if(staged.sourceLease){const b=owner.birth(staged.index);
        if(b.uid!==staged.sourceLease.uid||b.eventId!==staged.sourceLease.eventId||staged.sourceLease.ownerLease!==owner.leaseId)return false;}
      return true;
    }catch{return false;}
  }
  function noteCheckpointSaveFailure(){if(external)external.unknown=true;}
  async function reconcileCheckpointSave(){
    const staged=external;if(!staged?.unknown)return {ok:true,code:'NO_UNKNOWN_CHECKPOINT_SAVE'};
    const still=()=>{const ctx=getContext(),m=ctx.chat?.[staged.index];return owner.alive()&&external===staged&&ctx.chat===staged.chat&&ctx.chatMetadata===staged.metadata&&ctx.getCurrentChatId()===staged.chatId
      &&m===staged.message&&m.variables===staged.variables&&m.variables?.[m.swipe_id??0]===staged.selected&&canonicalHostSnapshot(ctx.chatMetadata,ctx.chat)===staged.preSnapshot;};
    if(!still())return {ok:false,code:'UNIMPLEMENTED',reason:'UNKNOWN_SAVE_AUTHENTICATED_PREIMAGE_CHANGED'};
    const expected=JSON.parse(staged.expected);let read;
    try{read=await adapter.readback({records:expected,still});}catch(error){return {ok:false,code:'UNKNOWN_SAVE_GET_FAILED',reason:String(error.message)};}
    if(!still())return {ok:false,code:'UNKNOWN_SAVE_OWNER_CHANGED'};
    if(read?.confirmed===true&&read.layer==='server-readback'&&canonicalNativeRecords(read.records)===staged.expected){
      adapter.publish(getContext(),expected);
      const receipt={...read,records:expected};const accepted=await acceptCheckpoint(receipt);
      return {...accepted,code:accepted.ok?'UNKNOWN_SAVE_SAME_BATCH_ACCEPTED':'UNKNOWN_SAVE_ACCEPT_FAILED',archiveIds:clone(staged.archiveIds),reconciled:true};
    }
    if(read?.targetConfirmed&&canonicalNativeRecords(read.records)===staged.preRecords){external=null;owner.cancelExternalBatch();return {ok:true,code:'UNKNOWN_SAVE_NOT_SUBMITTED',reconciled:true};}
    return {ok:false,code:'UNKNOWN_SAVE_REMOTE_UNMATCHED',reason:read?.reason??'authoritative matching GET unavailable'};
  }
  async function acceptCheckpoint(receipt) {
    if(!checkCheckpointPublication(receipt))return {ok:false,reason:'checkpoint-publication-source-or-readback-unproven'};
    const staged=external;external=null;
    const result=await owner.attestPublishedReadback(receipt);
    if(!result.ok)return result;
    try {
      const receipts=[];
      for(const archiveId of staged.archiveIds){
      if(getContext().chatMetadata[LEDGER_KEY].archives.find(a=>a.archiveId===archiveId)?.scheduleRetention)continue;
      const evidence=owner.readArchiveCommitEvidenceById(archiveId);
      if(!evidence.ok)return evidence;
      if(evidence.archive.anchor.type==='exact-snapshot'&&!verifySnapshotProof({phase:'committed',
        protocolReceipt:evidence.archive.anchor.protocolReceipt,state:evidence.producerState,
        archiveCertificate:evidence.archive,snapshotSaveReceipt:evidence.snapshotSaveReceipt}))
        return {ok:false,reason:'committed-complete-snapshot-unverified',actualCommitted:true};
      receipts.push(evidence.snapshotSaveReceipt);
      }
      return {...result,snapshotSaveReceipt:receipts.at(-1),snapshotSaveReceipts:receipts,consumedTargetArchiveIds:clone(staged.archiveIds),retainedTargetCount:receipts.length};
    } catch(e){return {ok:false,reason:String(e.message),actualCommitted:true};}
  }
  const facade={...owner,configureReplayDependencies:value=>{replayDependencies=value;},openColdRequest:snapshots.openRequest,recoverScheduledTargets:snapshots.recoverScheduledTargets,createColdProviderBatch:snapshots.createProviderBatch,readJumpRestoreBinding:snapshots.readJumpRestoreBinding,verifyCompleteSnapshot:verifySnapshotProof,opening,createOpeningMessage:openingMessage.send,commitEndpoint,restoreDeathOnSend,verifyRestoreSchedule,readRestoreSchedule,prepareCheckpoint,prepareCheckpoints,checkCheckpointPublication,acceptCheckpoint,noteCheckpointSaveFailure,reconcileCheckpointSave,cancelCheckpoint:()=>{if(external?.unknown)return;external=null;owner.cancelExternalBatch();},
    readProjectionContext:()=>projection,withProjection};
  return bindProductionNotificationOwnerFacade(owner,Object.freeze(facade));
}
