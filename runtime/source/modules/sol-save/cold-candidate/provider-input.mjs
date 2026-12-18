import {encodeNativeRecords,canonicalHostSnapshot,syncNativeHost} from './native-chat-codec.mjs';
import { explicitFailure, readScriptObservation } from './script-observer.mjs';
import { isRegistration, authenticateRegistration } from './registration-auth.mjs';
import {LEDGER_KEY,ID_KEY,digest} from '../../sol-ledger/ledger.mjs';
import {randomSecond,seconds,gameTime,validPlan,SCHEDULE_KEY} from '../../sol-bugs/random-candidate/random-scheduler.mjs';
import {attachScheduleToPreparedBatch} from '../../sol-bugs/random-candidate/transaction-participant.mjs';
const actualProviderEntries=new WeakSet();
const nativeDispatchControls=new WeakMap();
const committedBoundaries=new WeakMap();
const nativePromptVariableTransitions=new WeakMap();
const earlyObservations=new WeakMap();
const mvuOperations=new WeakMap();
const manualCloneOperations=new WeakMap();
export function readManualMVUOperationForClone(variables) {
 const token=manualCloneOperations.get(variables),op=mvuOperations.get(token);
 return op&&op.clone===variables&&!op.failed&&!op.ytSettled&&op.registration.current?.()===true?token:null;
}
export function readMVUOperationCapability(capability) {
 const op=mvuOperations.get(capability);if(!op||op.registration.current?.()!==true)return null;
 return Object.freeze({registration:op.registration,document:op.document,actualRuntimeCapability:op.actualRuntimeCapability,owner:op.owner,getContext:op.getContext,requestId:op.requestId,index:op.index,message:op.message,clone:op.clone,
   failed:op.failed,actualYtPromise:op.actualYtPromise,ytSettled:op.ytSettled,publicationCapability:op.publicationCapability,
   providerRegistration:op.session.registration,metadataObservations:op.session.early.records.filter(x=>x.provider==='phone').map(x=>x.record),
   messageWrite:op.messageWrite?Object.freeze({...op.messageWrite,rows:clone(op.messageWrite.rows),options:clone(op.messageWrite.options)}):null,
   variableWrite:op.variableWrite?Object.freeze({...op.variableWrite,result:clone(op.variableWrite.result)}):null});
}
function bindRegisteredNativeOwner(host,owner) {
 const element=host?.document?.documentElement,active=element?.__deathReturnLedgerOwners?.active;
 const names=['leaseId','provider','alive','birth','noteBirth','mint','acquireSourceLease','checkSourceLease','readLiveSourceProof','readInputBaselineReceipt','verifyInputBaselineReceipt','verifyArchiveCommitReceipt','readCommittedArchive','transaction','verifyLoaded'];
 if(!active||host.deathReturnPromptProviderV1!==active.provider||names.some(name=>owner?.[name]!==active[name]))throw Error('ACTUAL_REGISTERED_LEDGER_OWNER_REQUIRED');
 const refs=Object.fromEntries(names.map(name=>[name,active[name]]));
 return Object.freeze({active,current:()=>element.__deathReturnLedgerOwners?.active===active&&host.deathReturnPromptProviderV1===refs.provider&&
   names.every(name=>active[name]===refs[name]&&owner[name]===refs[name])});
}
export const authenticateProviderRegistration=authenticateRegistration;
// Browser-only, request-local readback journal. It never saves, generates or
// signs a receipt. The existing save/readback owner supplies the verifier.
const clone=value=>structuredClone(value);
const confirmedBatches=new WeakMap();
const nativeJournals=new WeakSet();
const nativeJournalContexts=new WeakMap();
const exitedProviderPhases=new WeakSet();
export const isNativeProviderJournal=journal=>nativeJournals.has(journal);
const blocked=path=>path[0]==='顶层'&&(path[1]==='时间'||path[1]==='_上次结算时间'||path[1]==='死亡回归系统')||path[0]==='主角'&&['生命状态','死亡次数'].includes(path[1]);
export function diffProviderState(before,after,path=[]) {
 if(JSON.stringify(before)===JSON.stringify(after))return [];
 if(before&&after&&!Array.isArray(before)&&!Array.isArray(after)&&typeof before==='object'&&typeof after==='object'){
  return [...new Set([...Object.keys(before),...Object.keys(after)])].flatMap(key=>Object.hasOwn(after,key)?diffProviderState(before[key],after[key],[...path,key]):[{path:[...path,key],delete:true,beforePresent:true,beforeValue:clone(before[key])}]);
 }
 return [{path,value:clone(after),beforePresent:before!==undefined,...(before!==undefined?{beforeValue:clone(before)}:{})}];
}
export function createProviderResultJournal({binding,isCurrent,verifyReadback,validateState,validateProviderWrite,digestState,digestMetadata,gameTimeSchema}={}) {
 if(!binding||typeof isCurrent!=='function'||typeof verifyReadback!=='function'||typeof validateState!=='function'||typeof validateProviderWrite!=='function'||typeof digestState!=='function'||typeof digestMetadata!=='function'||typeof gameTimeSchema?.safeParse!=='function')throw Error('PROVIDER_JOURNAL_DEPENDENCIES_REQUIRED');
 if(!gameTimeSchema.safeParse(binding.baseTime).success)throw Error('PROVIDER_BASE_TIME_INVALID');
 const frozenBinding=clone(binding),events=[],used=new Set();let sealed=false,inFlight=false,closure=null;
 const matches=plan=>JSON.stringify(frozenBinding)===JSON.stringify({requestId:plan.requestId,baseTime:plan.baseTime,source:plan.source,baseDigest:digestState(plan.base)});
 return {
  async capture({provider,gameTime,before,after,metadataBefore,metadataAfter,receipt,sourceId}={}) {
   if(sealed||inFlight)return {ok:false,code:'PROVIDER_JOURNAL_BUSY_OR_SEALED'};
   if(!isCurrent())return {ok:false,code:'STALE_REQUEST'};
   inFlight=true;
   try{
    if(!['phone','achievement'].includes(provider)||!sourceId||!gameTimeSchema.safeParse(gameTime).success||gameTime<frozenBinding.baseTime)return {ok:false,code:'PROVIDER_IDENTITY_MISSING'};
    const captured=clone({before,after,metadataBefore,metadataAfter,receipt});
    if(!validateState(captured.before).ok||!validateState(captured.after).ok)return {ok:false,code:'PROVIDER_STATE_INVALID'};
    // No shape check substitutes for this existing transaction verifier.
    const verdict=await verifyReadback({provider,gameTime,sourceId,binding:clone(frozenBinding),...clone(captured)});
    if(!isCurrent())return {ok:false,code:'STALE_REQUEST'};
    if(!verdict?.ok||!verdict.batchId||!verdict.resultId||verdict.provider!==provider||verdict.sourceId!==sourceId||verdict.gameTime!==gameTime||!gameTimeSchema.safeParse(verdict.gameTime).success||
     JSON.stringify(verdict.binding)!==JSON.stringify(frozenBinding)||captured.receipt?.batchId&&captured.receipt.batchId!==verdict.batchId||
     verdict.beforeDigest!==digestState(captured.before)||verdict.metadataBeforeDigest!==digestMetadata(captured.metadataBefore)||verdict.stateDigest!==digestState(captured.after)||verdict.metadataDigest!==digestMetadata(captured.metadataAfter))return {ok:false,code:'PROVIDER_READBACK_UNCONFIRMED'};
    if(used.has(verdict.resultId))return {ok:false,code:'PROVIDER_RESULT_DUPLICATE'};
    const writes=diffProviderState(captured.before,captured.after);
    for(const write of writes)if(blocked(write.path)||write.path.some(p=>['__proto__','constructor','prototype'].includes(p))||!validateProviderWrite(provider,write,sourceId).ok)return {ok:false,code:'PROVIDER_WRITE_UNPROVEN',path:write.path};
    const event={id:verdict.resultId,time:gameTime,provider,sourceId,writes,batchId:verdict.batchId,
     beforeDigest:digestState(captured.before),afterDigest:verdict.stateDigest,metadataDigest:verdict.metadataDigest,
     achievementView:provider==='achievement'?clone(captured.metadataAfter.成就状态??{}):null};
    events.push(event);used.add(event.id);return {ok:true,event:clone(event)};
   }finally{inFlight=false;}
  },
  seal(batch){if(inFlight||!isCurrent())return {ok:false,code:'STALE_OR_INFLIGHT'};
   const proof=confirmedBatches.get(batch);
   if(proof&&JSON.stringify(proof.binding)===JSON.stringify(frozenBinding)&&JSON.stringify(proof.eventIds)===JSON.stringify(events.map(e=>e.id))&&proof.current())closure=proof;
   sealed=true;return {ok:true,complete:!!closure};},
  forPlan(plan){if(!sealed||!isCurrent()||!matches(plan)||events.some(e=>e.time>plan.endTime)||closure&&!closure.current())return {ok:false,code:'PROVIDER_BINDING_MISMATCH'};return {ok:true,events:clone(events),binding:clone(frozenBinding),complete:!!closure,closure:closure?clone(closure.summary):null};},
 };
}

