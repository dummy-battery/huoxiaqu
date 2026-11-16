import {replayVersionsCompatible} from './replay-compatibility.mjs';
import {canonicalHostSnapshot,encodeNativeRecords} from '../sol-save/cold-candidate/native-chat-codec.mjs';
import {clone,canonical,digest,ID_KEY,LEDGER_KEY,completeAliveState} from './ledger.mjs';
import {createColdMechanicalKernel,COLD_RECORD_PROTOCOL} from '../sol-save/cold-candidate/browser-kernel.mjs';
import {SOURCE_VERSIONS} from './source-versions.mjs';
const contextHash=context=>{const {chat,chatMetadata,...rest}=context;return 'sha256:'+digest(canonical({context:rest,nativeHost:canonicalHostSnapshot(chatMetadata,chat)}));};
const hash=v=>'sha256:'+digest(canonical(v));
const insist=(v,e)=>{if(!v)throw Error(e);};
const same=(a,b)=>canonical(a)===canonical(b);
function compactOnly(value){
 if(!value||typeof value!=='object')return;
 insist(!(Object.hasOwn(value,'顶层')&&Object.hasOwn(value,'主角'))&&!Object.hasOwn(value,'stat_data'),'replay-full-state-payload-forbidden');
 for(const child of Object.values(value))compactOnly(child);
}
function recipeShape(recipe){
 insist(recipe?.version===3,'replay-version-unsupported-new-chat-required');
 insist(same(Object.keys(recipe).sort(),['version','kind','sourceVersions','mode','base','input','context','originalContextDigest','achievementView','clockMs','randomTape','provider','targetTime','producerStateRevision','recordDigest','executionLogDigest','eventCursor','providerCursor',...(recipe.version===3?['identityEntropy','notificationSource']:[])].sort())&&['ordinary','jump'].includes(recipe.mode),'replay-payload-shape-unproven');compactOnly(recipe);
}
function pageEntries(value){if(value==null)return [];const proto=Object.getPrototypeOf(value);insist(Array.isArray(value)||Object.prototype.toString.call(value)==='[object Object]'&&(proto===null||Object.getPrototypeOf(proto)===null&&Object.hasOwn(proto,'constructor')&&typeof proto.constructor==='function'&&Function.prototype.toString.call(proto.constructor)===Function.prototype.toString.call(Object)),'replay-variable-container-unproven');const entries=Object.entries(value);insist(entries.every(([key])=>/^(0|[1-9]\d*)$/.test(key)&&Number.isSafeInteger(Number(key))),'replay-variable-page-key-unproven');return entries;}
function stateRef(ctx,state,readVersionState){
 const found=ctx.chat.flatMap(m=>pageEntries(m.variables).flatMap(([page,p])=>p?.stat_data&&hash(p.stat_data)===hash(state)?[{uid:m.extra?.[ID_KEY]?.uid,page:Number(page),digest:hash(state)}]:[])).filter(x=>x.uid);
 if(!found.length&&readVersionState){const prior=readVersionState({digest:hash(state)});insist(hash(prior.state)===hash(state),'replay-native-base-changed');return clone(prior.ref);}
 insist(found.length>0,'replay-base-page-unavailable');return found[0];
}
function resolve(ctx,ref,readVersionState){
 const matches=ctx.chat.filter(m=>m.extra?.[ID_KEY]?.uid===ref?.uid);let state=matches[0]?.variables?.[ref?.page]?.stat_data;
 if(!state||hash(state)!==ref.digest){const versions=Object.values(ctx.chatMetadata?.[LEDGER_KEY]?.nativeVersions??{}).filter(v=>v.record.uid===ref.uid&&hash(v.message.variables?.[ref.page]?.stat_data)===ref.digest);if(versions.length)state=versions[0].message.variables[ref.page].stat_data;}
 if((!state||hash(state)!==ref.digest)&&readVersionState){const prior=readVersionState(ref);insist(canonical(prior.ref)===canonical(ref)&&hash(prior.state)===ref.digest,'replay-native-reference-changed');state=prior.state;}
 insist(matches.length===1&&state&&hash(state)===ref.digest,'replay-mvu-page-changed');return clone(state);
}
function contextEvidence(raw,ctx,readVersionState){
 const metadata=Object.fromEntries(Object.entries(raw.chatMetadata).filter(([k])=>['现场块状态','成就状态'].includes(k)));
 const chat=raw.chat.map((m,index)=>{
  const {variables,...header}=m;
  const dates=[];for(const key of ['gen_started','gen_finished'])if(Object.prototype.toString.call(header[key])==='[object Date]')dates.push([key]);
  for(const [page,info] of (header.swipe_info??[]).entries())for(const key of ['gen_started','gen_finished'])if(Object.prototype.toString.call(info?.[key])==='[object Date]')dates.push(['swipe_info',page,key]);
  const encoded=encodeNativeRecords([{chat_metadata:null},header])[1];
  return {header:encoded,dates,pagesKind:Array.isArray(variables)?'array':'object',...(Array.isArray(variables)?{pagesLength:variables.length}:{}),pages:pageEntries(variables).map(([key,p])=>{const page=Number(key);
   const {stat_data,...rest}=p??{};
   // registeredPipeline replaces both selected pages before any handler runs.
   const replaced=(index===raw.previousMessageIndex||index===raw.currentMessageIndex)&&page===(m.swipe_id??0);
   return {page,rest:clone(rest),state:!replaced&&stat_data?stateRef(ctx,stat_data,readVersionState):null};
  })};
 });
 return {chatId:raw.chatId,chatMetadata:clone(metadata),chat,previousMessageIndex:raw.previousMessageIndex,currentMessageIndex:raw.currentMessageIndex};
}
function materializeContext(e,ctx,readVersionState){return {...clone(e),chat:e.chat.map(m=>{const header=clone(m.header);for(const p of m.dates??[]){
    insist(p.length===1&&['gen_started','gen_finished'].includes(p[0])||p.length===3&&p[0]==='swipe_info'&&Number.isSafeInteger(p[1])&&['gen_started','gen_finished'].includes(p[2]),'replay-native-date-path-invalid');
    let cursor=header;for(const key of p.slice(0,-1))cursor=cursor[key];const key=p.at(-1),date=new Date(cursor[key]);insist(Number.isFinite(date.getTime())&&date.toISOString()===cursor[key],'replay-native-date-value-invalid');cursor[key]=date;
  }return {...header,variables:m.pagesKind==='object'?Object.fromEntries(m.pages.map((p,i)=>[p.page??i,{...clone(p.rest),...(p.state?{stat_data:resolve(ctx,p.state,readVersionState)}:{})}])):Object.assign(Array(m.pagesLength??m.pages.length),Object.fromEntries(m.pages.map((p,i)=>[p.page??i,{...clone(p.rest),...(p.state?{stat_data:resolve(ctx,p.state,readVersionState)}:{})}])))};})};}
