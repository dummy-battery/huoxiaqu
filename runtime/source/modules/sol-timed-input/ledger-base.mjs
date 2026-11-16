import {LEDGER_KEY,ID_KEY,canonical,digest,messageProof,validateLedger,ledgerDigest,completeOrdinaryState} from "../sol-ledger/ledger.mjs";
import {canonicalHostSnapshot} from '../sol-save/cold-candidate/native-chat-codec.mjs';
// Array and canonical numeric-key page containers carry the same native pages.
// A replacement must preserve every page, not only the selected stat_data.
function variablePagesStamp(variables) {
  if(variables===undefined)return canonicalHostSnapshot({},[{variables}]);
  if(!variables||typeof variables!=='object')throw Error('BASE_VARIABLE_PAGES_UNPROVEN');
  const proto=Object.getPrototypeOf(variables);
  if(!Array.isArray(variables)&&!(proto===null||Object.getPrototypeOf(proto)===null&&Object.hasOwn(proto,'constructor')&&proto.constructor.prototype===proto))throw Error('BASE_VARIABLE_PAGES_UNPROVEN');
  const keys=Object.keys(variables);
  if(keys.some(key=>!/^(0|[1-9][0-9]*)$/.test(key)||!Number.isSafeInteger(Number(key)))||Array.isArray(variables)&&keys.length!==variables.length)throw Error('BASE_VARIABLE_PAGES_UNPROVEN');
  const pages=Object.fromEntries(keys.map(key=>[key,variables[key]]));
  return canonicalHostSnapshot({},[{variables:pages}]);
}

// Signed/raw source selection belongs to the sole writer (including first-page
// substituteParams). Ordinary unchanged sources can use its shared strict proof.
function sourceProof(owner,ctx,message,index) {
  let proof;
  if(typeof owner.readLiveSourceProof==='function')proof=owner.readLiveSourceProof(index);
  else {try {proof=messageProof(message);}catch {throw Error('OWNER_RAW_SOURCE_PROOF_UNAVAILABLE');}}
  const id=message.extra?.[ID_KEY];
  if(!owner.alive()||ctx.chat[index]!==message||!proof||id&&(proof.revision!==id.revision||proof.swipeId!==(message.swipe_id??null)))throw Error('OWNER_RAW_SOURCE_PROOF_UNPROVEN');
  return proof;
}