// Uses the native readback route used by sol-ledger/production-adapter, and
// privately generated result receipts. Nothing accepts a caller's "complete".
// Installation must pass the real providers' fully awaited registered entry
// functions. Missing/void-returning providers cannot certify an empty batch.
export function canonical(value) {
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
export function nativeRecords(ctx) { return encodeNativeRecords([{chat_metadata:ctx.chatMetadata,user_name:'unused',character_name:'unused'},...ctx.chat]); }
// Await this during the actual request phase BEFORE an assistant is appended.
// It performs no save. The opaque handle is recognized only by this namespace.
export async function captureCommittedProviderBoundary({owner,getContext,host,requestId,baseTime,baseDigest,base,digestState,manualCapability=null,firstManualCapability=null}={}) {
 const nativeOwner=bindRegisteredNativeOwner(host,owner);
 if(!owner?.alive?.()||typeof owner.readLiveSourceProof!=='function'||typeof owner.verifyInputBaselineReceipt!=='function'||
   !host?.fetch||typeof getContext!=='function'||!requestId||base?.顶层?.时间!==baseTime||digestState(base)!==baseDigest)throw Error('COMMITTED_BOUNDARY_DEPENDENCIES_REQUIRED');
 const recovery=firstManualCapability===null?null:owner.readFirstManualRecoveryV1(firstManualCapability);
 const manual=recovery??(manualCapability===null?null:owner.readCommittedManualRerollV1(manualCapability));
 if(manual&&(!manual.current()||manual.requestId!==requestId||manual.index!==getContext().chat.length-1||manual.sourceLease.committed!==false))throw Error('MANUAL_COMMITTED_BOUNDARY_UNPROVEN');
 const ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId(),records=manual?clone(manual.committedPrefixRecords):nativeRecords(ctx);
 const refs=chat.slice(0,manual?manual.index:chat.length).map((message,index)=>({message,variable:message.variables?.[message.swipe_id??0],swipe:message.swipe_id??0,proof:owner.readLiveSourceProof(index)}));
 const group=ctx.groupId!=null&&String(ctx.groupId)!=='',file=ctx.chatId,avatar=ctx.characters?.[ctx.characterId]?.avatar;
 const target=()=>canonical([getContext().chatId,getContext().groupId??null,getContext().characterId??null,getContext().characters?.[getContext().characterId]?.avatar??null]);
 const initialTarget=target();
 if(!file||(!group&&!avatar)||typeof ctx.getRequestHeaders!=='function'||!refs.length)throw Error('COMMITTED_BOUNDARY_TARGET_MISSING');
 const current=()=>nativeOwner.current()&&owner.alive()&&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId&&target()===initialTarget&&
   chat.length===refs.length+(manual?1:0)&&(!manual||manual.current()&&owner.checkSourceLease(manual.sourceLease))&&refs.every((ref,index)=>chat[index]===ref.message&&(ref.message.swipe_id??0)===ref.swipe&&ref.message.variables?.[ref.swipe]===ref.variable&&
     canonical(owner.readLiveSourceProof(index))===canonical(ref.proof))&&canonical(manual?nativeRecords(getContext()).slice(0,manual.index+1):nativeRecords(getContext()))===canonical(records);
 const response=await host.fetch(group?'/api/chats/group/get':'/api/chats/get',{method:'POST',cache:'no-store',headers:ctx.getRequestHeaders(),body:JSON.stringify(group?{id:file}:{avatar_url:avatar,file_name:file})});
 const actual=response?.ok?await response.json():null;
 if(!current()||canonical(actual)!==canonical(recovery?.nativeBaselineRecords??records))throw Error('COMMITTED_BOUNDARY_NATIVE_READBACK_UNCONFIRMED');
 const handle=Object.freeze({kind:'private-committed-provider-boundary'});
 committedBoundaries.set(handle,{owner,nativeOwner,getContext,requestId,baseTime,baseDigest,chat,metadata,chatId,records,refs,initialTarget,recoveryBaseline:recovery?clone(recovery.nativeBaselineRecords):null,claimed:false,manual:manual!==null});
 return handle;
}
export function installNativePromptVariableCapture({owner,getContext,host,readBoundary}={}) {
 if(typeof readBoundary!=='function')throw Error('NATIVE_PROMPT_SETVAR_DEPENDENCIES_REQUIRED');
 if(getContext().powerUserSettings?.experimental_macro_engine!==true)return()=>{};
 const nativeOwner=bindRegisteredNativeOwner(host,owner),page=host.document;
 const registry=getContext().macros?.registry,definition=registry?.getMacro?.('setvar'),original=definition?.handler;
 const nativeSource="({unnamedArgs:[name,value]})=>{ctx.variables.local.set(name,value);return'';}";
 if(typeof original!=='function'||Function.prototype.toString.call(original).replace(/\s+/g,'')!==nativeSource)return()=>{};
 let retired=false;
 const registrationCurrent=()=>!retired&&nativeOwner.current()&&owner.alive()&&host.document===page&&
   getContext().powerUserSettings?.experimental_macro_engine===true&&getContext().macros?.registry===registry&&registry.getMacro('setvar')===definition&&definition.handler===wrapped;
 const slot=metadata=>Object.hasOwn(metadata,'variables')?{variables:clone(metadata.variables)}:{};
 function wrapped(...args){
   let handle,boundary;
   try{handle=readBoundary();boundary=committedBoundaries.get(handle);}catch{}
   let journal=null,before=null,expected=null;
   if(boundary&&boundary.owner===owner&&boundary.getContext===getContext&&!boundary.manual){
     const ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId();
     const current=()=>registrationCurrent()&&boundary.nativeOwner.current()&&readBoundary()===handle&&!boundary.claimed&&!boundary.superseded&&
       getContext().chat===chat&&chat===boundary.chat&&getContext().chatMetadata===metadata&&metadata===boundary.metadata&&getContext().getCurrentChatId()===chatId&&chatId===boundary.chatId&&chat.length===boundary.refs.length;
     journal=nativePromptVariableTransitions.get(boundary);
     if(!journal){journal={valid:true,expected:slot(boundary.records[0].chat_metadata),preimages:new Set(),current};nativePromptVariableTransitions.set(boundary,journal);}
     try{
       before=clone(metadata);
       if(!current()||!journal.current()||canonical(slot(before))!==canonical(journal.expected))throw Error();
       const [name,value]=args[0]?.unnamedArgs??[];
       if(typeof name!=='string'||!name||['__proto__','constructor','prototype'].includes(name)||
         !['string','number'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value)||
         Object.hasOwn(before,'variables')&&(before.variables===null||typeof before.variables!=='object'||Array.isArray(before.variables)))throw Error();
       expected=clone(before);expected.variables??={};expected.variables[name]=value;
     }catch{journal.valid=false;}
   }
   let result;
   try{result=Reflect.apply(original,this,args);}catch(error){if(journal)journal.valid=false;throw error;}
   if(journal){
     try{
       if(!journal.valid||result!==''||!expected||!journal.current()||canonical(getContext().chatMetadata)!==canonical(expected))throw Error();
       const records=nativeRecords(getContext()),promptBefore=clone(boundary.records[0].chat_metadata);
       promptBefore.variables=clone(expected.variables);
       if(canonical(records.slice(1))!==canonical(boundary.records.slice(1))||
         !nativePromptMetadataTransition(promptBefore,records[0].chat_metadata,boundary.refs.length)||!journal.current())throw Error();
       journal.preimages.add(canonical(records));
       journal.expected=slot(expected);
     }catch{journal.valid=false;}
   }
   return result;
 }
 definition.handler=wrapped;
 return()=>{retired=true;if(definition.handler===wrapped)definition.handler=original;};
}
// The installed core builds these two metadata fields before GENERATE_AFTER_DATA:
// script.js setInContextMessages and world-info.js WorldInfoTimedEffects.
// This is a one-shot, pre-response confirmation, not a relaxed birth comparison.
function nativePromptMetadataTransition(before,after,count) {
 const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const stripped=value=>{const copy=clone(value);delete copy.timedWorldInfo;delete copy.lastInContextMessageId;return copy;};
 if(!plain(before)||!plain(after)||canonical(stripped(before))!==canonical(stripped(after)))return false;
 if(Object.hasOwn(after,'lastInContextMessageId')){
   if(!Number.isSafeInteger(after.lastInContextMessageId)||after.lastInContextMessageId<0||after.lastInContextMessageId>count)return false;
 }else if(Object.hasOwn(before,'lastInContextMessageId'))return false;
 const old=before.timedWorldInfo,next=after.timedWorldInfo;
 if(canonical(old)===canonical(next))return true;
 if(!plain(next)||Object.keys(next).some(key=>!['sticky','cooldown'].includes(key))||
   old!==undefined&&(!plain(old)||Object.keys(old).some(key=>!['sticky','cooldown'].includes(key))))return false;
 for(const type of ['sticky','cooldown']){
   if(!plain(next[type])||old?.[type]!==undefined&&!plain(old[type]))return false;
   for(const [key,value] of Object.entries(next[type])){
     if(old?.[type]&&Object.hasOwn(old[type],key)&&canonical(old[type][key])===canonical(value))continue;
     if(!key||['__proto__','constructor','prototype'].includes(key)||!plain(value)||
       canonical(Object.keys(value).sort())!==canonical(['end','hash','protected','start'])||
       !Number.isSafeInteger(value.hash)||!Number.isSafeInteger(value.start)||value.start<0||value.start>count||!Number.isFinite(value.end)||value.end<=value.start||typeof value.protected!=='boolean')return false;
   }
 }
 return true;
}
export function readCommittedProviderBoundaryRefresh(handle) {
 const receipt=committedBoundaries.get(handle)?.refreshReceipt;
 return receipt?Object.freeze(clone(receipt)):null;
}
function nativePromptRemotePreimageDiagnostic(remoteText,priorText,expectedText) {
 const remote=JSON.parse(remoteText),prior=JSON.parse(priorText),expected=JSON.parse(expectedText);
 const own=(value,key)=>value!==null&&typeof value==='object'&&Object.hasOwn(value,key);
 const slot=(value,key)=>own(value,key)?{present:true,value:value[key]}:{present:false};
 const same=(left,right)=>canonical(left)===canonical(right);
 const metadata=rows=>Array.isArray(rows)?rows[0]?.chat_metadata:undefined;
 const signatureLayer=rows=>Array.isArray(rows)?rows.slice(1).map(row=>slot(row?.extra,ID_KEY)):null;
 const snapshot=rows=>{
   const ledger=metadata(rows)?.[LEDGER_KEY],records=ledger?.records;
   return {recordCount:Array.isArray(rows)?rows.length:null,
     signatureFieldCount:Array.isArray(rows)?rows.slice(1).filter(row=>own(row?.extra,ID_KEY)).length:null,
     ledgerRecordCount:records&&typeof records==='object'?Object.keys(records).length:null};
 };
 const headerFields={user_name:'header.identity',character_name:'header.identity',create_date:'header.date'};
 const metadataFields={timedWorldInfo:'header.metadata.native-timed',lastInContextMessageId:'header.metadata.native-context',
   variables:'header.metadata.variables',tainted:'header.metadata.native-tainted',
   note_prompt:'header.metadata.authors-note',note_interval:'header.metadata.authors-note',note_position:'header.metadata.authors-note',note_depth:'header.metadata.authors-note',note_role:'header.metadata.authors-note',
   [LEDGER_KEY]:'header.metadata.ledger',deathReturnArchiveReplay:'header.metadata.archive',deathReturnRegenerateUndo:'header.metadata.regenerate',
   死亡回归存档:'header.metadata.card-save',世界书开关状态:'header.metadata.worldbook',现场块状态:'header.metadata.scene',成就状态:'header.metadata.achievement'};
 const messageFields={mes:'message.text',swipes:'message.swipes',variables:'message.variables',is_user:'message.identity',is_system:'message.identity',name:'message.identity',is_name:'message.identity',
   send_date:'message.date',swipe_id:'message.swipe-selection',swipe_info:'message.swipe-info',gen_started:'message.generation-time',gen_finished:'message.generation-time',force_avatar:'message.avatar',original_avatar:'message.avatar'};
 const extraFields={[ID_KEY]:'message.extra.signature',token_count:'message.extra.token-count',api:'message.extra.api',model:'message.extra.model',reasoning:'message.extra.reasoning',reasoning_duration_ms:'message.extra.reasoning-time',reasoning_signature:'message.extra.reasoning-signature'};
 const pair=(left,right)=>{
   const categories=new Set();let unknownChangedKeysAtClassifiedLevels=0;
   const scan=(a,b,fields,skip=[])=>{
     const keys=new Set([...Object.keys(a??{}),...Object.keys(b??{})]);
     for(const key of keys){if(skip.includes(key)||same(slot(a,key),slot(b,key)))continue;
       if(Object.hasOwn(fields,key))categories.add(fields[key]);else unknownChangedKeysAtClassifiedLevels++;
     }
   };
   const arrays=Array.isArray(left)&&Array.isArray(right);
   if(arrays){
     scan(left[0],right[0],headerFields,['chat_metadata']);scan(metadata(left),metadata(right),metadataFields);
     for(let index=1;index<Math.max(left.length,right.length);index++){
       if(index>=left.length||index>=right.length){categories.add('message.row-presence');continue;}
       scan(left[index],right[index],messageFields,['extra']);scan(left[index]?.extra,right[index]?.extra,extraFields);
     }
   }else categories.add('records.shape');
   return {same:same(left,right),headerSame:arrays?same(slot(left,0),slot(right,0)):null,
     messagesSame:arrays?same(left.slice(1),right.slice(1)):null,
     ledgerSame:same(slot(metadata(left),LEDGER_KEY),slot(metadata(right),LEDGER_KEY)),
     signaturesSame:same(signatureLayer(left),signatureLayer(right)),
     changedCategories:[...categories].sort(),unknownChangedKeysAtClassifiedLevels};
 };
 return {version:1,sha256:{remote:digest(remoteText),prior:digest(priorText),expected:digest(expectedText)},
   snapshots:{remote:snapshot(remote),prior:snapshot(prior),expected:snapshot(expected)},
   remotePrior:pair(remote,prior),remoteExpected:pair(remote,expected),priorExpected:pair(prior,expected)};
}

export function refreshCommittedProviderBoundary({owner,getContext,host,committedBoundary,requestId,isCurrent}={}) {
 const boundary=committedBoundaries.get(committedBoundary);
 if(!boundary||boundary.owner!==owner||boundary.getContext!==getContext||boundary.requestId!==requestId||typeof isCurrent!=='function')throw Error('NATIVE_PROMPT_BOUNDARY_REQUIRED');
 // Preserve one attempt, including an unknown SAVE outcome. No retry can silently
 // overwrite the first attempt or turn its uncertainty into a fresh baseline.
 if(boundary.refreshPromise)return boundary.refreshPromise;
 const page=host?.document,element=page?.documentElement,saveWindow=element?.[Symbol.for('death-return-native-chat-save-window.v1')],nativeSave=getContext().saveChat;
 const target=()=>canonical([getContext().chatId,getContext().groupId??null,getContext().characterId??null,getContext().characters?.[getContext().characterId]?.avatar??null]);
 const current=()=>!boundary.claimed&&!boundary.superseded&&!boundary.manual&&boundary.nativeOwner.current()&&owner.alive()&&isCurrent()===true&&
   host.document===page&&page?.documentElement===element&&getContext().chat===boundary.chat&&getContext().chatMetadata===boundary.metadata&&
   getContext().getCurrentChatId()===boundary.chatId&&target()===boundary.initialTarget&&boundary.chat.length===boundary.refs.length&&
   boundary.refs.every((ref,index)=>boundary.chat[index]===ref.message&&(ref.message.swipe_id??0)===ref.swipe&&ref.message.variables?.[ref.swipe]===ref.variable&&
     canonical(owner.readLiveSourceProof(index))===canonical(ref.proof));
 if(!current())throw Error('NATIVE_PROMPT_BOUNDARY_SOURCE_CHANGED');
 if(boundary.nativePromptHeaderConfirmed){
   if(canonical(nativeRecords(getContext()))!==canonical(boundary.records))throw Error('NATIVE_PROMPT_FINALIZED_BOUNDARY_CHANGED');
   return Promise.resolve(committedBoundary);
 }
 if(typeof host.fetch!=='function')throw Error('NATIVE_PROMPT_NATIVE_READBACK_REQUIRED');
 const expected=nativeRecords(getContext()),text=canonical(expected),prior=canonical(boundary.records);
 const nativeVariables=nativePromptVariableTransitions.get(boundary),promptBefore=clone(boundary.records[0].chat_metadata);
 const nativePreimages=new Set(nativeVariables?.preimages??[]);
 if(nativeVariables){
   if(!nativeVariables.valid||!nativeVariables.current())throw Error('NATIVE_PROMPT_HEADER_TRANSITION_UNPROVEN');
   if(Object.hasOwn(nativeVariables.expected,'variables'))promptBefore.variables=clone(nativeVariables.expected.variables);
 }
 if(canonical(expected.slice(1))!==canonical(boundary.records.slice(1))||
   !nativePromptMetadataTransition(promptBefore,expected[0].chat_metadata,boundary.refs.length)){
   try {
     const before=boundary.records[0].chat_metadata,after=expected[0].chat_metadata,count=boundary.refs.length;
     const measure=read=>{try{return read();}catch{return null;}};
     const other=value=>{const copy=clone(value);delete copy.timedWorldInfo;delete copy.lastInContextMessageId;return copy;};
     const changed=key=>Object.hasOwn(before,key)!==Object.hasOwn(after,key)||Object.hasOwn(before,key)&&canonical(before[key])!==canonical(after[key]);
     const timed=value=>Object.hasOwn(value,'timedWorldInfo')?{timedWorldInfo:value.timedWorldInfo}:{};
     const category=key=>key==='timedWorldInfo'?'native-timed':key==='lastInContextMessageId'?'native-context':key==='tainted'?'native-tainted':
       ['note_prompt','note_interval','note_position','note_depth','note_role'].includes(key)?'authors-note':
       ['deathReturnLedger','deathReturnArchiveReplay','deathReturnRegenerateUndo'].includes(key)?'card-ledger':
       key==='死亡回归存档'?'card-save':key==='世界书开关状态'?'card-worldbook':key==='现场块状态'?'card-scene':
       key==='成就状态'?'card-achievement':key.startsWith('小手机_')?'card-phone':'other';
     console.warn('[死亡回归] 原生提示词边界拒绝',{
       prefixSame:measure(()=>canonical(expected.slice(1))===canonical(boundary.records.slice(1))),
       otherMetadataSame:measure(()=>canonical(other(before))===canonical(other(after))),
       changedCategories:measure(()=>[...new Set([...new Set([...Object.keys(before),...Object.keys(after)])].filter(changed).map(category))].sort()),
       timedTransitionProven:measure(()=>nativePromptMetadataTransition(timed(before),timed(after),count)),
       contextTransitionProven:measure(()=>Object.hasOwn(after,'lastInContextMessageId')?
         Number.isSafeInteger(after.lastInContextMessageId)&&after.lastInContextMessageId>=0&&after.lastInContextMessageId<=count:
         !Object.hasOwn(before,'lastInContextMessageId'))
     });
   }catch{}
   throw Error('NATIVE_PROMPT_HEADER_TRANSITION_UNPROVEN');
 }
 const stable=()=>current()&&(!nativeVariables||nativeVariables.valid&&nativeVariables.current())&&element[Symbol.for('death-return-native-chat-save-window.v1')]===saveWindow&&
   (typeof saveWindow==='function'||getContext().saveChat===nativeSave)&&canonical(nativeRecords(getContext()))===text;
 const ctx=getContext(),group=ctx.groupId!=null&&String(ctx.groupId)!=='',file=ctx.chatId,avatar=ctx.characters?.[ctx.characterId]?.avatar;
 if(!file||(!group&&!avatar)||typeof ctx.getRequestHeaders!=='function')throw Error('NATIVE_PROMPT_TARGET_REQUIRED');
 const readBody=JSON.stringify(group?{id:file}:{avatar_url:avatar,file_name:file});
 const saveBody=JSON.stringify(group?{id:file,chat:expected,force:false}:{avatar_url:avatar,file_name:file,ch_name:String(ctx.characters?.[ctx.characterId]?.name??''),chat:expected,force:false});
 boundary.refreshReceipt={ok:false,status:'not-submitted',requestId,phase:'generate-after-data',saveSubmitted:false,confirmed:false};
 boundary.refreshPromise=(async()=>{
   try {
     const confirm=async()=>{
       const read=async()=>{
         if(!stable())throw Error('NATIVE_PROMPT_BOUNDARY_CHANGED_BEFORE_GET');
         const response=await host.fetch(group?'/api/chats/group/get':'/api/chats/get',{method:'POST',cache:'no-store',headers:ctx.getRequestHeaders(),body:readBody});
         if(!stable())throw Error('NATIVE_PROMPT_BOUNDARY_CHANGED_AFTER_GET');
         const records=response?.ok?await response.json():null;
         if(!stable())throw Error('NATIVE_PROMPT_BOUNDARY_CHANGED_AFTER_JSON');
         if(!response?.ok)throw Error('NATIVE_PROMPT_GET_UNCONFIRMED');
         return canonical(records);
       };
       // A remote writer cannot be overwritten merely because the old local
       // prefix still matches. Accept only the original, exact desired file, or
       // an exact full snapshot recorded after a verified native setter.
       const persisted=await read();
       if(persisted!==prior&&persisted!==text&&!nativePreimages.has(persisted)){
         try {
           const diagnostic=nativePromptRemotePreimageDiagnostic(persisted,prior,text);
           boundary.refreshReceipt={...boundary.refreshReceipt,diagnostic};
           console.warn('[死亡回归] 原生提示词远端前像拒绝',diagnostic);
         }catch{}
         throw Error('NATIVE_PROMPT_REMOTE_PREIMAGE_CHANGED');
       }
       boundary.refreshReceipt={...boundary.refreshReceipt,remotePreimage:persisted===text?'expected':persisted===prior?'prior':'native-setvar'};
       if(persisted!==text){
         if(!stable())throw Error('NATIVE_PROMPT_BOUNDARY_CHANGED_BEFORE_SAVE');
         if(typeof saveWindow!=='function'&&typeof nativeSave!=='function')throw Error('NATIVE_PROMPT_NATIVE_SAVE_UNAVAILABLE');
         boundary.refreshReceipt={...boundary.refreshReceipt,status:'unknown',saveSubmitted:true,saveMethod:typeof saveWindow==='function'?'owner-window':'native-saveChatConditional'};
         try {
           if(typeof saveWindow==='function'){
             const response=await host.fetch(group?'/api/chats/group/save':'/api/chats/save',{method:'POST',cache:'no-store',headers:ctx.getRequestHeaders(),body:saveBody});
             boundary.refreshReceipt.saveResponseOk=response?.ok===true;
           }else{await nativeSave.call(ctx);boundary.refreshReceipt.nativeSaveReturned=true;}
         }catch(error){boundary.refreshReceipt.saveError=String(error?.message??error);}
         if(!stable())throw Error('NATIVE_PROMPT_BOUNDARY_CHANGED_AFTER_SAVE');
         if(await read()!==text)throw Error('NATIVE_PROMPT_SAVE_READBACK_UNCONFIRMED');
       }
       if(!stable())throw Error('NATIVE_PROMPT_BOUNDARY_CHANGED_BEFORE_REPLACE');
       const handle=Object.freeze({kind:'private-committed-provider-boundary'});
       committedBoundaries.set(handle,{owner,nativeOwner:boundary.nativeOwner,getContext,requestId,baseTime:boundary.baseTime,baseDigest:boundary.baseDigest,
         chat:boundary.chat,metadata:boundary.metadata,chatId:boundary.chatId,records:clone(expected),refs:boundary.refs,initialTarget:boundary.initialTarget,
         claimed:false,manual:false,nativePromptHeaderConfirmed:true});
       boundary.superseded=true;
       boundary.refreshReceipt={...boundary.refreshReceipt,ok:true,status:'committed',confirmed:true,layer:'server-readback'};
       return {ok:true,boundary:handle};
     };
     const saved=typeof saveWindow==='function'?await saveWindow(boundary.nativeOwner.active,confirm,stable):await confirm();
     return saved.boundary;
   }catch(error){boundary.refreshReceipt={...boundary.refreshReceipt,reason:String(error?.message??error)};throw error;}
 })();
 return boundary.refreshPromise;
}

function phoneObservedFailure(x) {
 const value=x.result?.value,automatic=value?.自动更新结果,deferred=automatic?.deferred;
 const exact=(object,keys)=>object&&typeof object==='object'&&Object.keys(object).length===keys.length&&keys.every(key=>Object.hasOwn(object,key));
 if(x.provider!=='phone'||x.record.kind!=='message'||x.result.ok!==true||value?.ok!==true||value.scope!=='message-received-only'||value.实例在任!==true
   ||!Array.isArray(value.失败项)||value.失败项.length||!exact(automatic,['已写','原因','deferred'])||automatic.已写!==false||automatic.原因!=='有效剧情来源未确认'
   ||!exact(deferred,['type','reason','effects'])||deferred.type!=='phone-auto-update-await-history-v1'||deferred.reason!=='effective-history-unconfirmed'||deferred.effects!==0)return explicitFailure(value);
 const pending={...automatic};delete pending.已写;
 return explicitFailure({...value,自动更新结果:pending});
}
function isDeferredPhoneMessage(x) {
 const v=x.result?.value;
 return x.provider==='phone'&&x.record.kind==='message'&&x.record.beforeState===undefined&&x.result.ok===true&&v?.ok===false&&
   v.deferred?.type==='phone-message-await-mvu-v1'&&v.deferred.reason==='missing-stat-data'&&v.deferred.effects===0&&
   v.scope==='message-received-only'&&v.阶段==='读本楼'&&v.任务数===0&&v.失败项?.length===0&&v.实例在任===true&&v.业务返回===null&&v.自动更新结果===null;
}
function openEarlyObservation(options,registration,index) {
 const {owner,getContext,host}=options,nativeOwner=bindRegisteredNativeOwner(host,owner),ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata;
 let lease=owner.acquireSourceLease(index);const message=chat[index],swipe=lease.swipeId??0,chatId=ctx.getCurrentChatId();
 const target=()=>canonical([getContext().chatId,getContext().groupId??null,getContext().characterId??null,getContext().characters?.[getContext().characterId]?.avatar??null]),capturedTarget=target();
 if(index!==chat.length-1||lease.isUser||lease.isSystem||canonical(options.binding.source)!==canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId}))throw Error('EARLY_BIRTH_SOURCE_REQUIRED');
 const handle=Object.freeze({kind:'private-early-provider-observation'}),records=[],dispatches=[],clones=new WeakSet();let invalid=null;
 const scopeCurrent=()=>nativeOwner.current()&&registration.current()&&owner.alive()&&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId&&target()===capturedTarget&&chat[index]===message&&(message.swipe_id??0)===swipe;
 const current=()=>!invalid&&scopeCurrent()&&owner.checkSourceLease(lease);
 let dispatchRevision=0;
 const observe=provider=>record=>{dispatchRevision++;records.push({provider,record});if(!scopeCurrent()||record.chat!==chat||record.metadata!==metadata||record.chatId!==chatId||record.message!==message||record.swipe!==swipe||record.kind==='manual')invalid='EARLY_PROVIDER_SOURCE_MISMATCH';};
 if(registration.phone.snapshot().active.length||registration.achievement.snapshot().active.length)throw Error('PROVIDER_TASK_STARTED_BEFORE_BINDING');
 const off=[];
 const early={registration,records,dispatches,current,birthState:clone(message.variables?.[swipe]?.stat_data??null),metadata:clone(metadata),initialRecords:nativeRecords(ctx),endpoint:null,detach:()=>off.forEach(fn=>fn()),
   adoptRevision(receipt,next){const view=owner.readSourceRevisionHandoff(receipt);
     if(view.phase!=='accepted'||view.requestId!==options.binding.requestId||canonical(view.oldSource)!==canonical(options.binding.source)||!owner.checkSourceLease(next))throw Error('EARLY_REVISION_HANDOFF_UNPROVEN');
     lease=next;this.revisionReceipt=receipt;this.originalSource=clone(options.binding.source);options.binding={...options.binding,source:clone(view.newSource)};
     if(!current())throw Error('EARLY_REVISION_REQUEST_EXPIRED:'+JSON.stringify({invalid,registrationCurrent:registration.current(),ownerAlive:owner.alive(),sourceLeaseCurrent:owner.checkSourceLease(lease),sameChat:getContext().chat===chat,sameMetadata:getContext().chatMetadata===metadata,sameTarget:target()===capturedTarget,sameMessage:chat[index]===message}));return clone(options.binding);},
   addDispatch(promise){dispatchRevision++;dispatches.push(promise);},
   async drain(){let stamp;do{stamp=dispatchRevision;await Promise.all([...dispatches]);if(!current())throw Error('STALE_REQUEST');}while(stamp!==dispatchRevision);},
   mapClone(key){if(!current()||!key||typeof key!=='object')throw Error('REAL_MVU_STARTED_SOURCE_REQUIRED');clones.add(key);
     registration.phone.bindVariableSource(key,message,current);registration.achievement.bindVariableSource(key,message,current);},
   resolveClone:key=>key&&clones.has(key)&&current()?index:null,
   begin(kind,key){if(!current())throw Error('STALE_REQUEST');let resolve;const promise=new Promise(r=>{resolve=r;});this.addDispatch(promise);return {kind,key,start:records.length,resolve,ended:false};},
   tail(span){if(span.ended)throw Error('NATIVE_DISPATCH_TAIL_DUPLICATE');span.ended=true;const tasks=records.slice(span.start);
     if(!tasks.some(x=>x.provider==='phone'&&x.record.kind===span.kind&&x.record.key===span.key)){invalid='NATIVE_DISPATCH_REAL_TASK_MISSING';span.resolve({ok:false});return;}
     Promise.all(tasks.map(x=>x.record.promise)).then(values=>span.resolve({kind:span.kind,taskCount:values.length}),error=>{invalid=String(error);span.resolve({ok:false});});},
   fail(span,error){invalid='EARLY_DISPATCH_FAILED:'+String(error?.message||error);span?.resolve({ok:false});},
   retire(){invalid='PROVIDER_RETIRED';off.forEach(fn=>fn());}};
 // Read the unchanged committed prefix at the actual birth listener, before
 // native Yt/provider tasks may legitimately persist this new assistant.
 // The private observation owns this real GET Promise; terminal callers cannot
 // substitute a newer baseline or certify their own successful readback.
 const boundary=committedBoundaries.get(options.committedBoundary);
 if(!boundary||boundary.claimed||boundary.superseded||boundary.refreshPromise||boundary.owner!==owner||!boundary.nativeOwner.current()||boundary.chat!==chat||boundary.metadata!==metadata||boundary.chatId!==chatId||
   boundary.requestId!==options.binding.requestId||boundary.baseTime!==options.binding.baseTime||boundary.baseDigest!==options.binding.baseDigest||boundary.initialTarget!==capturedTarget||
   chat.length!==boundary.refs.length+1||canonical(early.initialRecords.slice(0,-1))!==canonical(boundary.records)||
   boundary.refs.some((ref,i)=>chat[i]!==ref.message||(ref.message.swipe_id??0)!==ref.swipe||ref.message.variables?.[ref.swipe]!==ref.variable||canonical(owner.readLiveSourceProof(i))!==canonical(ref.proof)))throw Error('EARLY_COMMITTED_BIRTH_BASELINE_UNPROVEN');
 const originalSource=clone(options.binding.source),expected=canonical(boundary.recoveryBaseline??boundary.records),group=ctx.groupId!=null&&String(ctx.groupId)!=='',file=ctx.chatId,avatar=ctx.characters?.[ctx.characterId]?.avatar;
 if(!file||(!group&&!avatar)||typeof ctx.getRequestHeaders!=='function')throw Error('EARLY_NATIVE_BASELINE_TARGET_UNPROVEN');
 const pending=host.fetch(group?'/api/chats/group/get':'/api/chats/get',{method:'POST',cache:'no-store',headers:ctx.getRequestHeaders(),body:JSON.stringify(group?{id:file}:{avatar_url:avatar,file_name:file})});
 early.baselineReadback=pending.then(async response=>{
   const actual=response?.ok?await response.json():null;
   if(!current()||target()!==capturedTarget||canonical(actual)!==expected)throw Error('EARLY_NATIVE_BASELINE_READBACK_UNCONFIRMED');
   return {ok:true,boundary,originalSource,recordsDigest:options.digestMetadata(boundary.records)};
 }).catch(error=>({ok:false,code:String(error.message)}));
 try{off.push(registration.phone.subscribe(observe('phone')));off.push(registration.achievement.subscribe(observe('achievement')));}
 catch(error){off.forEach(fn=>fn());throw error;}
 earlyObservations.set(handle,early);return {handle,early};
}
export function createNativeProviderBatch({owner,getContext,host,binding,providers,inputBaselinePlan,committedBoundary,earlyObservation,validateState,validateProviderWrite,digestState,digestMetadata,gameTimeSchema}={}) {
 if(!owner?.alive||!owner?.checkSourceLease||!host?.fetch||typeof getContext!=='function'||
   !actualProviderEntries.has(providers)||!Array.isArray(providers)||providers.length!==2||new Set(providers.map(p=>p.provider)).size!==2||
   providers.some(p=>!['phone','achievement'].includes(p.provider)||!p.sourceId||typeof p.execute!=='function'))throw Error('ACTUAL_PROVIDER_ENTRIES_REQUIRED');
 const nativeOwner=bindRegisteredNativeOwner(host,owner);
 const context=getContext(),chat=context.chat,metadata=context.chatMetadata,chatId=context.getCurrentChatId(),lease=owner.acquireSourceLease(chat.length-1);
 const targetIdentity=ctx=>canonical([ctx.chatId,ctx.groupId??null,ctx.characterId??null,ctx.characters?.[ctx.characterId]?.avatar??null]);
 const capturedTarget=targetIdentity(context);
 const source={uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId};
 if(JSON.stringify(source)!==JSON.stringify(binding.source))throw Error('PROVIDER_NATIVE_SOURCE_MISMATCH');
 let running=false,closed=false,dead=false,lastPublication=null,prepared=false,preparing=null;const receipts=new Map(),entries=[];
 const current=()=>!dead&&nativeOwner.current()&&owner.alive()&&owner.checkSourceLease(lease)&&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId&&targetIdentity(getContext())===capturedTarget&&
   providers.every(p=>!p.isCurrent||p.isCurrent())&&(!closed||canonicalHostSnapshot(metadata,chat)===lastPublication);
 const selected=()=>chat[lease.index]?.variables?.[lease.swipeId??0]?.stat_data;
 const journal=createProviderResultJournal({binding,isCurrent:()=>current()&&!exitedProviderPhases.has(journal),validateState,validateProviderWrite,digestState,digestMetadata,gameTimeSchema,
   verifyReadback:async input=>receipts.get(input.receipt?.id)||{ok:false}});
 nativeJournals.add(journal);
 nativeJournalContexts.set(journal,{owner,nativeOwner,getContext,host,binding,lease,current,readback,digestState});
 const early=earlyObservations.get(earlyObservation);
 if(earlyObservation&&(!early?.endpoint||!early.current()))throw Error('PRIVATE_ENDPOINT_BINDING_REQUIRED');
 const initial=clone({state:early?.endpoint.state??selected(),metadata:early?.metadata??metadata}),initialRecords=early?.initialRecords??nativeRecords(context);
 let prestate={kind:'native-full-records',baselineBatchId:null},expectedInitialRecords=initialRecords,baselineReceipt=null;
 if(inputBaselinePlan!=null){
  // Only the actual owner can authorize removal of a genuinely reserved new
  // assistant from the native baseline. Callers cannot pass sliced records.
  const boundary=committedBoundaries.get(committedBoundary);
  if(!boundary||boundary.claimed||boundary.superseded||boundary.refreshPromise||boundary.owner!==owner||!boundary.nativeOwner.current()||boundary.nativeOwner.active!==nativeOwner.active||boundary.chat!==chat||boundary.metadata!==metadata||boundary.chatId!==chatId||
    boundary.initialTarget!==capturedTarget||
    boundary.requestId!==binding.requestId||boundary.baseTime!==binding.baseTime||boundary.baseDigest!==binding.baseDigest||chat.length!==boundary.refs.length+1||
    canonical(initialRecords.slice(0,-1))!==canonical(boundary.records)||boundary.refs.some((ref,index)=>chat[index]!==ref.message||(ref.message.swipe_id??0)!==ref.swipe||
      ref.message.variables?.[ref.swipe]!==ref.variable||canonical(owner.readLiveSourceProof(index))!==canonical(ref.proof)))throw Error('PROVIDER_PRIVATE_COMMITTED_BOUNDARY_UNPROVEN');
  if(lease.committed||lease.status!=='reserved'||lease.isUser||lease.isSystem||lease.index!==chat.length-1||
    typeof owner.readInputBaselineReceipt!=='function'||typeof owner.verifyInputBaselineReceipt!=='function'||
    typeof owner.readLiveSourceProof!=='function'||inputBaselinePlan.requestId!==binding.requestId||
    inputBaselinePlan.baseTime!==binding.baseTime||digestState(inputBaselinePlan.base)!==binding.baseDigest||
    canonical(inputBaselinePlan.source)!==canonical(binding.source))throw Error('PROVIDER_RESERVED_BASELINE_UNPROVEN');
  baselineReceipt=owner.readInputBaselineReceipt(inputBaselinePlan,{sourceLease:lease});
  if(!owner.verifyInputBaselineReceipt(baselineReceipt,inputBaselinePlan))throw Error('PROVIDER_OWNER_BASELINE_UNCONFIRMED');
  for(let index=0;index<lease.index;index++)owner.readLiveSourceProof(index);
  boundary.claimed=true;expectedInitialRecords=clone(boundary.records);
  prestate={kind:'owner-authorized-reserved-birth',baselineBatchId:baselineReceipt.batchId,
    source:clone(binding.source),committedPrefixRecordsDigest:digestMetadata(expectedInitialRecords),
    ...(early?{birthHadState:early.birthState!==null,birthStateDigest:early.birthState===null?null:digestState(early.birthState),
      endpointBeforeProviderDigest:digestState(initial.state),endpointTime:initial.state.顶层.时间}:
      {birthStateDigest:digestState(initial.state)}),birthMetadataDigest:digestMetadata(initial.metadata)};
 }
 if(!gameTimeSchema.safeParse(initial.state?.顶层?.时间).success||initial.state.顶层.时间<binding.baseTime)throw Error('PROVIDER_PRESTATE_BINDING_MISMATCH');
 async function readback(expectedRecords=nativeRecords(getContext()), requireMemory=true){
  if(!current())throw Error('STALE_REQUEST');
  const ctx=getContext(),group=ctx.groupId!=null&&String(ctx.groupId)!=='',file=ctx.chatId,avatar=ctx.characters?.[ctx.characterId]?.avatar;
  if(!file||(!group&&!avatar)||typeof ctx.getRequestHeaders!=='function')throw Error('PROVIDER_NATIVE_TARGET_UNPROVEN');
  const target=JSON.stringify({file,chatId,groupId:ctx.groupId??null,characterId:ctx.characterId??null,avatar:avatar??null});
  const expected=canonical(expectedRecords);
  const response=await host.fetch(group?'/api/chats/group/get':'/api/chats/get',{method:'POST',cache:'no-store',headers:ctx.getRequestHeaders(),body:JSON.stringify(group?{id:file}:{avatar_url:avatar,file_name:file})});
  const actual=response?.ok?await response.json():null,now=getContext();
  if(!current()||JSON.stringify({file:now.chatId,chatId:now.getCurrentChatId(),groupId:now.groupId??null,characterId:now.characterId??null,avatar:now.characters?.[now.characterId]?.avatar??null})!==target||
    canonical(actual)!==expected||requireMemory&&canonical(nativeRecords(now))!==expected)throw Error('PROVIDER_NATIVE_READBACK_UNCONFIRMED');
  return actual;
 }
 const batch={journal,
  prepare(){
   if(preparing)return preparing;
   preparing=(async()=>{try{
    // Direct batches capture before events; early batches use the privately
    // captured birth plus the separately verified endpoint before providers.
    // Neither can be redefined by changes during this native baseline read.
    if(early){
      const read=await early.baselineReadback,boundary=committedBoundaries.get(committedBoundary);
      const original=early.originalSource??binding.source;
      if(!read?.ok)throw Error(read?.code??'EARLY_NATIVE_BASELINE_READBACK_REQUIRED');
      if(read.boundary!==boundary||canonical(read.originalSource)!==canonical(original)||read.recordsDigest!==digestMetadata(expectedInitialRecords))throw Error('EARLY_NATIVE_BASELINE_LINEAGE_UNPROVEN');
      prestate.nativeBaselineReadPhase='actual-message-birth-before-provider-tasks';
    }else await readback(expectedInitialRecords,false);
    if(!current())throw Error('STALE_REQUEST');
    if(baselineReceipt&&!owner.verifyInputBaselineReceipt(baselineReceipt,inputBaselinePlan))throw Error('PROVIDER_OWNER_BASELINE_UNCONFIRMED');
    prepared=true;return {ok:true,prestate:clone(prestate)};
   }catch(error){dead=true;return {ok:false,code:String(error.message)};}})();return preparing;
  },
  async runAll(){
   if(running||closed||!current()||!prepared)return {ok:false,code:'PROVIDER_BATCH_BUSY_STALE_OR_UNPREPARED'};
   running=true;
   try{
    const saveWindow=host.document?.documentElement?.[Symbol.for('death-return-native-chat-save-window.v1')];
    if(typeof saveWindow!=='function')throw Error('PROVIDER_NATIVE_SAVE_WINDOW_REQUIRED');
    return await saveWindow(nativeOwner.active,async()=>{
    if(!current())throw Error('STALE_REQUEST');
    let prior=initial;
    for(const provider of providers){
     // phone may already have mutated live state before runAll. Use the native
     // confirmed pre-event capture, never a fresh post-event "before".
     const before=clone(prior.state),metadataBefore=clone(prior.metadata);
     const pending=provider.execute();
     if(!pending||typeof pending.then!=='function')throw Error('PROVIDER_FULL_ASYNC_ENTRY_REQUIRED');
     const result=await pending;if(!current())throw Error('STALE_REQUEST');
     if(!result||result.ok!==true||explicitFailure(result))throw Error(result?.code??'PROVIDER_ENTRY_FAILED');
     const records=await readback(),after=clone(selected()),metadataAfter=clone(metadata),gameTime=after?.顶层?.时间;
     if(!gameTimeSchema.safeParse(gameTime).success||before.顶层.时间!==gameTime)throw Error('PROVIDER_CLOCK_CHANGED');
     const changed=JSON.stringify(before)!==JSON.stringify(after)||JSON.stringify(metadataBefore)!==JSON.stringify(metadataAfter);
     let id=null;
     // A readback-confirmed achievement view is an actual observation event,
     // including when the real mirror already matched (zero state writes).
     if(changed||provider.provider==='achievement'){
      id='provider:'+provider.provider+':'+entries.length;const receipt={id};
      receipts.set(id,{ok:true,binding:clone(binding),provider:provider.provider,sourceId:provider.sourceId,gameTime,
       batchId:'provider-readback:'+digestMetadata(records),resultId:id,beforeDigest:digestState(before),metadataBeforeDigest:digestMetadata(metadataBefore),stateDigest:digestState(after),metadataDigest:digestMetadata(metadataAfter)});
      const captured=await journal.capture({provider:provider.provider,sourceId:provider.sourceId,gameTime,before,after,metadataBefore,metadataAfter,receipt});
      if(!captured.ok)throw Error(captured.code);
     }
     entries.push({provider:provider.provider,sourceId:provider.sourceId,gameTime,resultId:id,changed,recordsDigest:digestMetadata(records),
       ...(result.observedTasks?{observedTasks:clone(result.observedTasks),publicationPhase:result.publicationPhase}:{})});
     prior={state:after,metadata:metadataAfter};
    }
    if(!current())throw Error('STALE_REQUEST');
    lastPublication=canonicalHostSnapshot(metadata,chat);closed=true;
    confirmedBatches.set(batch,{binding:clone(binding),eventIds:entries.filter(e=>e.resultId).map(e=>e.resultId),current,
     summary:{method:'actual awaited provider entries + native readback',prestate:clone(prestate),entries:clone(entries)}});
    const sealed=journal.seal(batch);if(!sealed.complete)throw Error('PROVIDER_CLOSURE_UNCONFIRMED');
    return {ok:true,complete:true,entries:clone(entries)};
    },current);
   }catch(error){dead=true;return {ok:false,code:String(error.message)};}finally{running=false;}
  },
  retire(){dead=true;confirmedBatches.delete(batch);}
 };
 return batch;
}

