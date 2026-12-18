import {captureLedgerBase} from '../runtime/source/modules/sol-timed-input/ledger-base.mjs';
import {restoreReturnVisibility} from '../runtime/source/modules/sol-ledger/return-visibility.mjs';
import {projectEffectiveHistoryV1} from '../runtime/return-scene-projection.mjs';
import {prepareManualReparse,finishManualReparse,captureDeletionBase,prepareHistoricalDelete,completePendingBranchSource,linkNativeContinuationRevision,verifyBranchStore,captureBranchBase,attachBranchBase,prepareHistoricalBranch,readHistoricalBranches,prepareBranchBirth,readBranchChoices,historyVersionKey} from '../runtime/source/modules/sol-ledger/historical-branch.mjs';
const notificationOwners=new WeakSet(),notificationFactoryOwners=new WeakSet();
export function bindProductionNotificationOwnerFacade(original,facade){
 if(!notificationFactoryOwners.has(original)||!Object.isFrozen(facade)||Object.keys(original).some(key=>facade[key]!==original[key]))throw Error('PRODUCTION_NOTIFICATION_FACADE_UNPROVEN');
 notificationOwners.add(facade);return facade;
}
import {slowDeathAwaitingNarrative,completeOrdinaryState,confirmedReturnConsumerRevision} from '../runtime/source/modules/sol-ledger/ledger.mjs';
export const isNotificationLedgerOwner=value=>notificationOwners.has(value);
import {verifyReplayStore,pruneReplay} from '../runtime/source/modules/sol-ledger/replay.mjs';
import {verifySourceCompletionState} from '../runtime/source/modules/sol-ledger/source-completion.mjs';
import {readScriptObservation,readScriptObservationParent,explicitFailure} from '../runtime/source/modules/sol-save/cold-candidate/script-observer.mjs';
import {isRegistration} from '../runtime/source/modules/sol-save/cold-candidate/registration-auth.mjs';
import {encodeNativeRecords,canonicalNativeRecords,canonicalNativeOwnerReadbackRecords,canonicalHostSnapshot,canonicalNativeMessage,cloneNativeMessage} from "../runtime/source/modules/sol-save/cold-candidate/native-chat-codec.mjs";
import {LEDGER_KEY,ID_KEY,clone,canonical,digest,messageProof,ledgerDigest,appendMessage,appendArchive,appendReturn,completeCommittedSource,validateLedger,ledgerSourceVersion,ledgerVersionMessage,nativeVersionKey,nativeVersionBody,validId,stateProof,completeAliveState} from "../runtime/source/modules/sol-ledger/ledger.mjs";
import {projectProviderCertificate} from "../runtime/source/modules/sol-ledger/projection.mjs";
import {producerStateForArchive} from "../runtime/source/modules/sol-ledger/snapshot-transition.mjs";