export function captureLedgerBase(getContext,owner,{generationType='normal',reservedTailCapability=null}={}) {
  const continuation=generationType==='continue'?owner.readNativeContinue?.():null;
  if(continuation){const ctx=getContext(),l=ctx.chatMetadata[LEDGER_KEY],base=continuation.readBase(),stateRevision='sha256:'+digest(canonical(base));
    return {base,frontierUid:continuation.uid,owner,isCurrent:continuation.current,
      sourceContext:{chatId:ctx.getCurrentChatId(),timelineId:l.currentState.timelineId,ledgerRevision:l.revision,stateRevision,currentState:canonical(l.currentState),generationType,retiredUid:null,markerDelete:false,baseSourceUid:continuation.uid,nativeBeforeRevision:continuation.oldRevision}};
  }
  const ctx=getContext(),chatId=ctx?.getCurrentChatId?.(),chat=ctx?.chat,metadata=ctx?.chatMetadata,l=metadata?.[LEDGER_KEY];
  if(!owner?.alive()||!chatId||!Array.isArray(chat)||l?.chatId!==chatId)throw Error('BASE_OWNER_UNPROVEN');
  validateLedger(l);
  if(l.receipt?.confirmed!==true||l.receipt.layer!=='server-readback'||l.receipt.digest!==ledgerDigest(l))throw Error('BASE_LEDGER_UNCONFIRMED');
  let c=l.currentState,frontier=l.frontierUid,retiredUid=null,markerDelete=false,baseSourceUid=c?.sourceUid;
  const failedRegenerate=generationType==='regenerate'?owner.readFailedNativeRegeneratePrefix?.():null;
  const userRegenerate=generationType==='regenerate'&&!failedRegenerate&&chat.at(-1)?.is_user===true;
  if(userRegenerate){const cert=owner.readRegeneratePrefixProof?.();if(cert?.kind!=='user-source'||cert.frontierUid!==frontier)throw Error('REGENERATE_USER_PREFIX_UNPROVEN');}
  if(generationType==='regenerate'&&!failedRegenerate&&!userRegenerate) {
    const display=l.displaySources?.find(d=>d.uid===chat.at(-1)?.extra?.[ID_KEY]?.uid);
    if(display) {
      const cert=owner.readRegeneratePrefixProof?.();
      if(cert?.kind!=='pending-marker'||cert.markerUid!==display.uid||cert.baseSourceUid!==display.uid||cert.frontierUid!==frontier
        ||display.returnUid!==frontier||cert.currentState?.stateRevision!==c.stateRevision
        ||canonical(cert.currentState)!==canonical({...c,sourceUid:cert.stateSourceUid}))throw Error('REGENERATE_MARKER_PROOF_UNPROVEN');
      c=cert.currentState;baseSourceUid=cert.baseSourceUid;retiredUid=cert.markerUid;markerDelete=true;
    } else {
    const last=l.records.find(r=>r.uid===frontier),prefix=l.records.find(r=>r.uid===last?.parentUid);
    if(!['ordinary','checkpoint'].includes(last?.kind)||last.isUser||last.isSystem||chat.at(-1)?.extra?.[ID_KEY]?.uid!==last.uid
      ||!(prefix?.isUser||prefix?.kind==='return'))throw Error('REGENERATE_PREFIX_UNPROVEN');
    retiredUid=last.uid;frontier=prefix.uid;
    c={gameTime:prefix.gameTime,timelineId:prefix.timelineId,stateRevision:prefix.kind==='return'?prefix.revision:prefix.stateRevision,
      sourceUid:prefix.kind==='return'?prefix.restoreSourceUid:prefix.stateSourceUid,returnUid:prefix.kind==='return'?prefix.uid:prefix.stateReturnUid};
    baseSourceUid=c.sourceUid;
    }
  }
  const m=chat.find(m=>m.extra?.[ID_KEY]?.uid===baseSourceUid);
  if(!m)throw Error('BASE_SOURCE_UNAVAILABLE');
  const swipe=m.swipe_id??null,variables=m.variables?.[swipe??0],state=variables?.stat_data;
  completeOrdinaryState(state,c.timelineId,chatId);
  const revision='sha256:'+digest(canonical(state)),proof=canonical(sourceProof(owner,ctx,m,chat.indexOf(m)));
  if(state.顶层.时间!==c.gameTime||revision!==c.stateRevision)throw Error('BASE_STATE_REVISION_MISMATCH');
  const stamp=canonical(c),ledgerRevision=l.revision;
  const recovery=reservedTailCapability===null?null:owner.readFirstManualRecoveryV1(reservedTailCapability);
  if(recovery){const lease=recovery.sourceLease;
    if(!recovery.current()||recovery.index!==chat.length-1||lease.committed||lease.isUser||lease.isSystem||!owner.checkSourceLease(lease))throw Error('BASE_RESERVED_TAIL_UNPROVEN');}
  const prefix=(recovery?chat.slice(0,recovery.index):chat).map((message,index)=>({message,proof:canonical(sourceProof(owner,ctx,message,index)),variables:message.variables,
    selected:message.variables?.[message.swipe_id??0],page:message.swipe_id??0,variableStamp:variablePagesStamp(message.variables),uid:message.extra?.[ID_KEY]?.uid}));
  const isCurrent=()=>{
    try {
    const now=getContext();
    return owner.alive()&&(!recovery||recovery.current())&&now?.getCurrentChatId?.()===chatId&&now.chat===chat&&now.chatMetadata===metadata
      &&prefix.every((p,i)=>chat[i]===p.message&&(p.message.swipe_id??0)===p.page&&(p.message.variables===p.variables&&p.message.variables?.[p.page]===p.selected||variablePagesStamp(p.message.variables)===p.variableStamp)
        &&p.message.extra?.[ID_KEY]?.uid===p.uid&&canonical(sourceProof(owner,now,p.message,i))===p.proof)
      &&chat.includes(m)&&(m.swipe_id??null)===swipe
      &&canonical(sourceProof(owner,now,m,chat.indexOf(m)))===proof&&'sha256:'+digest(canonical(m.variables?.[swipe??0]?.stat_data))===revision;
    }catch{return false;}
  };
  const rebindAfterDelete=()=>{
    if(failedRegenerate){failedRegenerate.rebindAfterDelete();return captureLedgerBase(getContext,owner);}
    const now=getContext(),next=now?.chatMetadata?.[LEDGER_KEY],r=(markerDelete?next?.displaySources:next?.records)?.find(r=>r.uid===retiredUid);
    if(!retiredUid||!owner.alive()||now.chat!==chat||now.chatMetadata!==metadata||now.getCurrentChatId()!==chatId
      ||next.revision!==ledgerRevision+1||next.frontierUid!==frontier||r?.retirement?.kind!==(markerDelete?'native-regenerate-marker-delete':'native-regenerate-delete')
      ||r.retirement.prefixUid!==frontier||next.currentState&&canonical(next.currentState)!==stamp
      ||markerDelete&&(r.retirement.stateSourceUid!==c.sourceUid||r.retirement.stateRevision!==revision
        ||next.records.find(r=>r.uid===frontier)?.restoreSourceUid!==c.sourceUid)
      ||chat.length!==prefix.length-1||!prefix.slice(0,-1).every((p,i)=>chat[i]===p.message&&canonical(sourceProof(owner,now,p.message,i))===p.proof))throw Error('REGENERATE_PREFIX_COMMIT_UNPROVEN');
    const rebound=captureLedgerBase(getContext,owner);
    if(canonical(rebound.base)!==canonical(state)||rebound.frontierUid!==frontier)throw Error('REGENERATE_BASE_CHANGED');
    return rebound;
  };
  return {base:structuredClone(state),frontierUid:frontier,isCurrent,rebindAfterDelete,owner,
    sourceContext:{chatId,timelineId:c.timelineId,ledgerRevision,stateRevision:revision,currentState:stamp,generationType,retiredUid,markerDelete,baseSourceUid}};
}