// A request-local transition, never a relaxation of the original journal's
// publication guard. Only the real owner's exact prepared checkpoint may enter.
export async function captureProviderCheckpointHandoff({journal,plan,owner,host,getContext,rootWindow,resolveBridge}={}) {
 const context=nativeJournalContexts.get(journal);
 if(!context||context.owner!==owner||context.host!==host||context.getContext!==getContext||
   typeof owner.prepareCheckpoint!=='function'||typeof owner.acceptCheckpoint!=='function'||typeof owner.verifyArchiveCommitReceipt!=='function')throw Error('ACTUAL_PROVIDER_CHECKPOINT_OWNER_REQUIRED');
 const original=journal.forPlan(plan);
 if(!original.ok||!original.complete||!context.current())throw Error('CURRENT_COMPLETE_PROVIDER_PHASE_REQUIRED');
 const registration=authenticateRegistration(rootWindow,resolveBridge),ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata;
 const target=()=>canonical([getContext().chatId,getContext().getCurrentChatId(),getContext().groupId??null,getContext().characterId??null,getContext().characters?.[getContext().characterId]?.avatar??null]);
 const capturedTarget=target(),lease=context.lease,index=lease.index,message=chat[index];let before=clone(nativeRecords(ctx));
 const state=clone(message.variables?.[lease.swipeId??0]?.stat_data);
 if(state?.顶层?.时间!==plan.endTime||canonical(plan.source)!==canonical(context.binding.source))throw Error('PROVIDER_CHECKPOINT_ENDPOINT_REQUIRED');
 await context.readback(before);
 if(!context.current())throw Error('STALE_REQUEST');
 let phase='captured',expected=null,key=null,preparedArchiveId=null,snapshotSaveReceipt=null,commitPromise=null,reservation=null,reservationBatchId=null,stagedState=state;
 const methods=['prepareCheckpoint','acceptCheckpoint','checkCheckpointPublication','cancelCheckpoint','verifyArchiveCommitReceipt','readCommittedArchive','transaction','verifyLoaded'];
 const refs=methods.map(name=>owner[name]);
 const sourceCurrent=()=>{if(owner.checkSourceLease(lease))return true;
   // The published checkpoint is awaiting the owner's attest, so its new ledger
   // digest is not yet verified. Only this exact batch and the same native birth
   // may bridge that interval; the old prepared journal remains exited.
   if(phase!=='saving'||!expected||canonical(nativeRecords(getContext()))!==canonical(expected))return false;
   try{const b=owner.birth(index);return b.uid===lease.uid&&b.eventId===lease.eventId&&b.proof.revision===lease.revision&&b.proof.swipeId===lease.swipeId;}catch{return false;}};
 const guard=()=>phase!=='retired'&&context.nativeOwner.current()&&registration.current()&&owner.alive()&&sourceCurrent()&&
   methods.every((name,i)=>owner[name]===refs[i])&&getContext().chat===chat&&getContext().chatMetadata===metadata&&chat[index]===message&&target()===capturedTarget;
 const live=()=>canonical(nativeRecords(getContext()));
 let beforeText=canonical(before);
 const reservationCurrent=()=>reservationBatchId&&guard()&&live()===beforeText&&metadata[LEDGER_KEY]?.receipt?.batchId===reservationBatchId;
 const preparationCurrent=()=>phase==='captured'?context.current():phase==='reserved'&&reservationCurrent();
 const committedCurrent=()=>phase==='committed'&&guard()&&live()===canonical(expected)&&owner.verifyArchiveCommitReceipt(snapshotSaveReceipt);
 const samePlan=p=>canonical({requestId:p.requestId,baseTime:p.baseTime,source:p.source,base:p.base,endTime:p.endTime})===
   canonical({requestId:plan.requestId,baseTime:plan.baseTime,source:plan.source,base:plan.base,endTime:plan.endTime});
 const phaseJournal=Object.freeze({forPlan(p){
   if(!samePlan(p)||!guard())return {ok:false,code:'PROVIDER_PHASE_BINDING_MISMATCH'};
   if(['captured','prepared'].includes(phase)&&live()===beforeText&&context.current())return clone(original);
   if(['reserved','prepared'].includes(phase)&&reservationCurrent())return {...clone(original),phase:'owner-reservation-committed',reservationBatchId};
   if(!committedCurrent())return {ok:false,code:'PROVIDER_PHASE_NATIVE_COMMIT_REQUIRED'};
   return {...clone(original),phase:'owner-checkpoint-committed',snapshotSaveReceipt:clone(snapshotSaveReceipt)};
 }});
 nativeJournals.add(phaseJournal);
 const sync=syncNativeHost;
 const fullReadback=async()=>{
   if(!guard()||live()!==canonical(expected))throw Error('PROVIDER_PHASE_PUBLICATION_MISMATCH');
   const c=getContext(),group=c.groupId!=null&&String(c.groupId)!=='',file=c.chatId,avatar=c.characters?.[c.characterId]?.avatar;
   if(!file||(!group&&!avatar)||typeof c.getRequestHeaders!=='function')throw Error('PROVIDER_NATIVE_TARGET_UNPROVEN');
   const response=await host.fetch(group?'/api/chats/group/get':'/api/chats/get',{method:'POST',cache:'no-store',headers:c.getRequestHeaders(),body:JSON.stringify(group?{id:file}:{avatar_url:avatar,file_name:file})});
   const records=response?.ok?await response.json():null;
   if(!guard()||live()!==canonical(expected)||canonical(records)!==canonical(expected))throw Error('PROVIDER_PHASE_NATIVE_READBACK_UNCONFIRMED');
 };
 return Object.freeze({journal:phaseJournal,
   async reserveSchedule({fromPlanId}={}){
     if(phase!=='captured'||!guard()||!context.current()||live()!==beforeText||typeof fromPlanId!=='string'||!fromPlanId||metadata.死亡回归存档?.[SCHEDULE_KEY]?.pending)throw Error('PROVIDER_PHASE_RESERVATION_PREIMAGE_UNPROVEN');
     if(fromPlanId!==(metadata.死亡回归存档?.[SCHEDULE_KEY]?.current?.id??'opening'))throw Error('PROVIDER_PHASE_RESERVATION_PLAN_ID_MISMATCH');
     const delay=randomSecond(),nextPlan={version:1,id:owner.mint('schedule'),baseTime:plan.endTime,targetTime:gameTime(seconds(plan.endTime)+delay),delaySeconds:delay};
     if(!validPlan(nextPlan))throw Error('ACTUAL_RESERVATION_PLAN_INVALID');
     reservation={fromPlanId,archiveTime:plan.endTime,nextPlan};
     const value={version:1,current:clone(metadata.死亡回归存档?.[SCHEDULE_KEY]?.current??null),pending:clone(reservation),duelDeferred:metadata.死亡回归存档?.[SCHEDULE_KEY]?.duelDeferred===true};
     const allowed=clone(before);allowed[0].chat_metadata.死亡回归存档??={快照:{}};allowed[0].chat_metadata.死亡回归存档[SCHEDULE_KEY]=value;
     allowed[index+1].extra??={};allowed[index+1].extra[ID_KEY]={uid:lease.uid,revision:lease.revision};
     phase='reserving';exitedProviderPhases.add(journal);
     try{
       const committed=await owner.transaction(api=>{
         api.records[0].chat_metadata.死亡回归存档??={快照:{}};api.records[0].chat_metadata.死亡回归存档[SCHEDULE_KEY]=clone(value);
         return api.completeSource(index,state,state.顶层._派生.时间线状态.当前序号,'ordinary',lease.eventId);
       });
       if(!committed?.ok||committed.confirmed!==true||committed.layer!=='server-readback'||!committed.batchId||!guard())throw Error('ACTUAL_OWNER_RESERVATION_COMMIT_REQUIRED');
       const records=clone(nativeRecords(getContext()));
       allowed[0].chat_metadata[LEDGER_KEY]=clone(records[0].chat_metadata[LEDGER_KEY]);
       if(canonical(records)!==canonical(allowed)||metadata[LEDGER_KEY].receipt.batchId!==committed.batchId||
         canonical(owner.readLiveSourceProof(index))!==canonical(owner.birth(index).proof)||!owner.checkSourceLease(lease)||!(await owner.verifyLoaded()).ok)throw Error('PROVIDER_RESERVATION_PUBLICATION_UNPROVEN');
       before=records;beforeText=canonical(records);reservationBatchId=committed.batchId;phase='reserved';
       return {ok:true,confirmed:true,layer:'server-readback',committed:true,batchId:reservationBatchId,reservation:clone(reservation)};
     }catch(error){phase='retired';return {ok:false,code:String(error.message)};}
   },
   prepare({archiveKey,protocolReceipt=null,span=null,producerState=null}={}){
     if(!['captured','reserved'].includes(phase)||!guard()||live()!==beforeText||!preparationCurrent()||typeof archiveKey!=='string'||!archiveKey||Object.hasOwn(metadata.死亡回归存档?.快照??{},archiveKey))throw Error('PROVIDER_PHASE_PREPARE_UNPROVEN');
     if(protocolReceipt&&(protocolReceipt.requestId!==plan.requestId||protocolReceipt.gameTime!==plan.endTime||canonical(protocolReceipt.source)!==canonical(plan.source)))throw Error('PROVIDER_PHASE_PROTOCOL_BINDING_MISMATCH');
     const records=clone(before);records[0].chat_metadata.死亡回归存档??={快照:{}};records[0].chat_metadata.死亡回归存档.快照??={};
     records[0].chat_metadata.死亡回归存档.快照[archiveKey]=clone(state);
     stagedState=clone(state);
     if(reservation){attachScheduleToPreparedBatch({records,archiveKey,liveState:stagedState,reservation});records[index+1].variables[lease.swipeId??0].stat_data=clone(stagedState);}
     try{const result=owner.prepareCheckpoint(records,{index,state:clone(stagedState),key:archiveKey,protocolReceipt,span,producerState});
       if(!result?.archiveId||!guard()||live()!==beforeText)throw Error('ACTUAL_OWNER_PREPARED_CHECKPOINT_REQUIRED');
       key=archiveKey;preparedArchiveId=result.archiveId;expected=clone(records);phase='prepared';return {ok:true,archiveId:result.archiveId};
     }catch(error){phase='retired';owner.cancelCheckpoint();throw error;}
   },
   commit(){if(commitPromise)return commitPromise;
     commitPromise=(async()=>{try{
       if(phase!=='prepared'||!guard()||live()!==beforeText)throw Error('PROVIDER_PHASE_PREPARED_PERMISSION_EXPIRED');
       phase='saving';exitedProviderPhases.add(journal);
       const receipt=await registration.save(()=>guard()&&[beforeText,canonical(expected)].includes(live()),records=>{
         if(live()!==beforeText)throw Error('PROVIDER_PHASE_PREIMAGE_CONFLICT');records.splice(0,records.length,...clone(expected));
       },records=>{
         if(!guard()||live()!==beforeText||canonical(records)!==canonical(expected))throw Error('PROVIDER_PHASE_PUBLICATION_UNPROVEN');
         sync(metadata,records[0].chat_metadata);for(let i=0;i<chat.length;i++)sync(chat[i],records[i+1]);
       });
       if(!guard()||receipt?.confirmed!==true||receipt.layer!=='server-readback'||canonical(receipt.records)!==canonical(expected)||!owner.checkCheckpointPublication(receipt))throw Error('PROVIDER_PHASE_SAVE_UNCONFIRMED');
       const accepted=await owner.acceptCheckpoint(receipt);
       if(!accepted?.ok||!accepted.snapshotSaveReceipt||!guard()||!owner.verifyArchiveCommitReceipt(accepted.snapshotSaveReceipt))throw Error('PROVIDER_PHASE_OWNER_COMMIT_UNCONFIRMED');
       const actualArchive=owner.readCommittedArchive(key),actualReceipt=actualArchive.snapshotSaveReceipt;
       if(actualReceipt.archiveId!==preparedArchiveId||actualArchive.archive.stateRef.key!==key||actualReceipt.gameTime!==plan.endTime||
         actualReceipt.stateRevision!==context.digestState(stagedState)||actualReceipt.source.uid!==plan.source.uid||actualReceipt.source.revision!==plan.source.revision||
         canonical(actualArchive.state)!==canonical(stagedState)||canonical(actualReceipt)!==canonical(accepted.snapshotSaveReceipt))throw Error('PROVIDER_PHASE_ARCHIVE_BATCH_BINDING_MISMATCH');
       snapshotSaveReceipt=clone(accepted.snapshotSaveReceipt);await fullReadback();phase='committed';
       if(!committedCurrent())throw Error('PROVIDER_PHASE_COMMITTED_SOURCE_MISMATCH');
       return {ok:true,complete:true,snapshotSaveReceipt:clone(snapshotSaveReceipt)};
     }catch(error){phase='retired';owner.cancelCheckpoint();return {ok:false,code:String(error.message)};}})();return commitPromise;
   },
   current:committedCurrent,
   retire(){phase='retired';owner.cancelCheckpoint();},
 });
}