export function createLedgerOwner(adapter) {
  const {host,element,getContext,isAlive,persist,mint,on,pagehide} = adapter;
  const leaseId=mint('lease'), registry=element.__deathReturnLedgerOwners || (element.__deathReturnLedgerOwners={});
  const previous=registry.active;
  let dead=false,busy=false,verified=null,lastFailure=null,externalExpectation=null,generation=null,deletionPermit=null;
  const stops=[],births=new WeakMap(),settlements=new WeakMap(),openingBirthTickets=new WeakMap();
  let inputBaseline=null,unknownTransaction=null,requestWait=null,requestAdmission=null,readRequestTerminal=null,branchBase=null,regenerateUserBirth=null;
  let busyCompletion=null,resolveBusy=null,busyOutcome=null,manualDeletion=null;
  let nativePromptPreviewWait=null;
  function configureNativePromptPreviewWait(waiter){
    if(typeof waiter!=='function')throw Error('NATIVE_PREVIEW_WAIT_REQUIRED');
    nativePromptPreviewWait=waiter;
    return ()=>{if(nativePromptPreviewWait===waiter)nativePromptPreviewWait=null;};
  }
  function beginBusy(){busy=true;busyOutcome={ok:false,reason:'owner-operation-not-confirmed'};busyCompletion=new Promise(resolve=>{resolveBusy=resolve;});}
  function operationResult(result){if(busy)busyOutcome=result;return result;}
  function endBusy(){busy=false;const resolve=resolveBusy,outcome=busyOutcome;resolveBusy=null;busyCompletion=null;busyOutcome=null;resolve?.(outcome);}
  async function waitForOwnerOperation(still){const pending=busyCompletion;const outcome=pending?await pending:{ok:true,code:'OWNER_IDLE'};return still()&&!busy?outcome:{ok:false,reason:'request-wait-owner-operation-expired'};}
  const prewaitTickets=new WeakMap(),prewaitRequests=new Map();
  const nativeOperations=new WeakMap(),nativeSlashScopes=new WeakMap();
  const nativeTypes=new Set(['normal','regenerate','continue','swipe','auto']);
  const nativeRoutes=new Set(['send','Generate','group','regenerateGroup','swipe','slash.continue','slash.input','slash.regenerate']);
  let activePrewait=null;
  function prewaitRefusal(code,detail={}){return {ok:false,code,...detail};}
  function operationDescriptor(operation,type){
    const route=operation?.route,automatic=operation?.automatic??false,byAutoMode=operation?.byAutoMode??false;
    if(!nativeTypes.has(type)||!nativeRoutes.has(route)||typeof automatic!=='boolean'||typeof byAutoMode!=='boolean'
      ||type==='auto'&&(route!=='group'||!byAutoMode)||route==='swipe'&&type!=='swipe'||route==='regenerateGroup'&&type!=='regenerate'
      ||route==='slash.continue'&&type!=='continue'||route==='slash.regenerate'&&type!=='regenerate'
      ||route==='slash.input'&&!['continue','regenerate','swipe'].includes(type))throw Error('PREWAIT_OPERATION_DESCRIPTOR_REJECTED');
    return Object.freeze({route,type,automatic,byAutoMode});
  }
  function readPhysicalScope(readScope){
    const s=readScope();
    if(!s||!Array.isArray(s.files)||!s.page)throw Error('PREWAIT_OPERATION_SCOPE_REQUIRED');
    return {chat:s.chat,metadata:s.metadata,chatId:s.chatId,group:s.group??null,character:s.character??null,avatar:s.avatar??null,characterName:s.characterName,page:s.page,
      inputElement:s.inputElement,selectionStart:s.selectionStart,selectionEnd:s.selectionEnd,fileElement:s.fileElement,files:[...s.files],
      targetIndex:s.targetIndex,targetMessage:s.targetMessage,targetSwipe:s.targetSwipe??null,direction:s.direction,source:s.source,forceSwipeId:s.forceSwipeId,
      groupMembers:Array.isArray(s.groupMembers)?s.groupMembers.map(m=>({character:m.character,avatar:m.avatar})):[]};
  }
  function samePhysicalScope(a,b){
    return Object.keys(a).every(k=>['selectionStart','selectionEnd','characterName'].includes(k)||(k==='files'?a.files.length===b.files.length&&a.files.every((x,i)=>x===b.files[i]):k==='groupMembers'?canonical(a[k])===canonical(b[k]):a[k]===b[k]));
  }
  function readSlashPlan(plan,input){
    if(!plan)return null;
    const {closure,scope,callback,type}=plan,executor=closure?.executorList?.[0];
    if(!['continue','regenerate','swipe'].includes(type)||!scope||typeof callback!=='function'||typeof closure?.execute!=='function'
      ||closure.scope!==scope||closure.executorList.length!==1||executor?.command?.callback!==callback
      ||closure.fullText!==input)throw Error('PREWAIT_SLASH_SINGLE_CLOSURE_UNPROVEN');
    return {closure,scope,callback,type,executor,command:executor.command,fullText:input};
  }
  function slashPlanCurrent(plan){
    return !plan||plan.closure.scope===plan.scope&&plan.closure.fullText===plan.fullText&&plan.closure.executorList.length===1
      &&plan.closure.executorList[0]===plan.executor&&plan.executor.command===plan.command&&plan.command.callback===plan.callback;
  }
  function physicalContextCurrent(scope){
    const c=getContext();return alive()&&c.chat===scope.chat&&c.chatMetadata===scope.metadata&&c.getCurrentChatId()===scope.chatId
      &&(c.groupId??null)===scope.group&&(c.characterId??null)===scope.character&&(c.characters?.[c.characterId]?.avatar??null)===scope.avatar&&host.document===scope.page;
  }
  function nativeOperationCurrent(record,cleanup=false){
    try{
      const root=record.root,s=root.scope,c=getContext(),now=readPhysicalScope(root.readScope);
      return record.active&&root.active&&alive()&&(cleanup||!root.failed&&root.signal?.aborted!==true)&&c.chat===s.chat&&c.chatMetadata===s.metadata&&c.getCurrentChatId()===s.chatId
        &&(c.groupId??null)===s.group&&host.document===s.page&&now.chat===s.chat&&now.metadata===s.metadata&&now.chatId===s.chatId&&now.group===s.group&&now.page===s.page
        &&slashPlanCurrent(root.slashPlan)&&canonical(now.groupMembers)===canonical(s.groupMembers)&&(cleanup||(c.characterId??null)===root.member.character
        &&(c.characters?.[c.characterId]?.avatar??null)===root.member.avatar&&now.character===root.member.character&&now.avatar===root.member.avatar);
    }catch{return false;}
  }
  function endNativeOperation(record){
    if(record.holds>0){record.closing=true;return;}
    for(const scope of record.slashScopes??[])if(nativeSlashScopes.get(scope)?.record===record)nativeSlashScopes.delete(scope);
    record.active=false;
    finishNativeResponseOperation(record);
    for(const k of Object.keys(record))if(k!=='active')delete record[k];
  }
  function nestedTypeAllowed(parent,next,root){
    const edge=parent.route+'>'+next.route;
    if(['send>Generate','Generate>group'].includes(edge))return parent.type===next.type;
    if(edge==='Generate>Generate')return next.type===parent.type||next.type==='normal';
    if(edge==='regenerateGroup>group')return next.type==='normal';
    if(edge==='group>Generate')return next.type==='continue'||next.type===(['normal','auto','regenerate'].includes(parent.type)?'normal':parent.type);
    if(edge==='Generate>slash.input')return ['normal','continue'].includes(parent.type)&&root.slashPlan?.type===next.type;
    if(parent.route==='slash.input')return root.slashPlan?.type===next.type&&(next.type==='continue'&&next.route==='slash.continue'
      ||next.type==='regenerate'&&next.route==='slash.regenerate'||next.type==='swipe'&&next.route==='swipe');
    if(parent.route==='slash.regenerate')return next.type==='regenerate'&&['Generate','regenerateGroup'].includes(next.route);
    return edge==='swipe>Generate'?next.type==='swipe':edge==='slash.continue>Generate'&&next.type==='continue';
  }
  function invokeNativeOperation(capability,descriptor,operation){
    const record=nativeOperations.get(capability);
    if(!record?.active||typeof operation!=='function'||!nativeOperationCurrent(record))return prewaitRefusal('PREWAIT_OPERATION_CAPABILITY_EXPIRED');
    let next;try{next=operationDescriptor(descriptor,descriptor?.type);}catch(error){return prewaitRefusal(String(error.message));}
    if(record.root===record){
      if(record.started||canonical(next)!==canonical(record.descriptor))return prewaitRefusal('PREWAIT_ROOT_OPERATION_MISMATCH');
      record.started=true;
    }else if(!nestedTypeAllowed(record.descriptor,next,record.root))return prewaitRefusal('PREWAIT_NESTED_OPERATION_EDGE_REJECTED');
    if(next.route==='slash.input'){
      if(!record.root.slashPlan||record.root.slashPlan.type!==next.type||record.root.slashStarted)return prewaitRefusal('PREWAIT_SLASH_PLAN_OR_ONCE_REJECTED');
      record.root.slashStarted=true;
    }
    const node=Object.freeze({}),child={active:true,root:record.root,descriptor:next};nativeOperations.set(node,child);
    const finish=()=>{endNativeOperation(child);if(record.root===record)endNativeOperation(record);};
    let result;try{result=operation(node);}catch(error){finish();throw error;}
    return Promise.resolve(result).finally(finish);
  }
  function withNativeSlashScope(capability,scope,operation){
    const record=nativeOperations.get(capability),plan=record?.root?.slashPlan;
    if(!record?.active||record.descriptor.route!=='slash.input'||!nativeOperationCurrent(record)||plan?.scope!==scope
      ||nativeSlashScopes.has(scope)||typeof operation!=='function')return prewaitRefusal('PREWAIT_SLASH_SCOPE_REJECTED');
    record.slashScopes=new Set([scope]);nativeSlashScopes.set(scope,{record,capability,callback:plan.callback});
    return operation();
  }
  function bindNativeSlashExecutionScope(scope,copy){
    const binding=nativeSlashScopes.get(scope),record=binding?.record,plan=record?.root?.slashPlan,original=plan?.closure;
    if(!record?.active||!nativeOperationCurrent(record)||scope!==plan.scope||record.slashCopy||!copy||!copy.scope||copy===original||copy.scope===scope
      ||Object.getPrototypeOf(copy)!==Object.getPrototypeOf(original)||Object.getPrototypeOf(copy.scope)!==Object.getPrototypeOf(scope)
      ||copy.scope.parent!==scope.parent||copy.executorList!==original.executorList||copy.argumentList!==original.argumentList
      ||copy.providedArgumentList!==original.providedArgumentList||copy.fullText!==original.fullText||copy.source!==original.source
      ||nativeSlashScopes.has(copy.scope))return prewaitRefusal('PREWAIT_SLASH_EXECUTION_COPY_UNPROVEN');
    record.slashCopy=copy;record.slashScopes.add(copy.scope);nativeSlashScopes.set(copy.scope,binding);
    return {ok:true,code:'PREWAIT_SLASH_EXECUTION_COPY_BOUND'};
  }
  function invokeNativeSlashScope(scope,callback,descriptor,operation){
    const binding=nativeSlashScopes.get(scope);
    if(!binding||binding.callback!==callback)return prewaitRefusal('PREWAIT_SLASH_SCOPE_UNAUTHENTICATED');
    return invokeNativeOperation(binding.capability,descriptor,operation);
  }
  function holdNativeSlashTask(scope,callback,task){
    const binding=nativeSlashScopes.get(scope),record=binding?.record;
    if(!record?.active||binding.callback!==callback||!nativeOperationCurrent(record)||typeof task?.then!=='function')return prewaitRefusal('PREWAIT_SLASH_TASK_UNPROVEN');
    const root=record.root;record.holds=(record.holds??0)+1;root.holds=(root.holds??0)+1;
    const release=()=>{record.holds--;root.holds--;if(record.closing)endNativeOperation(record);if(root.closing)endNativeOperation(root);};
    Promise.resolve(task).then(release,release);
    return {ok:true,code:'PREWAIT_SLASH_ACTUAL_TASK_HELD'};
  }
  function selectNativeOperationMember(capability,member,select,cleanup=false){
    const record=nativeOperations.get(capability);
    if(!record?.active||record.root===record||record.descriptor.route!=='group'||!nativeOperationCurrent(record,cleanup)||typeof select!=='function')return prewaitRefusal('PREWAIT_MEMBER_CAPABILITY_EXPIRED');
    const root=record.root,c=getContext(),s=root.scope;
    const neutral=member===null;
    if(s.group===null||cleanup&&!neutral||!neutral&&(!s.groupMembers.some(m=>m.character===member?.character&&m.avatar===member?.avatar)
      ||c.characters?.[member.character]?.avatar!==member.avatar))return prewaitRefusal('PREWAIT_GROUP_MEMBER_UNPROVEN');
    const result=select();
    if(result?.then){root.failed=true;return prewaitRefusal('PREWAIT_MEMBER_SELECTION_MUST_BE_SYNCHRONOUS');}
    const now=getContext(),observed=readPhysicalScope(root.readScope),character=neutral?null:member.character,avatar=neutral?null:member.avatar;
    if(!alive()||now.chat!==s.chat||now.chatMetadata!==s.metadata||now.getCurrentChatId()!==s.chatId||(now.groupId??null)!==s.group
      ||host.document!==s.page||(now.characterId??null)!==character||(now.characters?.[now.characterId]?.avatar??null)!==avatar
      ||observed.character!==character||observed.avatar!==avatar||observed.characterName!==(neutral?'':now.characters[character].name)){
      root.failed=true;return prewaitRefusal('PREWAIT_GROUP_MEMBER_SELECTION_EXPIRED');}
    root.member={character,avatar};
    return {ok:true,code:neutral?'PREWAIT_GROUP_NEUTRAL_RESET':'PREWAIT_GROUP_MEMBER_SELECTED',value:result};
  }
  function cleanupNativeOperationMember(capability,select){return selectNativeOperationMember(capability,null,select,true);}
  function finishPrewait(record,phase,result){
    record.cancelWait?.();
    prewaitRequests.set(record.requestId,Object.freeze({phase,terminal:true}));
    if(activePrewait===record)activePrewait=null;
    for(const key of Object.keys(record))if(!['owner','phase','result'].includes(key))delete record[key];
    record.phase=phase;record.result=result;return result;
  }
  function attestPrewaitTerminal(record,session,terminal){
    const expected=record.waitingTerminal,source=record.pendingSource;
    if(record.phase!=='waiting'||!expected||expected.requestId!==session?.requestId||expected.completion!==session?.terminalCompletion
      ||terminal?.ok!==true||terminal.confirmed!==true||terminal.layer!=='server-readback'||terminal.batchId!==source?.batchId
      ||canonical({uid:terminal.result?.uid,revision:terminal.result?.revision})!==source.source)return;
    record.refs[record.targetIndex].confirmedSource=source;
  }
  function prewaitCurrent(record){
    try{
      const c=getContext();
      return alive()&&record.owner===owner&&record.signal?.aborted!==true&&c.chat===record.chat&&c.chatMetadata===record.metadata&&c.getCurrentChatId()===record.chatId
       &&canonical([c.groupId??null,c.characterId??null,c.characters?.[c.characterId]?.avatar??null])===record.target
       &&c.chat.length===record.refs.length&&record.refs.every((r,i)=>c.chat[i]===r.message&&(r.message.swipe_id??null)===r.page
        &&canonical(liveProof(r.message,i,c))===r.proof&&canonical(r.message.extra?.[ID_KEY]??null)===(r.confirmedSource?.source??r.source))
       &&record.readInput()===record.input&&(!record.operation||physicalContextCurrent(record.operation.scope)
        &&samePhysicalScope(record.operation.scope,readPhysicalScope(record.operation.readScope))&&slashPlanCurrent(record.operation.slashPlan));
    }catch{return false;}
  }
  function prepareNativePrewait({requestId,type,input,targetIndex,readInput,signal,timeoutMs=120000,operation}={}){
    if(!alive()||!validId(requestId)||!nativeTypes.has(type)||typeof input!=='string'||typeof readInput!=='function'
      ||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>360000)return prewaitRefusal('PREWAIT_ARGUMENT_REJECTED');
    let physical=null;
    try{if(operation){if(typeof operation.readScope!=='function')throw Error('PREWAIT_OPERATION_SCOPE_REQUIRED');physical={descriptor:operationDescriptor(operation,type),readScope:operation.readScope,scope:readPhysicalScope(operation.readScope),slashPlan:readSlashPlan(operation.slashPlan,input)};
      if(physical.descriptor.route==='slash.input'&&physical.slashPlan?.type!==type||physical.slashPlan&&!['Generate','slash.input'].includes(physical.descriptor.route))throw Error('PREWAIT_SLASH_OUTER_ROUTE_REJECTED');}
      if(type==='auto'&&!physical)throw Error('PREWAIT_AUTO_OPERATION_REQUIRED');
    }catch(error){return prewaitRefusal(String(error.message));}
    const old=prewaitRequests.get(requestId);
    if(old?.terminal)return prewaitRefusal('PREWAIT_REQUEST_ALREADY_TERMINAL',{phase:old.phase});
    if(old)return old.type===type&&old.input===input&&old.targetIndex===targetIndex&&old.readInput===readInput&&old.signal===signal
      &&(!old.operation&&!physical||old.operation&&physical&&old.operation.readScope===physical.readScope&&canonical(old.operation.descriptor)===canonical(physical.descriptor)
        &&old.operation.slashPlan?.closure===physical.slashPlan?.closure&&old.operation.slashPlan?.callback===physical.slashPlan?.callback&&old.operation.slashPlan?.type===physical.slashPlan?.type)&&prewaitCurrent(old)
      ?{ok:true,ticket:old.ticket,phase:old.phase}:prewaitRefusal('PREWAIT_REQUEST_ID_CONFLICT');
    if(activePrewait&&!['cancelled','failed','consumed'].includes(activePrewait.phase))return prewaitRefusal('PREWAIT_REQUEST_ALREADY_PENDING');
    const ctx=getContext();
    if(!Number.isSafeInteger(targetIndex)||targetIndex<0||targetIndex>=ctx.chat.length||targetIndex!==ctx.chat.length-1&&physical?.descriptor.route!=='swipe')return prewaitRefusal('PREWAIT_EXACT_TARGET_REQUIRED');
    const message=ctx.chat[targetIndex];
    if(['regenerate','swipe'].includes(type)&&message.is_user===true)return prewaitRefusal('PREWAIT_REGENERATE_TARGET_REJECTED');
    if(physical&&(physical.scope.targetIndex!==targetIndex||physical.scope.targetMessage!==message||physical.scope.targetSwipe!==(message.swipe_id??null)))return prewaitRefusal('PREWAIT_PHYSICAL_TARGET_MISMATCH');
    if(type==='auto'&&physical.scope.group===null)return prewaitRefusal('PREWAIT_AUTO_GROUP_REQUIRED');
    const refs=ctx.chat.map((m,i)=>({message:m,page:m.swipe_id??null,proof:canonical(liveProof(m,i,ctx)),source:canonical(m.extra?.[ID_KEY]??null),birth:!m.extra?.[ID_KEY]?births.get(m):null}));
    const ticket=Object.freeze({}),record={owner,requestId,type,input,targetIndex,readInput,signal,timeoutMs,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),
      target:canonical([ctx.groupId??null,ctx.characterId??null,ctx.characters?.[ctx.characterId]?.avatar??null]),refs,ticket,phase:'prepared',result:null,promise:null,waitingTerminal:readRequestTerminal?.()??null,operation:physical};
    if(!prewaitCurrent(record))return prewaitRefusal('PREWAIT_INPUT_OR_OWNER_EXPIRED');
    prewaitTickets.set(ticket,record);prewaitRequests.set(requestId,record);activePrewait=record;
    return {ok:true,ticket,phase:record.phase};
  }
  async function awaitNativePrewait(ticket){
    const record=prewaitTickets.get(ticket);
    if(!record||record.owner!==owner)return prewaitRefusal('PREWAIT_FOREIGN_TICKET');
    if(record.phase==='cancelled'||record.phase==='failed')return record.result??prewaitRefusal('PREWAIT_INPUT_OR_OWNER_EXPIRED');
    if(record.phase==='consumed')return prewaitRefusal('PREWAIT_NOT_READY_OR_CONSUMED');
    if(record.promise)return record.promise;
    if(record.phase!=='prepared'||!prewaitCurrent(record))return finishPrewait(record,'failed',prewaitRefusal('PREWAIT_INPUT_OR_OWNER_EXPIRED'));
    record.phase='waiting';
    record.promise=(async()=>{
      let timeout,stopAbort;
      const cancelled=new Promise(resolve=>{
        record.cancelWait=()=>resolve(prewaitRefusal('PREWAIT_CANCELLED'));
        timeout=setTimeout(()=>resolve(prewaitRefusal('PREWAIT_CONFIRMATION_TIMEOUT')),record.timeoutMs);
        if(record.signal){const signal=record.signal,fn=()=>resolve(prewaitRefusal('PREWAIT_CANCELLED'));signal.addEventListener('abort',fn,{once:true});stopAbort=()=>signal.removeEventListener('abort',fn);}
      });
      try{
        const confirmed=await Promise.race([waitForConfirmedRequest(record.type,{signal:record.signal,prewaitStill:()=>prewaitCurrent(record),prewaitTerminal:(session,terminal)=>attestPrewaitTerminal(record,session,terminal)}),cancelled]);
        if(record.phase==='cancelled')return record.result;
        if(!prewaitCurrent(record))return finishPrewait(record,'failed',prewaitRefusal('PREWAIT_INPUT_OR_OWNER_EXPIRED'));
        if(confirmed?.ok!==true)return finishPrewait(record,'failed',prewaitRefusal('PREWAIT_CONFIRMATION_REFUSED',{cause:confirmed}));
        record.phase='ready';return record.result={ok:true,code:'PREWAIT_CONFIRMED',ticket,confirmation:confirmed};
      }catch(error){return finishPrewait(record,'failed',prewaitRefusal('PREWAIT_CONFIRMATION_EXCEPTION',{reason:String(error.message)}));}
      finally{clearTimeout(timeout);stopAbort?.();record.cancelWait=null;}
    })();return record.promise;
  }
  function consumeNativePrewait(ticket){
    const record=prewaitTickets.get(ticket);
    if(!record||record.owner!==owner)return prewaitRefusal('PREWAIT_FOREIGN_TICKET');
    if(record.phase!=='ready')return prewaitRefusal('PREWAIT_NOT_READY_OR_CONSUMED');
    if(activePrewait!==record||!prewaitCurrent(record))return finishPrewait(record,'failed',prewaitRefusal('PREWAIT_INPUT_OR_OWNER_EXPIRED'));
    let operation;
    if(record.operation){
      operation=Object.freeze({});const root={active:true,started:false,...record.operation,signal:record.signal,member:{character:record.operation.scope.character,avatar:record.operation.scope.avatar}};root.root=root;
      nativeOperations.set(operation,root);queueMicrotask(()=>{if(root.active&&!root.started)endNativeOperation(root);});
    }
    return finishPrewait(record,'consumed',{ok:true,code:'PREWAIT_RELEASED_ONCE',type:record.type,targetIndex:record.targetIndex,...(operation?{operation}:{})});
  }
  function cancelNativePrewait(ticket){const r=prewaitTickets.get(ticket);if(!r||r.owner!==owner||['consumed','failed','cancelled'].includes(r.phase))return prewaitRefusal('PREWAIT_NOT_CANCELLABLE');return finishPrewait(r,'cancelled',prewaitRefusal('PREWAIT_CANCELLED'));}

  // Only this owner's confirmed native publication may finish an unsigned
  // reserved source. Keep its original proof/birth; never adopt a changed body
  // or replace any source already present when the operation was prepared.
  function attestPrewaitSourcePublication(cap,records,batchId){
    const pending=activePrewait;
    if(!pending||!['prepared','waiting'].includes(pending.phase)||pending.chat!==cap.chat||pending.metadata!==cap.metadata||pending.chatId!==cap.chatId)return;
    const i=pending.targetIndex,r=pending.refs[i],b=r?.birth,ctx=getContext(),id=ctx.chat[i]?.extra?.[ID_KEY],expected=records[i+1]?.extra?.[ID_KEY];
    const source=ctx.chatMetadata[LEDGER_KEY]?.records.find(x=>x.uid===id?.uid);
    if(!r||r.source!=='null'||r.confirmedSource||!b||births.get(r.message)!==b||ctx.chat[i]!==r.message||cap.refs[i]?.m!==r.message
      ||cap.refs[i]?.proof!==r.proof||canonical(liveProof(r.message,i,ctx))!==r.proof||canonical(b.proof)!==r.proof
      ||b.chat!==pending.chat||b.chatId!==pending.chatId||b.index!==i||id?.uid!==b.uid||id?.revision!==b.proof.revision
      ||canonical(id)!==canonical(expected)||source?.sourceEvent!==b.eventId||source?.committed!==true||source.retirement
      ||ctx.chatMetadata[LEDGER_KEY]?.receipt?.batchId!==batchId||verified!==ctx.chatMetadata[LEDGER_KEY]?.receipt?.digest)return;
    pending.pendingSource=Object.freeze({source:canonical(id),batchId});
  }

  const revisionHandles=new WeakMap(),revisionReceipts=new WeakMap(),durableRevisions=new WeakMap();
  const alive=()=>!dead&&isAlive()&&registry.active===owner&&host.deathReturnPromptProviderV1===provider;
  let nativeContinue=null;
  function nativeContinueScope(r,{body=false,variables=false}={}) {
    const c=getContext(),m=c.chat[r.index],p=messageProof(m);
    return nativeContinue===r&&r.phase!=='cancelled'&&r.phase!=='unknown'&&![...r.signals].some(signal=>signal.aborted)&&alive()&&nativeOperationCurrent(r.operation)
      &&host.document===r.page&&c.chat===r.chat&&c.chatMetadata===r.metadata&&c.getCurrentChatId()===r.chatId
      &&c.chat.length===r.index+1&&m===r.message&&(m.swipe_id??null)===r.oldProof.swipeId
      &&p.isUser===false&&p.isSystem===false&&!p.ignored&&p.narrator===r.oldProof.narrator
      &&m.extra?.[ID_KEY]?.uid===r.uid&&r.prefix.every((v,i)=>c.chat[i]===v.ref&&canonicalNativeMessage(v.ref,i)===v.bytes)
      &&(r.phase==='committed'||verified===r.ledgerDigest&&c.chatMetadata[LEDGER_KEY]===r.ledger&&r.ledger.receipt.digest===r.ledgerDigest&&r.ledger.revision===r.ledgerRevision)
      &&(body||p.revision===(r.newProof??r.oldProof).revision||nativeMVURevisionCurrent(r))
      &&(variables||canonical(m.variables)===r.oldVariables);
  }
  function nativeMVURevisionCurrent(r) {
    try {const entry=revisionHandles.get(r.mvuRevision);if(!entry||!entry.expected||entry.index!==r.index||entry.baseline!==inputBaseline||entry.oldSource.uid!==r.uid||entry.oldSource.revision!==r.newProof?.revision)return false;
      revisionCurrent(entry,true);return bodyStamp(r.message)===entry.expected;
    }catch{return false;}
  }
  function prepareNativeContinue(operation) {
    const op=nativeOperations.get(operation),ctx=getContext(),l=ctx.chatMetadata?.[LEDGER_KEY],index=ctx.chat.length-1,m=ctx.chat[index];
    if(!op||op.descriptor.route!=='Generate'||op.descriptor.type!=='continue'||!nativeOperationCurrent(op))throw Error('NATIVE_CONTINUE_OPERATION_UNPROVEN');
    if(m?.is_user===true||l?.pendingNarrative||m?.is_system===true)return null;
    if(nativeContinue&&['prepared','sealed'].includes(nativeContinue.phase))throw Error('NATIVE_CONTINUE_ALREADY_PENDING');
    validateLive(l,ctx);if(busy||unknownTransaction||externalExpectation||verified!==l.receipt.digest)throw Error('NATIVE_CONTINUE_LEDGER_UNCONFIRMED');
    const lease=acquireSourceLease(index),record=l.records.find(x=>x.uid===lease.uid),proof=messageProof(m);
    if(!lease.committed||record.uid!==l.frontierUid||l.currentState.sourceUid!==record.uid||record.retirement||!['ordinary','checkpoint'].includes(record.kind)
      ||proof.narrator||proof.ignored||proof.isUser||proof.isSystem||record.stateRevision!==l.currentState.stateRevision)throw Error('NATIVE_CONTINUE_TARGET_UNPROVEN');
    const r={phase:'prepared',signals:new Set(),operation:op,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),page:host.document,index,message:m,uid:lease.uid,
      oldProof:clone(proof),oldBody:m.mes,oldVariables:canonical(m.variables),oldRow:{is_user:false,is_system:false,swipe_id:proof.swipeId,extra:{[ID_KEY]:clone(m.extra[ID_KEY])},variables:{[proof.swipeId??0]:clone(m.variables?.[proof.swipeId??0])}},oldRecord:clone(record),base:clone(m.variables?.[m.swipe_id??0]?.stat_data),
      ledger:l,ledgerRevision:l.revision,ledgerDigest:l.receipt.digest,priorCommit:{...clone(l.receipt),ledgerRevision:l.revision},eventId:record.sourceEvent,prefix:ctx.chat.slice(0,index).map((ref,i)=>({ref,bytes:canonicalNativeMessage(ref,i)}))};
    completeOrdinaryState(r.base,record.timelineId,ctx.getCurrentChatId());
    const current=()=>{try{return nativeContinueScope(r,{body:r.phase==='prepared',variables:r.phase!=='prepared'});}catch{return false;}};
    r.current=current;r.view=Object.freeze({uid:r.uid,index:r.index,oldRevision:r.oldProof.revision,swipeId:r.oldProof.swipeId,base:clone(r.base),
      bindSignal(signal){if(!current()||signal?.aborted!==false||typeof signal.addEventListener!=='function')throw Error('NATIVE_CONTINUE_SIGNAL_UNPROVEN');r.signals.add(signal);},
      current,bindRequest(requestId){if(!current()||r.requestId&&r.requestId!==requestId)throw Error('NATIVE_CONTINUE_REQUEST_CHANGED');r.requestId=requestId;},
      readBase(){if(!current())throw Error('NATIVE_CONTINUE_BASE_EXPIRED');return clone(r.base);},
      replayState(ref){if(!current()||ref?.digest!=='sha256:'+digest(canonical(r.base))||ref.uid!==undefined&&ref.uid!==r.uid||ref.page!==undefined&&ref.page!==(r.oldProof.swipeId??0))throw Error('NATIVE_CONTINUE_REPLAY_BASE_UNPROVEN');return {ref:{uid:r.uid,page:r.oldProof.swipeId??0,digest:ref.digest},state:clone(r.base)};},
      text(text){if(!current()||r.phase!=='sealed'&&r.phase!=='committed'||text!==r.message.mes||!text.startsWith(r.oldBody))throw Error('NATIVE_CONTINUE_TEXT_UNPROVEN');return text.slice(r.oldBody.length);},
      seal(){if(!current()||!r.requestId)throw Error('NATIVE_CONTINUE_SEAL_EXPIRED');const p=messageProof(r.message);
        if(r.phase==='sealed'){if(canonical(p)!==canonical(r.newProof))throw Error('NATIVE_CONTINUE_SEAL_CHANGED');return true;}
        if(r.phase!=='prepared'||r.message.mes===r.oldBody||!r.message.mes.startsWith(r.oldBody)||!r.message.mes.slice(r.oldBody.length).trim())throw Error('NATIVE_CONTINUE_PREFIX_CHANGED');
        r.newProof=clone(p);r.phase='sealed';births.set(r.message,{chat:r.chat,chatId:r.chatId,index:r.index,uid:r.uid,eventId:r.eventId,type:'native-continue',proof:clone(p)});return true;},
      async complete(){
        if(r.phase==='unknown'||unknownTransaction)throw Error('NATIVE_CONTINUE_SAVE_UNKNOWN');
        const waited=await waitForConfirmedRequest('continue');if(!waited.ok)throw Error('NATIVE_CONTINUE_TERMINAL_UNCONFIRMED:'+(waited.reason??waited.code));
        const c=getContext(),l=c.chatMetadata?.[LEDGER_KEY],entry=l?.records.find(x=>x.uid===r.uid),p=messageProof(r.message);
        if(!current()||!l.nativeVersions?.[nativeVersionKey(r.uid,r.oldProof.revision,r.oldProof.swipeId)]||entry?.revision!==p.revision||r.message.extra[ID_KEY].revision!==p.revision||verified!==l.receipt.digest)throw Error('NATIVE_CONTINUE_COMMIT_UNPROVEN');
        const loaded=await verifyLoaded();if(!loaded.ok||!current())throw Error('NATIVE_CONTINUE_COMMIT_READBACK_UNCONFIRMED');return {ok:true,confirmed:true,layer:'server-readback',uid:r.uid,revision:p.revision};},
      cancel(){if(r.phase==='committed'||r.phase==='unknown')return false;r.phase='cancelled';return true;}});
    if(op.nativeContinuationUsed)throw Error('NATIVE_CONTINUE_OPERATION_REENTERED');op.nativeContinuationUsed=true;nativeContinue=r;return r.view;
  }
  function readNativeContinue(){return nativeContinue?.current()?nativeContinue.view:null;}
  function nativeContinuationLease(index) {
    const r=nativeContinue;if(!r||r.index!==index||r.phase!=='sealed'||!r.current())return null;
    const b=birth(index);return Object.freeze({schemaVersion:1,status:'reserved',committed:false,nativeContinuation:true,chatId:r.chatId,ownerLease:leaseId,
      uid:r.uid,eventId:b.eventId,revision:b.proof.revision,swipeId:b.proof.swipeId,isUser:false,isSystem:false,index});
  }
  function nativeContinuationSpan(source,endTime) {
    const r=nativeContinue;if(!r?.current()||!['sealed','committed'].includes(r.phase)||source.uid!==r.uid||source.revision!==r.newProof.revision)throw Error('NATIVE_CONTINUE_SPAN_UNPROVEN');
    return {source:{uid:r.uid,revision:source.revision,swipeId:source.swipeId},frontierUid:r.uid,
      baseEvidence:{frontierUid:r.uid,stateRevision:'sha256:'+digest(canonical(r.base)),baseTime:r.base.顶层.时间},
      span:{beforeUid:r.uid,beforeRevision:r.oldProof.revision,afterUid:r.uid,startTime:r.base.顶层.时间,endTime}};
  }
  function verifyNativeContinuationSpan(span,source) {
    try{return canonical(nativeContinuationSpan(source,span.endTime).span)===canonical(span);}catch{return false;}
  }
  function applyNativeContinuation(records,ledger) {
    const r=nativeContinue;if(!r||r.phase!=='sealed'||!r.current())return false;
    const old=ledger.records.find(x=>x.uid===r.uid),message=records[r.index+1],proof=messageProof(message);
    if(old.revision!==r.oldProof.revision||proof.revision!==r.newProof.revision||canonical(old)!==canonical(r.oldRecord))throw Error('NATIVE_CONTINUE_PREIMAGE_CHANGED');
    const key=nativeVersionKey(r.uid,r.oldProof.revision,r.oldProof.swipeId),versions=ledger.nativeVersions??(ledger.nativeVersions={});
    if(versions[key])throw Error('NATIVE_CONTINUE_VERSION_REENTERED');
    const previous=r.oldRecord.nativeContinuation?.previousRevision,baseKey=previous?nativeVersionKey(r.uid,previous,r.oldProof.swipeId):null;
    const baseBody=baseKey?nativeVersionBody(ledger,versions[baseKey]):'';if(!r.oldBody.startsWith(baseBody))throw Error('NATIVE_CONTINUE_BODY_LINEAGE_CHANGED');
    versions[key]={record:clone(r.oldRecord),message:clone(r.oldRow),body:{base:baseKey,text:r.oldBody.slice(baseBody.length)},priorCommit:clone(r.priorCommit),requestId:r.requestId,newRevision:proof.revision};
    old.nativeContinuation={version:1,requestId:r.requestId,previousRevision:r.oldProof.revision,baseStateRevision:r.oldRecord.stateRevision,baseTime:r.base.顶层.时间};
    old.revision=proof.revision;message.extra[ID_KEY]={uid:r.uid,revision:proof.revision};linkNativeContinuationRevision(records,ledger,{oldSource:r.oldRecord,newSource:old});return true;
  }
  async function completeNativeContinue(index,state) {
    const r=nativeContinue;if(!r?.current()||r.index!==index||r.phase!=='sealed')throw Error('NATIVE_CONTINUE_COMPLETION_UNPROVEN');
    const result=await transaction(api=>{
      if(typeof adapter.prepareNativeContinueState==='function')state=adapter.prepareNativeContinueState({records:api.records,index,state});
      const m=api.records[index+1],clock=stateProof(state,r.oldRecord.timelineId);completeOrdinaryState(state,clock.timelineId,r.chatId);
      m.variables[m.swipe_id??0]={...m.variables[m.swipe_id??0],stat_data:clone(state)};
      const record=api.ledger.records.find(x=>x.uid===r.uid);if(record.revision!==r.newProof.revision||clock.gameTime<r.base.顶层.时间)throw Error('NATIVE_CONTINUE_FINAL_STATE_UNPROVEN');
      record.kind='ordinary';record.gameTime=clock.gameTime;record.stateRevision='sha256:'+digest(canonical(state));
      api.ledger.currentState={gameTime:clock.gameTime,timelineId:clock.timelineId,stateRevision:record.stateRevision,sourceUid:r.uid,returnUid:null};
      adapter.finishNativeContinueState?.({records:api.records,ledger:api.ledger,source:record,state,previousVersion:{record:r.oldRecord,state:r.base}});
      return clone(record);
    },{operationStill:r.current});
    if(!result.ok){r.phase=unknownTransaction?'unknown':'cancelled';return result;}
    r.phase='committed';r.ledger=getContext().chatMetadata[LEDGER_KEY];return result;
  }

  function liveProof(message,index,ctx) {
    const nc=nativeContinue;if(nc?.index===index&&nc.message===message&&nc.current())return clone(nc.newProof??nc.oldProof);
    if(nc?.phase==='unknown'&&unknownTransaction?.cap?.chat===ctx.chat&&ctx.chat===nc.chat&&ctx.chatMetadata===nc.metadata&&ctx.getCurrentChatId()===nc.chatId
      &&message===nc.message&&index===nc.index&&ctx.chat.length===nc.index+1&&ctx.chatMetadata[LEDGER_KEY]===nc.ledger
      &&canonical(messageProof(message))===canonical(nc.newProof)&&nc.prefix.every((v,i)=>ctx.chat[i]===v.ref&&canonicalNativeMessage(v.ref,i)===v.bytes))return clone(nc.newProof);
    const id=message.extra?.[ID_KEY],ledger=ctx.chatMetadata?.[LEDGER_KEY];
    const r=ledger?.records.find(r=>r.uid===id?.uid)??ledger?.displaySources?.find(r=>r.uid===id?.uid);
    const birth=births.get(message),reserved=!id&&birth?.chat===ctx.chat&&birth.chatId===ctx.getCurrentChatId()&&birth.index===index?birth:null;
    try {
      const proof=messageProof(r?{...message,is_system:r.isSystem}:reserved?{...message,is_system:reserved.proof.isSystem}:message);
      if(!r||proof.revision===r.revision)return proof;
    }catch(e){if(index!==0)throw e;}
    if(index!==0||!r||r.swipeId===null||!Array.isArray(message.swipes)||typeof message.swipes[r.swipeId]!=='string')throw Error('first-message-selected-source-unproven');
    const source=messageProof({...message,is_system:r.isSystem,mes:message.swipes[r.swipeId]});
    if(source.revision!==r.revision)throw Error('first-message-selected-source-changed');
    return source;
  }
  function capture() {
    const ctx=getContext(), chatId=ctx?.getCurrentChatId?.();
    if(!alive()||!chatId||!Array.isArray(ctx.chat)||!ctx.chatMetadata) throw Error('ownership-unproven');
    const chat=ctx.chat, metadata=ctx.chatMetadata, slot=metadata[LEDGER_KEY], serialized=canonicalHostSnapshot(metadata,chat);
    const refs=chat.map((m,i)=>({m,page:m.swipe_id??null,extra:m.extra,variables:m.variables,selected:m.variables?.[m.swipe_id??0],proof:canonical(liveProof(m,i,ctx))}));
    const still=()=>{
      const now=getContext();
      return alive()&&now?.getCurrentChatId?.()===chatId&&now.chat===chat&&now.chatMetadata===metadata&&metadata[LEDGER_KEY]===slot
        &&now.chat.length===refs.length&&refs.every((r,i)=>now.chat[i]===r.m&&(r.m.swipe_id??null)===r.page&&r.m.extra===r.extra
          &&r.m.variables===r.variables&&r.m.variables?.[r.m.swipe_id??0]===r.selected&&canonical(liveProof(r.m,i,now))===r.proof)&&canonicalHostSnapshot(metadata,chat)===serialized;
    };
    const readOwnershipDiagnostics=()=>{
      const measure=read=>{try{return Boolean(read());}catch{return null;}};
      let now=null;try{now=getContext();}catch{}
      let originalSnapshot=null,currentSnapshot=null;
      try{originalSnapshot=JSON.parse(serialized);currentSnapshot=JSON.parse(canonicalHostSnapshot(now.chatMetadata,now.chat));}catch{}
      const sourceProofs=()=>refs.every((r,i)=>canonical(liveProof(r.m,i,now))===r.proof);
      return {
        ownerNotDisposed:!dead,scriptAlive:measure(()=>isAlive()),activeOwnerSame:measure(()=>registry.active===owner),providerSame:measure(()=>host.deathReturnPromptProviderV1===provider),
        contextAvailable:now!=null,chatIdSame:measure(()=>now.getCurrentChatId()===chatId),chatObjectSame:measure(()=>now.chat===chat),metadataObjectSame:measure(()=>now.chatMetadata===metadata),ledgerObjectSame:measure(()=>metadata[LEDGER_KEY]===slot),
        rowCountSame:measure(()=>now.chat.length===refs.length),rowObjectsSame:measure(()=>refs.every((r,i)=>now.chat[i]===r.m)),selectedPagesSame:measure(()=>refs.every(r=>(r.m.swipe_id??null)===r.page)),
        extraObjectsSame:measure(()=>refs.every(r=>r.m.extra===r.extra)),variablesObjectsSame:measure(()=>refs.every(r=>r.m.variables===r.variables)),selectedVariablesSame:measure(()=>refs.every(r=>r.m.variables?.[r.m.swipe_id??0]===r.selected)),sourceProofsSame:measure(sourceProofs),
        fullSnapshotSame:measure(()=>canonicalHostSnapshot(now.chatMetadata,now.chat)===serialized),
        metadataDataSame:originalSnapshot&&currentSnapshot?measure(()=>canonical(originalSnapshot.data.chat_metadata)===canonical(currentSnapshot.data.chat_metadata)):null,
        chatDataSame:originalSnapshot&&currentSnapshot?measure(()=>canonical(originalSnapshot.data.chat)===canonical(currentSnapshot.data.chat)):null,
        nativeTypesSame:originalSnapshot&&currentSnapshot?measure(()=>canonical(originalSnapshot.types)===canonical(currentSnapshot.types)):null
      };
    };
    return {ctx,chatId,chat,metadata,slot,refs,still,readOwnershipDiagnostics};
  }
  function refuse(reason) { return {schemaVersion:1,available:false,reason}; }
  function validateLive(ledger,ctx,allowBirths=false) {
    validateLedger(ledger);
    verifyBranchStore(ctx.chatMetadata,ledger);
    verifyReplayStore(ctx.chatMetadata,ledger,ctx);
    if(ledger.scheduleJournalDigest&&ledger.scheduleJournalDigest!=='sha256:'+digest(canonical(ctx.chatMetadata.死亡回归存档?.随机排期)))throw Error('schedule-journal-commit-changed');
    if(ledger.chatId!==ctx.getCurrentChatId()) throw Error('ledger-chat-mismatch');
    if(ledger.receipt?.confirmed!==true||ledger.receipt.layer!=='server-readback'||ledger.receipt.digest!==ledgerDigest(ledger)) throw Error('ledger-commit-unproven');
    const live=new Map(), sourceRecords=new Map([...ledger.records.filter(r=>r.visibility!=='virtual'),...(ledger.displaySources??[])].map(r=>[r.uid,r]));
    for(const message of ctx.chat) {
      const id=message.extra?.[ID_KEY];
      if(!id&&allowBirths) {
        const b=births.get(message);
        if(b?.chat===ctx.chat&&b.chatId===ctx.getCurrentChatId()&&canonical(b.proof)===canonical(liveProof(message,ctx.chat.indexOf(message),ctx)))continue;
      }
      if(!id||!sourceRecords.has(id.uid)||live.has(id.uid)) throw Error('unsigned-or-duplicate-live-message');
      const r=sourceRecords.get(id.uid), proof=liveProof(message,ctx.chat.indexOf(message),ctx);
      if(proof.revision!==r.revision||id.revision!==r.revision||proof.swipeId!==r.swipeId) {if(!allowBirths||nativeContinue?.message!==message||nativeContinue.phase!=='sealed'||!nativeContinue.current())throw Error('live-message-version-changed');}
      live.set(id.uid,message);
    }
    const critical=new Set(ledger.records.filter(r=>!r.retirement&&(r.kind==='death'||r.kind==='checkpoint')).map(r=>r.uid));
    for(const a of ledger.archives.filter(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)) ) {
      critical.add(a.anchor.source?.uid??a.anchor.messageUid);critical.add(a.frontierUid);
    }
    for(const r of ledger.records) if(r.kind==='return'&&r.restoreSourceUid) critical.add(r.restoreSourceUid);
    for(const id of critical) {
      if(sourceRecords.has(id)&&!live.has(id)&&id!==deletionPermit?.uid) throw Error('boundary-or-archive-source-deleted');
    }
    return live;
  }
  function resolveCurrent(ledger,ctx,live) {
    const mechanical=ledger.records.find(r=>r.uid===ledger.currentState.returnUid&&r.kind==='return');
    const sourceUid=ledger.currentState.sourceUid??mechanical?.restoreSourceUid;
    const message=live.get(sourceUid),state=message?.variables?.[message.swipe_id??0]?.stat_data;
    if(!message)throw Error('current-state-source-deleted-prefix-unproven');
    stateProof(state,ledger.currentState.timelineId);
    if(state.顶层.时间!==ledger.currentState.gameTime||'sha256:'+digest(canonical(state))!==ledger.currentState.stateRevision)throw Error('current-state-source-changed');
    return state;
  }
  function resolveArchive(archive,ctx) {
    const state=ctx.chatMetadata?.[archive.stateRef.backend]?.快照?.[archive.stateRef.key];
    completeAliveState(state,archive.timelineId);
    if(state.顶层.时间!==archive.gameTime||'sha256:'+digest(canonical(state))!==archive.stateRef.digest)throw Error('target-archive-state-changed');
    if(archive.anchor.type==='exact-snapshot'&&adapter.verifySnapshotProof?.({protocolReceipt:clone(archive.anchor.protocolReceipt),
      state:clone(producerStateForArchive(archive,state)),phase:'committed',archiveCertificate:clone(archive),
      snapshotSaveReceipt:archiveSaveReceipt(archive,ctx.chatMetadata[LEDGER_KEY])})!==true)throw Error('complete-snapshot-proof-unverified');
    return state;
  }
  function archiveSaveReceipt(archive,ledger) {
    if(verified!==ledger.receipt?.digest||!archive.commitOrder||archive.commitOrder.ledgerRevision>ledger.revision)
      throw Error('archive-readback-order-unproven');
    return {confirmed:true,layer:'server-readback',batchId:archive.commitOrder.batchId,ledgerRevision:archive.commitOrder.ledgerRevision,
      archiveId:archive.archiveId,stateRevision:archive.stateRef.digest,source:clone(archive.anchor.source??{
        uid:archive.anchor.messageUid,revision:archive.anchor.revision}),gameTime:archive.gameTime,verifiedLedgerDigest:ledger.receipt.digest};
  }
  // Non-recursive strict reader: same guard order as verifyArchiveCommitReceipt, returns clone copies only.
  function readArchiveCommitEvidenceInternal(receipt, archiveCertificate) {
    const cap=capture();validateLive(cap.slot,cap.ctx,true);
    if(busy||externalExpectation)throw Error('ledger-busy');
    const matches=cap.slot.archives.filter(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.archiveId===receipt?.archiveId);
    if(matches.length!==1)throw Error(matches.length===0?'archive-not-found':'archive-not-unique');
    const archive=matches[0];
    const state=cap.ctx.chatMetadata[archive.stateRef.backend]?.快照?.[archive.stateRef.key];
    completeAliveState(state,archive.timelineId);
    if(state.顶层.时间!==archive.gameTime)throw Error("archive-time-mismatch");
    if('sha256:'+digest(canonical(state))!==archive.stateRef.digest)throw Error('archive-state-changed');
    if(archive.completeCertificate?.sourceCompletion){
      const source=ledgerSourceVersion(cap.slot,archive.anchor.source.uid,archive.anchor.source.revision);
      const message=ledgerVersionMessage(cap.slot,source.uid,source.revision)??cap.chat.find(m=>m.extra?.[ID_KEY]?.uid===source.uid);
      verifySourceCompletionState(archive,source,message?.variables?.[message.swipe_id??0]?.stat_data,
        cap.slot.records.find(r=>r.kind==='return'&&r.deathUid===source.uid)??null);
    }
    const producerState=producerStateForArchive(archive,state);
    const snapshotSaveReceipt=archiveSaveReceipt(archive,cap.slot);
    if(canonical(receipt)!==canonical(snapshotSaveReceipt))throw Error('archive-commit-receipt-mismatch');
    if(archiveCertificate!==undefined&&canonical(archiveCertificate)!==canonical(archive))throw Error('archive-certificate-mismatch');
    if(!cap.still())throw Error('archive-readback-owner-changed');
    return {archive:clone(archive),state:clone(state),producerState:clone(producerState),snapshotSaveReceipt:clone(snapshotSaveReceipt)};
  }
  // Authoritative read of an already read-back archive; not a cold/provider completeness signal.
  function readArchiveCommitEvidence(receipt,options={}) {
    try { return {ok:true,...readArchiveCommitEvidenceInternal(receipt,options?.archiveCertificate)}; }
    catch(e){ return {ok:false,reason:String(e?.message||e)}; }
  }
  function readArchiveCommitEvidenceById(archiveId) {
    try {
      const cap=capture();validateLive(cap.slot,cap.ctx,true);
      const matches=cap.slot.archives.filter(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.archiveId===archiveId);
      if(matches.length!==1)throw Error('archive-not-unique');
      const receipt=archiveSaveReceipt(matches[0],cap.slot);
      return readArchiveCommitEvidence(receipt,{archiveCertificate:matches[0]});
    }catch(e){return {ok:false,reason:String(e.message)};}
  }
  // A committed producer verifier can call this without recursively resolving cold completeness.
  function verifyArchiveCommitReceipt(receipt) {
    try { readArchiveCommitEvidenceInternal(receipt,undefined); return true; } catch { return false; }
  }
  function readCommittedArchive(key) {
    const cap=capture();validateLive(cap.slot,cap.ctx,true);
    if(busy||externalExpectation||verified!==cap.slot.receipt.digest)throw Error('archive-readback-unproven');
    const matches=cap.slot.archives.filter(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.stateRef.key===key);
    if(matches.length!==1)throw Error('archive-readback-reference-unproven');
    const archive=matches[0],state=resolveArchive(archive,cap.ctx);
    const proof={archive:clone(archive),state:clone(state),snapshotSaveReceipt:archiveSaveReceipt(archive,cap.slot)};
    if(!cap.still())throw Error('archive-readback-owner-changed');
    return proof;
  }
  function readArchiveViewV1() {
    try {
      const cap=capture();validateLive(cap.slot,cap.ctx,true);
      if(busy||externalExpectation||unknownTransaction||verified!==cap.slot.receipt?.digest)throw Error('archive-view-owner-unconfirmed');
      const active=cap.slot.archives.filter(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore));
      const archives=active.map(archive=>{
        const evidence=readArchiveCommitEvidenceById(archive.archiveId);
        if(!evidence.ok)throw Error(evidence.reason);
        return {archiveId:archive.archiveId,gameTime:archive.gameTime,location:archive.location,timelineId:archive.timelineId,
          stateRevision:archive.stateRef.digest,anchorType:archive.anchor.type,
          initial:archive.anchor.type==='whole-message'&&archive.anchor.messageUid===cap.slot.records[0]?.uid,
          commit:clone(evidence.snapshotSaveReceipt)};
      });
      const pending=cap.slot.pendingNarrative,returned=cap.slot.records.find(r=>r.uid===cap.slot.currentState.returnUid&&r.kind==='return');
      if(!cap.still())throw Error('archive-view-owner-changed');
      return clone({version:1,available:true,confirmed:true,layer:'server-readback',chatId:cap.chatId,ownerLease:leaseId,
        ledgerRevision:cap.slot.revision,ledgerDigest:cap.slot.receipt.digest,
        returnTargetArchiveId:pending?.archiveId??returned?.targetArchiveId??null,archives});
    }catch(error){return {version:1,available:false,confirmed:false,reason:String(error.message)};}
  }
  const consumerReceiptKey='deathReturnConsumerResults';
  let consumerReturnExpectation=null;
  function consumerReturnLease(index) {
    const cap=capture(),l=cap.slot,live=validateLive(l,cap.ctx,true);
    const message=cap.chat[index],id=message?.extra?.[ID_KEY],d=l.displaySources?.find(row=>row.uid===id?.uid);
    if(!d)return null;
    const event=l.records.find(row=>row.uid===d.returnUid),death=l.records.find(row=>row.uid===event?.deathUid),proof=liveProof(message,index,cap.ctx);
    const expected=consumerReturnExpectation,ownSave=unknownTransaction&&expected&&expected.scope.slot===l
      &&unknownTransaction.cap.slot===l&&unknownTransaction.cap.chat===cap.chat&&unknownTransaction.cap.metadata===cap.metadata
      &&expected.sourceLease.index===index&&expected.sourceLease.uid===id?.uid&&expected.sourceLease.revision===id?.revision;
    if(externalExpectation||(unknownTransaction&&!ownSave)||verified!==l.receipt?.digest||d.retirement||!d.isSystem||d.isUser||d.ignored
      ||index!==cap.chat.length-1||message.extra?.回归存档点!==true||cap.chat.filter(row=>row.extra?.[ID_KEY]?.uid===d.uid).length!==1
      ||event?.kind!=='return'||event.committed!==true||event.uid!==l.frontierUid||event.uid!==l.currentState.returnUid
      ||event.restoreSourceUid!==d.uid||l.currentState.sourceUid!==d.uid||l.pendingNarrative?.returnUid!==event.uid||event.narrativeStatus!=='pending'
      ||death?.kind!=='death'||death.committed!==true||death.retirement||cap.chat[index-1]?.extra?.[ID_KEY]?.uid!==death.uid
      ||id.revision!==d.revision||proof.revision!==d.revision||proof.swipeId!==d.swipeId||!proof.isSystem||proof.isUser||proof.ignored)
      throw Error('consumer-return-display-unproven');
    const state=resolveCurrent(l,cap.ctx,live);completeAliveState(state,l.currentState.timelineId);
    if(event.gameTime!==l.currentState.gameTime||event.timelineId!==l.currentState.timelineId)throw Error('consumer-return-clock-changed');
    if(event.revision!==l.currentState.stateRevision&&!returnConsumerStateReceipt(l,event,d,message))throw Error('consumer-return-state-unconfirmed');
    if(!cap.still())throw Error('consumer-return-owner-changed');
    return Object.freeze({schemaVersion:1,status:'committed',committed:true,chatId:cap.chatId,ownerLease:leaseId,
      uid:d.uid,revision:d.revision,swipeId:d.swipeId,isUser:false,isSystem:true,index,sourceKind:'return-display',returnUid:event.uid,deathUid:death.uid});
  }
  function returnConsumerStateReceipt(l,event,display,message) {
    const receipt=consumerStore(message,display).receipt;
    return confirmedReturnConsumerRevision(event,display,receipt,l.currentState.stateRevision,l.revision)?receipt:null;
  }

  function consumerScope(sourceLease) {
    const cap=capture(),live=validateLive(cap.slot,cap.ctx,true);
    if(busy||externalExpectation||unknownTransaction||verified!==cap.slot.receipt?.digest
      ||sourceLease?.committed!==true||!checkSourceLease(sourceLease)||cap.slot.currentState.sourceUid!==sourceLease.uid)
      throw Error('consumer-source-owner-unconfirmed');
    const message=cap.chat[sourceLease.index];
    if(message?.extra?.[ID_KEY]?.uid!==sourceLease.uid||message.extra[ID_KEY].revision!==sourceLease.revision)
      throw Error('consumer-source-message-changed');
    resolveCurrent(cap.slot,cap.ctx,live);
    return {...cap,message,page:host.document};
  }
  function consumerStore(message,sourceLease) {
    const store=message.extra?.[consumerReceiptKey];
    if(store===undefined)return {version:1,sourceUid:sourceLease.uid,sourceRevision:sourceLease.revision,receipt:null};
    const row=store?.receipt;
    if(store?.version!==1||store.sourceUid!==sourceLease.uid||store.sourceRevision!==sourceLease.revision
      ||!row||!validId(row.operationId)||row.kind!=='owner-consumer-result-v1'
      ||row.source?.uid!==sourceLease.uid||row.source.revision!==sourceLease.revision||row.source.swipeId!==sourceLease.swipeId
      ||row.confirmed!==true||row.layer!=='server-readback'||row.committed!==true||typeof row.effectDelivered!=='boolean'
      ||!validId(row.batchId)||!Number.isSafeInteger(row.ledgerRevision)||!Number.isSafeInteger(row.baseLedgerRevision)
      ||!/^sha256:[a-f0-9]{64}$/.test(row.baseLedgerDigest??''))throw Error('consumer-receipt-store-invalid');
    if(row.effectAttempt!==undefined){
      const a=row.effectAttempt;
      if(a?.version!==1||!validId(a.attemptId)||!Number.isSafeInteger(a.sequence)||a.sequence<1
        ||!['attempting','not-dispatched','delivered'].includes(a.status)||a.commitBatchId!==row.batchId
        ||canonical(a.source)!==canonical(row.source)||a.claim?.batchId!==a.attemptId||!Number.isSafeInteger(a.claim?.ledgerRevision)
        ||a.status==='delivered'&&!row.effectDelivered||a.status!=='delivered'&&row.effectDelivered
        ||a.status==='not-dispatched'&&(a.ack?.confirmed!==true||!validId(a.ack.batchId)||!Number.isSafeInteger(a.ack.ledgerRevision)))
        throw Error('consumer-effect-attempt-invalid');
    }
    return clone(store);
  }
  function consumerStill(scope,sourceLease) {
    const ctx=getContext();return alive()&&host.document===scope.page&&scope.page?.documentElement===element
      &&ctx.chat===scope.chat&&ctx.chatMetadata===scope.metadata&&ctx.getCurrentChatId()===scope.chatId
      &&ctx.chat[sourceLease.index]===scope.message&&checkSourceLease(sourceLease)
      &&ctx.chatMetadata[LEDGER_KEY]?.currentState?.sourceUid===sourceLease.uid;
  }
  async function readConsumerResultV1({operationId,sourceLease,sourceUid}={}) {
    if(!validId(operationId))return {status:'not-committed',committed:false,effectDelivered:false,reason:'consumer-operation-id-required'};
    const checked=await verifyLoaded();
    if(!checked.ok)return {status:'unknown',committed:false,effectDelivered:false,reason:checked.reason};
    try {
      const cap=capture(),live=validateLive(cap.slot,cap.ctx,true);
      if(busy||externalExpectation||unknownTransaction||verified!==cap.slot.receipt?.digest)throw Error('consumer-read-owner-unconfirmed');
      const uid=sourceUid??sourceLease?.uid??cap.slot.currentState.sourceUid;
      if(uid!==cap.slot.currentState.sourceUid)throw Error('consumer-read-current-source-changed');
      const matches=cap.chat.filter(message=>message.extra?.[ID_KEY]?.uid===uid),record=cap.slot.records.find(row=>row.uid===uid)
        ??cap.slot.displaySources?.find(row=>row.uid===uid);
      if(matches.length!==1||!record||record.retirement)throw Error('consumer-read-source-not-unique');
      const message=matches[0],proof=liveProof(message,cap.chat.indexOf(message),cap.ctx),coordinates={uid,revision:record.revision,swipeId:record.swipeId};
      if(proof.revision!==record.revision||proof.swipeId!==record.swipeId
        ||sourceLease&&['uid','revision','swipeId'].some(key=>sourceLease[key]!==coordinates[key]))throw Error('consumer-read-source-coordinate-changed');
      resolveCurrent(cap.slot,cap.ctx,live);
      const saved=consumerStore(message,coordinates).receipt,row=saved?.operationId===operationId?saved:null;
      if(!cap.still())throw Error('consumer-read-owner-changed');
      if(saved&&!row)return {status:'unknown',committed:false,effectDelivered:false,reason:'consumer-receipt-superseded'};
      return row?{status:'committed',committed:true,effectDelivered:row.effectDelivered,receipt:clone(row)}
        :{status:'not-committed',committed:false,effectDelivered:false,confirmedAbsent:true};
    }catch(error){return {status:'unknown',committed:false,effectDelivered:false,reason:String(error.message)};}
  }
  async function commitConsumerResultV1({operationId,sourceLease,baseStateRevision,baseLedgerRevision,baseLedgerDigest,prepare,afterCommit}={}) {
    const refuse=(reason,status='not-committed')=>({status,committed:false,effectDelivered:false,reason});
    if(!validId(operationId)||!/^sha256:[a-f0-9]{64}$/.test(baseStateRevision??'')
      ||!Number.isSafeInteger(baseLedgerRevision)||!/^sha256:[a-f0-9]{64}$/.test(baseLedgerDigest??'')||typeof prepare!=='function'
      ||afterCommit!==undefined&&typeof afterCommit!=='function')return refuse('consumer-contract-required');
    if(unknownTransaction)return refuse('consumer-owner-save-unknown','unknown');
    const checked=await verifyLoaded();if(!checked.ok)return refuse(checked.reason,'unknown');
    let scope,store;
    try {
      scope=consumerScope(sourceLease);store=consumerStore(scope.message,sourceLease);
      const prior=store.receipt?.operationId===operationId?store.receipt:null;
      if(prior){
        if(prior.baseStateRevision!==baseStateRevision||prior.baseLedgerRevision!==baseLedgerRevision||prior.baseLedgerDigest!==baseLedgerDigest)return refuse('consumer-operation-binding-conflict');
        return {status:'committed',committed:true,effectDelivered:prior.effectDelivered,duplicate:true,receipt:clone(prior)};
      }
      if(scope.slot.currentState.stateRevision!==baseStateRevision||scope.slot.revision!==baseLedgerRevision||scope.slot.receipt.digest!==baseLedgerDigest)return refuse('consumer-preparation-baseline-changed');
    }catch(error){return refuse(String(error.message));}
    let preparedReceipt,committed;
    const expectation=sourceLease.sourceKind==='return-display'?{sourceLease,scope}:null;
    consumerReturnExpectation=expectation;
    try {committed=await transaction(api=>{
      if(!consumerStill(scope,sourceLease))throw Error('consumer-prepare-owner-changed');
      const beforeSource=canonical(messageProof(api.records[sourceLease.index+1]));
      // Trusted internal reducer only: this is the existing synchronous owner API,
      // not a sandbox for arbitrary callbacks or permission to invoke host effects.
      api.completeConsumerSource=(index,state,timelineId)=>{
        if(index!==sourceLease.index)throw Error('consumer-completion-index-changed');
        if(sourceLease.sourceKind!=='return-display')return api.completeSource(index,state,timelineId,'ordinary',birth(index).eventId);
        if(!consumerStill(scope,sourceLease))throw Error('consumer-return-completion-owner-changed');
        const clock=completeAliveState(state,timelineId);
        if(clock.gameTime!==scope.slot.currentState.gameTime||clock.timelineId!==scope.slot.currentState.timelineId)throw Error('consumer-return-completion-clock-changed');
        api.ledger.currentState={...api.ledger.currentState,stateRevision:'sha256:'+digest(canonical(state))};
        return api.ledger.currentState;
      };
      const value=prepare(api);
      if(value?.then)throw Error('consumer-prepare-must-be-synchronous');
      const result=clone(value??null);
      if(canonical(result).length>16384)throw Error('consumer-result-too-large');
      const record=api.records[sourceLease.index+1];
      if(record?.extra?.[ID_KEY]?.uid!==sourceLease.uid||canonical(messageProof(record))!==beforeSource
        ||api.ledger.currentState.sourceUid!==sourceLease.uid
        ||api.ledger.currentState.gameTime!==scope.slot.currentState.gameTime
        ||api.ledger.currentState.timelineId!==scope.slot.currentState.timelineId)throw Error('consumer-prepared-source-changed');
      const candidateContext={chat:api.records.slice(1),chatMetadata:api.records[0].chat_metadata};
      const live=new Map(candidateContext.chat.map(message=>[message.extra?.[ID_KEY]?.uid,message]));
      resolveCurrent(api.ledger,candidateContext,live);
      preparedReceipt={kind:'owner-consumer-result-v1',operationId,source:{uid:sourceLease.uid,revision:sourceLease.revision,swipeId:sourceLease.swipeId},
        baseStateRevision,baseLedgerRevision,baseLedgerDigest,resultStateRevision:api.ledger.currentState.stateRevision,batchId:api.batchId,ledgerRevision:api.ledger.revision+1,
        confirmed:true,layer:'server-readback',committed:true,effectRequested:typeof afterCommit==='function',effectDelivered:false,result,
        ...(typeof afterCommit==='function'?{effectAttempt:{version:1,attemptId:api.batchId,sequence:1,status:'attempting',commitBatchId:api.batchId,
          source:{uid:sourceLease.uid,revision:sourceLease.revision,swipeId:sourceLease.swipeId},claim:{batchId:api.batchId,ledgerRevision:api.ledger.revision+1}}}:{})};
      record.extra[consumerReceiptKey]={...clone(store),receipt:clone(preparedReceipt)};
      return {kind:'owner-consumer-result',operationId,receipt:clone(preparedReceipt)};
    },{operationStill:()=>consumerStill(scope,sourceLease)});
    }finally{if(!unknownTransaction&&consumerReturnExpectation===expectation)consumerReturnExpectation=null;}
    if(!committed.ok)return refuse(committed.reason,unknownTransaction?'unknown':'not-committed');
    const outcome={status:'committed',committed:true,effectDelivered:false,receipt:clone(committed.result.receipt)};
    if(typeof afterCommit!=='function')return outcome;
    return runConsumerEffect(scope,sourceLease,outcome.receipt,afterCommit);
  }
  function effectCoordinates(effect,receipt,strict) {
    return effect?.operationId===receipt.operationId&&effect.batchId===receipt.batchId&&effect.sourceUid===receipt.source.uid
      &&(!strict||(effect.attemptId===receipt.effectAttempt?.attemptId&&effect.sourceRevision===receipt.source.revision&&effect.swipeId===receipt.source.swipeId));
  }
  async function runConsumerEffect(scope,sourceLease,receipt,afterCommit,{strict=false}={}) {
    const outcome={status:'committed',committed:true,effectDelivered:false,receipt:clone(receipt)};
    const slot=getContext().chatMetadata[LEDGER_KEY],revision=receipt.effectAttempt.claim.ledgerRevision,batchId=receipt.effectAttempt.claim.batchId,hash=slot?.receipt?.digest;
    const still=()=>consumerStill(scope,sourceLease)&&getContext().chatMetadata[LEDGER_KEY]?.revision===revision
      &&getContext().chatMetadata[LEDGER_KEY]?.receipt?.batchId===batchId&&getContext().chatMetadata[LEDGER_KEY]?.receipt?.digest===hash&&verified===hash
      &&canonical(consumerStore(scope.message,sourceLease).receipt)===canonical(receipt);
    if(!still())return {...outcome,effectReason:'consumer-owner-changed-before-effect'};
    let effect;
    try { effect=await afterCommit(clone(receipt)); }
    catch(error){return {...outcome,effectReason:String(error.message)};}
    const delivered=effect?.confirmed===true&&effectCoordinates(effect,receipt,strict);
    const notDispatched=effect?.confirmed===false&&effect.dispatched===false&&effectCoordinates(effect,receipt,true);
    if(!delivered&&!notDispatched)return {...outcome,callbackObserved:true,effectReason:'consumer-effect-not-confirmed'};
    if(!still())return {...outcome,callbackObserved:true,effectReason:'consumer-owner-or-batch-changed-after-effect'};
    const acknowledged=await transaction(api=>{
      const record=api.records[sourceLease.index+1],saved=consumerStore(record,sourceLease),entry=saved.receipt;
      if(!still()||canonical(entry)!==canonical(receipt))throw Error('consumer-effect-receipt-changed');
      entry.effectDelivered=delivered;
      entry.effectAttempt.status=delivered?'delivered':'not-dispatched';
      entry.effectAttempt.ack={batchId:api.batchId,ledgerRevision:api.ledger.revision+1,confirmed:true};
      entry.effectReceipt={batchId:api.batchId,ledgerRevision:api.ledger.revision+1,confirmed:true,operationId:entry.operationId,
        sourceUid:sourceLease.uid,commitBatchId:entry.batchId,attemptId:entry.effectAttempt.attemptId,dispatched:delivered};
      record.extra[consumerReceiptKey]=saved;
      return {kind:'owner-consumer-effect-acknowledgement',operationId:entry.operationId,receipt:clone(entry)};
    },{operationStill:still});
    return acknowledged.ok?{status:'committed',committed:true,effectDelivered:delivered,receipt:clone(acknowledged.result.receipt)}
      :{...outcome,callbackObserved:true,effectReason:acknowledged.reason,effectAcknowledgement:unknownTransaction?'unknown':'not-committed'};
  }
  async function retryConsumerEffectV1({operationId,sourceLease,attemptId,afterCommit}={}) {
    const refuse=(reason,status='not-committed')=>({status,committed:false,effectDelivered:false,reason});
    if(!validId(operationId)||!validId(attemptId)||typeof afterCommit!=='function')return refuse('consumer-retry-contract-required');
    if(unknownTransaction)return refuse('consumer-owner-save-unknown','unknown');
    const checked=await verifyLoaded();if(!checked.ok)return refuse(checked.reason,'unknown');
    let scope,prior;
    try {
      scope=consumerScope(sourceLease);prior=consumerStore(scope.message,sourceLease).receipt;
      if(prior?.operationId!==operationId)return refuse('consumer-receipt-superseded','unknown');
      const a=prior.effectAttempt;
      if(prior.effectRequested!==true||prior.effectDelivered||!a||a.attemptId!==attemptId||a.status!=='not-dispatched'||a.ack?.confirmed!==true)
        return refuse('consumer-effect-not-retryable');
      if(!Number.isSafeInteger(a.sequence+1))return refuse('consumer-effect-sequence-exhausted');
    }catch(error){return refuse(String(error.message));}
    const before=scope.slot,revision=before.revision,batchId=before.receipt.batchId,hash=before.receipt.digest;
    const still=()=>consumerStill(scope,sourceLease)&&getContext().chatMetadata[LEDGER_KEY]?.revision===revision
      &&getContext().chatMetadata[LEDGER_KEY]?.receipt?.batchId===batchId&&getContext().chatMetadata[LEDGER_KEY]?.receipt?.digest===hash
      &&canonical(consumerStore(scope.message,sourceLease).receipt)===canonical(prior);
    const claimed=await transaction(api=>{
      if(!still())throw Error('consumer-retry-attempt-changed');
      const record=api.records[sourceLease.index+1],saved=consumerStore(record,sourceLease);
      if(canonical(saved.receipt)!==canonical(prior))throw Error('consumer-retry-receipt-changed');
      saved.receipt.effectAttempt={version:1,attemptId:api.batchId,sequence:prior.effectAttempt.sequence+1,status:'attempting',
        commitBatchId:prior.batchId,source:clone(prior.source),claim:{batchId:api.batchId,ledgerRevision:api.ledger.revision+1}};
      record.extra[consumerReceiptKey]=saved;
      return {kind:'owner-consumer-effect-claim',operationId,receipt:clone(saved.receipt)};
    },{operationStill:still});
    if(!claimed.ok)return refuse(claimed.reason,unknownTransaction?'unknown':'not-committed');
    const receipt=claimed.result.receipt,slot=getContext().chatMetadata[LEDGER_KEY];
    if(!consumerStill(scope,sourceLease)||slot.revision!==receipt.effectAttempt.claim.ledgerRevision
      ||slot.receipt.batchId!==receipt.effectAttempt.claim.batchId||verified!==slot.receipt.digest
      ||canonical(consumerStore(scope.message,sourceLease).receipt)!==canonical(receipt))
      return {status:'committed',committed:true,effectDelivered:false,receipt:clone(receipt),effectReason:'consumer-retry-claim-postimage-unconfirmed'};
    return runConsumerEffect(scope,sourceLease,receipt,afterCommit,{strict:true});
  }

  function getConsumerApiV1() {
    const view=readArchiveViewV1();if(!view.available)return view;
    const ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId(),page=host.document;
    const current=()=>alive()&&host.document===page&&page.documentElement===element
      &&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId;
    const unavailable=()=>({version:1,available:false,confirmed:false,reason:'consumer-api-owner-or-chat-changed'});
    const readPreparation=()=>{
      if(!current())return unavailable();
      try {
        const cap=capture();validateLive(cap.slot,cap.ctx,true);
        if(busy||externalExpectation||unknownTransaction||verified!==cap.slot.receipt?.digest)throw Error('consumer-owner-unconfirmed');
        const uid=cap.slot.currentState.sourceUid,indices=cap.chat.flatMap((message,index)=>message.extra?.[ID_KEY]?.uid===uid?[index]:[]);
        if(indices.length!==1)throw Error('consumer-current-source-not-unique');
        let sourceLease=consumerReturnLease(indices[0]);
        if(!sourceLease){rebuildBirthFromLedger(indices[0],cap.chat[indices[0]],'consumer-preparation');sourceLease=acquireSourceLease(indices[0]);}
        consumerScope(sourceLease);
        if(!current()||!cap.still())throw Error('consumer-preparation-owner-changed');
        return clone({version:1,available:true,chatId,ownerLease:leaseId,sourceLease,
          baseStateRevision:cap.slot.currentState.stateRevision,baseLedgerRevision:cap.slot.revision,baseLedgerDigest:cap.slot.receipt.digest});
      }catch(error){return {version:1,available:false,reason:String(error.message)};}
    };
    return Object.freeze({version:1,available:true,chatId,ownerLease:leaseId,current,
      readArchives:()=>current()?readArchiveViewV1():unavailable(),readPreparation,
      readResult:args=>current()?readConsumerResultV1(args):Promise.resolve({status:'unknown',committed:false,effectDelivered:false,reason:'consumer-api-owner-or-chat-changed'}),
      retryEffect:args=>current()?retryConsumerEffectV1(args):Promise.resolve({status:'not-committed',committed:false,effectDelivered:false,reason:'consumer-api-owner-or-chat-changed'}),
      commit:args=>current()?commitConsumerResultV1(args):Promise.resolve({status:'not-committed',committed:false,effectDelivered:false,reason:'consumer-api-owner-or-chat-changed'})});
  }
  function retainBranchBase() {
    const cap=capture(),l=cap.slot;
    if(!l||verified!==l.receipt?.digest||busy||unknownTransaction||externalExpectation)return;
    const last=l.records.find(r=>r.uid===l.frontierUid);
    if(!(last?.isUser||last?.kind==='return'))return;
    validateLive(l,cap.ctx);
    const base=captureBranchBase([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
    if(base&&cap.still())branchBase={base,chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,ledger:l,receipt:l.receipt.digest};
  }
  async function rerollHistoricalSource(operation,{targetUid,revision,swipeId,mode='regenerate',targetPage=null}={}) {
    const op=nativeOperations.get(operation),scope=op?.root?.scope;
    if(!op||!['swipe','Generate'].includes(op.descriptor.route)||!['swipe','regenerate'].includes(op.descriptor.type)||!nativeOperationCurrent(op))return {ok:false,status:'not-submitted',reason:'branch-native-operation-unproven'};
    if(busy||externalExpectation||unknownTransaction)return {ok:false,status:'not-submitted',reason:'branch-owner-pending'};
    let cap;
    try {
      cap=capture();validateLive(cap.slot,cap.ctx);
      if(verified!==cap.slot.receipt.digest)throw Error('branch-readback-unproven');
      const selected=cap.chat[scope.targetIndex];
      if(selected!==scope.targetMessage||selected?.extra?.[ID_KEY]?.uid!==targetUid||selected.extra[ID_KEY].revision!==revision||(selected.swipe_id??null)!==swipeId)throw Error('branch-native-target-changed');
      const prepared=prepareHistoricalBranch([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat],{targetUid,selectedRevision:revision,selectedSwipeId:swipeId,branchId:mint('branch'),batchId:mint('batch'),mode,targetPage});
      const beforeRecords=canonicalNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      beginBusy();
      const commit=async()=>{
        if(!cap.still()||!nativeOperationCurrent(op))throw Error('branch-owner-expired-before-save');
        const records=prepared.records,expected=prepared.expected;
        unknownTransaction={kind:'historical-branch',cap,expected,beforeRecords,result:{archivedBranchId:prepared.archivedBranchId,targetUid,mode}};
        let receipt;try{receipt=await persist({records:clone(records),still:cap.still,historicalBranch:true});}catch(error){lastFailure=String(error.message);}
        if(cap.still()&&(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected))receipt=await adapter.readback({records:clone(records),still:cap.still});
        if(!cap.still()||!nativeOperationCurrent(op))throw Error('branch-owner-expired-after-save');
        if(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected){
          if(receipt?.targetConfirmed&&canonicalNativeRecords(receipt.records)===beforeRecords)unknownTransaction=null;
          throw Error('branch-save-unconfirmed');
        }
        adapter.publishHistoricalBranch(cap.ctx,clone(records));validateLive(cap.metadata[LEDGER_KEY],cap.ctx);
        verified=cap.metadata[LEDGER_KEY].receipt.digest;inputBaseline=null;requestAdmission=null;branchBase=null;invalidateReturnContinue();unknownTransaction=null;lastFailure=null;
        const committedLedger=cap.metadata[LEDGER_KEY],resumeCurrent=()=>{const c=getContext();return alive()&&c.chat===cap.chat&&c.chatMetadata===cap.metadata&&c.getCurrentChatId()===cap.chatId&&c.chatMetadata[LEDGER_KEY]===committedLedger&&verified===committedLedger.receipt.digest&&canonicalNativeRecords([{chat_metadata:c.chatMetadata,user_name:'unused',character_name:'unused'},...c.chat])===prepared.expected;};
        return operationResult({ok:true,status:'committed',confirmed:true,archivedBranchId:prepared.archivedBranchId,targetUid,mode,resumeCurrent});
      };
      return adapter.withNativeSaveWindow?await adapter.withNativeSaveWindow(owner,commit,cap.still):await commit();
    }catch(error){lastFailure=String(error.message);return operationResult({ok:false,status:unknownTransaction?'unknown':'not-submitted',reason:lastFailure});}
    finally{if(busy)endBusy();}
  }
  const manualCapabilities=new WeakMap();let manualActive=null;
  async function commitManualRecords(cap,records,result){
    const expected=canonicalNativeRecords(records),beforeRecords=canonicalNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
    const commit=async()=>{
      if(!cap.still())throw Error('manual-owner-expired-before-save');
      unknownTransaction={kind:'historical-branch',cap,expected,beforeRecords,result};
      let receipt;try{receipt=await persist({records:clone(records),still:cap.still,historicalBranch:true});}catch(error){lastFailure=String(error.message);}
      if(cap.still()&&(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected))receipt=await adapter.readback({records:clone(records),still:cap.still});
      if(!cap.still())throw Error('manual-owner-expired-after-save');
      if(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected){
        if(receipt?.targetConfirmed&&canonicalNativeRecords(receipt.records)===beforeRecords)unknownTransaction=null;
        throw Error('manual-save-unconfirmed');
      }
      adapter.publishHistoricalBranch(cap.ctx,clone(records));validateLive(cap.metadata[LEDGER_KEY],cap.ctx);
      verified=cap.metadata[LEDGER_KEY].receipt.digest;unknownTransaction=null;lastFailure=null;
      inputBaseline=null;requestAdmission=null;branchBase=null;generation=null;invalidateReturnContinue();return {ok:true,confirmed:true,layer:'server-readback',...result};
    };
    return adapter.withNativeSaveWindow?await adapter.withNativeSaveWindow(owner,commit,cap.still):await commit();
  }
  const firstManualCapabilities=new WeakMap();let firstManualActive=null;
  function currentFirstManual(entry){
    try{
      const ctx=getContext(),message=ctx.chat[entry.index],ledger=ctx.chatMetadata[LEDGER_KEY];let b;
      try{b=birth(entry.index);}catch{
        const receipt=entry.sourceRevisionReceipt,revision=revisionReceipts.get(receipt);
        if(!revision||revision.birth!==births.get(message)||revision.requestId!==entry.requestId||revision.index!==entry.index||revision.message!==message
          ||!verifySourceRevisionHandoff(receipt,{requestId:entry.requestId,oldSource:revision.oldSource,newSource:revision.newSource}))return false;
        b=revision.birth;
      }
      return firstManualActive===entry&&entry.phase==='parsing'&&alive()&&host.document===entry.page
        &&ctx.chat===entry.chat&&ctx.chatMetadata===entry.metadata&&ctx.getCurrentChatId()===entry.chatId
        &&ctx.chat.length===entry.index+1&&message===entry.message&&(message.swipe_id??null)===entry.swipeId
        &&b.uid===entry.uid&&b.eventId===entry.eventId&&ledger===entry.ledger
        &&entry.prefix.every((p,i)=>ctx.chat[i]===p.message&&canonicalNativeMessage(p.message,i)===p.bytes);
    }catch{return false;}
  }
  async function beginFirstManualRecoveryV1(index,{acquireSource=false}={}){
    if(busy||externalExpectation||unknownTransaction||manualActive||firstManualActive
      ||acquireSource&&(activePrewait||nativeResponse&&!nativeResponse.operationEnded))throw Error('first-manual-owner-pending');
    const cap=capture(),page=host.document,message=cap.chat[index],previousBirth=message?births.get(message):null;
    if(index!==cap.chat.length-1||!message||message.extra?.[ID_KEY]||message.is_user||message.is_system
      ||!acquireSource&&message.variables?.[message.swipe_id??0]?.stat_data!==undefined
      ||cap.chat.slice(0,index).some(m=>!m.extra?.[ID_KEY]))throw Error('first-manual-source-unproven');
    let b=null,lease=null;
    if(!acquireSource){
      b=birth(index);lease=acquireSourceLease(index);
      if(lease.committed||lease.isUser||lease.isSystem||!['normal','regenerate'].includes(b.type)
        ||b.rebuilt||verified!==cap.slot?.receipt?.digest)throw Error('first-manual-birth-unproven');
      validateLive(cap.slot,cap.ctx,true);
    }
    const prefix={...cap.ctx,chat:cap.chat.slice(0,index)};
    resolveCurrent(cap.slot,prefix,validateLive(cap.slot,prefix));
    let roundRequestId=null;
    if(message.mes.includes('<定时输入>')){
      const blocks=[...message.mes.matchAll(/<定时输入>([\s\S]*?)<\/定时输入>/g)];
      if(blocks.length!==1)throw Error('first-manual-round-input-unproven');
      const data=JSON.parse(blocks[0][1]);if(!validId(data?.请求ID))throw Error('first-manual-round-id-unproven');roundRequestId=data.请求ID;
    }
    const records=encodeNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
    const sourceCurrent=()=>cap.still()&&host.document===page&&(acquireSource
      ?births.get(message)===previousBirth&&!activePrewait&&(!nativeResponse||nativeResponse.operationEnded)
      :birth(index)===b&&checkSourceLease(lease));
    beginBusy();
    let acquiredBirth=null,capability=null;
    try{
      if(!sourceCurrent())throw Error('first-manual-native-readback-unproven');
      const read=await adapter.readback({records:clone(records),still:sourceCurrent});
      if(!sourceCurrent()||read?.confirmed!==true||read.layer!=='server-readback'
        ||canonicalNativeRecords(read.records)!==canonicalNativeRecords(records))throw Error('first-manual-native-readback-unproven');
      const requestId=mint('timed-input');
      if(acquireSource){
        acquiredBirth={chat:cap.chat,chatId:cap.chatId,index,uid:mint('msg'),eventId:mint('event'),type:'manual-reparse',proof:liveProof(message,index,cap.ctx)};
        if(!sourceCurrent())throw Error('first-manual-source-changed-before-acquire');
        births.set(message,acquiredBirth);b=acquiredBirth;verified=cap.slot.receipt.digest;
      }
      capability=Object.freeze({kind:'private-first-manual-recovery'});const entry={phase:'parsing',requestId,roundRequestId,index,
        uid:b.uid,eventId:b.eventId,swipeId:message.swipe_id??null,message,chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,page:host.document,ledger:cap.slot,
        prefix:cap.chat.slice(0,index).map((message,i)=>({message,bytes:canonicalNativeMessage(message,i)})),baseCapture:null,acquiredBirth,previousBirth,
        nativeBaselineRecords:clone(records),committedPrefixRecords:clone(records.slice(0,-1))};
      firstManualActive=entry;firstManualCapabilities.set(capability,entry);
      entry.baseCapture=captureLedgerBase(getContext,owner,{reservedTailCapability:capability});
      inputBaseline={requestId,chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,batchId:cap.slot.receipt.batchId,
        candidates:[{frontierUid:cap.slot.frontierUid,...clone(cap.slot.currentState)}],issued:null};
      return capability;
    }catch(error){
      if(capability)closeFirstManualRecoveryV1(capability);
      else if(acquiredBirth&&births.get(message)===acquiredBirth){if(previousBirth)births.set(message,previousBirth);else births.delete(message);}
      throw error;
    }finally{endBusy();}
  }
  function readFirstManualRecoveryV1(capability){
    const entry=firstManualCapabilities.get(capability);if(!entry||!currentFirstManual(entry))throw Error('first-manual-capability-expired');
    return Object.freeze({requestId:entry.requestId,roundRequestId:entry.roundRequestId,index:entry.index,baseCapture:entry.baseCapture,
      sourceLease:acquireSourceLease(entry.index),nativeBaselineRecords:clone(entry.nativeBaselineRecords),committedPrefixRecords:clone(entry.committedPrefixRecords),
      current:()=>currentFirstManual(entry)});
  }
  function closeFirstManualRecoveryV1(capability){
    const entry=firstManualCapabilities.get(capability);if(!entry)return {ok:false,reason:'first-manual-capability-unproven'};
    const cleanupBirth=()=>{const currentBirth=births.get(entry.message);if(entry.acquiredBirth&&currentBirth?.uid===entry.uid&&currentBirth.eventId===entry.eventId
      &&currentBirth.chat===entry.chat&&currentBirth.chatId===entry.chatId&&currentBirth.index===entry.index&&!entry.message.extra?.[ID_KEY]){
      if(entry.previousBirth)births.set(entry.message,entry.previousBirth);else births.delete(entry.message);
    }};
    const pending=unknownTransaction;
    if(entry.acquiredBirth&&pending?.cap.chat===entry.chat&&pending.cap.metadata===entry.metadata
      &&pending.cap.refs[entry.index]?.m===entry.message)pending.firstManualCleanup=cleanupBirth;
    else cleanupBirth();
    entry.phase='closed';if(firstManualActive===entry)firstManualActive=null;
    if(inputBaseline?.requestId===entry.requestId)inputBaseline=null;
    return {ok:true,closed:true};
  }
  function currentManual(entry){
    try{const ctx=getContext(),message=ctx.chat[entry.index],journal=ctx.chatMetadata.deathReturnBranches?.manualPending;
      const born=births.get(message),signed=ctx.chatMetadata[LEDGER_KEY]?.records.find(r=>r.uid===entry.nextUid),proof=liveProof(message,entry.index,ctx);
      if(proof.revision!==(signed?.revision??born?.proof.revision)||proof.swipeId!==entry.swipeId)return false;
      return manualActive===entry&&entry.phase==='parsing'&&alive()&&ctx.chat===entry.chat&&ctx.chatMetadata===entry.metadata&&ctx.getCurrentChatId()===entry.chatId
        &&host.document===entry.page&&message===entry.message&&(message.swipe_id??null)===entry.swipeId&&ctx.chat.length>=entry.index+1
        &&journal?.id===entry.journal.id&&entry.prefix.every((p,i)=>ctx.chat[i]===p.message&&canonicalNativeMessage(p.message,i)===p.bytes)
        &&(message.extra?.[ID_KEY]?.uid===entry.nextUid||!message.extra?.[ID_KEY]&&births.get(message)?.uid===entry.nextUid);
    }catch{return false;}
  }
  async function beginCommittedManualRerollV1(index){
    if(busy||externalExpectation||unknownTransaction||manualActive||firstManualActive)throw Error('manual-owner-pending');
    const cap=capture();validateLive(cap.slot,cap.ctx);
    if(verified!==cap.slot.receipt.digest||index!==cap.chat.length-1)throw Error('manual-tail-readback-unproven');
    const requestId=mint('timed-input'),nextUid=mint('msg'),eventId=mint('event');
    const prepared=prepareManualReparse([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat],
      {index,branchId:mint('manual'),batchId:mint('batch'),requestId,nextUid,eventId});
    let roundRequestId=null;
    if(prepared.original.mes.includes('<定时输入>')){
      const blocks=[...prepared.original.mes.matchAll(/<定时输入>([\s\S]*?)<\/定时输入>/g)];
      if(blocks.length!==1)throw Error('manual-round-input-unproven');
      const data=JSON.parse(blocks[0][1]);if(!validId(data?.请求ID))throw Error('manual-round-id-unproven');roundRequestId=data.请求ID;
    }
    beginBusy();
    try{
      await commitManualRecords(cap,prepared.records,{manualStage:true,requestId});
      const ctx=getContext(),ledger=ctx.chatMetadata[LEDGER_KEY],baseCapture=captureLedgerBase(getContext,owner),source=clone(prepared.original),swipeId=source.swipe_id??null;
      delete source.extra?.[ID_KEY];
      for(const page of source.swipe_info??[])delete page.extra?.[ID_KEY];
      source.variables??=[];source.variables[swipeId??0]={stat_data:clone(baseCapture.base)};
      ctx.chat.push(source);
      const proof=messageProof({...source,is_system:false});
      const base=captureBranchBase(prepared.records);
      births.set(source,{chat:ctx.chat,chatId:ctx.getCurrentChatId(),index,uid:nextUid,eventId,type:'manual-reparse',proof,storyUid:prepared.journal.storyUid,branchBase:base,pendingBranch:null});
      inputBaseline={requestId,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),batchId:ledger.receipt.batchId,candidates:[{frontierUid:ledger.frontierUid,...clone(ledger.currentState)}],issued:null};
      const capability=Object.freeze({kind:'private-committed-manual-reparse'}),entry={phase:'parsing',requestId,roundRequestId,nextUid,eventId,index,swipeId,message:source,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),page:host.document,
        prefix:ctx.chat.slice(0,index).map((message,i)=>({message,bytes:canonicalNativeMessage(message,i)})),baseCapture,originalState:clone(prepared.original.variables[swipeId??0].stat_data),journal:prepared.journal,committedPrefixRecords:clone(prepared.records),capability};
      manualCapabilities.set(capability,entry);manualActive=entry;return capability;
    }finally{endBusy();}
  }
  function readCommittedManualRerollV1(capability){
    const entry=manualCapabilities.get(capability);if(!entry||!currentManual(entry))throw Error('manual-capability-expired');
    const current=()=>currentManual(entry),sourceLease=acquireSourceLease(entry.index);
    return Object.freeze({requestId:entry.requestId,roundRequestId:entry.roundRequestId,index:entry.index,sourceLease,baseCapture:entry.baseCapture,
      committedPrefixRecords:clone(entry.committedPrefixRecords),sourceText:entry.message.mes,current});
  }
  function readManualPhoneReplayV1(index,variables){
    try{
      const entry=manualActive,registration=element.__deathReturnFixedMVUObservation;
      if(!entry||index!==entry.index||!currentManual(entry)||!variables||typeof variables!=='object')throw Error('manual-phone-source-unproven');
      const token=registration?.providerModule?.readManualMVUOperationForClone?.(variables),op=operation(token);
      const actual=registration.operations.readOperation(op.actualRuntimeCapability);
      if(op.clone!==variables||op.index!==index||op.message!==entry.message||op.requestId!==entry.requestId||op.failed||op.ytSettled||actual?.stage!=='parsing')throw Error('manual-phone-event-unproven');
      const current=()=>{try{const now=operation(token);return currentManual(entry)&&now.clone===variables&&now.index===index&&now.message===entry.message
        &&now.requestId===entry.requestId&&now.actualRuntimeCapability===op.actualRuntimeCapability&&!now.failed&&!now.ytSettled
        &&registration.operations.readOperation(now.actualRuntimeCapability)?.stage==='parsing';}catch{return false;}};
      if(!current())throw Error('manual-phone-event-expired');
      const lease=acquireSourceLease(index);
      return Object.freeze({ok:true,requestId:entry.requestId,storyUid:entry.journal.storyUid,chatId:entry.chatId,timelineId:entry.baseCapture.sourceContext.timelineId,
        source:{uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId},baseState:clone(entry.baseCapture.base),originalState:clone(entry.originalState),current});
    }catch(error){return {ok:false,reason:String(error.message)};}
  }
  async function closeCommittedManualReroll(capability,restore){
    const entry=manualCapabilities.get(capability);
    if(entry&&currentManual(entry)&&!busy&&!externalExpectation&&unknownTransaction){
      const result=await reconcileUnknownTransaction();if(!result.ok)return {ok:false,status:'unknown',reason:result.reason??'manual-close-save-unconfirmed'};
      if(!getContext().chatMetadata.deathReturnBranches?.manualPending){entry.phase=result.manualRestored?'restored':'committed';manualActive=null;return result;}
    }
    if(!entry||!currentManual(entry)||busy||externalExpectation||unknownTransaction)return {ok:false,status:unknownTransaction?'unknown':'not-submitted',reason:'manual-close-source-unproven'};
    const ctx=getContext(),ledger=ctx.chatMetadata[LEDGER_KEY],committed=ledger.records.find(r=>r.uid===entry.nextUid);
    if(!restore&&!committed)return {ok:false,reason:'manual-result-not-committed'};
    if(committed&&committed.sourceEvent!==entry.eventId)return {ok:false,reason:'manual-result-source-event-changed'};
    const restoring=restore&&!committed;
    const cap=capture(),records=finishManualReparse([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat],
      {batchId:mint('batch'),restore:restoring,hidden:entry.message.is_system===true});
    beginBusy();
    try{const result=await commitManualRecords(cap,records,{manualRestored:restoring,manualCompleted:!restoring,requestId:entry.requestId});
      entry.phase=restoring?'restored':'committed';manualActive=null;return result;
    }catch(error){return {ok:false,status:unknownTransaction?'unknown':'not-submitted',reason:String(error.message)};}finally{endBusy();}
  }
  const abortCommittedManualRerollV1=capability=>closeCommittedManualReroll(capability,true);
  const completeCommittedManualRerollV1=capability=>closeCommittedManualReroll(capability,false);
  async function recoverCommittedManualRerollV1(){
    const ctx=getContext(),journal=ctx.chatMetadata?.deathReturnBranches?.manualPending;
    if(!journal||manualActive)return {ok:true,code:'NO_ABANDONED_MANUAL_REPARSE'};
    if(busy||externalExpectation||unknownTransaction)return {ok:false,reason:'manual-recovery-owner-pending'};
    const cap=capture();validateLive(cap.slot,cap.ctx);
    const expected=encodeNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
    const read=await adapter.readback({records:expected,still:cap.still});
    if(!cap.still()||read?.confirmed!==true||read.layer!=='server-readback'||canonicalNativeRecords(read.records)!==canonicalNativeRecords(expected))return {ok:false,reason:'manual-recovery-readback-unproven'};
    const committed=cap.slot.records.find(r=>r.uid===journal.nextUid&&r.sourceEvent===journal.eventId);
    const records=finishManualReparse(expected,{batchId:mint('batch'),restore:!committed});beginBusy();
    try{return await commitManualRecords(cap,records,{manualRecovered:true,manualRestored:!committed});}
    catch(error){return {ok:false,status:unknownTransaction?'unknown':'not-submitted',reason:String(error.message)};}finally{endBusy();}
  }
  async function deleteNativeTailV1({fromIndex,chat,metadata,chatId,sources}={}){
    if(busy||externalExpectation)return {ok:false,status:'not-submitted',reason:'delete-owner-pending'};
    if(unknownTransaction){
      const pending=unknownTransaction;
      if(pending.result?.nativeDelete!==true||pending.result.fromIndex!==fromIndex||pending.cap.chat!==chat||pending.cap.metadata!==metadata||pending.cap.chatId!==chatId
        ||!Array.isArray(sources)||canonical(sources)!==canonical(pending.result.sources))return {ok:false,status:'unknown',reason:'delete-owner-save-unknown'};
      const reconciled=await reconcileUnknownTransaction();
      if(reconciled.confirmed===true)return reconciled;
      if(!reconciled.ok||unknownTransaction)return {ok:false,status:'unknown',reason:reconciled.reason??'delete-owner-save-unconfirmed'};
    }
    let cap;
    try{
      cap=capture();validateLive(cap.slot,cap.ctx);
      if(verified!==cap.slot.receipt.digest||chat!==cap.chat||metadata!==cap.metadata||chatId!==cap.chatId
        ||!Number.isSafeInteger(fromIndex)||fromIndex<=0||fromIndex>=cap.chat.length||!Array.isArray(sources)
        ||sources.length!==cap.chat.length-fromIndex)throw Error('delete-request-source-unproven');
      for(let i=0;i<sources.length;i++){
        const message=cap.chat[fromIndex+i],id=message.extra?.[ID_KEY],source=sources[i];
        if(!id||source.uid!==id.uid||source.revision!==id.revision||source.swipeId!==(message.swipe_id??null))throw Error('delete-request-version-changed');
      }
      const target=sources[0],prepared=prepareHistoricalDelete([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat],
        {targetUid:target.uid,revision:target.revision,swipeId:target.swipeId,fromIndex,branchId:mint('branch'),batchId:mint('batch')});
      const beforeRecords=canonicalNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      beginBusy();
      const commit=async()=>{
        if(!cap.still())throw Error('delete-owner-expired-before-save');
        const records=prepared.records,expected=prepared.expected,result={nativeDelete:true,fromIndex,sources:clone(sources),removedUids:prepared.removedUids,archivedBranchId:prepared.archivedBranchId};
        unknownTransaction={kind:'historical-branch',cap,expected,beforeRecords,result};
        let receipt;try{receipt=await persist({records:clone(records),still:cap.still,historicalBranch:true});}catch(error){lastFailure=String(error.message);}
        if(cap.still()&&(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected))receipt=await adapter.readback({records:clone(records),still:cap.still});
        if(!cap.still())throw Error('delete-owner-expired-after-save');
        if(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected){
          if(receipt?.targetConfirmed&&canonicalNativeRecords(receipt.records)===beforeRecords)unknownTransaction=null;
          throw Error('delete-save-unconfirmed');
        }
        adapter.publishHistoricalBranch(cap.ctx,clone(records));validateLive(cap.metadata[LEDGER_KEY],cap.ctx);
        verified=cap.metadata[LEDGER_KEY].receipt.digest;inputBaseline=null;requestAdmission=null;branchBase=null;generation=null;
        invalidateReturnContinue();unknownTransaction=null;lastFailure=null;
        manualDeletion={chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,length:fromIndex,digest:verified};
        return operationResult({ok:true,status:'committed',confirmed:true,layer:'server-readback',...result});
      };
      return adapter.withNativeSaveWindow?await adapter.withNativeSaveWindow(owner,commit,cap.still):await commit();
    }catch(error){lastFailure=String(error.message);return operationResult({ok:false,status:unknownTransaction?'unknown':'not-submitted',reason:lastFailure});}
    finally{if(busy)endBusy();}
  }
  function readSwipeChoices(index){const cap=capture();validateLive(cap.slot,cap.ctx);if(verified!==cap.slot.receipt.digest)throw Error('branch-readback-unproven');const m=cap.chat[index],id=m?.extra?.[ID_KEY];return id?readBranchChoices(cap.metadata,cap.slot,id.uid,id.revision,m.swipe_id??null):[];}
  function readBranches(){const cap=capture();validateLive(cap.slot,cap.ctx);if(verified!==cap.slot.receipt.digest)throw Error('branch-readback-unproven');return readHistoricalBranches(cap.metadata,cap.slot);}
  function provider(request) {
    try {
      if(!alive()) return refuse('owner-not-live');
      if(busy||externalExpectation||unknownTransaction) return refuse('ledger-transaction-pending');
      const cap=capture(), ledger=cap.slot;
      if(!ledger||verified!==ledger.receipt?.digest) return refuse('ledger-not-readback-verified');
      const live=validateLive(ledger,cap.ctx), before=canonical(ledger),currentState=resolveCurrent(ledger,cap.ctx,live);
      if(ledger.records.at(-1)?.kind==='death')return refuse('death-return-not-committed');
      if(request?.schemaVersion!==1||request.chatId!==cap.chatId||!['normal','regenerate','continue'].includes(request.type)||!Array.isArray(request.request)) return refuse('request-mode-or-chat-invalid');
      const requestIds=new Set();
      for(const q of request.request) {
        const m=live.get(q.uid), r=ledger.records.find(r=>r.uid===q.uid)??ledger.displaySources?.find(r=>r.uid===q.uid);
        if(!m||!r||requestIds.has(q.uid)||q.revision!==r.revision||q.swipeId!==r.swipeId||q.isUser!==r.isUser||q.isSystem
          ||q.ignored!==r.ignored||q.narrator!==r.narrator||typeof q.mes!=='string'||m.is_system===true) return refuse('request-source-certificate-mismatch');
        requestIds.add(q.uid);
      }
      if(ledger.pendingNarrative)completeAliveState(currentState,ledger.currentState.timelineId);
      const mechanicalSources=new Set();
      for(const r of ledger.records){
        if(r.retirement||r.kind!=='checkpoint'||r.visibility!=='system-filtered'||!r.isSystem||r.isUser||r.ignored
          ||r.sourceEvent!==ledger.genesis.eventId)continue;
        const m=live.get(r.uid),a=ledger.archives.find(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.anchor.type==='whole-message'
          &&a.anchor.messageUid===r.uid&&a.anchor.revision===r.revision&&a.createdAfterUid===r.uid&&a.frontierUid===r.uid
          &&a.gameTime===r.gameTime&&a.timelineId===r.timelineId);
        const state=m?.variables?.[m.swipe_id??0]?.stat_data;
        if(!m?.extra?.回归存档点||!a||!state||r.stateSourceUid!==r.uid||'sha256:'+digest(canonical(state))!==r.stateRevision)continue;
        completeAliveState(state,r.timelineId);mechanicalSources.add(r.uid);
      }
      const proof=projectProviderCertificate({ledger,live,request:request.request,leaseId,currentState,resolveArchive:a=>resolveArchive(a,cap.ctx),
        mechanicalSources,filteredEvidence:r=>adapter.readFilteredPreprocessingEvidence?.(r,cap.ctx)});
      if(!cap.still()||canonical(cap.slot)!==before) return refuse('provider-source-changed');
      return proof;
    } catch(e) { return refuse(String(e.message)); }
  }
  function readEffectiveHistoryV1() {
    try {
      const cap=capture(),ledger=cap.slot;
      if(busy||externalExpectation||unknownTransaction||verified!==ledger?.receipt?.digest)throw Error('effective-history-readback-unproven');
      validateLive(ledger,cap.ctx);
      const request=[];
      for(let index=0;index<cap.chat.length;index++){
        const message=cap.chat[index],id=message.extra?.[ID_KEY];
        if(message.is_system===true)continue;
        const record=ledger.records.find(r=>r.uid===id?.uid);
        if(!record||record.retirement||record.isSystem||record.ignored)continue;
        const proof=liveProof(message,index,cap.ctx);
        request.push({uid:id.uid,revision:proof.revision,swipeId:proof.swipeId,mes:proof.sourceMes,isUser:proof.isUser,isSystem:proof.isSystem,ignored:proof.ignored,narrator:proof.narrator});
      }
      const proof=provider({schemaVersion:1,chatId:cap.chatId,type:'normal',request});
      if(proof.available!==true)throw Error(proof.reason??'effective-history-provider-unavailable');
      const result=projectEffectiveHistoryV1(proof);
      if(!cap.still())throw Error('effective-history-owner-changed');
      return result;
    }catch(error){return {ok:false,reason:String(error.message)};}
  }
  function validateConfirmedOpeningPrefix(ledger,ctx,index) {
    if(!ledger||ledger!==ctx.chatMetadata?.[LEDGER_KEY]||!Number.isSafeInteger(ledger.revision)||ledger.revision<1
      ||ledger.genesis?.kind!=='new-opening-confirmation'||ledger.receipt?.confirmed!==true
      ||ledger.receipt.layer!=='server-readback'||ledger.receipt.digest!==ledgerDigest(ledger)
      ||ledger.pendingNarrative||!Number.isSafeInteger(index)||index!==ctx.chat.length-1
      ||ledger.records.length!==index||!ledger.records.length
      ||ledger.records.some(r=>r.kind!=='checkpoint'||r.retirement)) throw Error('confirmed-genesis-prefix-unproven');
    for(let i=0;i<index;i++) {
      const message=ctx.chat[i],record=ledger.records[i],proof=messageProof(message),id=message.extra?.[ID_KEY];
      if(!message||proof.revision!==record.revision||proof.isUser!==record.isUser||proof.isSystem!==record.isSystem
        ||proof.ignored!==record.ignored||(id&& (id.uid!==record.uid||id.revision!==record.revision)))
        throw Error('confirmed-genesis-prefix-message-mismatch');
    }
    return true;
  }
  function reserveOpeningBirth({index,ledger,genesis,digest:expectedDigest,revision,chat,metadata,chatId}={}) {
    const ctx=getContext(),message=ctx.chat[index];
    if(!alive()||chat!==ctx.chat||metadata!==ctx.chatMetadata||chatId!==ctx.getCurrentChatId()
      ||ledger!==metadata?.[LEDGER_KEY]||revision!==ledger?.revision||expectedDigest!==ledger?.receipt?.digest
      ||genesis!==ledger?.genesis?.eventId||!message||message.extra?.[ID_KEY]||message.is_user||message.is_system)
      throw Error('opening-birth-scope-unproven');
    validateConfirmedOpeningPrefix(ledger,ctx,index);
    const previous=births.get(message);
    if(previous){if(previous.chat!==chat||previous.chatId!==chatId||canonical(previous.proof)!==canonical(messageProof(message)))throw Error('reserved-source-changed');return openingBirthTickets.get(previous.openingTicket)??null;}
    const birth={chat,chatId,index,uid:mint('msg'),eventId:mint('event'),type:'confirmed-opening',proof:messageProof(message)};
    const ticket=Object.freeze({});birth.openingTicket=ticket;births.set(message,birth);
    openingBirthTickets.set(ticket,{chat,metadata,chatId,index,ledger,revision,genesis, digest:expectedDigest,
      prefix:canonicalHostSnapshot(metadata,chat.slice(0,index)),message,proof:canonical(birth.proof)});
    return ticket;
  }
  async function reselectOpening() {
    if(busy||externalExpectation||unknownTransaction)return {ok:false,status:'not-submitted',reason:'ledger-transaction-pending'};
    let cap;
    try{
      cap=capture();validateLive(cap.slot,cap.ctx);
      if(verified!==cap.slot.receipt?.digest){
        const page=host.document;
        const loaded=await verifyLoaded();
        if(loaded.ok!==true)throw Error('opening-reselect-owner-unconfirmed:'+(loaded.reason??loaded.code??'readback-failed'));
        if(host.document!==page||!cap.still())throw Error('opening-reselect-source-changed');
      }
      if(verified!==cap.slot.receipt?.digest)throw Error('opening-reselect-owner-unconfirmed');
      const records=adapter.prepareOpeningReselect(cap.ctx);
      const expected=canonicalNativeRecords(records),beforeRecords=canonicalNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      beginBusy();
      const operation=async()=>{
        if(!cap.still())throw Error('opening-reselect-source-changed');
        unknownTransaction={kind:'opening-reselect',cap,expected,beforeRecords,result:{openingReselected:true}};
        let receipt=await persist({records:clone(records),still:cap.still,openingReselect:true});
        if(cap.still()&&(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected))
          receipt=await adapter.readback({records:clone(records),still:cap.still});
        if(!cap.still())throw Error('opening-reselect-ownership-changed');
        if(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected){
          if(receipt?.targetConfirmed&&canonicalNativeRecords(receipt.records)===beforeRecords)unknownTransaction=null;
          throw Error('opening-reselect-readback-unconfirmed');
        }
        adapter.publishOpeningReselect(cap.ctx,clone(records));
        verified=null;inputBaseline=null;requestAdmission=null;unknownTransaction=null;lastFailure=null;invalidateReturnContinue();
        return operationResult({ok:true,status:'committed',confirmed:true,layer:'server-readback',openingReselected:true});
      };
      return adapter.withNativeSaveWindow?await adapter.withNativeSaveWindow(owner,operation,cap.still):await operation();
    }catch(error){lastFailure=String(error.message);return operationResult({ok:false,status:unknownTransaction?'unknown':'not-submitted',reason:lastFailure});}
    finally{if(busy)endBusy();}
  }

  async function transaction(mutate,options={}) {
    if(busy||externalExpectation||unknownTransaction) return {ok:false,reason:'ledger-transaction-pending'};
    if(nativePromptPreviewWait){
      try{
        const ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId(),page=host.document;
        const current=()=>alive()&&host.document===page&&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId;
        const waiting=nativePromptPreviewWait(current),ready=waiting?.then?await waiting:waiting;
        if(ready!==true||!current())throw Error('native-preview-source-changed-before-capture');
      }catch(error){lastFailure=String(error.message);return {ok:false,reason:lastFailure};}
      if(busy||externalExpectation||unknownTransaction)return {ok:false,reason:'ledger-transaction-pending'};
    }
    let cap;
    try { cap=capture(); } catch(error) { lastFailure=String(error.message);return {ok:false,reason:lastFailure}; }
    const priorStill=cap.still;cap.still=()=>priorStill()&&(!options.operationStill||options.operationStill());
    beginBusy();
    try {
      const operation=()=>transactionInNativeWindow(mutate,options,cap);
      return adapter.withNativeSaveWindow ? await adapter.withNativeSaveWindow(owner,operation,cap.still) : await operation();
    } catch(error) {lastFailure=String(error.message);return operationResult({ok:false,reason:lastFailure});}
    finally {endBusy();}
  }
  async function transactionInNativeWindow(mutate,{genesis=null,prepareBatch=null,operationStill=null,readbackContract=null,openingGenesisAppend=null}={},cap) {
    let persistenceReason=null,readbackReason=null;
    try {
      if(!cap.still())throw Error('ownership-changed-before-native-save-window');
      const opening=openingGenesisAppend&&openingBirthTickets.get(openingGenesisAppend);
      if(!genesis) {
        if(opening) {
          if(opening.chat!==cap.chat||opening.metadata!==cap.metadata||opening.chatId!==cap.chatId||opening.ledger!==cap.slot
            ||opening.index!==cap.chat.length-1||opening.revision!==cap.slot.revision||opening.digest!==cap.slot.receipt?.digest
            ||opening.prefix!==canonicalHostSnapshot(cap.metadata,cap.chat.slice(0,opening.index))
            ||opening.proof!==canonical(messageProof(cap.chat[opening.index]))) throw Error('opening-birth-ticket-expired');
          validateConfirmedOpeningPrefix(cap.slot,cap.ctx,opening.index);
        } else validateLive(cap.slot,cap.ctx,true);
      }
      else if((cap.slot&&genesis.replacesLedger!==cap.slot)||!adapter.verifyGenesis(genesis,cap.ctx)) throw Error('new-opening-source-unproven');
      const batchId=mint('batch');
      const ledger=genesis?{schemaVersion:1,chatId:cap.chatId,revision:0,genesis:{kind:'new-opening-confirmation',eventId:genesis.eventId},records:[],archives:[],frontierUid:null,pendingNarrative:null,currentState:null}:clone(cap.slot);
      if(!Number.isSafeInteger(ledger.revision+1)) throw Error('ledger-revision-exhausted');
      const records=encodeNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      if(opening) for(let i=0;i<opening.index;i++) {
        const message=records[i+1],record=ledger.records[i];
        if(!message.extra?.[ID_KEY]) message.extra={...message.extra,[ID_KEY]:{uid:record.uid,revision:record.revision}};
      }
      applyNativeContinuation(records,ledger);
      if(prepareBatch) prepareBatch(records);
      const api={ledger,records,batchId,sign(index,state,timelineId,kind,sourceEvent){
        const message=records[index+1], old=message.extra?.[ID_KEY];
        if(old) throw Error('source-already-signed');
        const rawSource=adapter.sourceForSigning?.(message,index,Boolean(genesis))??message;
        const reserved=genesis?null:birth(index),source=reserved?{...rawSource,is_system:reserved.proof.isSystem}:rawSource;
        if(reserved&&reserved.eventId!==sourceEvent)throw Error('reserved-source-event-mismatch');
        if(reserved&&canonical(messageProof(source))!==canonical(reserved.proof))throw Error('reserved-source-revision-mismatch');
        const r=appendMessage(ledger,{message:source,uid:reserved?.uid??mint('msg'),state,timelineId,kind,sourceEvent});
        if(reserved?.storyUid)r.storyUid=reserved.storyUid;
        if(reserved?.branchBase)attachBranchBase(records,ledger,r,reserved.branchBase,reserved.pendingBranch);
        const undo=records[0].chat_metadata.deathReturnRegenerateUndo;
        if(undo&&undo.sourceUid!==r.uid){delete records[0].chat_metadata.deathReturnRegenerateUndo;delete ledger.regenerateUndoDigest;pruneReplay(records[0].chat_metadata,ledger);}
        message.extra={...message.extra,[ID_KEY]:{uid:r.uid,revision:r.revision}};return r;
      },completeSource(index,state,timelineId,kind,sourceEvent){
        const message=records[index+1],id=message.extra?.[ID_KEY];
        if(!id)return api.sign(index,state,timelineId,kind,sourceEvent);
        const b=birth(index);
        const signed=ledger.records.find(r=>r.uid===id.uid);
        const source=signed?{...message,is_system:signed.isSystem}:message;
        if(b.eventId!==sourceEvent||b.uid!==id.uid||verified!==cap.slot?.receipt?.digest
          ||canonical(b.proof)!==canonical(messageProof(source)))throw Error('committed-endpoint-owner-or-birth-unproven');
        if(nativeContinue?.phase==='sealed'&&nativeContinue.uid===id.uid&&nativeContinue.current()){
          const clock=stateProof(state,timelineId);if(clock.gameTime<nativeContinue.base.顶层.时间||!['ordinary','death'].includes(kind))throw Error('native-continue-endpoint-clock-unproven');
          if(kind==='death')signed.deathTransition={fromKind:'ordinary',priorStateRevision:nativeContinue.oldRecord.stateRevision,priorCommit:{ledgerRevision:nativeContinue.ledgerRevision,batchId:nativeContinue.priorCommit.batchId,digest:nativeContinue.priorCommit.digest}};
          signed.gameTime=clock.gameTime;signed.kind=kind;signed.stateRevision='sha256:'+digest(canonical(state));
          ledger.currentState={gameTime:clock.gameTime,timelineId,stateRevision:signed.stateRevision,sourceUid:id.uid,returnUid:null};return signed;
        }
        return completeCommittedSource(ledger,{uid:id.uid,message:source,state,timelineId,kind,priorState:cap.chat[index]?.variables?.[message.swipe_id??0]?.stat_data,
          priorCommit:{ledgerRevision:cap.slot.revision,batchId:cap.slot.receipt.batchId,digest:cap.slot.receipt.digest}});
      },archive:a=>{
        if(a.anchor.type==='exact-snapshot'&&adapter.verifySnapshotProof?.({protocolReceipt:a.anchor.protocolReceipt,state:a.state})!==true)throw Error('complete-snapshot-proof-unverified');
        appendArchive(ledger,{...a,commitOrder:{ledgerRevision:ledger.revision+1,batchId}});
      },restore:r=>{
        appendReturn(ledger,r);
        const event=ledger.records.find(event=>event.uid===r.uid);
        event.restoreReceipt.visibilityRestore=restoreReturnVisibility({ledger,records,archiveId:r.targetArchiveId});
        return event;
      },signDisplay(index,returnUid){
        const message=records[index+1],uid=mint('display'),proof=messageProof(message);
        if(!proof.isSystem||proof.ignored||message.extra?.[ID_KEY])throw Error('restore-display-source-unproven');
        message.extra={...message.extra,[ID_KEY]:{uid,revision:proof.revision}};
        const {sourceMes,...identity}=proof;
        (ledger.displaySources??(ledger.displaySources=[])).push({uid,...identity,returnUid});
        const r=ledger.records.find(r=>r.uid===returnUid);if(!r)throw Error('restore-event-missing');r.restoreSourceUid=uid;ledger.currentState.sourceUid=uid;
        return uid;
      }};
      const result=mutate(api);if(result?.then) throw Error('prepare-must-be-synchronous');
      completePendingBranchSource(records,ledger);
      if(ledger.scheduleJournalDigest)ledger.scheduleJournalDigest='sha256:'+digest(canonical(records[0].chat_metadata.死亡回归存档.随机排期));
      ledger.revision++;
      validateLedger(ledger);
      ledger.receipt={confirmed:true,layer:'server-readback',batchId,digest:ledgerDigest(ledger)};
      records[0].chat_metadata[LEDGER_KEY]=clone(ledger);
      const expected=canonicalNativeRecords(records);
      if(!cap.still()) throw Error('ownership-changed-before-save');
      const beforeRecords=canonicalNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      unknownTransaction={cap,expected,beforeRecords,batchId,result:clone(result??null)};
      let receipt;try{receipt=await persist({records:clone(records),still:cap.still,batchId,readbackContract:clone(readbackContract)});if(receipt?.confirmed!==true)persistenceReason=typeof receipt?.reason==='string'?receipt.reason:'persist-unconfirmed';}catch(error){lastFailure=String(error.message);persistenceReason=lastFailure;}
      if(cap.still()&&(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected)){
        try{receipt=await adapter.readback({records:clone(records),still:cap.still,contract:clone(readbackContract)});if(receipt?.confirmed!==true)readbackReason=typeof receipt?.reason==='string'?receipt.reason:'readback-unconfirmed';}catch(error){lastFailure=String(error.message);readbackReason=lastFailure;}
        if(cap.still()&&receipt?.targetConfirmed&&canonicalNativeRecords(receipt.records)===beforeRecords){unknownTransaction=null;throw Error('transaction-authoritative-not-submitted');}
      }

      if(!cap.still()) {
        try {
          let receiptEqualsExpected=null;try{receiptEqualsExpected=canonicalNativeRecords(receipt?.records)===expected;}catch{}
          console.warn('[死亡回归] 保存后归属拒绝',{version:1,stage:'owner-after-save',...cap.readOwnershipDiagnostics(),
            operationGuardPresent:typeof operationStill==='function',receiptConfirmed:receipt?.confirmed===true,
            receiptServerReadback:receipt?.layer==='server-readback',receiptEqualsExpected});
        } catch {}
        throw Error('ownership-changed-after-save');
      }
      if(receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected) throw Error('server-readback-not-confirmed');
      // Synchronous publication follows readback and the final ownership check.
      adapter.publish(cap.ctx,clone(records));
      const now=getContext();
      if(!alive()||now?.getCurrentChatId?.()!==cap.chatId||now.chat!==cap.chat||now.chatMetadata!==cap.metadata) throw Error('publication-ownership-changed');
      verified=ledger.receipt.digest;lastFailure=null;unknownTransaction=null;
      if(nativeContinue?.phase==='sealed'&&ledger.records.find(r=>r.uid===nativeContinue.uid)?.revision===nativeContinue.newProof.revision){nativeContinue.phase='committed';nativeContinue.ledger=getContext().chatMetadata[LEDGER_KEY];}
      attestPrewaitSourcePublication(cap,records,batchId);
      releasePublishedPrefixes(now);
      return operationResult({ok:true,confirmed:true,layer:'server-readback',batchId,result:clone(result??null)});
    } catch(e) { lastFailure=String(e.message);return operationResult({ok:false,reason:lastFailure,...(persistenceReason?{persistenceReason}:{}),...(readbackReason?{readbackReason}: {})}); }
  }
  async function reconcileUnknownTransaction(){
    const pending=unknownTransaction;if(!pending)return {ok:true,code:'NO_UNKNOWN_OWNER_SAVE'};
    if(busy)return {ok:false,reason:'ledger-transaction-pending'};
    if(!pending.cap.still())return {ok:false,code:'UNIMPLEMENTED',reason:'unknown-owner-save-authenticated-preimage-changed'};
    beginBusy();
    try{
      const records=JSON.parse(pending.expected),receipt=await adapter.readback({records,still:pending.cap.still});
      if(!pending.cap.still()||unknownTransaction!==pending)return {ok:false,reason:'unknown-owner-save-ownership-changed'};
      if(receipt?.confirmed===true&&receipt.layer==='server-readback'&&canonicalNativeRecords(receipt.records)===pending.expected){
        if(pending.kind==='historical-branch'){adapter.publishHistoricalBranch(pending.cap.ctx,records);validateLive(pending.cap.metadata[LEDGER_KEY],pending.cap.ctx);verified=pending.cap.metadata[LEDGER_KEY].receipt.digest;inputBaseline=null;requestAdmission=null;branchBase=null;unknownTransaction=null;lastFailure=null;invalidateReturnContinue();if(pending.result?.nativeDelete===true){generation=null;manualDeletion={chat:pending.cap.chat,metadata:pending.cap.metadata,chatId:pending.cap.chatId,length:pending.result.fromIndex,digest:verified};}return operationResult({ok:true,status:'committed',confirmed:true,layer:'server-readback',...pending.result});}
        if(pending.kind==='opening-reselect'){adapter.publishOpeningReselect(pending.cap.ctx,records);verified=null;inputBaseline=null;requestAdmission=null;unknownTransaction=null;lastFailure=null;invalidateReturnContinue();return operationResult({ok:true,status:'committed',confirmed:true,layer:'server-readback',openingReselected:true});}
        adapter.publish(pending.cap.ctx,records);const ctx=getContext();
        if(!alive()||ctx.chat!==pending.cap.chat||ctx.chatMetadata!==pending.cap.metadata||ctx.getCurrentChatId()!==pending.cap.chatId)throw Error('unknown-owner-save-publication-changed');
        validateLive(ctx.chatMetadata[LEDGER_KEY],ctx);verified=ctx.chatMetadata[LEDGER_KEY].receipt.digest;pending.firstManualCleanup?.();unknownTransaction=null;lastFailure=null;
        releasePublishedPrefixes(ctx);
        attestPrewaitSourcePublication(pending.cap,records,pending.batchId);
        return operationResult({ok:true,code:'UNKNOWN_OWNER_SAVE_SAME_BATCH_ACCEPTED',confirmed:true,layer:'server-readback',batchId:pending.batchId,result:clone(pending.result)});
      }
      if(receipt?.targetConfirmed&&canonicalNativeRecords(receipt.records)===pending.beforeRecords){pending.firstManualCleanup?.();unknownTransaction=null;return operationResult({ok:true,code:'UNKNOWN_OWNER_SAVE_NOT_SUBMITTED'});}
      return operationResult({ok:false,reason:'unknown-owner-save-remote-unmatched'});
    }catch(error){return operationResult({ok:false,reason:String(error.message)});}finally{endBusy();}
  }
  function configureRequestWait(fn,readTerminal){if(typeof fn!=='function')throw Error('REQUEST_WAIT_COORDINATOR_REQUIRED');if(requestWait&&requestWait!==fn)throw Error('REQUEST_WAIT_COORDINATOR_ALREADY_BOUND');requestWait=fn;readRequestTerminal=readTerminal??null;}
  async function waitForConfirmedRequest(type,options={},dryRun=false){
    if(dryRun||!['normal','regenerate','continue','swipe','auto','message_sent','new-source'].includes(type))return {ok:true,code:'OUTSIDE_STORY_REQUEST_WAIT'};
    const ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId(),refs=chat.map(m=>({m,page:m.swipe_id??null}));
    const target=canonical([ctx.chatId,ctx.groupId??null,ctx.characterId??null,ctx.characters?.[ctx.characterId]?.avatar??null]);
    const still=()=>{const c=getContext();return alive()&&c.chat===chat&&c.chatMetadata===metadata&&c.getCurrentChatId()===chatId&&options.signal?.aborted!==true
      &&(!options.prewaitStill||options.prewaitStill())&&canonical([c.chatId,c.groupId??null,c.characterId??null,c.characters?.[c.characterId]?.avatar??null])===target&&chat.length===refs.length&&refs.every((r,i)=>chat[i]===r.m&&(r.m.swipe_id??null)===r.page);};
    if(!still())return {ok:false,reason:'request-wait-owner-or-input-invalid'};
    const result=requestWait?await requestWait({type,options,dryRun,still}):busy||externalExpectation||unknownTransaction||metadata.死亡回归存档?.随机排期?.pending?{ok:false,reason:'request-wait-coordinator-unavailable'}:{ok:true};
    if(!still())return {ok:false,reason:'request-wait-source-or-page-changed'};
    if(result?.ok===true&&['normal','regenerate','swipe'].includes(type)){if(!failedNativeResponse()?.recoveryReadback)retainBranchBase();if(['normal','regenerate'].includes(type)&&!options.prewaitStill)requestAdmission={type,options,still};}
    return result?.ok===true?result:{ok:false,reason:result?.reason??result?.code??'request-wait-confirmation-failed'};
  }
  async function verifyLoaded({rejectPending=false}={}) {
    if(firstManualActive&&currentFirstManual(firstManualActive)&&!firstManualActive.message.extra?.[ID_KEY]){
      if(busy||externalExpectation||unknownTransaction)return {ok:false,reason:'first-manual-readback-owner-pending'};
      const entry=firstManualActive,cap=capture(),expected=encodeNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      try{
        validateLive(cap.slot,cap.ctx,true);beginBusy();
        const read=await adapter.readback({records:clone(expected),still:cap.still,nativeTimedEffectsReadback:true});
        if(!cap.still()||!currentFirstManual(entry)||read?.confirmed!==true||read.layer!=='server-readback'
          ||canonicalNativeOwnerReadbackRecords(read.records)!==canonicalNativeOwnerReadbackRecords(expected))throw Error('first-manual-native-readback-unproven');
        return operationResult({ok:true,code:'FIRST_MANUAL_NATIVE_READBACK_CONFIRMED'});
      }catch(error){return operationResult({ok:false,reason:String(error.message)});}finally{if(busy)endBusy();}
    }
    if(manualActive&&currentManual(manualActive)&&!manualActive.message.extra?.[ID_KEY]){
      if(busy||externalExpectation||unknownTransaction)return {ok:false,reason:'manual-prefix-owner-pending'};
      const entry=manualActive,cap=capture(),expected=entry.committedPrefixRecords;
      try{
        validateLive(cap.slot,cap.ctx,true);
        const prefix=[{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat.slice(0,entry.index)];
        if(canonicalNativeOwnerReadbackRecords(prefix)!==canonicalNativeOwnerReadbackRecords(expected)||verified!==cap.slot.receipt.digest)throw Error('manual-prefix-publication-changed');
        beginBusy();const receipt=await adapter.readback({records:clone(expected),still:cap.still,nativeTimedEffectsReadback:true});
        if(!cap.still()||!currentManual(entry)||receipt?.confirmed!==true||receipt.layer!=='server-readback'
          ||canonicalNativeOwnerReadbackRecords(receipt.records)!==canonicalNativeOwnerReadbackRecords(expected))throw Error('manual-prefix-native-readback-unproven');
        return operationResult({ok:true,code:'MANUAL_PREFIX_NATIVE_READBACK_CONFIRMED'});
      }catch(error){return operationResult({ok:false,reason:String(error.message)});}finally{if(busy)endBusy();}
    }
    if(!manualActive&&getContext().chatMetadata?.deathReturnBranches?.manualPending){const recovered=await recoverCommittedManualRerollV1();if(!recovered.ok)return recovered;}
    if(busy||rejectPending&&(externalExpectation||unknownTransaction)) return {ok:false,reason:'ledger-transaction-pending'};
    if(!rejectPending){const reconciled=await reconcileUnknownTransaction();if(!reconciled.ok)return reconciled;}
    if(!manualActive&&getContext().chatMetadata?.deathReturnBranches?.manualPending){const recovered=await recoverCommittedManualRerollV1();if(!recovered.ok)return recovered;}
    try {
      const cap=capture();validateLive(cap.slot,cap.ctx);beginBusy();
      const expected=encodeNativeRecords([{chat_metadata:cap.metadata,user_name:'unused',character_name:'unused'},...cap.chat]);
      const receipt=await adapter.readback({records:expected,still:cap.still,nativeTimedEffectsReadback:true});
      if(!cap.still()||receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeOwnerReadbackRecords(receipt.records)!==canonicalNativeOwnerReadbackRecords(expected)) throw Error('reload-readback-unproven');
      verified=cap.slot.receipt.digest;return operationResult({ok:true});
    }catch(e){return operationResult({ok:false,reason:String(e.message)});}finally{endBusy();}
  }
  function admittedRegenerateUserPrefix(ctx,withOutput=false,requireBaseline=false) {
    try {
      const t=regenerateUserBirth,l=ctx.chatMetadata?.[LEDGER_KEY],n=t?.refs.length;
      if(!t||!alive()||busy||externalExpectation||unknownTransaction||host.document!==t.page||ctx.chat!==t.chat
        ||ctx.chatMetadata!==t.metadata||ctx.getCurrentChatId()!==t.chatId||target(ctx)!==t.target||t.options?.signal?.aborted===true
        ||ctx.chat.length!==n+(withOutput?1:0)||verified!==l?.receipt?.digest||l.frontierUid!==t.uid
        ||!t.refs.every((r,i)=>ctx.chat[i]===r.message&&ctx.chat[i].extra?.[ID_KEY]?.uid===r.uid&&canonical(liveProof(r.message,i,ctx))===r.proof)
        ||requireBaseline&&(!t.baseline||t.baseline!==inputBaseline||inputBaseline.chat!==t.chat||inputBaseline.metadata!==t.metadata||inputBaseline.chatId!==t.chatId)
        ||t.message&&ctx.chat[n]!==t.message)return false;
      const row=l.records.find(r=>r.uid===t.uid),message=ctx.chat[n-1];
      if(row?.kind!=='input'||row.isUser!==true||row.isSystem||row.retirement||row.uid!==message?.extra?.[ID_KEY]?.uid
        ||message.is_user!==true||message.is_system===true)return false;
      const prefix={...ctx,chat:ctx.chat.slice(0,n)},live=validateLive(l,prefix);resolveCurrent(l,prefix,live);
      if(withOutput){const output=ctx.chat[n];if(!output||output.is_user||output.is_system||output.extra?.[ID_KEY])return false;}
      return true;
    }catch{return false;}
  }
  function releasePublishedPrefixes(ctx) {
    let keptSettlement=false;
    for(let i=ctx.chat.length-1;i>=0;i--){
      const message=ctx.chat[i],id=message.extra?.[ID_KEY],b=births.get(message);
      if(id&&settlements.has(message)){
        if(keptSettlement)settlements.delete(message);
        keptSettlement=true;
      }
      if(!id||!b||b.chat!==ctx.chat||b.uid!==id.uid||b.proof.revision!==id.revision)continue;
      if(b.branchBase&&branchBase?.base===b.branchBase)branchBase=null;
      delete b.branchBase;
      delete b.pendingBranch;
      delete b.revisionReceipt;
    }
  }
  function noteBirth(index,type) {
    if(!alive())return;
    if(reserveReturnContinueBirth(index,type))return;
    const ctx=getContext(), message=ctx.chat[index];
    if(!message||!['message_sent','normal','regenerate','first_message'].includes(type))return;
    if(message.extra?.[ID_KEY]){
      // G2 (root ruling): a floor that already carries ID_KEY must still be able to
      // register a provable in-memory birth, because every floor that serves
      // readPreparation / source lease needs one. Reconstruction is only allowed when
      // the ledger, the floor identity and the live owner all agree; otherwise fall
      // through to fail-closed (birth() keeps throwing message-birth-unproven).
      if(!rebuildBirthFromLedger(index,message,type))return;
      return;
    }
    const ledger=ctx.chatMetadata?.[LEDGER_KEY];
    const userRegenerate=type==='regenerate'&&admittedRegenerateUserPrefix(ctx,true,true);
    if(type==='regenerate'&&!userRegenerate&&ledger?.records.at(-1)?.retirement?.prefixUid!==ledger?.frontierUid
      &&!ledger?.displaySources?.some(d=>d.retirement?.kind==='native-regenerate-marker-delete'&&d.returnUid===ledger.frontierUid)){lastFailure='regenerate-birth-prefix-unproven';return;}
    if(!ledger||ctx.chat.slice(0,index).some(m=>!m.extra?.[ID_KEY])) {lastFailure='unsigned-history-no-backfill';return;}
    if(index!==ctx.chat.length-1) {lastFailure='non-tail-source-event';return;}
    const previous=births.get(message);
    if(previous){if(previous.chat!==ctx.chat||previous.chatId!==ctx.getCurrentChatId()||canonical(previous.proof)!==canonical(messageProof(message)))lastFailure='reserved-source-changed';return;}
    const pendingBranch=prepareBranchBirth(message,ctx.chatMetadata,ledger);
    const base=branchBase&&branchBase.chat===ctx.chat&&branchBase.metadata===ctx.chatMetadata&&branchBase.chatId===ctx.getCurrentChatId()&&branchBase.ledger===ledger&&branchBase.receipt===ledger.receipt?.digest?branchBase.base:null;
    let deleteBase=null;
    if(message.is_user&&verified===ledger.receipt?.digest&&!busy&&!externalExpectation&&!unknownTransaction){
      try{deleteBase=captureDeletionBase([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat.slice(0,index)]);}catch{}
    }
    const retired=type==='regenerate'?ledger.records.at(-1):null;
    const storyUid=pendingBranch?.storyUid??(retired?.retirement?.kind==='native-regenerate-delete'&&retired.retirement.prefixUid===ledger.frontierUid?(retired.storyUid??retired.uid):null);
    births.set(message,{chat:ctx.chat,chatId:ctx.getCurrentChatId(),index,uid:mint('msg'),eventId:mint('event'),type,proof:messageProof(message),...(storyUid?{storyUid}:{}),branchBase:message.is_user?deleteBase:base,pendingBranch});
    if(userRegenerate)regenerateUserBirth.message=message;
  }
  // G2 helper: rebuild an in-memory birth for an already-signed floor.
  // Every condition is required; any mismatch returns false so birth() stays
  // fail-closed with 'message-birth-unproven'. Never mints a new uid/eventId and
  // never writes to the chat, ledger or metadata.
  function rebuildBirthFromLedger(index, message, type) {
    try {
      if(!alive())return false;
      // (5) no in-flight owner work or unresolved transaction.
      if(busy||externalExpectation||unknownTransaction)return false;
      // Native ordering events or the private current-source preparation reader may reconstruct a birth.
      if(!['message_sent','message_received','consumer-preparation'].includes(type))return false;
      const ctx=getContext(), chatId=ctx.getCurrentChatId?.();
      if(!chatId||!Array.isArray(ctx.chat)||!ctx.chatMetadata)return false;
      const ledger=ctx.chatMetadata?.[LEDGER_KEY];
      if(!ledger)return false;
      const id=message.extra?.[ID_KEY];
      if(!id||!validId(id.uid))return false;
      // (3) record must be a committed source with a proven receipt.
      const record=[...ledger.records,...(ledger.displaySources??[])].find(r=>r.uid===id.uid);
      if(!record||record.retirement)return false;
      if(record.committed!==true)return false;
      if(typeof record.sourceEvent!=='string'||!validId(record.sourceEvent))return false;
      if(!ledger.receipt||ledger.receipt.confirmed!==true||ledger.receipt.layer!=='server-readback')return false;
      if(ledger.receipt.digest!==ledgerDigest(ledger))return false;
      if(verified!==ledger.receipt.digest)return false;
      if(ledger.chatId!==chatId)return false;
      // (2) floor identity must match the record exactly (uid/revision/swipeId).
      if(record.revision!==id.revision)return false;
      const proof=liveProof(message,index,ctx);
      if(proof.revision!==record.revision)return false;
      if(proof.swipeId!==record.swipeId)return false;
      const cap=capture();
      if(cap.chat!==ctx.chat||cap.metadata!==ctx.chatMetadata||cap.chatId!==chatId||ctx.chat[index]!==message)return false;
      const live=validateLive(ledger,ctx,true);
      resolveCurrent(ledger,ctx,live);
      const sourceUid=ledger.currentState?.sourceUid;
      const source=ledger.records.find(r=>r.uid===sourceUid),sourceMessage=live.get(sourceUid);
      const sourceIndex=ctx.chat.indexOf(sourceMessage);
      if(!source||source.retirement||source.isUser||source.isSystem||source.ignored||sourceIndex<0
        ||!['ordinary','checkpoint','death'].includes(source.kind)
        ||liveProof(sourceMessage,sourceIndex,ctx).isUser||liveProof(sourceMessage,sourceIndex,ctx).isSystem
        ||source.stateSourceUid!==source.uid||source.stateRevision!==ledger.currentState.stateRevision
        ||source.gameTime!==ledger.currentState.gameTime||source.timelineId!==ledger.currentState.timelineId)return false;
      // A committed input advances the frontier while retaining its preceding state source.
      let frontier=source.uid;
      for(let i=sourceIndex+1;i<ctx.chat.length;i++){
        const tail=ctx.chat[i],tailProof=liveProof(tail,i,ctx),tailId=tail.extra?.[ID_KEY];
        if(!tailProof.isUser||tailProof.isSystem||tailProof.ignored||tailProof.narrator)return false;
        if(!tailId){
          const reserved=births.get(tail);
          if(i!==ctx.chat.length-1||!reserved||reserved.type!=='message_sent'||reserved.index!==i
            ||reserved.chat!==ctx.chat||reserved.chatId!==chatId||canonical(reserved.proof)!==canonical(tailProof))return false;
          continue;
        }
        const input=ledger.records.find(r=>r.uid===tailId.uid);
        if(!input||input.kind!=='input'||input.isUser!==true||input.isSystem||input.ignored||input.retirement
          ||input.parentUid!==frontier||input.stateSourceUid!==source.uid||input.stateReturnUid!==ledger.currentState.returnUid
          ||input.stateRevision!==ledger.currentState.stateRevision||input.gameTime!==ledger.currentState.gameTime
          ||input.timelineId!==ledger.currentState.timelineId)return false;
        frontier=input.uid;
      }
      if(frontier!==ledger.frontierUid)return false;
      if(record.uid!==source.uid&&(type!=='message_sent'||record.kind!=='input'||record.isUser!==true
        ||record.uid!==frontier||index!==ctx.chat.length-1))return false;
      const matches=ctx.chat.filter(m=>m.extra?.[ID_KEY]?.uid===record.uid);
      if(matches.length!==1||matches[0]!==message||!cap.still())return false;
      // Reservation idempotency: same floor may only be reserved once per proof.
      const existing=births.get(message);
      if(existing)return existing.chat===ctx.chat&&existing.chatId===chatId
        && existing.eventId===record.sourceEvent&&existing.uid===id.uid
        && canonical(existing.proof)===canonical(proof);
      // Reuse the persisted identity: uid from ID_KEY, eventId from record.sourceEvent.
      births.set(message,{chat:ctx.chat,chatId,index,uid:id.uid,eventId:record.sourceEvent,type,proof,rebuilt:true});
      return true;
    }catch(e){return false;}
  }
  function noteCommittedCurrentBirth(type) {
    const ctx=getContext(),uid=ctx.chatMetadata?.[LEDGER_KEY]?.currentState?.sourceUid;
    if(!uid)return;
    const indices=ctx.chat.flatMap((m,index)=>m.extra?.[ID_KEY]?.uid===uid?[index]:[]);
    if(indices.length===1)rebuildBirthFromLedger(indices[0],ctx.chat[indices[0]],type);
  }
  function birth(index) {
    const ctx=getContext(),message=ctx.chat[index],b=births.get(message);
    if(!b||b.chat!==ctx.chat||b.chatId!==ctx.getCurrentChatId()||canonical(b.proof)!==canonical(liveProof(message,index,ctx)))throw Error('message-birth-unproven');
    return b;
  }
  function readLiveSourceProof(index) {
    const cap=capture();
    validateLedger(cap.slot);
    if(verified!==cap.slot.receipt?.digest||cap.slot.receipt?.digest!==ledgerDigest(cap.slot))throw Error('live-source-ledger-readback-unproven');
    if(!Number.isSafeInteger(index)||index<0||index>=cap.chat.length)throw Error('live-source-index-unproven');
    const m=cap.chat[index],id=m.extra?.[ID_KEY];
    let proof;
    if(id){
      const r=[...cap.slot.records,...(cap.slot.displaySources??[])].find(r=>r.uid===id.uid);
      if(!r||id.revision!==r.revision)throw Error('live-source-identity-unproven');
      proof=liveProof(m,index,cap.ctx);
      if(proof.revision!==r.revision||proof.swipeId!==r.swipeId){if(nativeContinue?.message!==m||nativeContinue.phase!=='sealed'||!nativeContinue.current())throw Error('live-source-revision-unproven');}
    }else proof=birth(index).proof;
    if(!cap.still())throw Error('live-source-owner-changed');
    return Object.freeze(clone(proof));
  }
  function mintRequest(kind) {
    if(kind!=='timed-input')return mint(kind);
    if(manualActive&&currentManual(manualActive)&&inputBaseline?.requestId===manualActive.requestId)return manualActive.requestId;
    const cap=capture(),l=cap.slot,failed=readFailedNativeRegeneratePrefix()?failedNativeResponse():null;
    validateLive(l,failed?{...cap.ctx,chat:cap.chat.slice(0,failed.index)}:cap.ctx);
    if(busy||externalExpectation||verified!==l.receipt.digest)throw Error('input-baseline-readback-unproven');
    const candidates=[{frontierUid:l.frontierUid,...l.currentState}];
    const last=l.records.find(r=>r.uid===l.frontierUid),prefix=l.records.find(r=>r.uid===last?.parentUid);
    if(['ordinary','checkpoint'].includes(last?.kind)&&!last.isUser&&!last.isSystem&&(prefix?.isUser||prefix?.kind==='return'))
      candidates.push({frontierUid:prefix.uid,...prefixClock(prefix)});
    const requestId=mint(kind);
    inputBaseline={requestId,chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,batchId:l.receipt.batchId,
      candidates:clone(candidates),issued:null};
    if(!cap.still()){inputBaseline=null;throw Error('input-baseline-owner-changed');}
    if(regenerateUserBirth?.captureReady===true&&regenerateUserBirth.baseline===null&&admittedRegenerateUserPrefix(cap.ctx))regenerateUserBirth.baseline=inputBaseline;
    return requestId;
  }
  function baselineBinding(plan,sourceLease,baseEvidence) {
    if(plan?.span?.beforeRevision){const saved=inputBaseline,r=nativeContinue,lease=sourceLease??acquireSourceLease(r.index);
      if(!saved||saved.requestId!==plan.requestId||!r?.current()||!verifyNativeContinuationSpan(plan.span,plan.source)||!checkSourceLease(lease)||canonical(plan.base)!==canonical(r.base)||plan.baseTime!==r.base.顶层.时间||saved.batchId!==r.priorCommit.batchId)throw Error('native-version-baseline-unproven');
      return {schemaVersion:1,kind:'input-baseline',purpose:'trusted-input-baseline',confirmed:true,layer:'server-readback',requestId:plan.requestId,baseTime:plan.baseTime,stateDigest:'sha256:'+digest(canonical(r.base)),batchId:saved.batchId,source:clone(plan.source),frontierUid:r.uid,baseFrontierUid:r.uid};}
    const saved=inputBaseline,cap=capture(),l=cap.slot;
    if(!saved||saved.requestId!==plan?.requestId||saved.chat!==cap.chat||saved.metadata!==cap.metadata||saved.chatId!==cap.chatId
      ||busy||externalExpectation||verified!==l?.receipt?.digest)throw Error('input-baseline-request-unproven');
    validateLive(l,cap.ctx,true);
    const lease=sourceLease??acquireSourceLease(cap.chat.length-1);
    if(!checkSourceLease(lease)||lease.isUser||lease.isSystem||lease.index!==cap.chat.length-1
      ||canonical(plan.source)!==canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId}))throw Error('input-baseline-source-unproven');
    const stateDigest='sha256:'+digest(canonical(plan.base));
    const base=saved.candidates.find(c=>c.stateRevision===stateDigest&&c.gameTime===plan.baseTime);
    if(!base)throw Error('input-baseline-state-unproven');
    completeOrdinaryState(plan.base,base.timelineId,cap.chatId);
    if(plan.base.顶层.时间!==plan.baseTime||baseEvidence&&canonical(baseEvidence)!==canonical({frontierUid:base.frontierUid,stateRevision:stateDigest,baseTime:plan.baseTime}))throw Error('input-baseline-evidence-unproven');
    const sourceRecord=l.records.find(r=>r.uid===lease.uid),parent=lease.committed?sourceRecord?.parentUid:l.frontierUid;
    if(parent!==plan.frontierUid||plan.span?.beforeUid!==parent||plan.span.afterUid!==lease.uid||plan.span.startTime!==plan.baseTime)throw Error('input-baseline-span-unproven');
    let walk=parent;const seen=new Set();
    while(walk!==base.frontierUid){
      const r=l.records.find(r=>r.uid===walk);
      if(!r||seen.has(walk)||r.retirement||r.kind!=='input'||!r.isUser||!r.committed||r.stateRevision!==stateDigest||r.gameTime!==plan.baseTime||r.timelineId!==base.timelineId)throw Error('input-baseline-prefix-unproven');
      seen.add(walk);walk=r.parentUid;
    }
    const root=l.records.find(r=>r.uid===base.frontierUid);
    if(!root||root.retirement||(root.stateRevision??root.revision)!==stateDigest||root.gameTime!==base.gameTime||root.timelineId!==base.timelineId)throw Error('input-baseline-root-unproven');
    const mechanical=l.records.find(r=>r.uid===base.returnUid&&r.kind==='return');
    const sourceUid=base.sourceUid??mechanical?.restoreSourceUid;
    let m=cap.chat.find(m=>m.extra?.[ID_KEY]?.uid===sourceUid);
    if(!m&&mechanical&&l.displaySources?.some(d=>d.uid===sourceUid&&d.returnUid===mechanical.uid&&d.retirement?.kind==='native-regenerate-marker-delete'&&d.retirement.stateSourceUid===mechanical.restoreSourceUid))
      m=cap.chat.find(m=>m.extra?.[ID_KEY]?.uid===mechanical.restoreSourceUid);
    const state=m?.variables?.[m.swipe_id??0]?.stat_data;
    if(!m||'sha256:'+digest(canonical(state))!==stateDigest)throw Error('input-baseline-live-state-changed');
    readLiveSourceProof(cap.chat.indexOf(m));
    if(!cap.still())throw Error('input-baseline-owner-changed');
    return {schemaVersion:1,kind:'input-baseline',purpose:'trusted-input-baseline',confirmed:true,layer:'server-readback',
      requestId:plan.requestId,baseTime:plan.baseTime,stateDigest,batchId:saved.batchId,source:clone(plan.source),frontierUid:parent,baseFrontierUid:base.frontierUid};
  }
  function readInputBaselineReceipt(plan,{sourceLease,baseEvidence}={}) {
    const receipt=baselineBinding(plan,sourceLease,baseEvidence);
    if(inputBaseline.issued&&canonical(inputBaseline.issued)!==canonical(receipt)){
      const lineage=revisionReceipts.get(inputBaseline.revisionReceipt);
      if(!lineage?.accepted||canonical(inputBaseline.issued)!==canonical(lineage.oldIssued)||
        canonical(receipt.source)!==canonical(lineage.newSource)||
        canonical({...receipt,source:lineage.oldSource})!==canonical(lineage.oldIssued))throw Error('input-baseline-rebind-refused');
    }
    inputBaseline.issued=clone(receipt);return Object.freeze(clone(receipt));
  }
  function verifyInputBaselineReceipt(receipt,plan) {
    try{return Boolean(inputBaseline?.issued)&&canonical(receipt)===canonical(inputBaseline.issued)&&canonical(receipt)===canonical(baselineBinding(plan));}catch{return false;}
  }
  function acquireSourceLease(index) {
    const continuation=nativeContinuationLease(index);if(continuation)return continuation;
    if(!alive())throw Error('source-lease-owner-expired');
    const b=birth(index),ctx=getContext(),m=ctx.chat[index],id=m.extra?.[ID_KEY];
    if(id&&(id.uid!==b.uid||id.revision!==b.proof.revision))throw Error('source-lease-publication-mismatch');
    if(id){const ledger=ctx.chatMetadata[LEDGER_KEY],r=ledger?.records.find(r=>r.uid===id.uid);
      if(r?.committed!==true||r.sourceEvent!==b.eventId||r.revision!==id.revision||verified!==ledger.receipt?.digest
        ||ledger.receipt.digest!==ledgerDigest(ledger))throw Error('source-lease-commit-unproven');}
    return Object.freeze({schemaVersion:1,status:id?'committed':'reserved',committed:Boolean(id),chatId:b.chatId,ownerLease:leaseId,
      uid:b.uid,eventId:b.eventId,revision:b.proof.revision,swipeId:b.proof.swipeId,isUser:b.proof.isUser,isSystem:b.proof.isSystem,index});
  }
  function acquireLoadedDeathSourceLease(index) {
    const cap=capture(),live=validateLive(cap.slot,cap.ctx);
    if(busy||externalExpectation||verified!==cap.slot.receipt.digest||index!==cap.chat.length-1)throw Error('loaded-death-source-readback-unproven');
    const message=cap.chat[index],id=message?.extra?.[ID_KEY],source=cap.slot.records.find(r=>r.uid===id?.uid);
    const archives=cap.slot.archives.filter(a=>!a.retirement&&(!a.scheduleRetention||a.scheduleRestore)&&a.anchor.source?.uid===source?.uid);
    if(!source||source.kind!=='ordinary'||source.uid!==cap.slot.frontierUid||source.uid!==cap.slot.currentState.sourceUid
      ||!archives.length||archives.some(a=>!a.completeCertificate?.sourceCompletion))throw Error('loaded-death-frontier-unproven');
    resolveCurrent(cap.slot,cap.ctx,live);
    for(const archive of archives){resolveArchive(archive,cap.ctx);verifySourceCompletionState(archive,source,message.variables?.[message.swipe_id??0]?.stat_data);}
    const proof=liveProof(message,index,cap.ctx);
    if(!cap.still()||proof.revision!==source.revision||proof.swipeId!==source.swipeId)throw Error('loaded-death-source-changed');
    births.set(message,{chat:cap.chat,chatId:cap.chatId,index,uid:source.uid,eventId:source.sourceEvent,type:'native-loaded-death-frontier',proof});
    return acquireSourceLease(index);
  }
  // Re-adopt only the exact committed frontier named by its confirmed compact
  // reservation. No unsigned source and no caller certificate is registered.
  function acquireLoadedScheduleSourceLease(index) {
    const cap=capture();validateLive(cap.slot,cap.ctx);
    const pending=cap.ctx.chatMetadata.死亡回归存档?.随机排期?.pending;
    if(busy||externalExpectation||verified!==cap.slot.receipt.digest||index!==cap.chat.length-1
      ||![2,3].includes(pending?.version)||pending.kind!=='owner-schedule-reservation'
      ||cap.slot.scheduleJournalDigest!=='sha256:'+digest(canonical(cap.ctx.chatMetadata.死亡回归存档.随机排期)))throw Error('loaded-schedule-readback-unproven');
    const message=cap.chat[index],id=message?.extra?.[ID_KEY],source=cap.slot.records.find(r=>r.uid===id?.uid),proof=liveProof(message,index,cap.ctx);
    if(!source||source.retirement||source.kind!=='ordinary'||source.isUser||source.isSystem
      ||source.uid!==cap.slot.frontierUid||source.uid!==cap.slot.currentState.sourceUid
      ||canonical(pending.source)!==canonical({uid:source.uid,revision:source.revision,swipeId:source.swipeId})
      ||proof.revision!==source.revision||proof.swipeId!==source.swipeId
      ||pending.endpointRevision!==source.stateRevision||!cap.still())throw Error('loaded-schedule-frontier-unproven');
    births.set(message,{chat:cap.chat,chatId:cap.chatId,index,uid:source.uid,eventId:source.sourceEvent,type:'native-loaded-schedule-frontier',proof});
    return acquireSourceLease(index);
  }
  function checkSourceLease(lease) {
    if(lease?.sourceKind==='return-display'){try{return canonical(consumerReturnLease(lease.index))===canonical(lease);}catch{return false;}}
    const nc=nativeContinue;if(nc?.phase==='sealed'&&nativeMVURevisionCurrent(nc)&&lease.ownerLease===leaseId&&lease.index===nc.index&&lease.uid===nc.uid&&lease.revision===nc.newProof.revision&&lease.swipeId===nc.oldProof.swipeId&&lease.eventId===nc.eventId&&lease.chatId===nc.chatId&&!lease.isUser&&!lease.isSystem)return true;
    try {const actual=acquireSourceLease(lease.index);
      return lease.ownerLease===leaseId&&['chatId','uid','eventId','revision','swipeId','isUser','isSystem'].every(k=>actual[k]===lease[k]);
    }catch{return false;}
  }
  function operation(capability) {
    const registration=element.__deathReturnFixedMVUObservation,ctx=getContext();
    if(!alive()||!registration||registration.current?.()!==true||registration.frame?.parent?.document?.documentElement!==element||
      typeof registration.providerModule?.readMVUOperationCapability!=='function')throw Error('revision-runtime-unproven');
    const op=registration.providerModule.readMVUOperationCapability(capability);
    const actual=registration.operations?.readOperation(op?.actualRuntimeCapability);
    if(!op||!actual||actual.clone!==op.clone||actual.index!==op.index||actual.message!==op.message||op.document!==registration.frame.document||
      op.registration!==registration||op.owner?.openSourceRevisionHandoff!==owner.openSourceRevisionHandoff)throw Error('revision-operation-unproven');
    const opContext=typeof op.getContext==='function'?op.getContext():null;
    if(!opContext||opContext.chat!==ctx.chat||opContext.chatMetadata!==ctx.chatMetadata||
      opContext.getCurrentChatId?.()!==ctx.getCurrentChatId()||target(opContext)!==target(ctx)||op.requestId!==inputBaseline?.requestId||
      inputBaseline.chat!==ctx.chat||inputBaseline.metadata!==ctx.chatMetadata||inputBaseline.chatId!==ctx.getCurrentChatId())throw Error('revision-operation-unproven');
    return op;
  }
  const body=m=>{const value=cloneNativeMessage(m);delete value.variables;return value;};
  const bodyStamp=m=>canonicalHostSnapshot(null,[body(m)]);
  const target=ctx=>canonical([ctx.chatId,ctx.groupId??null,ctx.characterId??null,ctx.characters?.[ctx.characterId]?.avatar??null]);
  function revisionCurrent(entry,allowBodyChange=false) {
    const ctx=getContext(),op=operation(entry.capability);
    if(op.failed||op.index!==entry.index||op.clone!==entry.clone||ctx.chat!==entry.chat||ctx.chatMetadata!==entry.metadata||
      ctx.getCurrentChatId()!==entry.chatId||target(ctx)!==entry.target||ctx.chat.length!==entry.index+1||ctx.chat[entry.index]!==entry.message||
      (entry.message.swipe_id??null)!==entry.oldProof.swipeId||canonical(ctx.chatMetadata)!==entry.metadataValue||
      entry.prefix.some((p,i)=>ctx.chat[i]!==p.ref||canonicalHostSnapshot(null,[ctx.chat[i]])!==p.value)||
      !allowBodyChange&&bodyStamp(entry.message)!==entry.oldBody)throw Error('revision-source-changed');
    return op;
  }
  function openSourceRevisionHandoff({requestId,sourceLease,operationCapability}={}) {
    const op=operation(operationCapability),ctx=getContext();
    if(requestId!==op.requestId||!checkSourceLease(sourceLease)||sourceLease.committed||sourceLease.isUser||sourceLease.isSystem||
      sourceLease.index!==op.index||op.index!==ctx.chat.length-1||op.message!==ctx.chat[op.index]||!op.clone)throw Error('revision-birth-unproven');
    const b=birth(op.index),handle=Object.freeze({kind:'private-source-revision-handoff'});
    revisionHandles.set(handle,{capability:operationCapability,index:op.index,message:op.message,clone:op.clone,chat:ctx.chat,metadata:ctx.chatMetadata,
      chatId:ctx.getCurrentChatId(),target:target(ctx),metadataValue:canonical(ctx.chatMetadata),prefix:ctx.chat.slice(0,op.index).map(ref=>({ref,value:canonicalHostSnapshot(null,[ref])})),
      oldProof:clone(b.proof),oldBody:bodyStamp(op.message),oldSource:{uid:b.uid,revision:b.proof.revision,swipeId:b.proof.swipeId},
      birth:b,oldIssued:clone(inputBaseline.issued),baseline:inputBaseline,requestId,expected:null,finished:false});
    if(nativeContinue?.index===op.index&&nativeContinue.phase==='sealed')nativeContinue.mvuRevision=handle;
    return handle;
  }
  async function rollbackUncommittedMVU(handle,capability){
    const entry=revisionHandles.get(handle),registration=element.__deathReturnFixedMVUObservation;
    const view=registration?.operations?.readPartialFailure?.(capability),ctx=getContext();
    if(!entry||!view||!alive()||busy||externalExpectation||unknownTransaction||manualActive||firstManualActive||registration.current?.()!==true)return {ok:false,status:'unknown',reason:'partial-mvu-owner-unproven'};
    const op=registration.providerModule.readMVUOperationCapability(entry.capability),b=births.get(entry.message),l=ctx.chatMetadata[LEDGER_KEY];
    const expected=encodeNativeRecords([{chat_metadata:view.beforeMetadata,user_name:'unused',character_name:'unused'},...view.beforeChat]);
    const current=()=>{try{const c=getContext(),v=registration.operations.readPartialFailure(capability);
      return !!v&&alive()&&element.__deathReturnFixedMVUObservation===registration&&registration.current()&&host.document===registration.frame.parent.document
       &&c.chat===entry.chat&&c.chatMetadata===entry.metadata&&c.getCurrentChatId()===entry.chatId&&target(c)===entry.target&&c.chat.length===entry.index+1
       &&c.chat[entry.index]===entry.message&&view.message===entry.message&&view.index===entry.index&&view.operation===op?.actualRuntimeCapability
       &&!entry.message.extra?.[ID_KEY]&&!settlements.has(entry.message)&&!l.records.some(r=>r.uid===entry.oldSource.uid)
       &&verified===l.receipt.digest&&l.receipt.digest===ledgerDigest(l)&&canonical(c.chatMetadata)===canonical(view.beforeMetadata)
       &&entry.prefix.every((p,i)=>c.chat[i]===p.ref&&canonicalHostSnapshot(null,[p.ref])===p.value)
       &&b?.uid===entry.oldSource.uid&&b.eventId===entry.birth.eventId&&inputBaseline===entry.baseline;
    }catch{return false;}};
    if(!current()||!adapter.withNativeSaveWindow)return {ok:false,status:'unknown',reason:'partial-mvu-source-unproven'};
    beginBusy();
    try{return await adapter.withNativeSaveWindow(owner,async()=>{
      if(!current())return {ok:false,status:'unknown',reason:'partial-mvu-changed-before-read'};
      const read=await adapter.readback({records:clone(expected),still:current});
      if(!current()||read?.confirmed!==true||read.layer!=='server-readback'||canonicalNativeRecords(read.records)!==canonicalNativeRecords(expected))return {ok:false,status:'unknown',reason:'partial-mvu-external-save-or-readback-unproven'};
      const message=entry.message;
      for(const key of Object.keys(message))if(!Object.hasOwn(view.before,key))delete message[key];
      Object.assign(message,clone(view.before));
      births.set(message,{...entry.birth,proof:clone(entry.oldProof)});inputBaseline.issued=clone(entry.oldIssued);entry.finished=true;
      return operationResult({ok:true,confirmed:true,layer:'server-readback',partialRolledBack:true});
    },current);}catch(error){return {ok:false,status:'unknown',reason:String(error.message)};}finally{endBusy();}
  }
  function observeSourceRevisionMetadata(handle) {
    const entry=revisionHandles.get(handle);if(!entry||entry.finished||entry.expected)throw Error('revision-metadata-reentered');
    const ctx=getContext(),actual=canonical(ctx.chatMetadata);
    if(actual===entry.metadataValue)return;
    const op=operation(entry.capability),registration=op.providerRegistration;
    if(!isRegistration(registration)||!registration.current())throw Error('revision-metadata-provider-unproven');
    const tasks=(op.metadataObservations??[]).filter(record=>record.instance===registration.phone.instance&&record.chat===entry.chat&&record.metadata===entry.metadata&&record.message===entry.message&&record.index===entry.index&&record.swipe===(entry.oldProof.swipeId??0));
    const parent=tasks.find(record=>record.kind==='mvu'&&record.key===entry.clone&&(()=>{const proof=readScriptObservation(record);return proof&&canonical(proof.beforeMetadata)===entry.metadataValue;})());
    const publication=tasks.find(record=>record.kind==='metadata-save'&&readScriptObservationParent(record)===parent&&(()=>{const proof=readScriptObservation(record);return proof&&canonical(proof.beforeMetadata)===actual;})());
    if(!parent||!publication)throw Error('revision-metadata-task-unproven:'+JSON.stringify({parent:!!parent,publication:!!publication,tasks:tasks.map(record=>{const proof=readScriptObservation(record);return {kind:record.kind,settled:proof?.settled,beforeMatches:!!proof&&canonical(proof.beforeMetadata)===entry.metadataValue,afterMatches:!!proof&&canonical(proof.beforeMetadata)===actual};})}));
    const proof=readScriptObservation(parent),expected=clone(proof.beforeMetadata);
    expected.小手机_更新=clone(readScriptObservation(publication).beforeMetadata.小手机_更新);
    if(canonical(expected)!==actual)throw Error('revision-metadata-scope-unproven');
    const old=entry.metadataValue;entry.metadataValue=actual;
    try{revisionCurrent(entry);}catch(error){entry.metadataValue=old;throw error;}
    entry.metadataHandoff={provider:'phone',parent,publication,before:old,after:actual};
  }
  function observeSourceRevisionWrite(handle,{actualWriteOperation}={}) {
    const entry=revisionHandles.get(handle);if(!entry||entry.finished||entry.expected)throw Error('revision-write-reentered');
    const op=revisionCurrent(entry),write=op.messageWrite;
    if(actualWriteOperation!==write?.capability||!Array.isArray(write.rows)||write.rows.length!==1||
      canonical(write.options)!==canonical({refresh:'none'})||Object.keys(write.rows[0]).sort().join(',')!=='message,message_id'||
      write.rows[0].message_id!==entry.index||typeof write.rows[0].message!=='string')throw Error('revision-original-write-unproven');
    const expected=body(entry.message),page=entry.oldProof.swipeId;
    expected.mes=write.rows[0].message;
    if(Array.isArray(expected.swipes)&&page!==null)expected.swipes[page]=expected.mes;
    entry.expected=canonicalHostSnapshot(null,[expected]);return Object.freeze({kind:'revision-write-observed'});
  }
  function finishSourceRevisionHandoff(handle,{actualYtPublication}={}) {
    const entry=revisionHandles.get(handle);if(!entry||entry.finished||!entry.expected)throw Error('revision-finish-unproven');
    const op=revisionCurrent(entry,true);
    if(entry.metadataHandoff){const handoff=entry.metadataHandoff;
      for(const record of [handoff.parent,handoff.publication]){const proof=readScriptObservation(record);
        if(!proof?.settled||proof.result?.ok!==true||explicitFailure(proof.result.value)||canonical(proof.afterMetadata)!==handoff.after)throw Error('revision-metadata-publication-unproven');}
    }
    const original=op.registration.operations.readOperation(op.actualRuntimeCapability),publication=op.registration.operations.readPublication(original?.publication);
    const liveEnvelope=entry.message.variables?.[entry.oldProof.swipeId??0],resultEnvelope=op.variableWrite?.result;
    if(liveEnvelope===undefined||resultEnvelope===undefined)throw Error('revision-original-publication-unproven');
    if(actualYtPublication!==op.publicationCapability||!op.ytSettled||!op.messageWrite?.settled||!op.variableWrite?.settled||
      original?.stage!=='fulfilled'||publication?.promise!==op.actualYtPromise||
      !op.actualYtPromise||!op.messageWrite.promise||!op.variableWrite.promise||bodyStamp(entry.message)!==entry.expected||
      canonicalNativeMessage({variables:[liveEnvelope]})!==canonicalNativeMessage({variables:[resultEnvelope]}))throw Error('revision-original-publication-unproven');
    if(entry.baseline!==inputBaseline||canonical(inputBaseline.issued)!==canonical(entry.oldIssued))throw Error('revision-baseline-changed');
    const proof=messageProof(entry.message);
    if(proof.revision===entry.oldProof.revision||proof.swipeId!==entry.oldProof.swipeId||proof.isUser!==entry.oldProof.isUser||proof.isSystem!==entry.oldProof.isSystem||
      proof.ignored!==entry.oldProof.ignored||proof.narrator!==entry.oldProof.narrator)throw Error('revision-message-proof-unproven');
    entry.finished=true;const receipt=Object.freeze({kind:'private-prepared-source-revision'});
    const newSource={uid:entry.birth.uid,revision:proof.revision,swipeId:proof.swipeId};
    revisionReceipts.set(receipt,{...entry,newProof:proof,newSource,accepted:false,receipt});
    if(firstManualActive?.requestId===entry.requestId&&firstManualActive.index===entry.index&&firstManualActive.message===entry.message
      &&firstManualActive.uid===entry.birth.uid&&firstManualActive.eventId===entry.birth.eventId)firstManualActive.sourceRevisionReceipt=receipt;
    return receipt;
  }
  function verifySourceRevisionHandoff(receipt,{requestId,oldSource,newSource}={}) {
    try {const r=revisionReceipts.get(receipt);if(!r||r.accepted||r.requestId!==requestId||canonical(r.oldSource)!==canonical(oldSource)||canonical(r.newSource)!==canonical(newSource))return false;
      revisionCurrent(r,true);return bodyStamp(r.message)===r.expected&&canonical(messageProof(r.message))===canonical(r.newProof)&&inputBaseline===r.baseline;
    }catch{return false;}
  }
  function readSourceRevisionHandoff(receipt) {
    const r=revisionReceipts.get(receipt);if(!r||!alive())throw Error('revision-receipt-unproven');
    return Object.freeze(clone({requestId:r.requestId,oldSource:r.oldSource,newSource:r.newSource,index:r.index,ownerLease:leaseId,
      baseCandidates:r.baseline.candidates,oldIssued:r.oldIssued,phase:r.accepted?'accepted':'prepared',durable:false}));
  }
  function acceptSourceRevisionHandoff(receipt,{requestId,oldSource,newSource}={}) {
    if(!verifySourceRevisionHandoff(receipt,{requestId,oldSource,newSource}))throw Error('revision-receipt-expired-or-consumed');
    const r=revisionReceipts.get(receipt);
    if(births.get(r.message)!==r.birth||inputBaseline.revisionReceipt)throw Error('revision-lineage-reentered');
    births.set(r.message,{...r.birth,proof:clone(r.newProof),originalProof:clone(r.oldProof),revisionReceipt:receipt});
    inputBaseline.revisionReceipt=receipt;r.accepted=true;
    if(nativeContinue?.index===r.index&&nativeContinue.phase==='sealed'&&canonical(nativeContinue.newProof)===canonical(r.oldProof)&&r.newProof.sourceMes.startsWith(nativeContinue.oldBody))nativeContinue.newProof=clone(r.newProof);
    return acquireSourceLease(r.index);
  }
  function issueCommittedSourceRevisionReceipt(receipt,{nativeReadback}={}) {
    const r=revisionReceipts.get(receipt),ctx=getContext(),l=ctx.chatMetadata?.[LEDGER_KEY];
    if(!r?.accepted||r.durable||!checkSourceLease(acquireSourceLease(r.index))||!ctx.chat[r.index].extra?.[ID_KEY]||
      nativeReadback?.confirmed!==true||nativeReadback.layer!=='server-readback'||canonicalNativeRecords(nativeReadback.records)!==canonicalNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat])||
      verified!==l?.receipt?.digest||l.receipt.digest!==ledgerDigest(l)||nativeReadback.batchId!==l.receipt.batchId||
      canonical(messageProof(ctx.chat[r.index]))!==canonical(r.newProof))throw Error('revision-native-commit-unproven');
    const durable=Object.freeze({kind:'private-durable-source-revision'});r.durable=durable;durableRevisions.set(durable,{prepared:receipt,batchId:l.receipt.batchId,records:canonicalNativeRecords(nativeReadback.records)});return durable;
  }
  function verifyCommittedSourceRevisionReceipt(receipt) {
    try {const d=durableRevisions.get(receipt),r=revisionReceipts.get(d?.prepared);return !!r&&alive()&&getContext().chat===r.chat&&getContext().chatMetadata===r.metadata&&
      canonicalNativeRecords([{chat_metadata:r.metadata,user_name:'unused',character_name:'unused'},...r.chat])===d.records&&verified===r.metadata[LEDGER_KEY]?.receipt?.digest;}catch{return false;}
  }
  async function signSent(index) {
    const initial=getContext(),message=initial.chat[index],id=message?.extra?.[ID_KEY];
    if(id){
      try{
        const cap=capture();validateLive(cap.slot,cap.ctx);
        const b=birth(index),r=cap.slot.records.find(r=>r.uid===id.uid),clock=adapter.readStateAtSend(cap.ctx);
        if(index!==cap.chat.length-1||message!==cap.chat[index]||!message.is_user||r?.isSystem||r?.kind!=='input'||r.retirement
          ||r.sourceEvent!==b.eventId||r.uid!==b.uid||r.uid!==cap.slot.frontierUid||r.revision!==id.revision
          ||canonical(liveProof(message,index,cap.ctx))!==canonical(b.proof)||r.stateRevision!=='sha256:'+digest(canonical(clock.state))
          ||r.timelineId!==clock.timelineId||verified!==cap.slot.receipt.digest||!cap.still())throw Error('signed-input-source-mismatch');
        return {ok:true,duplicate:true,confirmed:true,layer:'server-readback',batchId:cap.slot.receipt.batchId};
      }catch(error){lastFailure=String(error.message);return {ok:false,reason:lastFailure};}
    }
    const waited=await waitForConfirmedRequest('message_sent',{index});if(!waited.ok){lastFailure=waited.reason;return waited;}
    noteBirth(index,'message_sent');
    try {
      const b=birth(index),ctx=getContext(),clock=adapter.readStateAtSend(ctx);
      stateProof(clock.state,clock.timelineId);
      const committed=await transaction(api=>api.sign(index,clock.state,clock.timelineId,'input',b.eventId));if(committed.ok)retainBranchBase();return committed;
    }catch(e){lastFailure=String(e.message);return {ok:false,reason:lastFailure};}
  }
  function noteSettlement(variable) {
    const ctx=getContext();
    const matches=ctx.chat.flatMap((message,index)=>message.variables?.[message.swipe_id??0]===variable?[{message,index}]:[]);
    if(matches.length!==1)throw Error('settlement-source-object-unproven');
    const {message,index}=matches[0],clock=stateProof(variable.stat_data,variable.stat_data.顶层?._派生?.时间线状态?.当前序号);
    settlements.set(message,{clock,state:clone(variable.stat_data),variable,index,chat:ctx.chat,chatId:ctx.getCurrentChatId(),proof:liveProof(message,index,ctx)});
    return settlements.get(message);
  }
  async function signReceived(index,type) {
    if(['continue','appendFinal'].includes(type)&&nativeContinue?.index===index&&nativeContinue.phase==='sealed'){const s=settlements.get(getContext().chat[index]);return s&&canonical(s.proof)===canonical(messageProof(getContext().chat[index]))?completeNativeContinue(index,s.state):{ok:false,reason:'native-continue-settlement-pending'};}
    if(type==='continue'&&returnContinue?.active&&index===returnContinue.index){try{return await returnContinue.view.complete();}catch(error){lastFailure=String(error.message);return {ok:false,reason:lastFailure};}}
    const initial=getContext(),pending=initial.chatMetadata.死亡回归存档?.随机排期?.pending;
    if(pending&&initial.chat[index]?.extra?.[ID_KEY]?.uid!==pending.source?.uid){const waited=await waitForConfirmedRequest('new-source',{index});if(!waited.ok){lastFailure=waited.reason;return waited;}}
    noteBirth(index,type);
    const ctx=getContext(),message=ctx.chat[index],s=settlements.get(message);
    try {
      const b=birth(index);
      if(!s||s.chat!==ctx.chat||s.chatId!==ctx.getCurrentChatId()||canonical(s.proof)!==canonical(liveProof(message,index,ctx)))throw Error('assistant-settlement-source-unproven');
      if(message?.extra?.[ID_KEY]){
        readLiveSourceProof(index);
        const r=ctx.chatMetadata[LEDGER_KEY].records.find(r=>r.uid===message.extra[ID_KEY].uid),dead=['死亡','感染转化'].includes(s.state.主角?.生命状态);
        const revision='sha256:'+digest(canonical(s.state));
        if(r?.stateRevision===revision&&(dead?r.kind==='death':r.kind==='ordinary'))
          return {ok:true,duplicate:true,confirmed:true,layer:'server-readback',batchId:ctx.chatMetadata[LEDGER_KEY].receipt.batchId};
        if(!dead)throw Error('signed-source-settlement-changed');
      }
      if(slowDeathAwaitingNarrative(s.state,ctx.getCurrentChatId()))return await transaction(api=>{
        const record=api.records[index+1];record.variables[message.swipe_id??0]={...record.variables[message.swipe_id??0],stat_data:clone(s.state)};
        return api.completeSource(index,s.state,s.clock.timelineId,'ordinary',b.eventId);
      });
      if(['死亡','感染转化'].includes(s.state.主角?.生命状态)) return await adapter.stageDeathEntry(owner,{index,birth:b,settlement:s});
      return await transaction(api=>api.sign(index,s.state,s.clock.timelineId,'ordinary',b.eventId));
    }catch(e){lastFailure=String(e.message);return {ok:false,reason:lastFailure};}
  }
  let nativeResponse=null,failedResponseDeletion=null,failedResponseRegenerate=null;
  const nativeTransportFailures=new WeakMap();
  function finishNativeResponseOperation(operation){
    const r=nativeResponse;if(!r||r.op!==operation)return;
    r.operationEnded=true;
    if(!r.transportClosed||!r.retireTransport||!r.httpFailure||r.phase==='content-filter'||r.output||!r.current())return;
    const receipt=Object.freeze({kind:'private-native-ended-transport'});nativeTransportFailures.set(receipt,r);
    try{r.transportRetireResult=r.retireTransport(receipt);if(r.transportRetireResult?.ok===true)r.phase='transport-retired';}
    catch(error){r.transportRetireResult={ok:false,code:String(error.message)};}
  }
  function readNativeTransportFailure(receipt){
    const r=nativeTransportFailures.get(receipt);
    if(!r||nativeResponse!==r||!alive()||busy||externalExpectation||unknownTransaction||r.phase==='content-filter'||!r.operationEnded
      ||r.op.active!==false||!r.transportClosed||r.output||!r.current()||!(r.httpFailure?.status>=400&&r.httpFailure.status<=599))return {ok:false,code:'NATIVE_ENDED_TRANSPORT_UNPROVEN'};
    return Object.freeze({ok:true,requestId:r.requestId,status:r.httpFailure.status,operationEnded:true,noOutput:true});
  }
  function prepareNativeResponse(operation,requestId){
    const op=nativeOperations.get(operation),ctx=getContext(),ledger=ctx.chatMetadata?.[LEDGER_KEY];
    if(!op||op.descriptor.route!=='Generate'||!['normal','regenerate'].includes(op.descriptor.type)||!nativeOperationCurrent(op)
      ||!validId(requestId)||inputBaseline?.requestId!==requestId||busy||externalExpectation||unknownTransaction
      ||verified!==ledger?.receipt?.digest)throw Error('NATIVE_RESPONSE_OPERATION_UNPROVEN');
    validateLive(ledger,ctx);
    const prefix=ctx.chat.map((m,i)=>({ref:m,bytes:canonicalNativeMessage(m,i)}));
    const r={owner,op,requestId,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),page:host.document,ledger,
      ledgerDigest:ledger.receipt.digest,prefix,index:prefix.length,phase:'dispatched',output:null,proof:null};
    const same=()=>alive()&&registry.active===owner&&host.document===r.page&&getContext().chat===r.chat
      &&getContext().chatMetadata===r.metadata&&getContext().getCurrentChatId()===r.chatId&&r.metadata[LEDGER_KEY]===r.ledger
      &&verified===r.ledgerDigest&&r.ledger.receipt.digest===r.ledgerDigest&&ledgerDigest(r.ledger)===r.ledgerDigest
      &&r.prefix.every((p,i)=>r.chat[i]===p.ref&&canonicalNativeMessage(p.ref,i)===p.bytes);
    r.current=()=>{try{return same()&&r.chat.length===r.index+(r.output?1:0)&&(!r.output||r.chat[r.index]===r.output
      &&!r.output.is_user&&!r.output.is_system&&!r.output.extra?.[ID_KEY]&&canonical(messageProof(r.output))===r.proof);}catch{return false;}};
    r.view=Object.freeze({
      seal(index){if(nativeResponse!==r||r.phase!=='dispatched'||!nativeOperationCurrent(op)||!same()||index!==r.index
          ||r.chat.length!==index+1||r.chat[index]?.is_user||r.chat[index]?.is_system||r.chat[index]?.extra?.[ID_KEY])throw Error('NATIVE_RESPONSE_SEAL_UNPROVEN');
        const message=r.chat[index];if(!Number.isSafeInteger(message.swipe_id)||!Array.isArray(message.swipes)||message.swipes[message.swipe_id]!==message.mes)throw Error('NATIVE_RESPONSE_SELECTED_SWIPE_UNPROVEN');
        r.output=message;r.proof=canonical(messageProof(message));r.phase='sealed';return true;},
      complete(){if(nativeResponse!==r||r.phase!=='sealed'||!nativeOperationCurrent(op))throw Error('NATIVE_RESPONSE_COMPLETION_UNPROVEN');r.phase='completed';return true;},
      observeHttpFailure(response,body){
        if(nativeResponse!==r||r.phase!=='dispatched'||!nativeOperationCurrent(op)||r.output||!r.current()||typeof body!=='string')return false;
        let decoded=body;try{decoded=JSON.stringify(JSON.parse(body));}catch{}
        if(/content[\s_-]*filter/i.test(body)||/content[\s_-]*filter/i.test(decoded)){r.phase='content-filter';return false;}
        try{const prototype=host.Response.prototype,status=Object.getOwnPropertyDescriptor(prototype,'status').get.call(response),ok=Object.getOwnPropertyDescriptor(prototype,'ok').get.call(response);
          if(ok!==false||!(status>=400&&status<=599))return false;r.httpFailure=Object.freeze({response,status,bodyDigest:'sha256:'+digest(body)});return true;
        }catch{return false;}
      },
      closeTransport(retire){
        if(nativeResponse!==r||!nativeOperationCurrent(op)||r.output||typeof retire!=='function'||r.transportClosed)return false;
        r.transportClosed=true;r.retireTransport=retire;return true;
      },
      refuse(code){if(nativeResponse===r&&r.phase!=='content-filter')r.phase=code==='content-filter'?'content-filter':'unknown';},
    });nativeResponse=r;return r.view;
  }
  function failedNativeResponse(){
    const r=nativeResponse;
    if(!r||busy||externalExpectation||unknownTransaction||r.phase!=='completed'||!r.current()||settlements.has(r.output)||r.output.variables?.[r.output.swipe_id??0]?.stat_data)return null;
    try{validateLive(r.ledger,{...getContext(),chat:r.chat.slice(0,r.index)});return r;}catch{return null;}
  }
  async function verifyFailedNativeResponse(){
    const r=failedNativeResponse();if(!r)return {ok:false,reason:'failed-native-response-unproven'};
    const expected=encodeNativeRecords([{chat_metadata:r.metadata,user_name:'unused',character_name:'unused'},...r.chat]);
    const receipt=await adapter.readback({records:expected,still:r.current});
    if(failedNativeResponse()!==r||receipt?.confirmed!==true||receipt.layer!=='server-readback'
      ||canonicalNativeRecords(receipt.records)!==canonicalNativeRecords(expected))return {ok:false,reason:'failed-native-response-readback-unproven'};
    r.recoveryReadback=canonicalNativeRecords(expected);return {ok:true,code:'FAILED_NATIVE_RESPONSE_CONFIRMED',requestId:r.requestId};
  }
  function bindFailedNativeRegenerate(operation){
    const op=nativeOperations.get(operation),r=failedNativeResponse();
    if(!r)return null;
    if(!op||op.descriptor.route!=='Generate'||op.descriptor.type!=='regenerate'||!nativeOperationCurrent(op)
      ||!r.recoveryReadback)throw Error('FAILED_NATIVE_REGENERATE_OPERATION_UNPROVEN');
    failedResponseRegenerate={operation:op,response:r};return true;
  }
  function readFailedNativeRegeneratePrefix(){
    const r=failedNativeResponse();if(!r||failedResponseRegenerate?.response!==r||!nativeOperationCurrent(failedResponseRegenerate.operation)
      ||!(generation?.kind==='failed-native-response'&&generation.response===r||requestAdmission?.type==='regenerate'&&requestAdmission.still())
      ||r.recoveryReadback!==canonicalNativeRecords(encodeNativeRecords([{chat_metadata:r.metadata,user_name:'unused',character_name:'unused'},...r.chat])))return null;
    return Object.freeze({kind:'failed-native-response',requestId:r.requestId,index:r.index,
      rebindAfterDelete(){const d=failedResponseDeletion;if(!d||d.response!==r||d.confirmed!==true||!alive()||registry.active!==owner
        ||getContext().chat!==r.chat||getContext().chatMetadata!==r.metadata||getContext().getCurrentChatId()!==r.chatId
        ||host.document!==r.page||r.chat.length!==r.index||r.chat.some((m,i)=>m!==r.prefix[i].ref||canonicalNativeMessage(m,i)!==r.prefix[i].bytes)
        ||verified!==r.metadata[LEDGER_KEY]?.receipt?.digest)throw Error('FAILED_NATIVE_DELETE_PREFIX_UNPROVEN');return true;}});
  }

  let returnContinue=null;
  function prepareReturnContinue(operation) {
    const op=nativeOperations.get(operation),ctx=getContext(),l=ctx.chatMetadata?.[LEDGER_KEY];
    if(!op||op.descriptor.route!=='Generate'||op.descriptor.type!=='continue'||!nativeOperationCurrent(op))throw Error('RETURN_CONTINUE_OPERATION_UNPROVEN');
    if(!l?.pendingNarrative)return null;
    const marker=ctx.chat.at(-1),event=l.records.find(r=>r.uid===l.pendingNarrative.returnUid);
    if(marker?.extra?.[ID_KEY]?.uid===event?.deathUid&&!marker.is_system)return null;
    if(busy||externalExpectation||unknownTransaction||verified!==l.receipt?.digest)throw Error('RETURN_CONTINUE_READBACK_UNPROVEN');
    validateLive(l,ctx);
    const displays=(l.displaySources??[]).filter(d=>d.uid===event?.restoreSourceUid&&!d.retirement);
    const deaths=l.records.filter(r=>r.uid===event?.deathUid&&r.kind==='death'&&!r.retirement);
    const markers=ctx.chat.filter(m=>m.extra?.[ID_KEY]?.uid===event?.restoreSourceUid);
    const proof=liveProof(marker,ctx.chat.length-1,ctx),state=marker?.variables?.[marker.swipe_id??0]?.stat_data;
    if(l.records.filter(r=>r.uid===event?.uid).length!==1||event?.kind!=='return'||event.narrativeStatus!=='pending'
      ||event.uid!==l.frontierUid||event.uid!==l.currentState.returnUid||l.pendingNarrative.archiveId!==event.targetArchiveId
      ||displays.length!==1||deaths.length!==1||markers.length!==1||markers[0]!==marker
      ||ctx.chat.filter(m=>m.extra?.[ID_KEY]?.uid===event.deathUid).length!==1
      ||ctx.chat.at(-2)?.extra?.[ID_KEY]?.uid!==event.deathUid
      ||!proof.isSystem||proof.isUser||proof.ignored||marker.extra?.回归存档点!==true
      ||displays[0].returnUid!==event.uid||displays[0].revision!==proof.revision||marker.extra[ID_KEY].revision!==proof.revision
      ||displays[0].swipeId!==proof.swipeId||event.restoreSourceUid!==l.currentState.sourceUid
      ||(event.revision!==l.currentState.stateRevision&&!returnConsumerStateReceipt(l,event,displays[0],marker))||'sha256:'+digest(canonical(state))!==l.currentState.stateRevision)throw Error('RETURN_CONTINUE_MARKER_UNPROVEN');
    completeAliveState(state,l.currentState.timelineId);
    if(state.顶层.时间!==l.currentState.gameTime)throw Error('RETURN_CONTINUE_STATE_UNPROVEN');
    if(returnContinue?.active&&returnContinue.current())throw Error('RETURN_CONTINUE_ALREADY_RESERVED');
    const r={active:true,operation:op,chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),page:host.document,
      ledger:l,ledgerRevision:l.revision,ledgerDigest:l.receipt.digest,index:ctx.chat.length,uid:mint('msg'),eventId:mint('event'),ownerLease:leaseId,
      returnUid:event.uid,deathUid:event.deathUid,restoreSourceUid:event.restoreSourceUid,markerRevision:proof.revision,
      prefix:ctx.chat.map(m=>({m,bytes:canonicalNativeMessage(m,ctx.chat.indexOf(m))})),output:null,sealed:false,committing:false,phase:'active',cancellationPhase:'live',commitReceipt:null,attachmentStage:null};
    const current=()=>{
      try {const c=getContext();return r.active&&['live','commit-in-flight'].includes(r.cancellationPhase)&&r.nativeSignal?.aborted!==true&&returnContinue===r&&nativeOperationCurrent(r.operation)&&alive()
        &&host.document===r.page&&c.chat===r.chat&&c.chatMetadata===r.metadata&&c.getCurrentChatId()===r.chatId
        &&c.chatMetadata[LEDGER_KEY]===r.ledger&&r.ledger.revision===r.ledgerRevision&&r.ledger.receipt.digest===r.ledgerDigest
        &&r.ledger.receipt.digest===ledgerDigest(r.ledger)&&r.ledger.pendingNarrative?.returnUid===r.returnUid
        &&c.chat.length===r.index+(r.output?1:0)&&r.prefix.every((p,i)=>c.chat[i]===p.m&&canonicalNativeMessage(p.m,i)===p.bytes)
        &&(!r.output||c.chat[r.index]===r.output&&r.output.extra?.deathReturnContinueOutput?.uid===r.uid);
      }catch{return false;}
    };
    r.current=current;
    const check=()=>{if(!current())throw Error('RETURN_CONTINUE_OUTPUT_EXPIRED');return true;};
    const reserveBirth=()=>{
      check();if(!r.sealed||!r.output||!r.output.mes.trim()||r.output.mes==='...')throw Error('RETURN_CONTINUE_BODY_UNCONFIRMED');
      const p=messageProof(r.output);if(p.isUser||p.isSystem||p.ignored)throw Error('RETURN_CONTINUE_ASSISTANT_UNPROVEN');
      const old=births.get(r.output);
      if(old&&(old.uid!==r.uid||canonical(old.proof)!==canonical(p)))throw Error('RETURN_CONTINUE_BODY_CHANGED');
      births.set(r.output,{chat:r.chat,chatId:r.chatId,index:r.index,uid:r.uid,eventId:r.eventId,type:'continue',proof:p});
    };
    const committed=()=>{
      const c=getContext(),ledger=c.chatMetadata?.[LEDGER_KEY],e=ledger?.records.find(e=>e.uid===r.returnUid),out=c.chat[r.index];
      const exact=r.commitReceipt;
      return exact?.phase==='committed'&&exact.cancellationPhase==='committed'&&exact.output===out&&exact.outputIndex===r.index&&exact.outputUid===r.uid
        &&exact.outputBody===out?.mes&&exact.outputProof===messageProof(out).revision&&exact.stateDigest===r.commitReceipt.stateDigest
        &&exact.ledgerBatchId===ledger.receipt?.batchId&&exact.ledgerRevision===ledger.revision&&exact.ledgerDigest===ledgerDigest(ledger)
        &&r.nativeSignal?.aborted!==true&&nativeOperationCurrent(r.operation)&&alive()&&host.document===r.page&&c.chat===r.chat&&c.chatMetadata===r.metadata&&c.getCurrentChatId()===r.chatId
        &&out?.extra?.[ID_KEY]?.uid===r.uid&&e?.narrativeStatus==='generated'&&e.sceneMessageUid===r.uid&&!ledger.pendingNarrative
        &&verified===ledger.receipt?.digest&&ledger.receipt?.confirmed===true&&ledger.receipt.layer==='server-readback'
        &&ledger.receipt.digest===ledgerDigest(ledger)&&r.prefix.every((p,i)=>canonicalNativeMessage(c.chat[i],i)===p.bytes);
    };
    const confirmDurableCommit=async()=>{
      const exact=r.commitReceipt;
      const c=getContext(),ledger=c.chatMetadata?.[LEDGER_KEY],e=ledger?.records.find(entry=>entry.uid===r.returnUid),out=c.chat[r.index];
      const sameCommittedContext=()=>{
        const now=getContext(),nowLedger=now.chatMetadata?.[LEDGER_KEY],nowOutput=now.chat[r.index],nowEvent=nowLedger?.records.find(entry=>entry.uid===r.returnUid);
        return alive()&&host.document===r.page&&now.chat===r.chat&&now.chatMetadata===r.metadata&&now.getCurrentChatId()===r.chatId
          &&nowLedger===r.ledger&&nowOutput===r.output&&nowOutput?.extra?.[ID_KEY]?.uid===r.uid&&nowOutput.mes===exact?.outputBody
          &&messageProof(nowOutput).revision===exact?.outputProof&&nowEvent?.narrativeStatus==='generated'&&nowEvent.sceneMessageUid===r.uid
          &&nowLedger.receipt?.batchId===exact?.ledgerBatchId&&nowLedger.revision===exact?.ledgerRevision&&ledgerDigest(nowLedger)===exact?.ledgerDigest
          &&!nowLedger.pendingNarrative&&r.prefix.every((p,i)=>canonicalNativeMessage(now.chat[i],i)===p.bytes);
      };
      if(!exact||exact.phase!=='committed'||exact.cancellationPhase!=='committed'||exact.output!==out||exact.outputBody!==out?.mes
        ||exact.outputProof!==messageProof(out).revision||exact.outputUid!==out?.extra?.[ID_KEY]?.uid
        ||exact.ledgerBatchId!==ledger?.receipt?.batchId||exact.ledgerRevision!==ledger?.revision||exact.ledgerDigest!==ledgerDigest(ledger)
        ||e?.narrativeStatus!=='generated'||e.sceneMessageUid!==r.uid||ledger.pendingNarrative
        ||!r.prefix.every((p,i)=>canonicalNativeMessage(c.chat[i],i)===p.bytes))return {ok:false,reason:'RETURN_CONTINUE_DURABLE_READBACK_LOCAL_MISMATCH'};
      let receipt;
      try {
        receipt=await adapter.readback({records:[],still:sameCommittedContext,
          contract:{kind:'return-continue-commit',outputUid:exact.outputUid,outputBody:exact.outputBody,outputProof:exact.outputProof,
            stateDigest:exact.stateDigest,ledgerBatchId:exact.ledgerBatchId,ledgerRevision:exact.ledgerRevision,ledgerDigest:exact.ledgerDigest,
            narrativeUid:r.returnUid,sceneMessageUid:r.uid}});
      } catch(error) {
        lastFailure=String(error.message);return {ok:false,reason:'RETURN_CONTINUE_DURABLE_READBACK_ERROR'};
      }
      if(!sameCommittedContext()){lastFailure='return-continue-durable-readback-owner-changed';return {ok:false,reason:lastFailure};}
      const durable=receipt?.returnContinue;
      const matches=receipt?.confirmed===true&&receipt?.layer==='server-readback'&&receipt?.status==='confirmed'
        &&durable?.confirmed===true&&durable?.outputUid===exact.outputUid&&durable?.outputBody===exact.outputBody
        &&durable?.outputProof===exact.outputProof&&durable?.stateDigest===exact.stateDigest
        &&durable?.ledgerBatchId===exact.ledgerBatchId&&durable?.ledgerRevision===exact.ledgerRevision&&durable?.ledgerDigest===exact.ledgerDigest
        &&durable?.narrativeUid===r.returnUid&&durable?.narrativeStatus==='generated'&&durable?.sceneMessageUid===r.uid;
      if(!matches){lastFailure='return-continue-durable-readback-mismatch';return {ok:false,reason:lastFailure};}
      lastFailure=null;return {ok:true,receipt};
    };
    r.reserveBirth=reserveBirth;r.committed=committed;
    r.view=Object.freeze({uid:r.uid,index:r.index,ownerLease:r.ownerLease,baseStateRevision:l.currentState.stateRevision,returnUid:r.returnUid,deathUid:r.deathUid,restoreSourceUid:r.restoreSourceUid,
      current,check,isCommitted:committed,stageAttachment(name){check();if(r.attachmentStage)throw Error('RETURN_CONTINUE_ATTACHMENT_ALREADY_STAGED');const stage={name:String(name??''),extra:{}};r.attachmentStage=stage;return stage;},checkAttachmentStage(stage){check();if(r.attachmentStage!==stage||!stage||typeof stage.extra!=='object')throw Error('RETURN_CONTINUE_ATTACHMENT_STAGE_EXPIRED');return true;},bindSignal(signal){check();if(!signal||signal.aborted!==false||typeof signal.addEventListener!=='function'||r.nativeSignal&&r.nativeSignal!==signal)throw Error('RETURN_CONTINUE_ABORT_SIGNAL_UNPROVEN');r.nativeSignal=signal;check();},assert(index){check();if(index!==r.index||r.chat[index]!==r.output)throw Error('RETURN_CONTINUE_MESSAGE_ID_MISMATCH');return r.output;},create(message){check();if(r.output||message.extra?.[ID_KEY]||message.is_user||message.is_system||typeof message.mes!=='string')throw Error('RETURN_CONTINUE_CREATE_REJECTED');
        message.extra={...message.extra,deathReturnContinueOutput:{uid:r.uid,returnUid:r.returnUid}};r.output=message;r.chat.push(message);check();return r.index;},
      seal(){check();if(r.sealed)return reserveBirth();r.sealed=true;reserveBirth();},
      async complete(){
        if(r.phase==='committed'){
          const durable=await confirmDurableCommit();
          if(durable.ok)return {ok:true,confirmed:true,layer:'server-readback',uid:r.uid};
          throw Error(durable.reason??'RETURN_CONTINUE_DURABLE_READBACK_UNPROVEN');
        }
        if(r.phase==='save-unknown')throw Error('RETURN_CONTINUE_SAVE_UNKNOWN');
        check();reserveBirth();
        const s=settlements.get(r.output);if(!s||s.chat!==r.chat||s.chatId!==r.chatId||s.variable!==r.output.variables?.[r.output.swipe_id??0]||canonical(s.state)!==canonical(s.variable.stat_data)||canonical(s.proof)!==canonical(messageProof(r.output)))throw Error('RETURN_CONTINUE_SETTLEMENT_UNPROVEN');
        completeAliveState(s.state,r.ledger.currentState.timelineId);
        if(s.clock.timelineId!==r.ledger.currentState.timelineId||s.clock.gameTime<r.ledger.currentState.gameTime)throw Error('RETURN_CONTINUE_STATE_SOURCE_MISMATCH');
        if(r.committing||unknownTransaction||r.phase==='save-unknown'||r.phase==='cancelled')throw Error('RETURN_CONTINUE_SAVE_PENDING');r.committing=true;r.phase='committing';r.cancellationPhase='commit-in-flight';
        const readbackContract={kind:'return-continue-commit',outputUid:r.uid,outputBody:r.output.mes,outputProof:messageProof(r.output).revision,
          stateDigest:canonical(s.state),narrativeUid:r.returnUid,sceneMessageUid:r.uid};
        let result;try{result=await transaction(api=>api.sign(r.index,s.state,s.clock.timelineId,'ordinary',r.eventId),{operationStill:current,readbackContract});}catch(error){r.committing=false;r.phase='save-unknown';r.cancellationPhase='save-unknown';r.active=false;throw error;}
        if(!result.ok){r.committing=false;r.phase='save-unknown';r.cancellationPhase='save-unknown';r.active=false;throw Error(result.reason??'RETURN_CONTINUE_SAVE_UNCONFIRMED');}
        const c=getContext(),committedOutput=c.chat[r.index],postCommitCurrent=r.nativeSignal?.aborted!==true&&nativeOperationCurrent(r.operation)&&alive()&&host.document===r.page&&c.chat===r.chat&&c.chatMetadata===r.metadata&&c.getCurrentChatId()===r.chatId
          &&committedOutput===r.output&&committedOutput.extra?.[ID_KEY]?.uid===r.uid&&c.chat.length===r.index+1
          &&r.prefix.every((p,i)=>c.chat[i]===p.m&&canonicalNativeMessage(c.chat[i],i)===p.bytes)
          &&c.chatMetadata[LEDGER_KEY]?.receipt?.confirmed===true&&c.chatMetadata[LEDGER_KEY]?.receipt?.layer==='server-readback';
        if(!postCommitCurrent)throw Error('RETURN_CONTINUE_SAVE_OWNER_CHANGED');
        r.commitReceipt=Object.freeze({phase:'committed',cancellationPhase:'committed',output:r.output,outputIndex:r.index,outputUid:r.uid,outputBody:r.output.mes,outputProof:messageProof(r.output).revision,stateDigest:canonical(s.state),ledgerBatchId:r.ledger.receipt.batchId,ledgerRevision:r.ledger.revision,ledgerDigest:ledgerDigest(r.ledger)});
        r.phase='committed';r.cancellationPhase='committed';r.committing=false;r.active=false;if(!committed())throw Error('RETURN_CONTINUE_COMMIT_RECEIPT_UNCONFIRMED');
        const durable=await confirmDurableCommit();if(!durable.ok)throw Error(durable.reason??'RETURN_CONTINUE_DURABLE_READBACK_UNPROVEN');
        return {...result,uid:r.uid};},
      cancel(){if(r.commitReceipt?.phase==='committed'||r.phase==='committed')return {ok:false,code:'RETURN_CONTINUE_ALREADY_CONFIRMED'};if(r.phase==='save-unknown')return {ok:false,code:'RETURN_CONTINUE_SAVE_UNKNOWN'};r.phase='cancelled';r.cancellationPhase='cancelled';r.active=false;return {ok:true,code:'RETURN_CONTINUE_CANCELLED'};}});
    returnContinue=r;return r.view;
  }
  function readReturnContinueOutput(){return returnContinue&&(returnContinue.active&&returnContinue.current()||returnContinue.committed())?returnContinue.view:null;}
  function reserveReturnContinueBirth(index,type){
    if(!['continue','appendFinal'].includes(type)||!returnContinue?.active||index!==returnContinue.index||!returnContinue.current())return false;
    returnContinue.view.seal();return true;
  }
  function invalidateReturnContinue(){if(returnContinue)returnContinue.active=false;if(nativeContinue&&!['committed','unknown'].includes(nativeContinue.phase))nativeContinue.phase='cancelled';}

  function pendingMarkerProof(cap) {
    const l=cap.slot,m=cap.chat.at(-1),display=l.displaySources?.find(d=>d.uid===m?.extra?.[ID_KEY]?.uid);
    if(!display)return null;
    const event=l.records.find(r=>r.uid===display.returnUid),death=l.records.find(r=>r.uid===event?.deathUid),source=cap.chat.find(m=>m.extra?.[ID_KEY]?.uid===death?.uid);
    if(display.retirement||!display.isSystem||display.isUser||display.ignored||!m.extra?.回归存档点||event?.kind!=='return'
      ||event.uid!==l.frontierUid||l.pendingNarrative?.returnUid!==event.uid||event.narrativeStatus!=='pending'
      ||event.restoreSourceUid!==display.uid||l.currentState.sourceUid!==display.uid||death?.kind!=='death'||!source)throw Error('pending-marker-source-unproven');
    const state=source.variables?.[source.swipe_id??0]?.stat_data,markerState=m.variables?.[m.swipe_id??0]?.stat_data;completeAliveState(state,l.currentState.timelineId);
    const consumerReceipt=returnConsumerStateReceipt(l,event,display,m);
    let carrierValue=null,carrierState=null;
    if(consumerReceipt)carrierState=clone(markerState);
    else if('sha256:'+digest(canonical(state))!==l.currentState.stateRevision){
      // Phase1 marks the display carrier as processed after cloning the source.
      // Only that owner-controlled flag may be synchronized in the deletion batch.
      if(![false,undefined].includes(state.顶层._派生?.楼层已展开)||markerState?.顶层?._派生?.楼层已展开!==true)throw Error('pending-marker-restored-state-mismatch');
      const probe=clone(state);probe.顶层._派生.楼层已展开=true;
      if('sha256:'+digest(canonical(probe))!==l.currentState.stateRevision)throw Error('pending-marker-restored-state-mismatch');
      carrierValue=true;
    }
    if('sha256:'+digest(canonical(markerState))!==l.currentState.stateRevision||(event.revision!==l.currentState.stateRevision&&!consumerReceipt)
      ||state.顶层.时间!==l.currentState.gameTime)throw Error('pending-marker-restored-state-mismatch');
    return {kind:'pending-marker',markerUid:display.uid,baseSourceUid:display.uid,frontierUid:event.uid,stateSourceUid:death.uid,carrierValue,...(consumerReceipt?{carrierState,consumerReceipt}:{}),currentState:{...clone(l.currentState),sourceUid:death.uid}};
  }
  function prefixClock(prefix) {
    if(prefix.kind==='return'){
      const ctx=getContext(),l=ctx.chatMetadata?.[LEDGER_KEY],display=l?.displaySources?.find(d=>d.returnUid===prefix.uid);
      const message=ctx.chat.find(m=>m.extra?.[ID_KEY]?.uid===display?.uid);
      const receipt=display?.retirement?.consumerReceipt??(message?consumerStore(message,display).receipt:null);
      if(confirmedReturnConsumerRevision(prefix,display,receipt,receipt?.resultStateRevision,l?.revision))
        return {gameTime:prefix.gameTime,timelineId:prefix.timelineId,stateRevision:receipt.resultStateRevision,sourceUid:prefix.restoreSourceUid,returnUid:prefix.uid};
    }
    return {gameTime:prefix.gameTime,timelineId:prefix.timelineId,stateRevision:prefix.kind==='return'?prefix.revision:prefix.stateRevision,
      sourceUid:prefix.kind==='return'?prefix.restoreSourceUid:prefix.stateSourceUid,returnUid:prefix.kind==='return'?prefix.uid:prefix.stateReturnUid};
  }
  function readRegeneratePrefixProof() {
    const cap=capture();validateLive(cap.slot,cap.ctx);
    if(verified!==cap.slot.receipt.digest)throw Error('regenerate-prefix-readback-unproven');
    if(admittedRegenerateUserPrefix(cap.ctx)){regenerateUserBirth.captureReady=true;return Object.freeze({kind:'user-source',frontierUid:regenerateUserBirth.uid});}
    const proof=pendingMarkerProof(cap);
    if(!proof||!cap.still())throw Error('pending-marker-regenerate-unproven');
    return Object.freeze(clone(proof));
  }
  async function generationStarted(type,options,dryRun) {
    generation=null;regenerateUserBirth=null;
    const admission=requestAdmission;requestAdmission=null;
    if(type!=='regenerate'||dryRun)return;
    if(!admission||admission.type!==type||admission.options!==options||!admission.still()){lastFailure='regenerate-request-admission-unproven';return;}
    try {
      const failed=failedNativeResponse();
      if(failed&&failed.recoveryReadback&&failedResponseRegenerate?.response===failed&&nativeOperationCurrent(failedResponseRegenerate.operation)){generation={kind:'failed-native-response',response:failed,operation:failedResponseRegenerate.operation,chat:failed.chat,metadata:failed.metadata,chatId:failed.chatId,
        ledger:failed.ledger,revision:failed.ledger.revision,refs:[...failed.chat],proofs:failed.chat.map((m,i)=>canonical(liveProof(m,i,getContext()))),metadataProof:canonical(failed.metadata)};return;}
      const cap=capture();validateLive(cap.slot,cap.ctx);
      if(verified!==cap.slot.receipt.digest)throw Error('regenerate-prefix-readback-unproven');
      const marker=pendingMarkerProof(cap);
      if(marker){generation={...marker,uid:marker.markerUid,prefixUid:marker.frontierUid,chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,
        ledger:cap.slot,revision:cap.slot.revision,refs:[...cap.chat],proofs:cap.chat.map((m,i)=>canonical(liveProof(m,i,cap.ctx))),eventId:mint('generation'),metadataProof:canonical(cap.metadata)};return;}
      const message=cap.chat.at(-1),r=cap.slot.records.find(r=>r.uid===message?.extra?.[ID_KEY]?.uid);
      if(r?.kind==='input'&&r.isUser===true&&!r.isSystem&&!r.retirement&&r.uid===cap.slot.frontierUid&&message?.is_user===true&&!message.is_system){
        resolveCurrent(cap.slot,cap.ctx,validateLive(cap.slot,cap.ctx));
        regenerateUserBirth={chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,page:host.document,target:target(cap.ctx),options,uid:r.uid,baseline:null,captureReady:false,
          refs:cap.chat.map((message,i)=>({message,uid:message.extra?.[ID_KEY]?.uid,proof:canonical(liveProof(message,i,cap.ctx))}))};return;
      }
      if(!['ordinary','checkpoint'].includes(r?.kind)||r.isUser||r.isSystem||r.uid!==cap.slot.frontierUid)return;
      const prefix=cap.slot.records.find(p=>p.uid===r.parentUid);
      if(!(prefix?.isUser||prefix?.kind==='return')||!validId(prefixClock(prefix).stateRevision))return;
      const pc=prefixClock(prefix),pm=cap.chat.find(m=>m.extra?.[ID_KEY]?.uid===pc.sourceUid),ps=pm?.variables?.[pm.swipe_id??0]?.stat_data;
      completeAliveState(ps,pc.timelineId);
      if('sha256:'+digest(canonical(ps))!==pc.stateRevision||ps.顶层.时间!==pc.gameTime)throw Error('regenerate-prefix-state-unproven');
      const archives=cap.slot.archives.filter(a=>!a.retirement&&(a.frontierUid===r.uid||a.createdAfterUid===r.uid||(a.anchor.source?.uid??a.anchor.messageUid)===r.uid));
      if(archives.some(a=>a.createdAfterUid!==r.uid||(a.anchor.source?.uid??a.anchor.messageUid)!==r.uid)
        ||cap.slot.records.some(e=>e.kind==='return'&&archives.some(a=>a.archiveId===e.targetArchiveId)))throw Error('regenerate-archive-causal-branch-unproven');
      const pending=cap.metadata.死亡回归存档?.随机排期?.pending,needsRollback=archives.length>0||!!pending||!!r.checkpointWindowClosure;
      if(pending)acquireLoadedScheduleSourceLease(cap.chat.length-1);
      const rollback=needsRollback?await adapter.captureRegenerate?.({ctx:cap.ctx,ledger:cap.slot,source:r,prefix,archives}):null;
      if(!cap.still())throw Error('regenerate-replay-owner-changed');
      if(needsRollback&&!rollback)throw Error('regenerate-archive-rollback-unavailable');
      generation={chat:cap.chat,metadata:cap.metadata,chatId:cap.chatId,ledger:cap.slot,revision:cap.slot.revision,
        refs:[...cap.chat],proofs:cap.chat.map((m,i)=>canonical(liveProof(m,i,cap.ctx))),uid:r.uid,eventId:mint('generation'),prefixUid:prefix.uid,
        metadataProof:canonical(cap.metadata),archives:archives.map(a=>a.archiveId),rollback};
    }catch(e){lastFailure=String(e.message);}
  }
  async function messageDeleted(length) {
    const manual=manualDeletion;manualDeletion=null;
    if(manual){const ctx=getContext(),ledger=ctx.chatMetadata?.[LEDGER_KEY];
      if(alive()&&ctx.chat===manual.chat&&ctx.chatMetadata===manual.metadata&&ctx.getCurrentChatId()===manual.chatId
        &&length===manual.length&&ctx.chat.length===length&&verified===manual.digest&&ledger?.receipt?.digest===manual.digest
        &&ledgerDigest(ledger)===manual.digest){lastFailure=null;return {ok:true,confirmed:true,layer:'server-readback',manualDelete:true};}
    }
    const g=generation;generation=null;
    if(!g){lastFailure='delete-without-native-regenerate-certificate';return;}
    try {
      const ctx=getContext();
      if(!alive()||ctx.chat!==g.chat||ctx.chatMetadata!==g.metadata||ctx.getCurrentChatId()!==g.chatId
        ||ctx.chatMetadata[LEDGER_KEY]!==g.ledger||g.ledger.revision!==g.revision||length!==g.refs.length-1||ctx.chat.length!==length
        ||canonical(ctx.chatMetadata)!==g.metadataProof
        ||ctx.chat.some((m,i)=>m!==g.refs[i]||canonical(liveProof(m,i,ctx))!==g.proofs[i]))throw Error('native-delete-prefix-source-changed');
      deletionPermit=g;
      if(g.kind==='failed-native-response'){
        const r=g.response;
        if(r.phase!=='completed'||nativeResponse!==r||!nativeOperationCurrent(g.operation)||r.output!==g.refs.at(-1)||r.output.extra?.[ID_KEY]
          ||r.output.variables?.[r.output.swipe_id??0]?.stat_data||settlements.has(r.output))throw Error('FAILED_NATIVE_DELETE_CERTIFICATE_EXPIRED');
        const result=await transaction(()=>({failedNativeResponseRemoved:true,requestId:r.requestId}));
        if(result?.ok!==true||result.confirmed!==true||result.layer!=='server-readback')throw Error(result?.reason??'FAILED_NATIVE_DELETE_SAVE_UNCONFIRMED');
        failedResponseDeletion={response:r,confirmed:true,batchId:result.batchId};r.phase='removed';retainBranchBase();return;
      }
      const result=await transaction(api=>{
        if(g.kind==='pending-marker'){
          const event=api.ledger.records.find(r=>r.uid===g.frontierUid),display=api.ledger.displaySources.find(d=>d.uid===g.markerUid);
          display.retirement={kind:'native-regenerate-marker-delete',generationEventId:g.eventId,prefixUid:g.frontierUid,stateSourceUid:g.stateSourceUid,stateRevision:g.currentState.stateRevision,...(g.consumerReceipt?{consumerReceipt:clone(g.consumerReceipt)}:{})};
          event.restoreSourceUid=g.stateSourceUid;api.ledger.currentState=clone(g.currentState);
          return {prefixUid:g.frontierUid,retiredDisplayUid:g.markerUid};
        }
        const r=api.ledger.records.find(r=>r.uid===g.uid),prefix=api.ledger.records.find(r=>r.uid===g.prefixUid);
        r.retirement={kind:'native-regenerate-delete',sourcePath:'script.js:4340-4360',generationEventId:g.eventId,prefixUid:g.prefixUid};
        for(const id of g.archives){const a=api.ledger.archives.find(a=>a.archiveId===id);a.retirement={...r.retirement,sourceUid:r.uid};}
        if(g.rollback){delete api.ledger.regenerateUndoDigest;
        for(const id of g.rollback.restoredArchiveIds){const a=api.ledger.archives.find(a=>a.archiveId===id);
            a.scheduleRestore={version:1,kind:'native-regenerate-replay-restore',sourceUid:r.uid,generationEventId:g.eventId,prefixUid:g.prefixUid,stateRevision:a.stateRef.digest};}
          pruneReplay(api.records[0].chat_metadata,api.ledger,g.rollback.restoredArchiveIds);
        }
        api.ledger.frontierUid=prefix.uid;
        api.ledger.currentState=prefixClock(prefix);
        if(r.sceneForReturnUid){const event=api.ledger.records.find(e=>e.uid===r.sceneForReturnUid);
          if(event.sceneMessageUid!==r.uid)throw Error('regenerate-scene-source-changed');
          event.narrativeStatus='pending';event.sceneMessageUid=null;
          api.ledger.pendingNarrative={returnUid:event.uid,archiveId:event.targetArchiveId,status:'pending-generation'};
        }
        return {prefixUid:prefix.uid,retiredUid:r.uid};
      },{prepareBatch:records=>{
        if(g.rollback)adapter.applyRegenerate(records,g.rollback);
        if(g.kind==='pending-marker'&&g.carrierState){
          const row=records.find(r=>r.extra?.[ID_KEY]?.uid===g.stateSourceUid);
          row.variables[row.swipe_id??0].stat_data=clone(g.carrierState);
          if('sha256:'+digest(canonical(row.variables[row.swipe_id??0].stat_data))!==g.currentState.stateRevision)throw Error('pending-marker-consumer-state-mismatch');
        }
        if(g.kind==='pending-marker'&&g.carrierValue===true){
          const row=records.find(r=>r.extra?.[ID_KEY]?.uid===g.stateSourceUid),state=row?.variables?.[row.swipe_id??0]?.stat_data;
          state.顶层._派生.楼层已展开=true;
          if('sha256:'+digest(canonical(state))!==g.currentState.stateRevision)throw Error('pending-marker-batch-state-mismatch');
        }
      }});
      if(!result.ok)throw Error(result.reason);
    }catch(e){lastFailure=String(e.message);}finally{deletionPermit=null;}
  }
  function dispose() {
    if(dead)return;invalidateReturnContinue();dead=true;verified=null;inputBaseline=null;regenerateUserBirth=null;
    if(activePrewait)cancelNativePrewait(activePrewait.ticket);
    prewaitRequests.clear();activePrewait=null;
    stops.splice(0).forEach(stop=>stop());
    adapter.onDispose?.();
    if(registry.active===owner) {registry.active=null;if(host.deathReturnPromptProviderV1===provider)delete host.deathReturnPromptProviderV1;}
  }
  function expectExternalBatch(records) {
    if(!alive()||busy||externalExpectation)throw Error('external-ledger-transaction-conflict');
    externalExpectation=canonicalNativeRecords(records);
  }
  function attestPublishedReadback(receipt) {
    const expected=externalExpectation;externalExpectation=null;
    if(!expected||!alive()||receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonicalNativeRecords(receipt.records)!==expected)return {ok:false,reason:'external-readback-unproven'};
    const ctx=getContext(),actual=canonicalNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat]);
    if(actual!==expected)return {ok:false,reason:'external-publication-unproven'};
    validateLive(ctx.chatMetadata[LEDGER_KEY],ctx);verified=ctx.chatMetadata[LEDGER_KEY].receipt.digest;
    releasePublishedPrefixes(ctx);
    if(nativeContinue?.phase==='sealed'&&ctx.chatMetadata[LEDGER_KEY].records.find(r=>r.uid===nativeContinue.uid)?.revision===nativeContinue.newProof.revision){nativeContinue.phase='committed';nativeContinue.ledger=ctx.chatMetadata[LEDGER_KEY];}
    return {ok:true};
  }
  let inputSentStop,inputSentAfterSign=null;
  async function inputSentTail(index){
    const result=await signSent(index);
    if(result?.ok===true&&result.confirmed===true&&result.layer==='server-readback'&&inputSentAfterSign)await inputSentAfterSign(index,result);
    return result;
  }
  function attachInputSentTail({onLast,afterSignSent}) {
    if(!alive()||typeof onLast!=='function')throw Error('INPUT_SENT_TAIL_DEPENDENCY_REQUIRED');
    if(afterSignSent!==undefined&&typeof afterSignSent!=='function')throw Error('INPUT_SENT_CONFIRMED_CALLBACK_REQUIRED');
    inputSentAfterSign=afterSignSent??null;
    inputSentStop=onLast('message_sent',inputSentTail).stop;
    return {ok:true,scope:'native-message-sent-after-MVU'};
  }
  function readNotificationProducerSource(index){const cap=capture();validateLive(cap.slot,cap.ctx,true);if(verified!==cap.slot.receipt?.digest||cap.slot.receipt.digest!==ledgerDigest(cap.slot))throw Error('NOTIFICATION_LEDGER_READBACK_REQUIRED');const lease=acquireSourceLease(index),line=cap.slot.currentState?.timelineId;if(!Number.isSafeInteger(line)||line<1||!cap.still()||!checkSourceLease(lease))throw Error('NOTIFICATION_TIMELINE_UNPROVEN');return Object.freeze({lease,line});}
  const owner={rollbackUncommittedMVU,beginFirstManualRecoveryV1,readFirstManualRecoveryV1,closeFirstManualRecoveryV1,readManualPhoneReplayV1,beginCommittedManualRerollV1,readCommittedManualRerollV1,abortCommittedManualRerollV1,completeCommittedManualRerollV1,recoverCommittedManualRerollV1,deleteNativeTailV1,readEffectiveHistoryV1,readNativeTransportFailure,prepareNativeResponse,verifyFailedNativeResponse,readFailedNativeRegeneratePrefix,bindFailedNativeRegenerate,rerollHistoricalSource,readBranches,readSwipeChoices,prepareNativeContinue,readNativeContinue,nativeContinuationSpan,verifyNativeContinuationSpan,applyNativeContinuation,completeNativeContinue,reselectOpening,readNotificationProducerSource,getConsumerApiV1,readArchiveViewV1,readConsumerResultV1,commitConsumerResultV1,prepareReturnContinue,readReturnContinueOutput,invalidateReturnContinue,prepareNativePrewait,awaitNativePrewait,consumeNativePrewait,cancelNativePrewait,invokeNativeOperation,withNativeSlashScope,bindNativeSlashExecutionScope,invokeNativeSlashScope,holdNativeSlashTask,selectNativeOperationMember,cleanupNativeOperationMember,waitForOwnerOperation,configureNativePromptPreviewWait,attachInputSentTail,leaseId,provider,transaction,verifyLoaded,reconcileUnknownTransaction,configureRequestWait,waitForConfirmedRequest,noteSettlement,signReceived,signSent,dispose,alive,expectExternalBatch,attestPublishedReadback,
    cancelExternalBatch:()=>{externalExpectation=null;},
    getLastFailure:()=>lastFailure,mint:mintRequest,birth,noteBirth,reserveOpeningBirth,acquireSourceLease,acquireLoadedDeathSourceLease,acquireLoadedScheduleSourceLease,checkSourceLease,readLiveSourceProof,readCommittedArchive,verifyArchiveCommitReceipt,readArchiveCommitEvidence,readArchiveCommitEvidenceById,readInputBaselineReceipt,verifyInputBaselineReceipt,readRegeneratePrefixProof,
    openSourceRevisionHandoff,observeSourceRevisionMetadata,observeSourceRevisionWrite,finishSourceRevisionHandoff,verifySourceRevisionHandoff,readSourceRevisionHandoff,acceptSourceRevisionHandoff,issueCommittedSourceRevisionReceipt,verifyCommittedSourceRevisionReceipt};
  notificationOwners.add(owner);notificationFactoryOwners.add(owner);registry.active=owner;host.deathReturnPromptProviderV1=provider;
  previous?.dispose();
  if(adapter.onFirst)stops.push(adapter.onFirst('message_sent',index=>{noteBirth(index,'message_sent');noteCommittedCurrentBirth('message_sent');}).stop);
  if(adapter.onFirst)stops.push(adapter.onFirst('message_received',(index,type)=>{noteBirth(index,type);noteCommittedCurrentBirth('message_received');}).stop);
  inputSentStop=on('message_sent',inputSentTail).stop;
  stops.push(()=>inputSentStop?.(),on('message_received',signReceived).stop,
    on('chat_id_changed',()=>{regenerateUserBirth=null;invalidateReturnContinue();verified=null;}).stop,
    on('message_edited',()=>{regenerateUserBirth=null;invalidateReturnContinue();verified=null;}).stop,on('message_swiped',()=>{regenerateUserBirth=null;invalidateReturnContinue();verified=null;}).stop,
    on('generation_stopped',()=>{regenerateUserBirth=null;invalidateReturnContinue();}).stop,on('generation_started',generationStarted).stop,on('message_deleted',messageDeleted).stop);
  stops.push(pagehide(dispose));
  return owner;
}