// Consume the sole writer's raw birth reservation before cold settlement/signing.
// A signed user between the early frontier and the reserved assistant is causal input.
export function bindLedgerSource(capture,lease,getContext,endTime) {
  if(!capture.isCurrent())throw Error('STALE_REQUEST');
  const ctx=getContext(),l=ctx.chatMetadata[LEDGER_KEY],s=capture.sourceContext;
  if(s.nativeBeforeRevision)return capture.owner.nativeContinuationSpan(lease,endTime);
  validateLedger(l);
  if(l.receipt?.confirmed!==true||l.receipt.layer!=='server-readback'||l.receipt.digest!==ledgerDigest(l))throw Error('ROUND_LEDGER_UNCONFIRMED');
  if(capture.owner?.checkSourceLease(lease)!==true||lease.schemaVersion!==1||lease.chatId!==s.chatId||lease.isUser||lease.isSystem
    ||lease.index!==ctx.chat.length-1||l.currentState.timelineId!==s.timelineId||typeof endTime!=='string')throw Error('ROUND_SOURCE_UNPROVEN');
  const m=ctx.chat[lease.index],proof=sourceProof(capture.owner,ctx,m,lease.index);
  if(proof.revision!==lease.revision||proof.swipeId!==lease.swipeId)throw Error('ROUND_SOURCE_UNPROVEN');
  const sourceParentUid=lease.committed?l.records.find(r=>r.uid===lease.uid)?.parentUid:l.frontierUid;
  let parent=sourceParentUid;
  const visited=new Set();
  while(parent!==capture.frontierUid) {
    const r=l.records.find(r=>r.uid===parent);
    if(!r||visited.has(parent)||r.kind!=='input'||!r.isUser||r.timelineId!==s.timelineId||!r.committed
      ||r.stateRevision!==s.stateRevision||r.gameTime!==capture.base.顶层.时间)throw Error('ROUND_CAUSAL_INPUT_UNPROVEN');
    visited.add(parent);parent=r.parentUid;
  }
  return {source:{uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId},frontierUid:sourceParentUid,
    baseEvidence:{frontierUid:capture.frontierUid,stateRevision:s.stateRevision,baseTime:capture.base.顶层.时间},
    span:{beforeUid:sourceParentUid,afterUid:lease.uid,startTime:capture.base.顶层.时间,endTime}};
}