// Installation consumes live registered bridges, not shape-only execute stubs.
// The caller must prepare before event dispatch and provide the actual emit
// Promises after dispatch. No event is emitted or business request replayed here.
export function createRegisteredProviderAdapter({ owner, getContext, host, binding, request,
  registration, sourceShas, inputBaselinePlan, committedBoundary, earlyObservation, validateState, validateProviderWrite,
  digestState, digestMetadata, gameTimeSchema }) {
  const providerModule={canonical,createNativeProviderBatch};
  if(!isRegistration(registration)||!registration.current())throw Error('REAL_PARENT_REGISTRATION_REQUIRED');
  const {phone,achievement,save,mirror}=registration;
  if (!phone?.subscribe || !achievement?.subscribe || typeof save !== 'function' || typeof mirror !== 'function' ||
      !phone.alive() || !achievement.alive()) throw Error('REGISTERED_PROVIDER_BRIDGES_REQUIRED');
  if (!request || request.requestId !== binding.requestId ||
      request.providers?.phoneSourceSha !== sourceShas?.phone || request.providers?.achievementSourceSha !== sourceShas?.achievement ||
      !/^[a-f0-9]{64}$/.test(sourceShas?.phone || '') || !/^[a-f0-9]{64}$/.test(sourceShas?.achievement || '')) throw Error('PROVIDER_SOURCE_SHA_BINDING_REQUIRED');
  const ctx = getContext(), chat = ctx.chat, metadata = ctx.chatMetadata, chatId = ctx.getCurrentChatId();
  const lease = owner.acquireSourceLease(chat.length-1), message = chat[lease.index], swipe = lease.swipeId ?? 0;
  const source = { uid: lease.uid, revision: lease.revision, swipeId: lease.swipeId };
  const eventTime=request.providers?.gameTime;
  const early=earlyObservations.get(earlyObservation);
  if(earlyObservation&&(!early?.endpoint||early.registration!==registration||!early.current()||early.endpoint.time!==eventTime))throw Error('PRIVATE_ENDPOINT_BINDING_REQUIRED');
  if(!gameTimeSchema.safeParse(eventTime).success||eventTime<binding.baseTime||
    !early&&message.variables?.[swipe]?.stat_data?.顶层?.时间!==eventTime)throw Error('PROVIDER_ACTUAL_EVENT_TIME_REQUIRED');
  if (providerModule.canonical(source) !== providerModule.canonical(binding.source)) throw Error('PROVIDER_SOURCE_LEASE_MISMATCH');
  let phase='preparing',invalid=null,revision=0,dispatches=null,runPromise=null,phoneRevision=null;
  const records=early?.records??[];
  const current = () => !invalid && registration.current() && phone.alive() && achievement.alive() && owner.alive() && owner.checkSourceLease(lease) &&
    getContext().chat===chat && getContext().chatMetadata===metadata && getContext().getCurrentChatId()===chatId &&
    chat[lease.index]===message && (message.swipe_id??0)===swipe &&
    (early?early.current():message.variables?.[swipe]?.stat_data?.顶层?.时间===eventTime);
  const observe = provider => record => {
    revision++;
    records.push({provider, record});
    if (record.kind==='manual') invalid='MANUAL_PROVIDER_SCOPE_ISOLATED';
    else if (phase==='achievement'||phase==='sealed') invalid='PROVIDER_EVENT_AFTER_PHONE_CLOSURE';
    if(record.chat!==chat || record.metadata!==metadata || record.chatId!==chatId || record.message!==message ||
       record.swipe!==swipe || (!early&&record.time!==eventTime)) invalid='PROVIDER_EVENT_SOURCE_OR_TIME_MISMATCH';
  };
  const offPhone=phone.subscribe(observe('phone')),offAchievement=achievement.subscribe(observe('achievement'));
  if(early){early.detach();dispatches=early.dispatches;}
  else if(phone.snapshot().active.length||achievement.snapshot().active.length)invalid='PROVIDER_TASK_STARTED_BEFORE_BINDING';
  const fail = code => ({ ok:false, code:invalid||code });
  async function drain() {
    let values;
    for (;;) {
      const stamp=revision, captured=records.slice();
      values=await Promise.all(captured.map(async x=>({ ...x, result:await x.record.promise })));
      if(stamp===revision)break;
    }
    return values;
  }
  function check(values) {
    if(!current())return fail('STALE_REQUEST');
    const covered=early&&values.some(x=>x.provider==='phone'&&x.record.kind==='mvu'&&x.result.ok&&x.result.value?.任务数>0&&!explicitFailure(x.result.value));
    if(values.some(x=>!x.result.ok||phoneObservedFailure(x)&&!(covered&&isDeferredPhoneMessage(x))))return fail('PROVIDER_EXPLICIT_BUSINESS_FAILURE');
    return null;
  }
  async function executePhone() {
    phase='phone';
    if (!dispatches) return fail('ACTUAL_EVENT_DISPATCH_PROMISES_REQUIRED');
    let outcomes;
    for(;;){const count=dispatches.length;outcomes=await Promise.allSettled(dispatches.slice());if(count===dispatches.length)break;}
    const values=await drain();
    if(outcomes.some(x=>x.status==='rejected'))return fail('EVENT_DISPATCH_REJECTED');
    const failure=check(values);if(failure)return failure;
    const phoneEvents=values.filter(x=>x.provider==='phone'&&['mvu','message'].includes(x.record.kind));
    if(!phoneEvents.length)return fail('ACTUAL_PHONE_EVENT_REQUIRED');
    // Each applicable branch is the already-started task on the real object;
    // the shared request Promise inside phone covers in-flight deduplication.
    const stamp=revision;
    const receipt=await save(()=>current()&&revision===stamp,early?records=>{
      const state=clone(early.endpoint.state);
      for(const x of values.filter(x=>x.provider==='phone'&&['mvu','message'].includes(x.record.kind)&&!isDeferredPhoneMessage(x))){
        if(!x.record.beforeState||!x.result.afterState)throw Error('EARLY_PROVIDER_STATE_CAPTURE_REQUIRED');
        const before=clone(x.record.beforeState),after=clone(x.result.afterState);
        // $t injects this one framework-owned leaf before STARTED and removes
        // it after ENDED. Keep raw observation digests; never publish its diff.
        if(x.record.kind==='mvu'&&early.resolveClone(x.record.key)!=null){delete before.$internal;delete after.$internal;}
        for(const write of diffProviderState(before,after)){
          if(blocked(write.path)||!validateProviderWrite('phone',write,'sha256:'+sourceShas.phone).ok)throw Error('EARLY_PROVIDER_WRITE_UNPROVEN');
          let cursor=state;for(const key of write.path.slice(0,-1))cursor=cursor[key];
          if(!cursor)throw Error('EARLY_PROVIDER_PATH_UNPROVEN');
          const key=write.path.at(-1),present=Object.hasOwn(cursor,key);
          if(write.delete?!present:present&&canonical(cursor[key])===canonical(write.value))continue;
          if(present!==write.beforePresent||present&&canonical(cursor[key])!==canonical(write.beforeValue))throw Error('EARLY_PROVIDER_ENDPOINT_PREIMAGE_CONFLICT');
          if(write.delete)delete cursor[key];else cursor[key]=clone(write.value);
        }
      }
      const row=records[lease.index+1];row.variables??=[];row.variables[swipe]={...(row.variables[swipe]??{}),stat_data:state};
    }:null,early?records=>{
      message.variables??=[];message.variables[swipe]=clone(records[lease.index+1].variables[swipe]);
    }:null);
    const late=await drain();
    const lateFailure=check(late);if(lateFailure)return lateFailure;
    if(revision!==stamp)return fail('PROVIDER_EVENT_DURING_SAVE');
    if(receipt?.confirmed!==true)return fail('PHONE_NATIVE_SAVE_UNCONFIRMED');
    phoneRevision=revision;
    return {ok:true,scope:'registered-message-and-mvu',manual:'isolated',events:phoneEvents.length,
      observedTasks:phoneEvents.map(x=>({kind:x.record.kind,time:x.record.time??null,deferred:isDeferredPhoneMessage(x),beforeDigest:x.record.beforeState?digestState(x.record.beforeState):null,afterDigest:x.result.afterState?digestState(x.result.afterState):null})),
      publicationPhase:early?'endpoint-native-publication':'same-clock-native-publication'};
  }
  async function executeAchievement() {
    phase='achievement';
    const values=await drain(),failure=check(values);if(failure)return failure;
    if(phoneRevision!==revision)return fail('PROVIDER_EVENT_AFTER_PHONE_CLOSURE');
    // Phone's actual 提交解锁 is observed above, never submitted twice. This
    // provider does real mirror work and a full native transaction even when
    // no unlock was requested. It is not an empty async placeholder.
    const commits=values.filter(x=>x.provider==='achievement'&&x.record.kind==='commit');
    const stamp=revision;
    const receipt=await save(()=>current()&&revision===stamp,
      records => {
        if(!current()||revision!==stamp)throw Error('STALE_REQUEST');
        const state=records[lease.index+1].variables[swipe].stat_data;
        const result=mirror(state,clone(records[0].chat_metadata.成就状态??{}));
        if(!result||result.ok!==true)throw Error('ACTUAL_ACHIEVEMENT_MIRROR_FAILED');
      },
      records => {
        if(!current()||revision!==stamp)throw Error('STALE_REQUEST');
        // Apply only the same selected state after actual native readback.
        message.variables[swipe].stat_data=clone(records[lease.index+1].variables[swipe].stat_data);
      });
    const late=await drain(),lateFailure=check(late);if(lateFailure)return lateFailure;
    if(revision!==stamp||receipt?.confirmed!==true)return fail('ACHIEVEMENT_NATIVE_SAVE_UNCONFIRMED');
    phase='sealed';
    return {ok:true,actualCommits:commits.length,mirror:'actual registered mirror',save:'native full batch'};
  }
  const providers=[{provider:'phone',sourceId:'sha256:'+sourceShas.phone,execute:executePhone,isCurrent:current},
    {provider:'achievement',sourceId:'sha256:'+sourceShas.achievement,execute:executeAchievement,isCurrent:current}];
  actualProviderEntries.add(providers);
  let batch;
  try {batch=providerModule.createNativeProviderBatch({owner,getContext,host,binding,providers,inputBaselinePlan,committedBoundary,earlyObservation,
    validateState,validateProviderWrite,digestState,digestMetadata,gameTimeSchema});}
  catch(error){offPhone();offAchievement();throw error;}
  const ready=(async()=>{const result=await batch.prepare();if(!result.ok||!current())return fail(result.code||'STALE_REQUEST');phase='collecting';return result;})();
  const adapter=Object.freeze({providerModule,batch,journal:batch.journal,ready,
    finishDispatch(actualPromises) {
      if(dispatches||!Array.isArray(actualPromises)||!actualPromises.length||actualPromises.some(p=>!p||typeof p.then!=='function'))throw Error('ACTUAL_EVENT_DISPATCH_PROMISES_REQUIRED');
      dispatches=actualPromises.slice();
    },
    runAll() {
      if(runPromise)return runPromise;
      runPromise=(async()=>{const result=await ready;
        if(!result.ok){await drain();return result;}
        try {return await batch.runAll();}finally{await drain();}
      })();return runPromise;
    },
    retire(){invalid='PROVIDER_RETIRED';batch.retire();offPhone();offAchievement();},
  });
  nativeDispatchControls.set(adapter,{
    begin(kind,key){
      if(phase==='sealed'||phase==='achievement'){invalid='PROVIDER_EVENT_AFTER_PHONE_CLOSURE';throw Error(invalid);}
      revision++;
      let resolve;const promise=new Promise(r=>{resolve=r;});
      if(!dispatches)dispatches=[];dispatches.push(promise);
      return {kind,key,start:records.length,resolve,ended:false};
    },
    tail(span){
      if(span.ended)throw Error('NATIVE_DISPATCH_TAIL_DUPLICATE');span.ended=true;
      const started=records.slice(span.start),real=started.filter(x=>x.provider==='phone'&&x.record.kind===span.kind&&x.record.key===span.key);
      if(!real.length){invalid='NATIVE_DISPATCH_REAL_TASK_MISSING';span.resolve({ok:false,code:invalid});return;}
      // This is task-tail evidence from real callbacks, never an emit substitute
      // based on a timer or an empty fulfilled Promise.
      Promise.all(started.map(x=>x.record.promise)).then(values=>span.resolve({ok:values.every(x=>x.ok&&!explicitFailure(x.value)),kind:span.kind,taskCount:started.length}),
        error=>span.resolve({ok:false,code:String(error?.message||error)}));
    },
    fail(span,error){invalid='NATIVE_DISPATCH_FAILED:'+String(error?.message||error);span?.resolve({ok:false,code:invalid});}
  });
  return adapter;
}