export async function createReplayEvidence({basis,sample,plan,ctx,lodash,validateState,readVersionState}){
 const {base,...input}=plan;
 insist(basis.record.version===COLD_RECORD_PROTOCOL&&basis.record.identityEntropy?.version===1&&basis.record.notificationSource?.version===1,'replay-v3-record-required');
 const recipe={version:3,identityEntropy:clone(sample.record.identityEntropy),notificationSource:clone(sample.record.notificationSource),kind:'exact-cold-archive-replay',sourceVersions:clone(SOURCE_VERSIONS),mode:basis.mode,
  base:stateRef(ctx,base,readVersionState),input:clone(input),context:contextEvidence(basis.context,ctx,readVersionState),originalContextDigest:contextHash(basis.context),
  achievementView:clone(basis.achievementView),clockMs:basis.record.clockMs,randomTape:clone(basis.record.random),provider:clone(basis.provider),
  targetTime:sample.time,producerStateRevision:hash(sample.state),recordDigest:hash(sample.record),executionLogDigest:hash(sample.executionLog),
  eventCursor:clone(sample.eventCursor),providerCursor:clone(sample.providerCursor)};
 recipeShape(recipe);
 const state=await replayProducer({recipe,ctx,lodash,validateState,readVersionState});
 insist(same(state,sample.state),'replay-issuance-byte-mismatch');return recipe;
}
export async function replayProducer({recipe,ctx,lodash,validateState,returnSample=false,readVersionState}){
 recipeShape(recipe);
 insist(recipe?.version===3&&recipe.kind==='exact-cold-archive-replay'&&replayVersionsCompatible(recipe.sourceVersions),'replay-source-version-changed');
 insist(typeof validateState==='function'&&typeof lodash?.cloneDeep==='function','replay-runtime-dependencies-unavailable');
 const base=resolve(ctx,recipe.base,readVersionState),plan={...clone(recipe.input),base};
 insist(hash(base)===recipe.base.digest&&recipe.input.baseTime===base.顶层.时间&&recipe.targetTime>=plan.baseTime&&recipe.targetTime<=plan.endTime,'replay-input-base-unproven');
 const provider=clone(recipe.provider);
 insist(provider?.ok&&provider.complete&&provider.binding.requestId===plan.requestId&&same(provider.binding.source,plan.source)&&provider.binding.baseDigest===hash(base),'replay-provider-binding-unproven');
 const context=materializeContext(recipe.context,ctx,readVersionState),kernel=createColdMechanicalKernel({lodash,context,achievementView:clone(recipe.achievementView),clockMs:recipe.clockMs,randomTape:clone(recipe.randomTape),identityReplay:clone(recipe.identityEntropy),notificationReplay:clone(recipe.notificationSource),digestState:hash});
 try{
  const result=await kernel[recipe.mode==='jump'?'sampleRegisteredJump':'sampleRegisteredPrefix']({ok:true,plan},recipe.targetTime,{isCurrent:()=>true,validateState,providerJournal:{forPlan:p=>same(p,plan)?clone(provider):{ok:false}}});
  insist(result.ok&&result.kind!=='death-truncation'&&result.mechanicalComplete,'replay-mechanical-or-death-rejected:'+result.code);
  insist(hash(result.preparedState)===recipe.producerStateRevision&&hash(result.record)===recipe.recordDigest&&hash(result.executionLog)===recipe.executionLogDigest&&same(result.eventCursor,recipe.eventCursor)&&same(result.providerCursor,recipe.providerCursor),'replay-execution-digest-mismatch');
  return returnSample?{plan:clone(plan),result:clone(result)}:clone(result.preparedState);
 }finally{kernel.retire();}
}
export function verifyReplayStore(metadata,ledger,ctx){
 const store=metadata.deathReturnArchiveReplay;
 if(!store){insist(!ledger.archiveReplayDigest,'replay-store-missing');return;}
 insist(store.version===2&&ledger.archiveReplayDigest===hash(store),'replay-store-commit-changed');
 for(const [id,recipe] of Object.entries(store.entries)){
  recipeShape(recipe);
  const a=ledger.archives.find(a=>a.archiveId===id);
  const bindings={archive:!!a&&!a.retirement,revision:a?.replayRevision===hash(recipe),versions:replayVersionsCompatible(recipe.sourceVersions),producer:a?.completeCertificate?.producerStateRevision===recipe.producerStateRevision,record:a?.completeCertificate?.recordDigest===recipe.recordDigest,input:a?.completeCertificate?.inputDigest===hash({...(({boundaries,locationProofs,...input})=>input)(recipe.input),base:resolve(ctx,recipe.base)}),random:a?.completeCertificate?.randomDigest===hash(recipe.randomTape),clock:a?.completeCertificate?.clockMs===recipe.clockMs,context:a?.completeCertificate?.contextDigest===recipe.originalContextDigest};
  for(const [key,valid] of Object.entries(bindings))insist(valid,'replay-archive-certificate-changed:'+key);

 }
 insist(Object.keys(store.entries).length<=6,'replay-store-capacity-exceeded');
}
export function pruneReplay(metadata,ledger,keepIds=[]){
 const store=metadata.deathReturnArchiveReplay;if(!store)return;
 const keys=new Set(Object.keys(metadata.死亡回归存档?.快照??{}));
 for(const id of Object.keys(store.entries)){
  const a=ledger.archives.find(a=>a.archiveId===id);
  if(!a||a.retirement||!keepIds.includes(id)&&(!keys.has(a.stateRef.key)||a.scheduleRetention&&!a.scheduleRestore))delete store.entries[id];
 }
 ledger.archiveReplayDigest=hash(store);
}
export async function restoreReplayArchive({ctx,ledger,archive,lodash,validateState}){
 verifyReplayStore(ctx.chatMetadata,ledger,ctx);
 const recipe=ctx.chatMetadata.deathReturnArchiveReplay?.entries[archive.archiveId];
 insist(recipe,'regenerate-exact-replay-missing');
 const state=await replayProducer({recipe,ctx,lodash,validateState});
 if(archive.scheduleTransition){const next=archive.completeCertificate?.scheduleBinding?.ticket?.nextPlan;
  insist(next&&hash(next)===archive.scheduleTransition.planRevision,'replay-schedule-plan-unproven');state.顶层.死亡回归系统.随机排期=clone(next);}
 completeAliveState(state,archive.timelineId);
 insist(hash(state)===archive.stateRef.digest&&state.顶层.时间===archive.gameTime,'replay-final-archive-digest-mismatch');return state;
}

export function assertCompactReplayEvidence(value){compactOnly(value);return true;}
