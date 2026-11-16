import {canonical, clone, LEDGER_KEY, ID_KEY, ledgerDigest} from './ledger.mjs';

// Only a confirmed genesis arms this closure. The caller receives no ticket,
// creator callback, signing identity, or permission to adopt arbitrary messages.
export function createOpeningMessageLifecycle({host,element,getContext,owner,render}) {
 let ticket=null;
 const requireScope=t=>{
  const c=getContext(),r=t.registration;
  if(!owner.alive()||host.document.documentElement!==element||host.document!==t.page
   ||c.chat!==t.chat||c.chatMetadata!==t.metadata||c.getCurrentChatId()!==t.chatId
   ||canonical([c.chatId,c.groupId??null,c.characterId??null,c.characters?.[c.characterId]?.avatar??null])!==t.target
   ||element.__deathReturnFixedMVUObservation!==r||r?.current?.()!==true
   ||r.frame.document!==t.runtimeDocument||r.frame.parent!==host)
    throw Error('opening-message-owner-or-document-changed');
  return c;
 };
 const prefix=messages=>canonical(messages.map(m=>({mes:m.mes,isUser:m.is_user===true,isSystem:m.is_system===true,swipeId:m.swipe_id??null,identity:m.extra?.[ID_KEY]??null})));
 const preimage=t=>{
  const c=requireScope(t),l=c.chatMetadata[LEDGER_KEY];
  if(l!==t.ledger||l.genesis?.eventId!==t.genesis||l.pendingNarrative
   ||prefix(c.chat.slice(0,t.index))!==t.prefix)
   throw Error('opening-message-genesis-preimage-changed');
  return c;
 };
 function prepare(state){
   const c=getContext(),l=c.chatMetadata[LEDGER_KEY],r=element.__deathReturnFixedMVUObservation;
   if(!l||l.genesis?.kind!=='new-opening-confirmation'||l.pendingNarrative
    
    ||c.chat.length<1||c.chat.length>2||c.chat.some(m=>m.is_user)
    ||l.records.length!==c.chat.length||l.records.some(x=>x.kind!=='checkpoint')
    ||state?.顶层?.开局配置?.是否已开始!==true||!r)
     throw Error('opening-message-confirmed-genesis-required');
   const capability=Object.freeze({kind:'private-confirmed-opening-message'});
   const prepared={capability,page:host.document,registration:r,runtimeDocument:r.document,chat:c.chat,metadata:c.chatMetadata,
    chatId:c.getCurrentChatId(),target:canonical([c.chatId,c.groupId??null,c.characterId??null,c.characters?.[c.characterId]?.avatar??null]),
    ledger:l,revision:l.revision,digest:l.receipt?.digest,genesis:l.genesis.eventId,index:c.chat.length,
    state:canonical(state),prefix:prefix(c.chat),phase:'armed'};
   requireScope(prepared);return prepared;
 }
 return Object.freeze({
  reset(){ticket=null;},
  arm(state){ticket=prepare(state);},
  async send({body,state}={}){
   if(!ticket){
    let pending;
    try{
     if(typeof body!=='string'||!body.trim()||state?.顶层?.开局配置?.是否已开始!==true
      ||state.顶层?._派生?.开局初始化结果?.成功!==true)throw Error('opening-message-resume-state-unproven');
     pending=prepare(state);
     const c=preimage(pending),l=c.chatMetadata[LEDGER_KEY];
     if(c.chat.some(m=>m.extra?.开局开场白===true||m.is_user))throw Error('opening-message-resume-prefix-unproven');
     ticket=pending;
     pending.phase='armed';
    }catch(error){
     if(ticket===pending)ticket=null;
     return {ok:false,status:'not-submitted',reason:String(error.message)};
    }
   }
   const t=ticket;
   // A native reprocess may have confirmed this already-visible message.
   // Reconcile that exact source; do not append, regenerate or invent a receipt.
   if(t?.message&&!['armed','pending'].includes(t.phase))try{
    const c=requireScope(t),m=c.chat[t.index],l=c.chatMetadata[LEDGER_KEY],id=m?.extra?.[ID_KEY];
    if(c.chat.length===t.index+1&&m===t.message&&m.mes===t.body&&body===t.body&&id
     &&l.genesis?.eventId===t.genesis&&l.currentState?.sourceUid===id.uid
     &&l.receipt?.confirmed===true&&l.receipt.layer==='server-readback'&&l.receipt.digest===ledgerDigest(l)){
     owner.readLiveSourceProof(t.index);t.phase='confirmed';
     if(t.rendered!==true)try{render(m);t.rendered=true;}catch{}
     return {ok:true,status:'committed',confirmed:true,layer:'server-readback',rendered:t.rendered===true,index:t.index,sourceUid:id.uid};
    }
   }catch{}
   if(!t||!['armed','pending'].includes(t.phase))return {ok:false,status:t?.message?'unknown':'not-submitted',bodyPublished:!!t?.message,rendered:t?.rendered===true,...(t?.message?{index:t.index}:{}),reason:'opening-message-ticket-unavailable',noRetry:!!t?.message};
   try{
    const c=preimage(t);
    if(typeof body!=='string'||!body.trim()||c.chat.length!==t.index+(t.message?1:0)
     ||t.message&&(c.chat[t.index]!==t.message||t.message.mes!==t.body||body!==t.body))throw Error('opening-message-input-unproven');
    if(typeof c.name2!=='string')throw Error('opening-message-character-name-unproven');
    // Read the initialized state now: a long model request must not restore its old snapshot.
    const source=c.chat[t.index-1],live=source?.variables?.[source.swipe_id??0]?.stat_data;
    const data=clone(live??state);
    if(data?.顶层?.开局配置?.是否已开始!==true)throw Error('opening-message-current-state-unproven');
    t.state=canonical(data);t.revision=t.ledger.revision;t.digest=t.ledger.receipt?.digest;
    if(!t.message){
     t.phase='creation-submitted';t.body=body;
     c.chat.push({name:c.name2,is_user:false,is_system:false,mes:body,swipe_id:0,swipes:[body],variables:[{stat_data:clone(data)}],extra:{开局开场白:true}});
     t.message=c.chat[t.index];
    }
    const now=preimage(t),message=t.message;
    if(now.chat.length!==t.index+1||now.chat[t.index]!==message||message.is_user||message.is_system
     ||message.mes!==body||message.extra?.[ID_KEY]||message.extra?.开局开场白!==true)
     throw Error('opening-message-created-tail-unproven');
    t.phase='created';
    message.variables[message.swipe_id??0].stat_data=clone(data);
    const still=()=>{try{const actual=requireScope(t);return actual.chat.length===t.index+1
     &&actual.chat[t.index]===message&&message.mes===body&&(message.swipe_id??0)===0
     &&canonical(message.variables?.[0]?.stat_data)===t.state
     &&prefix(actual.chat.slice(0,t.index))===t.prefix;}catch{return false;}};
    if(!still())throw Error('opening-message-source-changed');
    // Text publication is independent of variable/ledger persistence confirmation.
    // Keep the native message visible even when the owner SAVE remains unknown.
    if(t.rendered!==true)try{render(message);t.rendered=true;}catch{}
    const openingTicket=t.openingTicket??owner.reserveOpeningBirth({index:t.index,ledger:t.ledger,genesis:t.genesis,digest:t.digest,
     revision:t.revision,chat:t.chat,metadata:t.metadata,chatId:t.chatId});
    if(!openingTicket)throw Error('opening-message-birth-unreserved');
    t.openingTicket=openingTicket;
    const birth=owner.birth(t.index);
    t.phase='owner-save-submitted';
    const result=await owner.transaction(api=>{
     if(!still())throw Error('opening-message-source-changed');
     const signed=api.sign(t.index,data,data.顶层._派生.时间线状态.当前序号,'ordinary',birth.eventId);
     const row=api.records[t.index+1];
     row.swipe_info=[{extra:clone(row.extra)}];
     return {sourceUid:signed.uid,index:t.index};
    },{operationStill:still,openingGenesisAppend:openingTicket});
    if(result?.ok!==true||result.confirmed!==true||result.layer!=='server-readback'){
     const unknown=result?.status!=='not-submitted';t.phase=unknown?'owner-save-unconfirmed':'pending';const failure={ok:false,status:unknown?'unknown':'pending',bodyPublished:true,rendered:t.rendered===true,index:t.index,reason:result?.reason??'opening-message-save-unconfirmed',...(typeof result?.persistenceReason==='string'?{persistenceReason:result.persistenceReason}:{}),...(typeof result?.readbackReason==='string'?{readbackReason:result.readbackReason}:{}),noRetry:unknown};console.warn('[死亡回归] 开场白保存未确认',failure);return failure;
    }
    t.phase='confirmed';
    const final=requireScope(t),signed=final.chat[t.index],ledger=final.chatMetadata[LEDGER_KEY];
    if(final.chat.length!==t.index+1||signed!==message||!signed.extra?.[ID_KEY]
     ||ledger.currentState?.sourceUid!==signed.extra[ID_KEY].uid||ledger.receipt?.confirmed!==true
     ||ledger.receipt.digest!==ledgerDigest(ledger))throw Error('opening-message-final-publication-unproven');
    // Retry a failed native render only after a confirmed commit; never synthesize MVU.
    if(t.rendered!==true)try{render(signed);t.rendered=true;}catch{}
    return {ok:true,status:'committed',confirmed:true,layer:'server-readback',rendered:t.rendered===true,index:t.index,sourceUid:signed.extra[ID_KEY].uid};
   }catch(error){
    if(t.phase==='confirmed')return {ok:false,status:'committed',confirmed:true,layer:'server-readback',rendered:false,reason:String(error.message),noRetry:true};
    const submitted=t.phase==='owner-save-submitted'||t.phase==='owner-save-unconfirmed';
    t.phase=submitted?'unknown':t.message?'pending':'armed';
    return {ok:false,status:submitted?'unknown':t.message?'pending':'not-submitted',bodyPublished:!!t.message,rendered:t.rendered===true,...(t.message?{index:t.index}:{}),reason:String(error.message),noRetry:submitted};
   }
  }
 });
}