// Install after the real phone/achievement registrations. Real eventMakeFirst /
// eventMakeLast own listener ordering; callbacks always return undefined.
export function installSTProviderDispatch({owner,getContext,onFirst,onLast,resolveOptions,resolveEndpoint,consumeEndpoint,timed,prepareCommittedReroll,prepareFirstManualRecovery,moduleScopes,eventNames={mvu:'mag_variable_update_ended',message:'message_received',started:'mag_variable_update_started'}}) {
  if(!owner?.noteBirth||!owner?.acquireSourceLease||typeof onFirst!=='function'||typeof onLast!=='function'||typeof resolveOptions!=='function')throw Error('ST_DISPATCH_DEPENDENCIES_REQUIRED');
  if(consumeEndpoint!==undefined&&typeof consumeEndpoint!=='function')throw Error('TRUSTED_TERMINAL_CONSUMER_REQUIRED');
  let active=null,failedNativeSession=null;const sessions=new Map(),stops=[],passiveUserClones=new WeakMap();
  const readFailedNativeSession=()=>{try{if(!failedNativeSession)return null;const {session,view,lease}=failedNativeSession,ctx=getContext();return ctx.chat===view.chat&&ctx.chatMetadata===view.metadata&&ctx.getCurrentChatId()===view.chatId&&view.index===ctx.chat.length-1&&ctx.chat[view.index]===view.message&&owner.checkSourceLease(lease)&&ctx.chat[view.index].variables?.[lease.swipeId??0]?.stat_data===undefined&&canonical(session.options.binding.source)===canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId})?session:null;}catch{return null;}};
  const failSession=(session,failed)=>{session?.resolve(failed);session?.resolveTerminal(failed);};
  const ensureSession=(options,index)=>{
    if(active?.requestId===options.binding.requestId)return active;
    failedNativeSession=null;
    active?.adapter?.retire();active?.early?.retire();failSession(active,{ok:false,code:'ST_DISPATCH_SUPERSEDED'});
    const required=options.request.providers.requiredEvents;
    if(!Array.isArray(required)||!required.length||required.some(k=>!['mvu','message'].includes(k)))throw Error('ST_DISPATCH_APPLICABILITY_REQUIRED');
    const registration=authenticateRegistration(options.rootWindow,options.resolveBridge);
    const early=options.deferEndpoint?openEarlyObservation({...options,owner,getContext},registration,index):null;
    if(early&&typeof resolveEndpoint!=='function')throw Error('TRUSTED_ENDPOINT_RESOLVER_REQUIRED');
    const adapter=early?null:createRegisteredProviderAdapter({...options,owner,getContext,registration});
    let resolve,resolveTerminal;const completion=new Promise(r=>{resolve=r;}),terminalCompletion=new Promise(r=>{resolveTerminal=r;});
    const context=getContext(),sourceContext=Object.freeze({chat:context.chat,metadata:context.chatMetadata,chatId:context.getCurrentChatId(),index,message:context.chat[index],swipeId:context.chat[index].swipe_id??0});
    active={sourceContext,requestId:options.binding.requestId,adapter,early:early?.early,earlyHandle:early?.handle,registration,options,required:new Set(required),tailed:new Set(),completion,resolve,terminalCompletion,resolveTerminal,scheduled:false};
    releaseDispatchSessions();
    sessions.set(active.requestId,active);return active;
  };
  const recoverTerminalFailure=async(session,failure)=>{
    try{await session.recoverPartial?.();return failure;}
    catch(error){return {...failure,recovery:{ok:false,code:'PARTIAL_RECOVERY_EXCEPTION',cause:String(error?.message??error)}};}
  };
  const scheduleTerminal=session=>{
    if(!session?.early||!session.intent||session.scheduled||![...session.required].every(k=>session.tailed.has(k)))return;
    session.scheduled=true;
    queueMicrotask(async()=>{try{
      // These Promises are real Yt operations and real callback task tails.
      // This consumer is outside every event listener's awaited return chain.
      await session.early.drain();
      if(!session.early.current())throw Error('STALE_REQUEST');
      if(!timed.current())throw Error('TIMED_INPUT_NOT_CURRENT:'+String(timed.inspect()?.error||canonical(timed.inspectOwnership?.())));
      const consumed=await timed.settle(async terminal=>{
        const bound=await publicWiring.bindEndpoint(session.requestId,terminal);if(!bound.ok)return bound;
        const providerResult=await session.completion;if(!providerResult.ok||!providerResult.complete)return providerResult;
        if(!consumeEndpoint)return providerResult;
        const {plan,endpoint,cold,validation}=session.endpointEvidence;
        const proof=session.adapter.journal.forPlan(plan);
        if(!proof.ok||!proof.complete||!terminal.isCurrent())throw Error('LIVE_TERMINAL_PROVIDER_PROOF_REQUIRED');
        const actual=consumeEndpoint({requestId:session.requestId,terminal,plan,endpoint,cold,validation,
          providerJournal:session.adapter.journal,providerResult:clone(providerResult)});
        if(!actual||typeof actual.then!=='function')throw Error('TERMINAL_CONSUMER_ASYNC_REQUIRED');
        const result=await actual;if(result?.ok!==true)throw Error('TERMINAL_CONSUMER_FAILED');return result;
      });session.terminalSettled=consumed?.ok===true;const result=consumed?.ok===true?consumed:await recoverTerminalFailure(session,consumed);session.resolveTerminal(result);
    }catch(error){const failed=await recoverTerminalFailure(session,{ok:false,code:String(error.message)});try{session.early.retire();}finally{session.resolve(failed);session.resolveTerminal(failed);}}});
  };
  const queues={mvu:[],message:[]};
  function releaseDispatchSessions(){
    sessions.clear();
    for(const queue of Object.values(queues))for(const {span} of queue.splice(0))span.resolve({ok:false,code:'ST_DISPATCH_SUPERSEDED'});
  }
  const passiveCurrent = (key) => {
    const passive = passiveUserClones.get(key), ctx = getContext();
    return !!passive && passive.current() && ctx.chat[passive.index] === passive.message
      && passive.index === ctx.chat.length - 1 && passive.message.is_user === true
      && (passive.requestId === null ? !timed.inspect() : timed.isNativeUserSourceWindow?.(passive.requestId, passive.index) === true);
  };
  const before=kind=>(...args)=>{
    let session,span;
    try{
      const ctx=getContext();if(!ctx.chatMetadata?.deathReturnLedger)return;
      const key=kind==='message'?ctx.chat[args[0]]:args[0];
      if(kind==='message'&&['quiet','impersonate'].includes(args[1]))return;
      if(kind==='mvu'&&passiveCurrent(key))return;
      const index=kind==='mvu'&&active?.early?.resolveClone(key)!=null?active.early.resolveClone(key):ctx.chat.findIndex(m=>kind==='message'?m===key:m.variables?.[m.swipe_id??0]===key);
      if(index<0)throw Error('ST_DISPATCH_SOURCE_OBJECT_MISSING');
      owner.noteBirth(index,kind==='message'?(args[1]||'normal'):'normal');
      const sourceLease=owner.acquireSourceLease(index);
      const options=resolveOptions({kind,key,index,args,sourceLease});
      if(!options||typeof options.then==='function')throw Error('ST_DISPATCH_SYNCHRONOUS_REQUEST_REQUIRED');
      ensureSession(options,index);
      session=active;span=(session.early??nativeDispatchControls.get(session.adapter)).begin(kind,key);
      queues[kind].push({session,span});
    }catch(error){if(session){(session.early??nativeDispatchControls.get(session.adapter)).fail(span,error);failSession(session,{ok:false,code:String(error.message)});}else{
      active?.adapter?.retire();active?.early?.retire();failSession(active,{ok:false,code:String(error.message)});
    }}
  };
  const tail=kind=>((...args)=>{
    if(kind==='message'&&['quiet','impersonate'].includes(args[1]))return;
    if((kind==='message'?getContext().chat[args[0]]:args[0])!==queues[kind][0]?.span.key)return;
    const item=queues[kind].shift();if(!item)return;
    const {session,span}=item;
    try{
      (session.early??nativeDispatchControls.get(session.adapter)).tail(span);session.tailed.add(kind);
      scheduleTerminal(session);
      if(session.adapter&&!session.scheduled&&[...session.required].every(k=>session.tailed.has(k))){
        session.scheduled=true;
        queueMicrotask(()=>{session.adapter.runAll().then(result=>{session.resolve(result);session.resolveTerminal(result);},error=>{const failed={ok:false,code:String(error?.message||error)};session.resolve(failed);session.resolveTerminal(failed);});});
      }
    }catch(error){(session.early??nativeDispatchControls.get(session.adapter)).fail(span,error);failSession(session,{ok:false,code:String(error.message)});}
  });
  stops.push(onFirst(eventNames.started??'mag_variable_update_started',key=>{
    if(passiveCurrent(key))return;
    if(active?.early){try{if(active.early.resolveClone(key)==null)throw Error('MVU_CLONE_WITHOUT_ACTUAL_YT_INVOCATION');}catch(error){active.early.fail(null,error);failSession(active,{ok:false,code:String(error.message)});}}
  }));
  for(const kind of ['mvu','message']){stops.push(onFirst(eventNames[kind],before(kind)),onLast(kind==='message'?getContext().eventTypes.CHARACTER_MESSAGE_RENDERED:eventNames[kind],tail(kind)));}
  const publicWiring=Object.freeze({
    current:()=>{const session=active??readFailedNativeSession();if(!session)return null;return Object.freeze({requestId:session.requestId,get adapter(){return session.adapter;},completion:session.completion,terminalCompletion:session.terminalCompletion});},
    resolveObservedSource(key){return passiveCurrent(key)?passiveUserClones.get(key).index:active?.early?.resolveClone(key)??null;},
    registerTerminalIntent(variable,oldVariable){
      if(passiveCurrent(variable))return;
      const session=active;
      if(!session?.early||session.early.resolveClone(variable)==null||typeof timed?.settle!=='function')throw Error('REAL_YT_TERMINAL_INTENT_REQUIRED');
      if(session.intent)throw Error('TERMINAL_INTENT_REENTERED');
      session.intent={variable,oldVariable};scheduleTerminal(session);
      // A platform callback must return undefined; never the completion Promise.
    },
    // Trusted frozen MVU loader must install this closure in the instrumented
    // Yt(e) body. STARTED payload alone is deliberately insufficient.
    bindMVURuntime(sourceSha,{runtimeRegistration}={}){
      if(sourceSha!=='3759d0c8b9f82c67a606afae11de9a90e3ee4e63298ef622b89ac9127eb77047')throw Error('FROZEN_ACTUAL_MVU_SOURCE_REQUIRED');
      const tokens=new WeakMap(),passiveTokens=new WeakSet(),userOperations=new WeakSet(),scheduled=[];
      const manualTickets=new WeakMap(),manualOperations=new WeakMap(),manualRuns=new WeakMap(),actualScheduledSessions=new WeakMap(),recoveredFailures=new WeakMap();
      const runtimeDocument=runtimeRegistration?.frame?.document;
      const partialOperations=new WeakMap(),partialRecoveries=new WeakMap();
      const recoverPartialFailure=capability=>{
        if(partialRecoveries.has(capability))return partialRecoveries.get(capability);
        const pending=(async()=>{try{
          requireRuntime();const view=runtimeRegistration.operations.readPartialFailure(capability),op=partialOperations.get(view?.operation),session=op?.session;
          if(!view||!op||!session||session!==active||session.terminalSettled||session.partialRecovering)return false;
          session.partialRecovering=true;
          const records=session.early.records.slice();await Promise.allSettled(records.map(x=>x.record.promise));
          const noEffect=x=>{const p=readScriptObservation(x.record);return p?.settled===true&&p.result?.ok===true&&canonical(p.beforeMetadata)===canonical(p.afterMetadata)
           &&(x.record.kind==='mvu'&&x.record.key===op.clone||p.result.afterState===undefined&&isDeferredPhoneMessage({...x,result:p.result}));};
          if(session!==active||session.early.records.length!==records.length||records.some(x=>!noEffect(x)))return false;
          for(const source of [session.registration.phone,session.registration.achievement])if(source.snapshot().active.some(record=>!records.some(x=>x.record===record&&noEffect(x))))return false;
          const result=await owner.rollbackUncommittedMVU(op.handle,capability);
          if(result?.ok!==true||result.confirmed!==true||result.layer!=='server-readback')return false;
          session.adapter?.retire();session.early.retire();failSession(session,{ok:false,code:'NATIVE_PARTIAL_MVU_ROLLED_BACK'});
          if(active===session)active=null;timed.finish(session.requestId);return true;
        }catch{return false;}})();partialRecoveries.set(capability,pending);return pending;
      };

      const requireRuntime=()=>{
        const root=runtimeRegistration?.frame?.parent,element=root?.document?.documentElement;
        if(!runtimeRegistration||element?.__deathReturnFixedMVUObservation!==runtimeRegistration||runtimeRegistration.dispatch!==publicWiring||
          runtimeRegistration.providerModule?.readMVUOperationCapability!==readMVUOperationCapability||runtimeRegistration.current?.()!==true||
          runtimeRegistration.frame.document!==runtimeDocument)throw Error('PRIVATE_MVU_RUNTIME_REGISTRATION_REQUIRED');
      };
      const needOperation=token=>{requireRuntime();const op=mvuOperations.get(token);if(!op||op.registration!==runtimeRegistration||op.failed||op.ytSettled)throw Error('PRIVATE_MVU_OPERATION_REQUIRED');return op;};
      const settled=(op,part,promise)=>{if(!promise||typeof promise.then!=='function'){op.failed=true;throw Error('ACTUAL_MVU_WRITE_PROMISE_REQUIRED');}
        part.promise=promise;promise.then(()=>{part.settled=true;},error=>{op.failed=true;op.session.early.fail(null,error);});};
      const requireManualSource=index=>{
        requireRuntime();const session=active,pending=session?.manualPending,ctx=getContext();
        if(!session&&!timed.inspect())return null;
        if(!pending||index!==ctx.chat.length-1||!session.early?.current()||!timed.current()||timed.inspect()?.requestId!==pending.requestId)
          throw Error('MANUAL_UNPARSED_SOURCE_UNPROVEN');
        const lease=owner.acquireSourceLease(index),birth=owner.birth(index);
        if(lease.committed!==false||pending.index!==index||pending.message!==ctx.chat[index]||pending.chat!==ctx.chat||pending.metadata!==ctx.chatMetadata
          ||pending.chatId!==ctx.getCurrentChatId()||birth.eventId!==pending.eventId||canonical(pending.source)!==canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId}))
          throw Error('MANUAL_UNPARSED_SOURCE_UNPROVEN');
        return {session,pending,ctx,lease};
      };
      return Object.freeze({beginModuleAttempt(id,marker){requireRuntime();return moduleScopes.beginAttempt(id,marker);},
        sealModuleAttemptResult(id,text){requireRuntime();return moduleScopes.sealAttempt(id,text);},
        endModuleAttempt(id){return moduleScopes?.endAttempt(id);},
        async prepareModuleParse(index,extra){requireRuntime();return await moduleScopes.prepareParse(index,extra);},
        recoverPartialFailure,recoverScheduledParseFailure(capability,error){
        if(recoveredFailures.has(capability))return recoveredFailures.get(capability);
        const pending=(async()=>{try{
          requireRuntime();const view=runtimeRegistration.operations.readPrewriteFailure(capability),session=active,rejection=timed.readInputRejection?.();
          const rejectedInput=!!rejection&&rejection.error===error;
          if(!view||!session?.early||actualScheduledSessions.get(view.scheduled)!==session||!session.early.current()
            ||!(timed.current()||rejectedInput&&timed.readInputRejection?.()===rejection)||timed.inspect()?.requestId!==session.requestId)return false;
          const ctx=getContext(),index=view.index,lease=owner.acquireSourceLease(index),birth=owner.birth(index),records=session.early.records.slice();
          const current=()=>{const now=runtimeRegistration.operations.readPrewriteFailure(capability),c=getContext();return !!now&&now.scheduled===view.scheduled
            &&active===session&&c.chat===view.chat&&c.chatMetadata===view.metadata&&c.getCurrentChatId()===view.chatId&&index===c.chat.length-1
            &&c.chat[index]===view.message&&owner.birth(index).eventId===birth.eventId&&owner.checkSourceLease(lease)&&lease.committed===false
            &&!lease.isUser&&!lease.isSystem&&c.chat[index].variables?.[lease.swipeId??0]?.stat_data===undefined
            &&canonical(session.options.binding.source)===canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId})
            &&(timed.current()||rejectedInput&&timed.readInputRejection?.()===rejection)&&timed.inspect()?.requestId===session.requestId&&session.early.records.length===records.length;};
          if(!current())return false;
          if(rejectedInput)session.prewriteInputFailure=error;
          await Promise.all(records.map(x=>x.record.promise));
          if(!current())return false;
          const noEffect=x=>{const observed=readScriptObservation(x.record);return observed?.settled===true&&isDeferredPhoneMessage({...x,result:observed.result})
            &&observed.result.afterState===undefined&&canonical(observed.beforeMetadata)===canonical(observed.afterMetadata);};
          if(records.some(x=>!noEffect(x)))return false;
          for(const source of [session.registration.phone,session.registration.achievement])
            if(source.snapshot().active.some(record=>!records.some(x=>x.record===record&&noEffect(x))))return false;
          if(!current())return false;
          session.adapter?.retire();session.early.retire();session.manualPending=null;
          failSession(session,{ok:false,code:'NATIVE_PREWRITE_PARSE_FAILED'});active=null;
          if(timed.finish(session.requestId)!==true)return false;failedNativeSession={session,view,lease};return true;
        }catch{return false;}})();
        recoveredFailures.set(capability,pending);return pending;
      },async prepareManualReroll(index){
        requireRuntime();
        const priorMessage=getContext().chat[index],priorId=priorMessage?.extra?.[ID_KEY];
        if(priorId){const proof=owner.readLiveSourceProof(index);if(proof.revision!==priorId.revision||proof.swipeId!==(priorMessage.swipe_id??null))throw Error('COMMITTED_MANUAL_SOURCE_CHANGED');}
        let stage=null,restartFirst=false;
        if(!priorId&&active&&!timed.inspect()){
          const previous=active,source=previous.sourceContext,pending=Object.freeze({});
          const result=await Promise.race([previous.terminalCompletion,Promise.resolve(pending)]);
          requireRuntime();const ctx=getContext();
          if(active!==previous||timed.inspect()||result===pending||result?.ok!==false||!source
            ||ctx.chat!==source.chat||ctx.chatMetadata!==source.metadata||ctx.getCurrentChatId()!==source.chatId
            ||index!==source.index||index!==ctx.chat.length-1||ctx.chat[index]!==source.message||ctx.chat[index]!==priorMessage
            ||(ctx.chat[index].swipe_id??0)!==source.swipeId)throw Error('FIRST_MANUAL_FAILED_TERMINAL_UNPROVEN');
          restartFirst=true;
        }
        if(priorId||!active&&!timed.inspect()||restartFirst){
          if(!priorId&&typeof prepareFirstManualRecovery!=='function')throw Error('FIRST_MANUAL_PREPARATION_UNAVAILABLE');
          if(priorId&&typeof prepareCommittedReroll!=='function')throw Error('COMMITTED_MANUAL_PREPARATION_UNAVAILABLE');
          stage=await (priorId?prepareCommittedReroll(index):prepareFirstManualRecovery(index));
          try{
            const ctx=getContext(),lease=owner.acquireSourceLease(index),birth=owner.birth(index);
            if(!stage?.current()||lease.committed!==false||index!==ctx.chat.length-1)throw Error('COMMITTED_MANUAL_BIRTH_UNPROVEN');
            const options=resolveOptions({kind:'manual',key:ctx.chat[index],index,args:[],sourceLease:lease});
            const session=ensureSession(options,index);
            session.manualPending=Object.freeze({index,message:ctx.chat[index],chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),
              source:clone(options.binding.source),eventId:birth.eventId,requestId:session.requestId});
          }catch(error){await stage?.abort?.(error);throw error;}
        }
        const current=requireManualSource(index);if(!current)return null;
        const ticket=Object.freeze({kind:'private-unparsed-manual-Yt'}),page=current.ctx.chat[index].variables?.[current.lease.swipeId??0];
        const run={...current,index,page,expected:canonical(page??{}),stage};
        manualTickets.set(ticket,run);manualRuns.set(ticket,run);return ticket;
      },async finishManualReroll(ticket){
        const run=manualRuns.get(ticket);if(!run)throw Error('MANUAL_RUN_CAPABILITY_REQUIRED');
        const result=await run.session.terminalCompletion;
        if(result?.ok!==true)throw Error(result?.code??result?.reason??'MANUAL_SETTLEMENT_UNCONFIRMED');
        if(run.stage){const completed=await run.stage.complete();if(completed?.ok!==true)throw Error(completed?.reason??'MANUAL_PUBLICATION_UNCONFIRMED');}
        manualRuns.delete(ticket);return result;
      },async abortManualReroll(ticket,error){
        const run=manualRuns.get(ticket);if(!run)return {ok:false,reason:'MANUAL_RUN_CAPABILITY_REQUIRED'};
        manualRuns.delete(ticket);
        if(run.stage){run.session.adapter?.retire();run.session.early?.retire();failSession(run.session,{ok:false,code:String(error?.message??error)});if(active===run.session)active=null;return await run.stage.abort(error);}
        return {ok:false,reason:String(error?.message??error)};
      },bindManualOperation(ticket,capability){
        if(ticket==null)return;const manual=manualTickets.get(ticket);if(!manual)throw Error('MANUAL_UNPARSED_CAPABILITY_REQUIRED');
        const current=requireManualSource(manual.index),actual=runtimeRegistration.operations.readOperation(capability);
        if(!current||current.session!==manual.session||current.pending!==manual.pending||!actual||actual.stage!=='opened'||actual.scheduled!==null
          ||actual.index!==manual.index||actual.message!==manual.ctx.chat[manual.index]||manual.page!==manual.ctx.chat[manual.index].variables?.[manual.lease.swipeId??0]
          ||canonical(manual.ctx.chat[manual.index].variables?.[manual.lease.swipeId??0]??{})!==manual.expected)
          throw Error('MANUAL_UNPARSED_CAPABILITY_REQUIRED');
        manualTickets.delete(ticket);manualOperations.set(capability,manual);
      },schedule(index){const session=active;if(!session||session.intent)return;
        if(!session.early||session.adapter||index!==getContext().chat.length-1||!session.early.current())throw Error('ACTUAL_MVU_SCHEDULE_SOURCE_MISMATCH');
        let resolve;const promise=new Promise(r=>{resolve=r;});session.early.addDispatch(promise);scheduled.push({index,session,resolve});},
        startScheduled(index){if(!active)return null;
          const jobs=scheduled.splice(0);if(!jobs.length||jobs.some(j=>j.index!==index||j.session!==active))throw Error('ACTUAL_MVU_SCHEDULE_CAUSALITY_REQUIRED');
          return {jobs,session:active,cloneCount:active.early.records.filter(x=>x.record.kind==='mvu').length,publicationStart:active.ytPublications?.length??0};},
        trackScheduled(ticket,promise,actualCapability){if(ticket===null)return;if(!promise||typeof promise.then!=='function')throw Error('ACTUAL_JO_PROMISE_REQUIRED');
          actualScheduledSessions.set(actualCapability,ticket.session);
          promise.then(async()=>{await Promise.all((ticket.session.ytPublications??[]).slice(ticket.publicationStart));
            const valid=ticket.session.early.current()&&ticket.session.early.records.filter(x=>x.record.kind==='mvu').length>ticket.cloneCount;
            const observed=runtimeRegistration?.operations.readScheduled(actualCapability);
            const unparsed=!valid&&ticket.session.early.current()&&observed?.stage==='fulfilled'&&observed.index===ticket.jobs[0]?.index
              &&observed.operations.every(stage=>stage==='noop');
            if(unparsed){const failed={ok:false,code:'NATIVE_RESPONSE_UNPARSED'};ticket.jobs.forEach(j=>j.resolve(failed));failSession(ticket.session,failed);
              const ctx=getContext(),index=ticket.jobs[0]?.index,lease=owner.acquireSourceLease(index),birth=owner.birth(index);
              if(lease.committed===false&&timed.current()&&timed.inspect()?.requestId===ticket.session.requestId
                &&canonical(ticket.session.options.binding.source)===canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId})){
                ticket.session.manualPending=Object.freeze({index,message:ctx.chat[index],chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),
                  source:clone(ticket.session.options.binding.source),eventId:birth.eventId,requestId:ticket.session.requestId});
              }else ticket.session.early.retire();return;}
            if(!valid)ticket.session.early.fail(null,'ACTUAL_JO_DID_NOT_START_MVU');ticket.jobs.forEach(j=>j.resolve({ok:valid}));}).catch(error=>{
            ticket.session.early.fail(null,error);ticket.jobs.forEach(j=>j.resolve({ok:false}));});},
        begin(index,key,actualRuntimeCapability){const session=active;
        const ctx=getContext();
        if(index===ctx.chat.length-1&&ctx.chat[index]?.is_user===true){
          requireRuntime();const actual=runtimeRegistration.operations.readOperation(actualRuntimeCapability);
          if(actual?.stage!=='parsing'||actual.index!==index||actual.clone!==key||actual.message!==ctx.chat[index]||userOperations.has(actualRuntimeCapability))throw Error('ACTUAL_PASSIVE_USER_OPERATION_REQUIRED');
          const requestId = timed.inspect()?.requestId ?? null;
          if(requestId !== null && (!timed.current() || timed.isNativeUserSourceWindow?.(requestId,index) !== true))throw Error('ACTUAL_NATIVE_USER_REQUEST_REQUIRED');
          if(requestId !== null){const birth=owner.birth(index);if(birth.type!=='message_sent'||birth.index!==index||birth.chat!==ctx.chat||birth.chatId!==ctx.getCurrentChatId())throw Error('ACTUAL_NATIVE_USER_BIRTH_REQUIRED');}
          userOperations.add(actualRuntimeCapability);
          const chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId();
          passiveUserClones.set(key,{index,message:ctx.chat[index],requestId,current:()=>{
            requireRuntime();const op=runtimeRegistration.operations.readOperation(actualRuntimeCapability);
            return op?.stage==='parsing'&&op.index===index&&op.clone===key&&op.message===chat[index]
              &&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId;
          }});
          // A confirmed old terminal owns no new user operation. Retire it only
          // after the new native Yt capability proves this passive user source.
          if(session?.terminalSettled===true&&active===session){session.adapter?.retire();session.early?.retire();active=null;}
          const token=Object.freeze({kind:'private-real-user-Yt'});passiveTokens.add(token);return token;
        }
        if(!session?.early||index!==getContext().chat.length-1||index!==owner.acquireSourceLease(index).index||canonical(session.options.binding.source)!==canonical((()=>{const l=owner.acquireSourceLease(index);return {uid:l.uid,revision:l.revision,swipeId:l.swipeId};})()))throw Error('ACTUAL_MVU_INVOCATION_SOURCE_MISMATCH');
        if(session.manualPending){
          requireRuntime();const pending=session.manualPending,actual=runtimeRegistration.operations.readOperation(actualRuntimeCapability),lease=owner.acquireSourceLease(index),birth=owner.birth(index),manual=manualOperations.get(actualRuntimeCapability);
          if(!actual||actual.stage!=='parsing'||actual.scheduled!==null||actual.index!==index||actual.clone!==key||actual.message!==ctx.chat[index]
            ||!manual||manual.session!==session||manual.pending!==pending||manual.page!==ctx.chat[index].variables?.[lease.swipeId??0]
            ||canonical(manual.page??{})!==manual.expected
            ||!session.early.current()||!timed.current()||timed.inspect()?.requestId!==pending.requestId||lease.committed!==false
            ||pending.index!==index||pending.message!==ctx.chat[index]||pending.chat!==ctx.chat||pending.metadata!==ctx.chatMetadata||pending.chatId!==ctx.getCurrentChatId()
            ||birth.eventId!==pending.eventId||canonical(pending.source)!==canonical({uid:lease.uid,revision:lease.revision,swipeId:lease.swipeId}))
            throw Error('MANUAL_UNPARSED_SOURCE_UNPROVEN');
          session.completion=new Promise(resolve=>{session.resolve=resolve;});session.terminalCompletion=new Promise(resolve=>{session.resolveTerminal=resolve;});
          session.manualPending=null;
        }
        session.early.mapClone(key);const token=Object.freeze({kind:'private-real-Yt'});tokens.set(token,session);
        if(runtimeRegistration){requireRuntime();const actual=runtimeRegistration.operations?.readOperation(actualRuntimeCapability);
          if(!actual||actual.stage!=='parsing'||actual.index!==index||actual.clone!==key||actual.message!==getContext().chat[index])throw Error('ACTUAL_LOADER_YT_OPERATION_REQUIRED');
           moduleScopes?.bindParse({index,requestId:session.requestId});
          const op={registration:runtimeRegistration,document:runtimeDocument,actualRuntimeCapability,owner,getContext,requestId:session.requestId,index,message:getContext().chat[index],clone:key,
          session,failed:false,ytSettled:false,messageWrite:null,variableWrite:null,publicationCapability:Object.freeze({kind:'real-Yt-publication'})};
          mvuOperations.set(token,op);partialOperations.set(actualRuntimeCapability,op);session.recoverPartial=actual.scheduled===null?null:()=>{
            const capability=runtimeRegistration.operations.partialFailure(actualRuntimeCapability);
            return capability===null?false:recoverPartialFailure(capability);
          };op.handle=owner.openSourceRevisionHandoff({requestId:session.requestId,sourceLease:owner.acquireSourceLease(index),operationCapability:token});
          if(manualOperations.get(actualRuntimeCapability)?.stage&&!manualOperations.get(actualRuntimeCapability).stage.firstRecovery)manualCloneOperations.set(key,token);}
        return token;},
        beforeMessageWrite(token,rows,options){if(passiveTokens.has(token))return;const op=needOperation(token);if(op.messageWrite)throw Error('ACTUAL_MVU_MESSAGE_WRITE_REENTERED');
          owner.observeSourceRevisionMetadata(op.handle);
          op.messageWrite={capability:Object.freeze({kind:'actual-setChatMessages'}),rows:clone(rows),options:clone(options),promise:null,settled:false};
          owner.observeSourceRevisionWrite(op.handle,{actualWriteOperation:op.messageWrite.capability});},
        trackMessageWrite(token,promise){if(passiveTokens.has(token))return;const op=needOperation(token);if(!op.messageWrite||op.messageWrite.promise)throw Error('ACTUAL_MVU_MESSAGE_WRITE_NOT_OPEN');settled(op,op.messageWrite,promise);},
        observeVariableResult(token,result){if(passiveTokens.has(token))return;const op=needOperation(token);if(op.variableWrite)throw Error('ACTUAL_MVU_VARIABLE_RESULT_REENTERED');
          op.variableWrite={result:clone(result),promise:null,settled:false};},
        trackVariableWrite(token,promise){if(passiveTokens.has(token))return;const op=needOperation(token);if(!op.variableWrite||op.variableWrite.promise)throw Error('ACTUAL_MVU_VARIABLE_RESULT_MISSING');settled(op,op.variableWrite,promise);},
        track(token,promise){if(passiveTokens.has(token)){if(!promise||typeof promise.then!=='function')throw Error('REAL_USER_YT_PROMISE_REQUIRED');return;}const session=tokens.get(token);if(!session||!promise||typeof promise.then!=='function')throw Error('REAL_YT_PROMISE_REQUIRED');
          const op=mvuOperations.get(token);if(!op){session.early.addDispatch(promise);return;}
          if(op.actualYtPromise)throw Error('ACTUAL_YT_TRACK_REENTERED');op.actualYtPromise=promise;
          const published=promise.then(async()=>{op.ytSettled=true;if(op.failed)throw Error('ACTUAL_MVU_WRITE_FAILED');
            if(!op.messageWrite)return;
            await Promise.all(session.early.records.filter(x=>x.provider==='phone'&&(x.record.kind==='metadata-save'||x.record.kind==='mvu'&&x.record.key===op.clone)).map(x=>x.record.promise));
            const receipt=owner.finishSourceRevisionHandoff(op.handle,{actualYtPublication:op.publicationCapability});
            const next=timed.acceptSourceRevisionHandoff(receipt),binding=session.early.adoptRevision(receipt,next);session.options={...session.options,binding};session.revisionReceipt=receipt;
          },error=>{op.failed=true;throw error;});
          (session.ytPublications??=[]).push(published);published.catch(error=>{if(session.prewriteInputFailure!==error)session.early.fail(null,error);});session.early.addDispatch(published);},
      });
    },
    async bindEndpoint(requestId,terminal){
      const session=sessions.get(requestId);if(!session?.early||session.adapter||session.bindingEndpoint)throw Error('EARLY_ENDPOINT_SESSION_REQUIRED');
      session.bindingEndpoint=true;
      try{
        if(!session.early.current()||![...session.required].every(k=>session.tailed.has(k)))throw Error('REAL_EVENT_TASK_TAIL_REQUIRED');
        await session.early.drain();if(!session.early.current())throw Error('STALE_REQUEST');
        const resolved=await resolveEndpoint({requestId,terminal,sourceLease:owner.acquireSourceLease(getContext().chat.length-1)});
        const {timed,schema,cold,endpoint,validation}=resolved??{};
        const inspected=timed?.inspect(),binding=terminal?.bindSource(inspected?.input?.轮末时间);
        const actual=terminal?.validate({...binding,targets:[]});
        const state=endpoint?.preparedState??endpoint?.state,shadow=schema?.readShadow();
        const dead=endpoint?.kind==='death-truncation';
        const deathGate=dead?cold?.verifyDeathTruncation(endpoint):null;
        const endpointTime=endpoint?.time;
        const endpointWithinPlan=endpointTime===actual?.plan.endTime||(
          endpoint?.jumpConsumption?.kind==='jump-consumed-intent-target'&&endpoint.jumpConsumption.targetTime===endpointTime
          &&endpointTime>=actual?.plan.baseTime&&endpointTime<actual?.plan.endTime);
        const endpointCertified=dead?endpoint.endpointProduced===false&&deathGate?.confirmed===true&&deathGate.alive===false&&deathGate.time===endpointTime
          :endpointWithinPlan&&endpoint?.endpointProduced===true&&cold?.verifyProducerProof(endpoint.producerProof,actual?.plan,state,endpoint.protocolReceipt)?.ok===true;
        if(!inspected?.mvuDone||inspected.requestId!==requestId||terminal.requestId!==requestId||!terminal.isCurrent()||!timed.verifyCaptureProof(timed.readCaptureProof(requestId))||
          !actual?.ok||canonical(actual.plan)!==canonical(validation?.plan)||!owner.verifyInputBaselineReceipt(actual.inputBaselineReceipt,actual.plan)||
          !shadow?.stat_data||!endpointCertified||!state||state.顶层?.时间!==endpointTime)throw Error('REAL_TIMED_ENDPOINT_PROOF_REQUIRED');
        if(canonical(binding.source)!==canonical(session.options.binding.source)||actual.plan.baseTime!==session.options.binding.baseTime||session.options.digestState(actual.plan.base)!==session.options.binding.baseDigest)throw Error('ENDPOINT_REQUEST_SOURCE_MISMATCH');
        session.early.endpoint={state:clone(state),time:endpointTime};
        session.endpointEvidence={plan:actual.plan,endpoint,cold,validation:actual};
        const options={...session.options,inputBaselinePlan:actual.plan,earlyObservation:session.earlyHandle,request:{...session.options.request,providers:{...session.options.request.providers,gameTime:endpointTime}}};
        session.adapter=createRegisteredProviderAdapter({...options,owner,getContext,registration:session.registration});
        session.scheduled=true;queueMicrotask(()=>session.adapter.runAll().then(session.resolve,error=>session.resolve({ok:false,code:String(error.message)})));
        return {ok:true,scope:'actual-timed-endpoint-bound',observedTaskTimes:session.early.records.map(x=>({provider:x.provider,kind:x.record.kind,time:x.record.time??null})),endpointTime,endpointKind:endpoint.kind,deathGate};
      }catch(error){session.early.retire();failSession(session,{ok:false,code:String(error.message)});return {ok:false,code:String(error.message)};}
    },
    waitFor(requestId){const session=sessions.get(requestId);if(!session)throw Error('ST_DISPATCH_REQUEST_NOT_STARTED');return session.completion;},
    waitForTerminal(requestId){const session=sessions.get(requestId);if(!session)throw Error('ST_DISPATCH_REQUEST_NOT_STARTED');return session.terminalCompletion;},
    dispose(){failedNativeSession=null;for(const stop of stops)stop?.stop?.();active?.adapter?.retire();active?.early?.retire();failSession(active,{ok:false,code:'ST_DISPATCH_RETIRED'});releaseDispatchSessions();active=null;}
  });return publicWiring;
}
