import {CHECKPOINT_CAPACITY} from './checkpoint-queue.mjs';
import {replayRelease,replayVersionsCompatible} from './replay-compatibility.mjs';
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
 const release=replayRelease(recipe.sourceVersions);
 insist(recipe.kind==='exact-cold-archive-replay'&&release,'replay-source-version-changed');
 let createKernel=createColdMechanicalKernel;
 const loadHistorical={
  'cfc52c90':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.cfc52c90.mjs'),import('../../replay-schema.cfc52c90.mjs')]),
  '6d08fc7d':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.6d08fc7d.mjs'),import('../../replay-schema.6d08fc7d.mjs')]),
  '3bd4dd12':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.3bd4dd12.mjs'),import('../../replay-schema.3bd4dd12.mjs')]),
  'b49f042d':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.b49f042d.mjs'),import('../../replay-schema.b49f042d.mjs')]),
  '65f2554d':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.65f2554d.mjs'),import('../../replay-schema.65f2554d.mjs')]),
  '2972ed6a':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.2972ed6a.mjs'),import('../../replay-schema.2972ed6a.mjs')]),
  'e1cd7c23':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.e1cd7c23.mjs'),import('../../replay-schema.e1cd7c23.mjs')]),
  '7794edb7':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.7794edb7.mjs'),import('../../replay-schema.7794edb7.mjs')]),
  '1affe957':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.1affe957.mjs'),import('../../replay-schema.1affe957.mjs')]),
  '2a8b65f6':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.2a8b65f6.mjs'),import('../../replay-schema.2a8b65f6.mjs')]),
  '7c20d2c5':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.7c20d2c5.mjs'),import('../../replay-schema.7c20d2c5.mjs')]),
  '10f57a24':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.10f57a24.mjs'),import('../../replay-schema.10f57a24.mjs')]),
  'b6104fd4':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.b6104fd4.mjs'),import('../../replay-schema.b6104fd4.mjs')]),
  '9402f5de':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.9402f5de.mjs'),import('../../replay-schema.9402f5de.mjs')]),
  'f5e8a4d8':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.f5e8a4d8.mjs'),import('../../replay-schema.f5e8a4d8.mjs')]),
  'c0e80a77':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.c0e80a77.mjs'),import('../../replay-schema.c0e80a77.mjs')]),
  'd2e3b4b2':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.d2e3b4b2.mjs'),import('../../replay-schema.d2e3b4b2.mjs')]),
  '0347e155':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.0347e155.mjs'),import('../../replay-schema.0347e155.mjs')]),
  'c959759f':()=>Promise.all([import('../sol-save/cold-candidate/browser-kernel.c959759f.mjs'),import('../../replay-schema.c959759f.mjs')]),
  '260c25c0':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.260c25c0.mjs'),
   import('../../replay-schema.260c25c0.mjs'),
  ]),
  'c0c5f06f':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.c0c5f06f.mjs'),
   import('../../replay-schema.c0c5f06f.mjs'),
  ]),
  '99fef4ba':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.99fef4ba.mjs'),
   import('../../replay-schema.99fef4ba.mjs'),
  ]),
  'ca3b1768':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.ca3b1768.mjs'),
   import('../../replay-schema.ca3b1768.mjs'),
  ]),
  '16bd9347':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.16bd9347.mjs'),
   import('../../replay-schema.16bd9347.mjs'),
  ]),
  '550131c5':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.550131c5.mjs'),
   import('../../replay-schema.550131c5.mjs'),
  ]),
  'fc96beef':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.fc96beef.mjs'),
   import('../../replay-schema.fc96beef.mjs'),
  ]),
  'e72adf35':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.e72adf35.mjs'),
   import('../../replay-schema.e72adf35.mjs'),
  ]),
  '4f5ccc58':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.4f5ccc58.mjs'),
   import('../../replay-schema.4f5ccc58.mjs'),
  ]),
  'fa9856b2':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.fa9856b2.mjs'),
   import('../../replay-schema.fa9856b2.mjs'),
  ]),
  'c84fa2ed':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.c84fa2ed.mjs'),
   import('../../replay-schema.c84fa2ed.mjs'),
  ]),
  'ea6669b3':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.ea6669b3.mjs'),
   import('../../replay-schema.ea6669b3.mjs'),
  ]),
  '389d3e8b':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.389d3e8b.mjs'),
   import('../../replay-schema.389d3e8b.mjs'),
  ]),
  '983a7b41':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.983a7b41.mjs'),
   import('../../replay-schema.983a7b41.mjs'),
  ]),
  'b32866e4':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.b32866e4.mjs'),
   import('../../replay-schema.b32866e4.mjs'),
  ]),
  '8161ab11':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.8161ab11.mjs'),
   import('../../replay-schema.8161ab11.mjs'),
  ]),
  'fad69d66':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.fad69d66.mjs'),
   import('../../replay-schema.fad69d66.mjs'),
  ]),
  '34675779':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.34675779.mjs'),
   import('../../replay-schema.34675779.mjs'),
  ]),
  '93dad03b':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.93dad03b.mjs'),
   import('../../replay-schema.93dad03b.mjs'),
  ]),
  'a64215a4':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.a64215a4.mjs'),
   import('../../replay-schema.a64215a4.mjs'),
  ]),
  '9c05215a':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.9c05215a.mjs'),
   import('../../replay-schema.9c05215a.mjs'),
  ]),
  '5f22a4de':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.5f22a4de.mjs'),
   import('../../replay-schema.5f22a4de.mjs'),
  ]),
  '6146eee0':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.6146eee0.mjs'),
   import('../../replay-schema.6146eee0.mjs'),
  ]),
  'f6558b74':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.f6558b74.mjs'),
   import('../../replay-schema.f6558b74.mjs'),
  ]),
  '6276fe9f':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.6276fe9f.mjs'),
   import('../../replay-schema.6276fe9f.mjs'),
  ]),
  '0b884a00':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.0b884a00.mjs'),
   import('../../replay-schema.0b884a00.mjs'),
  ]),
  '24504df1':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.24504df1.mjs'),
   import('../../replay-schema.24504df1.mjs'),
  ]),
  '38377172':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.38377172.mjs'),
   import('../../replay-schema.38377172.mjs'),
  ]),
  'f132af6f':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.f132af6f.mjs'),
   import('../../replay-schema.f132af6f.mjs'),
  ]),
  '13aea772':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.13aea772.mjs'),
   import('../../replay-schema.13aea772.mjs'),
  ]),
  '6c30bdd5':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.6c30bdd5.mjs'),
   import('../../replay-schema.6c30bdd5.mjs'),
  ]),
  'd734c68c':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.d734c68c.mjs'),
   import('../../replay-schema.d734c68c.mjs'),
  ]),
  'd0fe3048':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.d0fe3048.mjs'),
   import('../../replay-schema.d0fe3048.mjs'),
  ]),
  '2e41c454':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.2e41c454.mjs'),
   import('../../replay-schema.2e41c454.mjs'),
  ]),
  '9b1bd427':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.9b1bd427.mjs'),
   import('../../replay-schema.9b1bd427.mjs'),
  ]),
  '18654009':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.18654009.mjs'),
   import('../../replay-schema.18654009.mjs'),
  ]),
  '240eda9d':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.240eda9d.mjs'),
   import('../../replay-schema.240eda9d.mjs'),
  ]),
  '7f04841a':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.7f04841a.mjs'),
   import('../../replay-schema.7f04841a.mjs'),
  ]),
  '452ce13d':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.452ce13d.mjs'),
   import('../../replay-schema.452ce13d.mjs'),
  ]),
  'b61db4b1':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.b61db4b1.mjs'),
   import('../../replay-schema.b61db4b1.mjs'),
  ]),
  'a26ddde5':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.a26ddde5.mjs'),
   import('../../replay-schema.a26ddde5.mjs'),
  ]),
  '4283cfd4':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.4283cfd4.mjs'),
   import('../../replay-schema.4283cfd4.mjs'),
  ]),
  '299ae5b2':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.299ae5b2.mjs'),
   import('../../replay-schema.299ae5b2.mjs'),
  ]),
  '92e81ca5':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.92e81ca5.mjs'),
   import('../../replay-schema.92e81ca5.mjs'),
  ]),
  'd78459e9':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.d78459e9.mjs'),
   import('../../replay-schema.d78459e9.mjs'),
  ]),
  '101bc1b6':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.101bc1b6.mjs'),
   import('../../replay-schema.101bc1b6.mjs'),
  ]),
  'fc3911cc':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.fc3911cc.mjs'),
   import('../../replay-schema.fc3911cc.mjs'),
  ]),
  '3c971036':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.3c971036.mjs'),
   import('../../replay-schema.3c971036.mjs'),
  ]),
  '1fb185be':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.1fb185be.mjs'),
   import('../../replay-schema.1fb185be.mjs'),
  ]),
  '0556c489':()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.0556c489.mjs'),
   import('../../replay-schema.0556c489.mjs'),
  ]),
  d981a9be:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.d981a9be.mjs'),
   import('../../replay-schema.d981a9be.mjs'),
  ]),
  ab7c239e:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.ab7c239e.mjs'),
   import('../../replay-schema.ab7c239e.mjs'),
  ]),
  ef695935:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.ef695935.mjs'),
   import('../../replay-schema.ef695935.mjs'),
  ]),
  ebc72e1d:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.ebc72e1d.mjs'),
   import('../../replay-schema.ebc72e1d.mjs'),
  ]),
  d58af903:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.d58af903.mjs'),
   import('../../replay-schema.d58af903.mjs'),
  ]),
  e81adab8:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.e81adab8.mjs'),
   import('../../replay-schema.e81adab8.mjs'),
  ]),
  d7654aa1:()=>Promise.all([
   import('../sol-save/cold-candidate/browser-kernel.d7654aa1.mjs'),
   import('../../replay-schema.d7654aa1.mjs'),
  ]),
 }[release];
 if(loadHistorical){
  const [{createColdMechanicalKernel:historicalKernel},{Schema}]=await loadHistorical();
  createKernel=historicalKernel;
  validateState=state=>{
   const parsed=Schema.safeParse(state);
   return parsed.success?{ok:true,state:parsed.data,normalized:!same(parsed.data,state)}:{ok:false};
  };
 }
 insist(typeof validateState==='function'&&typeof lodash?.cloneDeep==='function','replay-runtime-dependencies-unavailable');
 const base=resolve(ctx,recipe.base,readVersionState),plan={...clone(recipe.input),base};
 insist(hash(base)===recipe.base.digest&&recipe.input.baseTime===base.顶层.时间&&recipe.targetTime>=plan.baseTime&&recipe.targetTime<=plan.endTime,'replay-input-base-unproven');
 const provider=clone(recipe.provider);
 insist(provider?.ok&&provider.complete&&provider.binding.requestId===plan.requestId&&same(provider.binding.source,plan.source)&&provider.binding.baseDigest===hash(base),'replay-provider-binding-unproven');
 const context=materializeContext(recipe.context,ctx,readVersionState),kernel=createKernel({lodash,context,achievementView:clone(recipe.achievementView),clockMs:recipe.clockMs,randomTape:clone(recipe.randomTape),identityReplay:clone(recipe.identityEntropy),notificationReplay:clone(recipe.notificationSource),digestState:hash});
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
  const bindings={archive:!!a&&!a.retirement,revision:a?.replayRevision===hash(recipe),versions:replayVersionsCompatible(recipe.sourceVersions)&&same(a?.completeCertificate?.sourceVersions,recipe.sourceVersions),producer:a?.completeCertificate?.producerStateRevision===recipe.producerStateRevision,record:a?.completeCertificate?.recordDigest===recipe.recordDigest,input:a?.completeCertificate?.inputDigest===hash({...(({boundaries,locationProofs,...input})=>input)(recipe.input),base:resolve(ctx,recipe.base)}),random:a?.completeCertificate?.randomDigest===hash(recipe.randomTape),clock:a?.completeCertificate?.clockMs===recipe.clockMs,context:a?.completeCertificate?.contextDigest===recipe.originalContextDigest};
  for(const [key,valid] of Object.entries(bindings))insist(valid,'replay-archive-certificate-changed:'+key);

 }
 insist(Object.keys(store.entries).length<=2*CHECKPOINT_CAPACITY,'replay-store-capacity-exceeded');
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
