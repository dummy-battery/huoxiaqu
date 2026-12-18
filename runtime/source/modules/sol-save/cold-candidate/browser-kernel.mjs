import { CHECKPOINT_CAPACITY } from '../../sol-ledger/checkpoint-queue.mjs';
import {messageProof as nativeMessageProof} from '../../sol-ledger/ledger.mjs';
import {isNotificationLedgerOwner} from '../../../../../joint/owner.mjs';
import {sourceExecutionStateRevision} from '../../sol-ledger/source-completion.mjs';
import {SOURCE_VERSIONS} from '../../sol-ledger/source-versions.mjs';
import {createJumpTargetBinding,verifyJumpTargetBinding} from '../../sol-ledger/jump-binding.mjs';
import {canonicalHostSnapshot} from './native-chat-codec.mjs';
const nativeContextStamp=(context,canonical)=>{
  const {chat,chatMetadata,...rest}=context;
  return canonical({context:rest,nativeHost:canonicalHostSnapshot(chatMetadata,chat)});
};
const BrowserMath = globalThis.Math, BrowserDate = globalThis.Date, BrowserCrypto=globalThis.crypto;
export const COLD_RECORD_PROTOCOL=3;
const coldSourceId="sha256:13cbb7d14356c240e2eae55825f052be5c4a53ad55bdaf9fdb05bb36de0134e9";
// Deterministic SHA-256; no host random, storage or async capability.
export function digestText(text) {
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bytes=new TextEncoder().encode(text),length=((bytes.length+9+63)>>6)<<6;
  const padded=new Uint8Array(length);padded.set(bytes);padded[bytes.length]=128;
  const data=new DataView(padded.buffer),bits=bytes.length*8;
  data.setUint32(length-8,BrowserMath.floor(bits/4294967296));data.setUint32(length-4,bits>>>0);
  const rotate=(x,n)=>(x>>>n)|(x<<(32-n)),W=new Uint32Array(64);
  for(let offset=0;offset<length;offset+=64){
    for(let i=0;i<16;i++)W[i]=data.getUint32(offset+i*4);
    for(let i=16;i<64;i++){const x=W[i-15],y=W[i-2];W[i]=(W[i-16]+(rotate(x,7)^rotate(x,18)^(x>>>3))+W[i-7]+(rotate(y,17)^rotate(y,19)^(y>>>10)))>>>0;}
    let [a,b,c,d,e,f,g,h]=H;
    for(let i=0;i<64;i++){const t1=(h+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+K[i]+W[i])>>>0;
      const t2=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
      h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
    [a,b,c,d,e,f,g,h].forEach((v,i)=>H[i]=(H[i]+v)>>>0);
  }
  return H.map(v=>v.toString(16).padStart(8,'0')).join('');
}

// Browser-only. Final bundler supplies the actual ledger/base module instances,
// installed timed controller and the live candidate record bridge. No caller
// supplied completeness booleans are accepted.
const coldEvidenceVerifiers=new WeakSet();
const coldEntropyProducers=new WeakSet();
const identityEntropyProducers=new WeakSet();
const coldExecutionPermits=new WeakSet();
const coldPreparedProducers=new WeakMap();
const isColdEvidenceVerifier=fn=>typeof fn==='function'&&coldEvidenceVerifiers.has(fn);
export function proveColdInheritedLocation(time,plan) {
  const top=plan?.base?.顶层,map=top?.地图系统;
  const paths=[['顶层','地点'],['顶层','地图系统'],['顶层','_派生','移动请求']];
  const overlaps=(a,b)=>a.slice(0,Math.min(a.length,b.length)).every((v,i)=>v===b[i]);
  if(!top?.地点||typeof time!=='string'||time<plan.baseTime||time>plan.endTime||map?.移动状态||map?.剩余规划||top?._派生?.移动请求||
    plan.events.some(e=>e.time<=time&&paths.some(p=>overlaps(e.entry.路径,p))))return {ok:false,time,detail:'MOVING_LOCATION_PRODUCER_REQUIRED'};
  return {ok:true,time,location:top.地点,source:'base',producer:'cold-inherited-location',sourceId:coldSourceId,baseTime:plan.baseTime};
}
export function pickColdEndpointMode(plan) {
  let status = plan.base?.顶层?.跳跃时间?.跳跃状态;
  for (const {time, entry} of plan.events) {
    if (time !== plan.baseTime || entry.路径[0] !== '顶层' || entry.路径[1] !== '跳跃时间') continue;
    if (entry.路径.length === 2) status = entry.值?.跳跃状态;
    if (entry.路径.length === 3 && entry.路径[2] === '跳跃状态') status = entry.值;
  }
  if (status === '请求中' && coldInheritedWalkingJump(plan.base) && !plan.events.some(e => coldJumpWrite(e.entry.路径))) return 'ordinary';
  return status === '请求中' ? 'jump' : 'ordinary';
}
export async function openColdRequestEvidence({owner,getContext,timed,ledger,readColdRecord,providerModule}={}) {
  if(typeof owner?.verifyLoaded!=='function'||typeof timed?.inspect!=='function'||typeof timed?.validate!=='function'||
    typeof getContext!=='function'||typeof timed?.bindSource!=='function'||typeof timed?.readCaptureProof!=='function'||typeof timed?.verifyCaptureProof!=='function'||typeof owner?.verifyInputBaselineReceipt!=='function'||
    typeof ledger?.canonical!=='function'||typeof ledger?.digest!=='function')throw Error('REAL_EVIDENCE_DEPENDENCIES_REQUIRED');
  // verifyLoaded invokes the existing production adapter's native server readback.
  // Open AFTER the actual native timed capture, before the unsigned assistant.
  // bindSource/validate retain that owner's capture and native deletion rebind.
  const active=timed.inspect();
  if(!active?.requestId||!active.base||!timed.current())return {ok:false,code:'ACTUAL_TIMED_CAPTURE_REQUIRED'};
  const openingProof=timed.readCaptureProof(active.requestId);
  if(!timed.verifyCaptureProof(openingProof))return {ok:false,code:'ACTUAL_TIMED_CAPTURE_PROOF_REQUIRED'};
  const verified=await owner.verifyLoaded();
  if(!verified?.ok||!owner.alive())return {ok:false,code:'BASE_NATIVE_READBACK_UNCONFIRMED'};
  const copy=structuredClone,canonical=ledger.canonical,digest=v=>'sha256:'+ledger.digest(canonical(v));
  const initialCapture=timed.readCaptureProof(active.requestId);
  if(!timed.verifyCaptureProof(initialCapture)||canonical(initialCapture.base)!==canonical(openingProof.base)||canonical(initialCapture.baseEvidence)!==canonical(openingProof.baseEvidence)||canonical(initialCapture.initialSourceContext)!==canonical(openingProof.initialSourceContext))return {ok:false,code:'ACTUAL_TIMED_CAPTURE_PROOF_REQUIRED'};
  let boundCaptureSource=null;
  const readCapture=()=>{
    const proof=timed.readCaptureProof(active.requestId);
    if(!timed.verifyCaptureProof(proof)||canonical(proof.base)!==canonical(initialCapture.base)||canonical(proof.baseEvidence)!==canonical(initialCapture.baseEvidence)||canonical(proof.initialSourceContext)!==canonical(initialCapture.initialSourceContext)||proof.generationType!==initialCapture.generationType||boundCaptureSource&&canonical({source:proof.source,frontierUid:proof.frontierUid,sourceIndex:proof.sourceIndex})!==canonical(boundCaptureSource))throw Error('TIMED_CAPTURE_REBIND_UNPROVEN');
    return proof;
  };
  const capture={base:copy(initialCapture.base),isCurrent:()=>{try{return timed.current()&&!!readCapture();}catch{return false;}}};
  const baselineMetadata=copy(getContext().chatMetadata),baselineProviderView=copy(baselineMetadata.成就状态??{});
  const same=(a,b)=>canonical(a)===canonical(b);
  let sealed=null,dead=false,providerJournal=null,produced=null,endpointStarted=false,deathKernel=null,producedContext=null,producedValidation=null,endpointResult=null,publicEndpoint=null,executionMode='ordinary',deathExecution=null;
  const prefixSeals=new Map();
  const jumpTargets=new Map();
  const rememberJump=result=>{if(result.jumpConsumption)jumpTargets.set(result.time,{binding:copy(result.jumpConsumption),effects:copy(result.effectAttempts.filter(e=>e.kind.startsWith('archive-')))});};
  const verifyJump=request=>{
    if(!request.jumpConsumption)return {ok:false,code:'ACTUAL_JUMP_CONSUMPTION_REQUIRED'};
    const expected=jumpTargets.get(request.state.顶层.时间);
    if(!expected||!same(expected.effects,request.effectIntents))return {ok:false,code:'SAME_SESSION_JUMP_TARGET_REQUIRED'};
    return verifyJumpTargetBinding({actual:request.jumpConsumption,expected:expected.binding,record:request.record,plan:request.plan,state:request.state,
      executionLog:request.executionLog,natural:request.natural,effectIntents:request.effectIntents,sourceId:coldSourceId});
  };
  const planInput=plan=>{const {boundaries,locationProofs,...input}=plan;return input;};
  const sameInput=(a,b)=>!!a&&!!b&&same(planInput(a),planInput(b));
  const producerProofs=new Map();
  const aliveGates=new Map();
  const rememberProducer=(result,plan)=>{
    const basis=prefixSeals.get(result.time);
    const context=basis?.context??producedContext,record=basis?.record??produced,validation=basis?.validation??producedValidation;
    const time=result.state.顶层.时间;
    const proof={schemaVersion:1,kind:'cold-prepared-state-producer',scope:'same-request-batch',requestId:plan.requestId,
      baseTime:plan.baseTime,gameTime:time,source:copy(plan.source),span:copy(plan.span),candidateSourceId:coldSourceId,
      stateDigest:digest(result.preparedState),recordDigest:digest(result.record),contextDigest:'sha256:'+ledger.digest(nativeContextStamp(context,canonical)),
      randomDigest:digest(record.random),clockMs:record.clockMs,inputDigest:digest(planInput(plan)),
      mechanicalComplete:result.mechanicalComplete===true,completeSnapshot:result.completeSnapshot===true,
      protocolReceiptDigest:result.protocolReceipt?digest(result.protocolReceipt):null,
      jumpBindingRevision:result.jumpConsumption?digest(result.jumpConsumption):null,
      inputBaselineReceipt:copy(validation.inputBaselineReceipt),archiveCommitted:false,snapshotSaveReceipt:null,
      retireWindow:{kind:'live-request-session',crossReload:false,until:'session.retire or request/source invalidation'}};
    producerProofs.set(time,proof);return copy(proof);
  };
  const readRecord=()=>produced?{ok:true,record:copy(produced)}:typeof readColdRecord==='function'?readColdRecord():null;
  const current=()=>!dead&&capture.isCurrent()&&owner.alive()&&timed.current();
  const verify=async request=>{
    const prefix=prefixSeals.get(request.state?.顶层?.时间);
    if(prefix){
      if(!current()||!deathExecution||!verifyColdDeathGate(deathExecution.result,deathExecution.validation,{isCurrent:current}).confirmed)return {ok:false,code:'ACTUAL_DEATH_SESSION_REQUIRED'};
      const input=timed.validate({...timed.bindSource(prefix.validation.plan.endTime),targets:[]});
      const provider=providerJournal?.forPlan(prefix.validation.plan);
      const time=request.state.顶层.时间;
      if(!input.ok||!sameInput(input.plan,prefix.validation.plan)||!sameInput(request.plan,prefix.validation.plan)||time>=deathExecution.result.time||
        !same(request.record,prefix.record)||nativeContextStamp(request.context,canonical)!==nativeContextStamp(prefix.context,canonical)||request.clockMs!==prefix.record.clockMs||!same(request.randomTape,deathExecution.record.random)||
        !same(request.record.random,deathExecution.record.random.slice(0,request.record.random.length))||
        !same(request.record.acceptedEventCursor,input.plan.events.filter(e=>e.time<=time).map(e=>e.id)))return {ok:false,code:'PREDEATH_PREFIX_BINDING_MISMATCH'};
      if(!provider?.ok||!provider.complete||!same(provider.binding,prefix.providerBinding))return {ok:false,code:'PROVIDER_BATCH_NOT_PROVEN_COMPLETE'};
      let view=copy(baselineProviderView);for(const event of provider.events.filter(e=>e.time<=time))if(event.achievementView)view=copy(event.achievementView);
      if(!same(request.providerReadbacks,provider.events.filter(e=>e.time<=time).map(e=>({id:e.id,provider:e.provider,time:e.time,batchId:e.batchId,stateDigest:e.afterDigest,metadataDigest:e.metadataDigest,sourceId:e.sourceId})))||
        provider.closure.entries.some(e=>e.sourceId!=='sha256:'+(e.provider==='phone'?request.providers.phoneSourceSha:request.providers.achievementSourceSha))||request.providers.achievementViewDigest!==ledger.digest(JSON.stringify(view)))return {ok:false,code:'ACTUAL_PROVIDER_SOURCE_OR_VIEW_MISMATCH'};
      if(owner.verifyInputBaselineReceipt(input.inputBaselineReceipt,input.plan)!==true)return {ok:false,code:'ACTUAL_INPUT_BASELINE_RECEIPT_REQUIRED'};
      const jump=verifyJump(request);
      return {ok:true,inputComplete:true,providerComplete:true,contextBound:true,randomBound:true,clockBound:true,committedReceipt:copy(input.inputBaselineReceipt),jumpContinuationBound:jump.ok,effectsBound:jump.ok};
    }
    if(!produced)return {ok:false,code:'REAL_ENDPOINT_PRODUCER_REQUIRED'};
    if(!sealed||!current())return {ok:false,code:'EVIDENCE_NOT_SEALED_OR_STALE'};
    const binding=timed.bindSource(request.plan.endTime);
    const validation=timed.validate({...binding,targets:sealed.targets,proveLocation:sealed.proveLocation});
    const inspected=timed.inspect(),raw=readRecord();
    if(!validation.ok||!same(validation.plan,request.plan)||!inspected?.mvuDone||!inspected.journals.every(j=>j.complete)||
      !same(inspected.base,capture.base)||!raw?.ok||!raw.record?.completed||!sameInput(raw.record.binding,validation.plan)||
      !same(raw.record.acceptedEventCursor,validation.plan.events.filter(e=>e.time<=endpointResult.time).map(e=>e.id))||
      !same(raw.record,sealed.record)||nativeContextStamp(request.context,canonical)!==nativeContextStamp(sealed.context,canonical)||request.clockMs!==sealed.record.clockMs||!same(request.randomTape,sealed.record.random)||
      !same(request.record.random,sealed.record.random.slice(0,request.record.random.length)))return {ok:false,code:'REAL_INPUT_CONTEXT_RANDOM_BINDING_MISMATCH'};
    const provider=providerJournal?.forPlan(validation.plan);
    if(!provider?.ok||provider.complete!==true||!same(provider.binding,sealed.providerBinding))return {ok:false,code:'PROVIDER_BATCH_NOT_PROVEN_COMPLETE'};
    let expectedView=copy(baselineProviderView);for(const event of provider.events.filter(e=>e.time<=request.state.顶层.时间))if(event.achievementView)expectedView=copy(event.achievementView);
    if(!same(request.providerReadbacks,provider.events.filter(e=>e.time<=request.plan.endTime&&e.time<=request.state.顶层.时间).map(e=>({id:e.id,provider:e.provider,time:e.time,batchId:e.batchId,stateDigest:e.afterDigest,metadataDigest:e.metadataDigest,sourceId:e.sourceId})))||
      provider.closure.entries.some(e=>e.sourceId!=='sha256:'+(e.provider==='phone'?request.providers.phoneSourceSha:request.providers.achievementSourceSha))||
      request.providers.achievementViewDigest!==ledger.digest(JSON.stringify(expectedView)))return {ok:false,code:'ACTUAL_PROVIDER_SOURCE_OR_VIEW_MISMATCH'};
    if(!current())return {ok:false,code:'STALE_REQUEST'};
    const receipt=validation.inputBaselineReceipt;
    if(!receipt||owner.verifyInputBaselineReceipt(receipt,validation.plan)!==true)return {ok:false,code:'ACTUAL_INPUT_BASELINE_RECEIPT_REQUIRED'};
    const jump=verifyJump(request);
    return {ok:true,inputComplete:true,providerComplete:true,contextBound:true,randomBound:true,clockBound:true,committedReceipt:copy(receipt),jumpContinuationBound:jump.ok,effectsBound:jump.ok};
  };
  coldEvidenceVerifiers.add(verify);
  coldPreparedProducers.set(verify,(result,plan)=>{
    const proof=rememberProducer(result,plan);
    const receipt={schemaVersion:1,kind:'cold-alive-gate',confirmed:true,alive:true,layer:'cold-execution',
      requestId:plan.requestId,baseTime:plan.baseTime,time:result.time,source:copy(plan.source),span:copy(plan.span),
      candidateSourceId:coldSourceId,stateDigest:proof.stateDigest,producerProofDigest:digest(proof),
      eventCursor:copy(result.eventCursor),providerCursor:copy(result.providerCursor),executionLogDigest:digest(result.executionLog),
      order:['continuous','input-events-once','provider-events','death-check','checkpoint-if-alive'],retireWindow:copy(proof.retireWindow)};
    aliveGates.set(result.time,receipt);result.deathGateReceipt=copy(receipt);return proof;
  });
  return {ok:true,capture,verify,current,
    readCaptureProof:()=>copy(readCapture()),
    readProducerProof(time=endpointResult?.time){
      if(!current()||!producerProofs.has(time))return {ok:false,code:'COLD_PRODUCER_PROOF_UNAVAILABLE_OR_STALE'};
      return {ok:true,proof:copy(producerProofs.get(time))};
    },
    verifyProducerProof(proof,plan,state,protocolReceipt){
      const issued=producerProofs.get(proof?.gameTime);
      if(!current()||!issued)return {ok:false,code:'COLD_PRODUCER_PROOF_UNAVAILABLE_OR_STALE'};
      const prefix=prefixSeals.get(proof.gameTime),basis=prefix?.validation??producedValidation;
      const input=timed.validate({...timed.bindSource(basis.plan.endTime),targets:[]});
      if(!input.ok||!sameInput(input.plan,basis.plan))return {ok:false,code:'REAL_INPUT_PLAN_CHANGED'};
      if(prefix&&(!deathExecution||!verifyColdDeathGate(deathExecution.result,deathExecution.validation,{isCurrent:current}).confirmed||proof.gameTime>=deathExecution.result.time))return {ok:false,code:'ACTUAL_DEATH_SESSION_REQUIRED'};
      if(proof.completeSnapshot){const provider=providerJournal?.forPlan(input.plan);
        if(!(prefix||sealed)||!provider?.ok||!provider.complete||!same(provider.binding,(prefix??sealed).providerBinding))return {ok:false,code:'PROVIDER_BATCH_NOT_PROVEN_COMPLETE'};}
      if(!same(proof,issued)||!sameInput(plan,basis.plan)||proof.inputDigest!==digest(planInput(plan))||
        (state!==undefined&&digest(state)!==proof.stateDigest)||(protocolReceipt!==undefined&&digest(protocolReceipt)!==proof.protocolReceiptDigest)||owner.verifyInputBaselineReceipt(proof.inputBaselineReceipt,plan)!==true)
        return {ok:false,code:'COLD_PRODUCER_PROOF_BINDING_MISMATCH'};
      return {ok:true,scope:proof.scope,mechanicalComplete:proof.mechanicalComplete,completeSnapshot:proof.completeSnapshot,
        archiveCommitted:false,snapshotSaveReceipt:null};
    },
    verifyAliveGate(sample,validation){
      const plan=validation?.plan??validation,receipt=sample?.deathGateReceipt,issued=aliveGates.get(receipt?.time);
      const verified=this.verifyProducerProof(sample?.producerProof,plan,sample?.state,sample?.protocolReceipt);
      if(!issued||!same(receipt,issued)||!verified.ok||!verified.completeSnapshot||sample.kind!=='prepared-point'||
        receipt.time!==sample.time||receipt.stateDigest!==digest(sample.state)||receipt.producerProofDigest!==digest(sample.producerProof)||
        !same(receipt.eventCursor,sample.eventCursor)||!same(receipt.providerCursor,sample.providerCursor)||receipt.executionLogDigest!==digest(sample.executionLog))
        return {confirmed:false,code:'DEATH_GATE_UNPROVEN'};
      return {confirmed:true,alive:true,layer:'cold-execution',time:receipt.time,requestId:receipt.requestId,stateDigest:receipt.stateDigest};
    },
    verifyJumpContinuation(sample,plan){
      if(!current()||!this.verifyProducerProof(sample?.producerProof,plan,sample?.state,sample?.protocolReceipt).completeSnapshot)return {ok:false,code:'ACTUAL_COMPLETE_JUMP_PRODUCER_REQUIRED'};
      if(sample.producerProof.jumpBindingRevision!==digest(sample.jumpConsumption))return {ok:false,code:'JUMP_PRODUCER_REVISION_MISMATCH'};
      return verifyJump({jumpConsumption:sample.jumpConsumption,record:sample.record,plan,state:sample.state,executionLog:sample.executionLog,
        natural:sample.proof.natural,effectIntents:sample.effectAttempts.filter(e=>e.kind.startsWith('archive-'))});
    },
    bindProviderJournal(journal){if(sealed||!providerModule?.isNativeProviderJournal(journal))return {ok:false,code:'ACTUAL_NATIVE_PROVIDER_JOURNAL_REQUIRED'};providerJournal=journal;return {ok:true};},
    async computeEndpoint({targets,proveLocation=proveColdInheritedLocation,lodash,validateState,mode='ordinary'}={}) {
      if(!['ordinary','jump','auto'].includes(mode))return {ok:false,code:'ENDPOINT_MODE_UNIMPLEMENTED'};
      if(endpointStarted||sealed)return {ok:false,code:'ENDPOINT_PRODUCER_ALREADY_CONSUMED'};
      if(!current())return {ok:false,code:'STALE_REQUEST'};
      const inspected=timed.inspect();
      if(!inspected?.mvuDone||!inspected.input)return {ok:false,code:'REAL_TIMED_CHANNEL_INCOMPLETE'};
      const binding=timed.bindSource(inspected.input.轮末时间);
      const sourceProof=readCapture();
      if(!same(sourceProof.source,binding.source)||sourceProof.frontierUid!==binding.frontierUid)return {ok:false,code:'ACTUAL_TIMED_SOURCE_CAPTURE_MISMATCH'};
      boundCaptureSource={source:copy(sourceProof.source),frontierUid:sourceProof.frontierUid,sourceIndex:sourceProof.sourceIndex};
      // Input validation has no point/location dependency. The actual route
      // executes before any archive target is certified.
      const validation=timed.validate({...binding,targets:[]});
      if(!validation.ok)return validation;
      if(!validation.inputBaselineReceipt||owner.verifyInputBaselineReceipt(validation.inputBaselineReceipt,validation.plan)!==true)return {ok:false,code:'ACTUAL_INPUT_BASELINE_RECEIPT_REQUIRED'};
      const ctx=getContext(),index=ctx.chat.length-1;
      let previous=ctx.chat.findIndex(m=>m.variables?.[m.swipe_id??0]?.stat_data&&digest(m.variables[m.swipe_id??0].stat_data)===digest(capture.base));
      const versionBase=binding.span?.beforeRevision&&owner.verifyNativeContinuationSpan?.(binding.span,binding.source)===true&&digest(owner.readNativeContinue().readBase())===digest(capture.base);
      if(versionBase)previous=index;
      if(previous<0||previous===index&&!versionBase)return {ok:false,code:'BASE_CONTEXT_PAGE_UNPROVEN'};
      if(mode==='auto')mode=pickColdEndpointMode(validation.plan);
      endpointStarted=true;executionMode=mode;
      const identityProducer={next(api){if(!current())throw Error('STALE_REQUEST');
        try {if(api==='randomUUID'&&typeof BrowserCrypto?.randomUUID==='function')return {api,value:BrowserCrypto.randomUUID()};
          if(api==='getRandomValues'&&typeof BrowserCrypto?.getRandomValues==='function'){const a=new Uint8Array(16);BrowserCrypto.getRandomValues(a);return {api,value:Array.from(a)};}}
        catch {throw Error('IDENTITY_NATIVE_CRYPTO_FAILED');}throw Error('IDENTITY_NATIVE_CRYPTO_UNAVAILABLE');}};
      identityEntropyProducers.add(identityProducer);
      const entropy={clockMs:BrowserDate.now(),next:()=>{if(!current())throw Error('STALE_REQUEST');return BrowserMath.random();}};
      coldEntropyProducers.add(entropy);
      const context={chatId:ctx.getCurrentChatId(),chatMetadata:copy(baselineMetadata),chat:copy(ctx.chat),previousMessageIndex:previous,currentMessageIndex:index};
      const permit={};coldExecutionPermits.add(permit);
      const kernel=createColdMechanicalKernel({notificationOwner:owner,lodash,context,achievementView:copy(baselineProviderView),entropyProducer:entropy,identityProducer,executionPermit:permit,digestState:digest});
      try {
        const sample=await kernel[mode==='jump'?'sampleRegisteredJump':'sampleRegisteredPrefix'](validation,validation.plan.endTime,{isCurrent:current,validateState,providerJournal,acceptEarlyEndpoint:mode==='jump'});
        if(sample.kind==='death-truncation'){deathKernel=kernel;sample.endpointProduced=false;deathExecution={result:sample,validation:copy(validation),context:copy(context),record:copy(sample.record)};return sample;}
        if(sample.ok&&sample.time!==validation.plan.endTime&&sample.mechanicalComplete!==true)
          return {...sample,ok:false,code:'ACTUAL_EARLY_ENDPOINT_UNPROVEN',endpointProduced:false};
        if(sample.ok&&sample.record?.completed&&sameInput(sample.record.binding,validation.plan)){produced=copy(sample.record);produced.producer={kind:'request-native-endpoint',source:copy(binding.source),requestId:validation.plan.requestId};producedContext=copy(context);producedValidation=copy(validation);endpointResult=copy(sample);rememberJump(sample);rememberProducer(sample,validation.plan);}
        publicEndpoint={...sample,endpointProduced:!!produced,validation:copy(validation),producerProof:produced?copy(producerProofs.get(sample.time)):null};return publicEndpoint;
      } finally {if(deathKernel!==kernel)kernel.retire();coldEntropyProducers.delete(entropy);identityEntropyProducers.delete(identityProducer);coldExecutionPermits.delete(permit);}
    },
    readScheduleEndpoint() {
      if(!current())throw Error('SCHEDULE_REQUEST_STALE');
      const death=deathExecution?.result,endpoint=death??publicEndpoint;
      if(!endpoint||(death&&!this.verifyDeathTruncation(death).confirmed))throw Error('ACTUAL_SCHEDULE_ENDPOINT_REQUIRED');
      return {state:copy(death?endpoint.state:(endpoint.preparedState??endpoint.state)),time:endpoint.time,death:!!death,deathResult:death,plan:copy((deathExecution?.validation??producedValidation).plan)};
    },
    readDeathSourceCompletion({sample,plan,state,executionState=state}) {
      const prefix=prefixSeals.get(sample?.time);
      if(!prefix)return {ok:false,code:'NOT_PREDEATH_TARGET'};
      const result=deathExecution?.result,gate=this.verifyDeathTruncation(result);
      if(!current()||!gate.confirmed||!this.verifyAliveGate(sample,plan).confirmed||!sameInput(plan,prefix.validation.plan)
        ||!['死亡','感染转化'].includes(state?.主角?.生命状态)||state.顶层.时间!==result.time
        ||sourceExecutionStateRevision(executionState)!==sourceExecutionStateRevision(result.state))return {ok:false,code:'SAME_SESSION_DEATH_SOURCE_REQUIRED'};
      return {ok:true,binding:{version:1,kind:'cold-death-truncation-source',requestId:plan.requestId,
        source:copy(plan.source),span:copy(plan.span),requestedEndTime:plan.endTime,actualEndTime:result.time,
        timelineId:state.顶层._派生.时间线状态.当前序号,stateRevision:sourceExecutionStateRevision(result.state),sourceStateRevision:digest(state),
        recordRevision:digest(deathExecution.record),executionLogRevision:digest(result.executionLog),deathGateRevision:digest(gate),
        eventCursor:copy(result.eventCursor),candidateSourceId:coldSourceId}};
    },
    verifyDeathTruncation(result){return result===deathExecution?.result&&result.endpointProduced===false&&result.record?.completed!==true?verifyColdDeathGate(result,deathExecution.validation,{isCurrent:current}):{confirmed:false,code:'ACTUAL_DEATH_SESSION_REQUIRED'};},
    async certifyPreDeathTargets({death,targets,lodash,validateState}={}) {
      if(death!==deathExecution?.result||!this.verifyDeathTruncation(death).confirmed)return {ok:false,code:'ACTUAL_DEATH_SESSION_REQUIRED'};
      const times=[...new Set(targets||[])];
      if(!times.length||times.some(t=>typeof t!=='string'||t<deathExecution.validation.plan.baseTime||t>=death.time))return {ok:false,code:'TARGET_NOT_STRICTLY_BEFORE_DEATH'};
      const input=timed.validate({...timed.bindSource(deathExecution.validation.plan.endTime),targets:[]});
      if(!input.ok||!sameInput(input.plan,deathExecution.validation.plan))return {ok:false,code:'REAL_INPUT_PLAN_CHANGED'};
      const range=timed.validate({...timed.bindSource(input.plan.endTime),targets:times,proveLocation:time=>({ok:false,time,detail:'execution-pending'})});
      if(!range.ok&&range.code!=='LOCATION_UNPROVEN')return range;
      if(!deathExecution.record||!Number.isSafeInteger(deathExecution.record.clockMs)||!Array.isArray(deathExecution.record.random))return {ok:false,code:'ACTUAL_DEATH_ENTROPY_REQUIRED'};
      const run=async(time,validation,complete)=>{
        const permit={};coldExecutionPermits.add(permit);
        const kernel=createColdMechanicalKernel({notificationOwner:owner,lodash,context:copy(deathExecution.context),achievementView:copy(baselineProviderView),clockMs:deathExecution.record.clockMs,randomTape:copy(deathExecution.record.random),identityReplay:copy(deathExecution.record.identityEntropy),executionPermit:permit,digestState:digest});
        try{return await kernel[executionMode==='jump'?'sampleRegisteredJump':'sampleRegisteredPrefix'](validation,time,{isCurrent:current,validateState,providerJournal,...(complete?{verifyInputEvidence:verify}:{})});}
        finally{kernel.retire();coldExecutionPermits.delete(permit);}
      };
      const proofs=new Map(),mechanical=new Map();
      for(const time of times){const result=await run(time,input,false);
        if(!result.ok||result.kind==='death-truncation'||!result.mechanicalComplete||result.state.顶层.时间!==time)return {ok:false,code:'ACTUAL_PREDEATH_PREFIX_UNPROVEN',time,detail:result.code||result.evidencePending};
        mechanical.set(time,result);proofs.set(time,{...copy(result.proof.location),requestId:input.plan.requestId,source:'cold-route',stateDigest:digest(result.preparedState),inputSource:copy(input.plan.source)});
      }
      const proveLocation=(time,plan)=>current()&&sameInput(plan,input.plan)&&proofs.has(time)?copy(proofs.get(time)):{ok:false,time,detail:'ACTUAL_TARGET_LOCATION_UNPROVEN'};
      const validation=timed.validate({...timed.bindSource(input.plan.endTime),targets:times,proveLocation});if(!validation.ok)return validation;
      const provider=providerJournal?.forPlan(validation.plan),samples=[];
      for(const time of times){const record=copy(mechanical.get(time).record);record.binding=copy(validation.plan);
        prefixSeals.set(time,{validation:copy(validation),context:copy(deathExecution.context),record,providerBinding:copy(provider?.binding??null)});
        rememberJump(mechanical.get(time));
        const result=await run(time,validation,true);
        if(!result.ok||result.kind==='death-truncation'||!same(result.preparedState,mechanical.get(time).preparedState)||!same(result.record,record)){prefixSeals.delete(time);return {ok:false,code:'PREDEATH_INDEPENDENT_REPLAY_MISMATCH',time,detail:result.code,recordMatched:same(result.record,record),stateMatched:same(result.preparedState,mechanical.get(time).preparedState)};}
        samples.push(result);
      }
      return {ok:true,kind:'predeath-target-certification',validation,samples,providerComplete:provider?.complete===true,deathTime:death.time,endpointProduced:false};
    },
    async certifyTargets({targets,lodash,validateState}={}) {
      if(!produced||!current())return {ok:false,code:'REAL_ENDPOINT_PRODUCER_REQUIRED'};
      if((targets??[]).some(time=>time>endpointResult.time))return {ok:false,code:'TARGET_AFTER_ACTUAL_ENDPOINT'};
      if(produced.version!==COLD_RECORD_PROTOCOL||produced.identityEntropy?.version!==1)throw Error('IDENTITY_RECORD_PROTOCOL_REQUIRED');
      const input=timed.validate({...timed.bindSource(producedValidation.plan.endTime),targets:[]});
      if(!input.ok||!sameInput(input.plan,producedValidation.plan))return {ok:false,code:'REAL_INPUT_PLAN_CHANGED'};
      const range=timed.validate({...timed.bindSource(input.plan.endTime),targets:targets||[],proveLocation:(time)=>({ok:false,time,detail:'execution-pending'})});
      if(!range.ok&&range.code!=='LOCATION_UNPROVEN')return range;
      const proofs=new Map(),executions=new Map();
      for(const time of [...new Set(targets||[])]){
        const permit={};coldExecutionPermits.add(permit);
        const kernel=createColdMechanicalKernel({notificationOwner:owner,lodash,context:copy(producedContext),achievementView:copy(baselineProviderView),clockMs:produced.clockMs,randomTape:copy(produced.random),identityReplay:copy(produced.identityEntropy),executionPermit:permit,digestState:digest});
        try{
          const result=await kernel[executionMode==='jump'?'sampleRegisteredJump':'sampleRegisteredPrefix'](input,time,{isCurrent:current,validateState,providerJournal});
          if(!result.ok||result.kind==='death-truncation'||!result.mechanicalComplete||result.state.顶层.时间!==time)return {ok:false,code:'ACTUAL_TARGET_EXECUTION_UNPROVEN',time,detail:result.code||result.evidencePending};
          proofs.set(time,{...copy(result.proof.location),requestId:input.plan.requestId,source: 'cold-route',stateDigest:digest(result.preparedState),inputSource:copy(input.plan.source)});
          executions.set(time,copy(result));
          rememberJump(result);
        }finally{kernel.retire();coldExecutionPermits.delete(permit);}
      }
      const proveLocation=(time,plan)=>current()&&sameInput(plan,input.plan)&&proofs.has(time)?copy(proofs.get(time)):{ok:false,time,detail:'ACTUAL_TARGET_LOCATION_UNPROVEN'};
      const validation=timed.validate({...timed.bindSource(input.plan.endTime),targets:targets||[],proveLocation});
      if(!validation.ok)return validation;
      const sealedResult=this.seal({targets:targets||[],proveLocation});
      if(sealedResult.ok)for(const result of executions.values())rememberProducer(result,input.plan);
      return {...sealedResult,locationProofs:copy([...proofs.values()]),producerProofs:sealedResult.ok?[...executions.keys()].map(time=>copy(producerProofs.get(time))):[]};
    },
    seal({targets,proveLocation=proveColdInheritedLocation}={}) {
      if(!produced)return {ok:false,code:'REAL_ENDPOINT_PRODUCER_REQUIRED'};
      if((targets??[]).some(time=>time>endpointResult.time))return {ok:false,code:'TARGET_AFTER_ACTUAL_ENDPOINT'};
      if(!current())return {ok:false,code:'STALE_REQUEST'};
      const inspected=timed.inspect();
      if(!inspected?.mvuDone||!inspected.input)return {ok:false,code:'REAL_TIMED_CHANNEL_INCOMPLETE'};
      const binding=timed.bindSource(inspected.input.轮末时间);
      const validation=timed.validate({...binding,targets,proveLocation});
      if(validation.ok&&(!validation.inputBaselineReceipt||owner.verifyInputBaselineReceipt(validation.inputBaselineReceipt,validation.plan)!==true))return {ok:false,code:'ACTUAL_INPUT_BASELINE_RECEIPT_REQUIRED'};
      const raw=readRecord();
      if(!validation.ok||!raw?.ok||!raw.record?.completed||!sameInput(raw.record.binding,validation.plan)||!Number.isSafeInteger(raw.record.clockMs))return {ok:false,code:'REAL_ENDPOINT_RECORD_UNBOUND'};
      if(!same(raw.record.acceptedEventCursor,validation.plan.events.filter(e=>e.time<=endpointResult.time).map(e=>e.id)))return {ok:false,code:'REAL_ENDPOINT_TIMED_EXECUTION_UNPROVEN'};
      const ctx=getContext(),index=ctx.chat.length-1;
      const previous=ctx.chat.findIndex(m=>m.variables?.[m.swipe_id??0]?.stat_data?.顶层?.时间===capture.base.顶层.时间&&
        digest(m.variables[m.swipe_id??0].stat_data)===digest(capture.base));
      if(previous<0||previous===index)return {ok:false,code:'BASE_CONTEXT_PAGE_UNPROVEN'};
      const context=copy(producedContext);
      const provider=providerJournal?.forPlan(validation.plan);
      sealed={targets:copy(targets),proveLocation,record:copy(raw.record),context,providerBinding:copy(provider?.binding??null),validation:copy(validation),kernelOptions:{context:copy(context),clockMs:raw.record.clockMs,randomTape:copy(raw.record.random),identityReplay:copy(raw.record.identityEntropy),achievementView:copy(baselineProviderView),digestState:digest}};
      return {ok:true,validation,kernelOptions:{context:copy(context),clockMs:raw.record.clockMs,randomTape:copy(raw.record.random),identityReplay:copy(raw.record.identityEntropy),
        achievementView:copy(baselineProviderView),digestState:digest},providerComplete:provider?.complete===true};
    },
exportReplayBasis(sample,plan){
      const verified=this.verifyProducerProof(sample?.producerProof,plan,sample?.state,sample?.protocolReceipt);
      if(!verified.ok||!verified.completeSnapshot)throw Error('ACTUAL_REPLAY_PRODUCER_REQUIRED');
      const prefix=prefixSeals.get(sample.time),basis=prefix??sealed;
      if(!basis||!current())throw Error('ACTUAL_REPLAY_SESSION_REQUIRED');
      const provider=providerJournal?.forPlan(plan);
      if(!provider?.ok||!provider.complete)throw Error('ACTUAL_REPLAY_PROVIDER_REQUIRED');
      return {mode:executionMode,context:copy(basis.context),record:copy(basis.record),achievementView:copy(baselineProviderView),provider:copy(provider)};
    },
    createFreshKernel(lodash){
      if(!sealed||!current())throw Error('EVIDENCE_NOT_SEALED_OR_STALE');
      const kernel=createColdMechanicalKernel({notificationOwner:owner,lodash,...copy({...sealed.kernelOptions,digestState:undefined}),digestState:digest});
      return {kernel,validation:copy(sealed.validation),config:{isCurrent:current,providerJournal,verifyInputEvidence:verify}};
    },
    retire(){dead=true;sealed=null;jumpTargets.clear();prefixSeals.clear();deathExecution=null;producerProofs.clear();aliveGates.clear();deathKernel?.retire();deathKernel=null;coldEvidenceVerifiers.delete(verify);coldPreparedProducers.delete(verify);}
  };
}

const coldDeathResults=new WeakMap();
const awaitingSlowDeathNarrative=state=>['死亡','感染转化'].includes(state?.主角?.生命状态)&&(state?.顶层?._派生?.$剧情通知?.事件||[]).some(e=>e?.类型==='缓慢死亡'&&e.线===state?.顶层?._派生?.时间线状态?.当前序号);
const actualFatalState=state=>['死亡','感染转化'].includes(state?.主角?.生命状态)||typeof state?.主角?.健康==='number'&&Number.isFinite(state.主角.健康)&&state.主角.健康<=0;
const deathSignature=result=>digestText(JSON.stringify({state:result.state,rawState:result.rawState,time:result.time,
  eventCursor:result.eventCursor,providerCursor:result.providerCursor,executionLog:result.executionLog,record:result.record,deathGate:result.deathGate}));
export function verifyColdDeathGate(result,validation,{isCurrent}={}) {
  const plan=validation?.ok&&validation.plan,expected=coldDeathResults.get(result);
  if(!plan||typeof isCurrent!=='function'||!isCurrent()||!expected||!expected.live()||expected.signature!==deathSignature(result)||
    result.kind!=='death-truncation'||result.completeSnapshot!==false||result.state?.顶层?.时间!==result.time||
    !actualFatalState(result.state)||
    result.requestId!==plan.requestId||result.baseTime!==plan.baseTime||result.time<plan.baseTime||result.time>plan.endTime||
    JSON.stringify(result.deathGate.source)!==JSON.stringify(plan.source)||JSON.stringify(result.deathGate.span)!==JSON.stringify(plan.span)||
    result.deathGate.baseDigest!=='sha256:'+digestText(JSON.stringify(plan.base)))return {confirmed:false,code:'DEATH_GATE_UNPROVEN'};
  return {confirmed:true,alive:false,layer:'cold-execution',time:result.time,requestId:result.requestId,stateDigest:result.deathGate.stateDigest,awaitingNarrative:result.deathGate.awaitingNarrative,returnAllowed:result.deathGate.returnAllowed};
}

function 灾殃技能剧情资料(数据, id, 敌, 技能范围) {
  const 净 = 值 => typeof 值 === 'string' ? 值.replace(/[\u0000-\u001f\u007f-\u009f]+/gu, ' ').trim() : '';
  const 数 = 值 => typeof 值 === 'number' && Number.isFinite(值) ? 值 : null;
  const 顶 = 数据.顶层, 敌表 = 数据.敌人;
  const 技表 = 技能范围?.[id]?.技能 || {};
  const 冷 = 敌.技能冷却 || {}, 用 = 敌.技能使用记录 || {};
  const 技名 = [...new Set([...Object.keys(技表), ...Object.keys(冷), ...Object.keys(用)])]
    .filter(k => 净(k) && !['__proto__', 'constructor', 'prototype'].includes(k));
  const 同行 = [...new Set(Array.isArray(数据.主角?.同行栏) ? 数据.主角.同行栏 : [])]
    .filter(名 => 净(名) && Object.hasOwn(数据.角色?.重要角色 || {}, 名) && 数据.角色.重要角色[名]?.角色生命状态 === '存活')
    .map(净);
  const 范围技能 = [], 主角所处范围 = [];
  const 资料 = 技名.map(k => {
    const 参 = 技表[k] || {}, 间隔秒 = 数(参.冷却秒), 余秒 = 数(冷[k]) ?? 0;
    const 有冷却 = 间隔秒 !== null || Object.hasOwn(冷, k);
    const 状态 = 有冷却 ? (余秒 > 0 ? '冷却未结束，尚需交战' + Math.ceil(余秒 / 0.6) / 100 + '分钟' : '冷却已结束') : '';
    const 发动时间 = 净(用[k]), 发动毫秒 = new Date(发动时间).getTime();
    const 发动 = Number.isFinite(发动毫秒) && 发动毫秒 <= new Date(顶?.时间).getTime() ? '上次发动 ' + 发动时间 : '';
    const 说明 = 净(参.说明).replace(/；再次发动间隔[^；]*；冷却[^；]*/u, '');
    const 波及 = 余秒 <= 0 && Array.isArray(参.波及) ? 参.波及 : [];
    const 范围内 = 波及.flatMap(x => {
      const 距离 = 数(x?.距离), 方位 = 净(x?.方位);
      if (距离 === null || 距离 < 0 || !方位) return [];
      if (x.类型 === '主角') return ['主角'];
      const 键 = 净(x.标识);
      if (!键 || ['__proto__', 'constructor', 'prototype'].includes(键)) return [];
      if (x.类型 === '同伴') {
        const 同伴 = 数据.角色?.重要角色?.[键];
        return Array.isArray(数据.主角?.同行栏) && 数据.主角.同行栏.includes(键) && 同伴?.角色生命状态 === '存活' ? [键] : [];
      }
      const 表 = x.类型 === '人类敌人' ? 敌表?.人类敌人 : x.类型 === '感染者敌人' ? 敌表?.感染者敌人 : null;
      if (!表 || !Object.hasOwn(表, 键)) return [];
      return [(净(表[键]?.敌人名称) || 键) + '（' + 键 + '）'];
    });
    if (同行.length && 余秒 <= 0 && ['半径', '半径分档', '射程', '近战'].includes(参.类型) && (参.类型 === '近战' || 参.数值 != null)) {
      范围技能.push(净(k));
      if (波及.some(x => x.类型 === '主角')) 主角所处范围.push(净(k));
    }
    return [净(k), 状态, 发动, 说明, 间隔秒 === null ? '' : '再次发动间隔' + 间隔秒 / 60 + '分钟',
      范围内.length ? '按当前站位，' + 范围内.join('、') + '处于作用范围内' : ''].filter(Boolean).join('；');
  }).join(' ｜ ');
  if (!范围技能.length) return 资料;
  const 并肩 = 主角所处范围.length ? '与主角并肩的人也可能受到' + 主角所处范围.join('、') + '波及。' : '';
  return 资料 + ' ｜ 同行的' + 同行.join('、') + '是否会被' + 范围技能.join('、') + '波及，按各人当时的站位和遮挡分别判断。' + 并肩 + '站位不明时，不能仅凭同行认定在范围内或范围外。';
}

function 敌人铜毒剧情资料(敌) {
  return 敌.铜毒?.状态 === '活动' ? '铜毒活动中' : '';
}

function 稳定补给剧情资料(顶) {
  const 标 = 顶?.情境标志;
  return 标?.驻留条件 === '可补给' && 标.战斗中 !== true && !(Array.isArray(顶.行动标签) && 顶.行动标签.includes('战斗'))
    ? '此处可以补给。只有整段时间绝对安全，当地食物和饮用水又足够主角与所有同行用到停下时，才可全程不动用随身食水。只够一部分就按实际用量写。补给无法免除伤病、疲劳和环境危险。' : '';
}

const 环境结构属性白名单 = new Set(['光照充足', '无光照', '水边', '火边', '无气味', '浓烈气味', '工作台', '烹饪设施', '金属加工台', '熔炉']);
const 环境结构音级 = ['无声', '微声', '可闻', '响亮'];
function 结构化环境汇总(raw) {
  const 空 = () => ({ 有效: false, 属性: [], 临界值因素: 0, 环境音: null });
  if (!Array.isArray(raw)) return 空();
  const 属性 = new Set(); let 临界值因素 = 0, 音级 = -1;
  for (const row of raw) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.名称 !== 'string' || !row.名称.trim() || !Array.isArray(row.属性) || !row.属性.length) return 空();
    const seen = new Set();
    for (const attr of row.属性) {
      let key;
      if (typeof attr === 'string' && 环境结构属性白名单.has(attr)) { key = attr; 属性.add(attr); }
      else if (attr && typeof attr === 'object' && !Array.isArray(attr) && Object.keys(attr).length === 1) {
        if (Object.hasOwn(attr, '临界值因素') && typeof attr.临界值因素 === 'number' && Number.isFinite(attr.临界值因素)) { key = '临界值因素'; 临界值因素 += attr.临界值因素; }
        else if (Object.hasOwn(attr, '环境音') && 环境结构音级.includes(attr.环境音)) { key = '环境音'; 音级 = Math.max(音级, 环境结构音级.indexOf(attr.环境音)); }
      }
      if (!key || seen.has(key)) return 空();
      seen.add(key);
    }
  }
  return { 有效: true, 属性: [...属性], 临界值因素, 环境音: 音级 < 0 ? null : 环境结构音级[音级] };
}
function 结构化环境属性集(raw) { return 结构化环境汇总(raw).属性; }
function 结构化环境需求(raw, whitelist) {
  if (raw == null) return [];
  if (!Array.isArray(raw)) return null;
  const seen = new Set();
  for (const x of raw) { if (typeof x !== 'string' || !whitelist.has(x) || seen.has(x)) return null; seen.add(x); }
  return [...seen];
}
function 结构化环境音基准(raw) { return 结构化环境汇总(raw).环境音 || '可闻'; }
function 结构化制作环境条件(数据, 所需环境, 所需设施) {
  const 环境需求 = 结构化环境需求(所需环境, 环境结构属性白名单);
  const 设施需求 = 结构化环境需求(所需设施, new Set(['工作台', '烹饪设施', '金属加工台', '熔炉']));
  if (!环境需求 || !设施需求) return { 缺口: ['制作条件格式无效'], 缺火: false };
  const 汇总 = 结构化环境汇总(数据?.顶层?.附加环境 || []);
  if (!汇总.有效 && (环境需求.length || 设施需求.length)) return { 缺口: ['环境属性格式无效'], 缺火: false };
  const 缺口 = [];
  const 缺设施 = 设施需求.filter(x => !汇总.属性.includes(x));
  const 缺环境 = 环境需求.filter(x => !汇总.属性.includes(x));
  if (缺设施.length) 缺口.push('缺少设施：' + 缺设施.join('、'));
  if (缺环境.length) 缺口.push('缺少环境：' + 缺环境.join('、'));
  return { 缺口, 缺火: 缺环境.includes('火边') };
}

function 制作工具满足(主角, 所需工具, 工具对应) {
  if (所需工具 == null) return true;
  if (!Array.isArray(所需工具)) return false;
  if (!所需工具.length) return true;
  const 栏 = 主角?.背包?.物品栏;
  const 池 = [...(主角?.装备?.装备槽位 || []), ...Object.values(主角?.装备?.服装槽位 || {}), ...(Array.isArray(栏) ? 栏 : [])];
  const 持有 = 名 => 池.some(it => it?.物品名 === 名 && !it.制作专属 && (Number(it.物品数量 ?? 1) > 0));
  if (!工具对应) return 所需工具.some(持有);
  return 所需工具.every(需 => 持有(需) || Object.hasOwn(工具对应, 需) && 持有(工具对应[需]));
}

function 制作条件状态(数据, 制作, 工具对应 = 制作.工具对应) {
  const 工具 = 制作.所需工具;
  const 条件 = 结构化制作环境条件(数据, 制作.所需环境, 制作.所需设施);
  if (!制作工具满足(数据.主角, 工具, 工具对应)) {
    const 名称 = Array.isArray(工具) ? 工具.filter(x => typeof x === 'string' && x.trim() && (!工具对应 || !制作工具满足(数据.主角, [x], 工具对应))) : [];
    条件.缺口.unshift(名称.length ? '手边找不到可用工具（' + 名称.join(工具对应 ? '、' : ' 或 ') + '）' : '制作工具格式无效');
  }
  return 条件;
}

function 制作剧情资料(数据) {
  const 栏 = 数据?.主角?.背包?.物品栏;
  if (!Array.isArray(栏)) return [];
  const 净 = 值 => typeof 值 === 'string' ? 值.replace(/[\u0000-\u001f\u007f-\u009f]+/gu, ' ').trim() : '';
  return 栏.flatMap(it => {
    const 制 = it?.制作专属;
    const 名 = 净(制?.目标物品名) || 净(it?.物品名);
    if (!制 || !名) return [];
    const { 缺口 } = 制作条件状态(数据, 制);
    const 剩余 = Math.max(0, (Number(制.总时间) || 0) - (Number(制.已用时间) || 0));
    const 条件 = 缺口.length ? '，' + 缺口.map(净).join('；') : '';
    return [名 + '：' + (制.是否在制作 ? '制作中' : '暂停') + '，剩余' + 剧情剩余时长(剩余) + 条件];
  });
}

export function formatCombatStorySnapshot(数据, { 技能范围 = 数据?.顶层?._派生?.灾殃技能范围, 长休 = '', 行程 = '', 资源 } = {}) {
  const 身体 = [...(资源?.身体 || []), ...(资源?.物资 || [])], 设备 = 资源?.设备 || [];
  const 顶 = 数据?.顶层;
  const 区域 = 顶?.区域污染等级;
  const 场景 = 顶?.环境感染度;
  const 污染资料 = [区域 ? '区域污染等级：' + 区域 : '', 场景 ? '实际场景污染：' + 场景 : ''].filter(Boolean).join(' ｜ ');
  const 补给 = [稳定补给剧情资料(顶), 污染资料].filter(Boolean).join('\n');
  const 制作 = 制作剧情资料(数据);
  const 敌情 = [];
  for (const [id, 敌] of Object.entries(数据?.敌人?.感染者敌人 || {})) {
    if (!敌 || typeof 敌 !== 'object') continue;
    const 技 = 敌.敌人类型 === '灾殃' ? 灾殃技能剧情资料(数据, id, 敌, 技能范围) : '';
    const 铜 = 敌人铜毒剧情资料(敌);
    if (!技 && !铜) continue;
    const 名 = (typeof 敌.敌人名称 === 'string' ? 敌.敌人名称 : id).replace(/[\u0000-\u001f\u007f-\u009f]+/gu, ' ').trim() || id;
    敌情.push([敌.敌人名称 ? 名 : (敌.敌人类型 || '敌人'), 铜, 技].filter(Boolean).join(' ｜ '));
  }
  return [补给 ? '【当前场景】\n' + 补给 : '',
    行程 ? '【当前路线】\n' + 行程 : '',
    长休 ? '【安全推进时间】\n' + 长休 : '',
    制作.length ? '【制作】\n' + 制作.join('\n') : '',
    敌情.length ? '【人物与敌情】\n' + 敌情.join('\n')
      + '\n幕后状态只供描写角色能察觉的表现。冷却已结束仍需满足蓄力、体能与伤势等使用条件。范围仅反映当前站位，受击以实际经过为准。' : '',
    身体.length ? '【身体与资源】\n' + 身体.join('\n') : '',
    设备.length ? '【设备】\n' + 设备.join('\n') : '']
    .filter(Boolean).join('\n\n');
}

// @@路网_BEGIN@@
const 路网 = {
  地图ID: "map",
  地图名称: "直到失乐园再次绽放生机",
  背景图: "https://cloudflarecnimg.scdn.io/i/6a7b46d7c0e9b_1786463959.webp",
  节点表: [
 {
  "节点ID": "n2",
  "名称": "龙乃中学操场",
  "x": 53.3,
  "y": 69.4,
  "描述": "龙乃中学空旷的操场\n边上写着“三年改变一生”、“生命在于运动”等标语",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n3"
 },
 {
  "节点ID": "n1",
  "名称": "龙乃中学教学楼",
  "x": 50.8,
  "y": 68.8,
  "描述": "一楼：高一生教室，食堂，小卖部\n二楼：高二生教室，机房，美术室\n三楼：高三生教室，校长室\n四楼：音乐教室，化学实验室，天台小花园，心理教室",
  "dm描述": "三楼的校长室是整个温澜市为数不多有市地图的地点",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n3"
 },
 {
  "节点ID": "n3",
  "名称": "龙乃中学",
  "x": 52,
  "y": 68.9,
  "描述": "位于市区的私立升学高中，学费高昂，设施完善，师资强大……\n唯一的缺点就是较为封闭，只有南大门一个出口，剩下的围墙都有铁丝网。",
  "dm描述": "占地面积5公顷左右，在感染后期正好可支持一只灾殃行动。",
  "区域": "暗雾区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n4",
  "名称": "龙乃中学校南大门",
  "x": 52.2,
  "y": 72,
  "描述": "龙乃中学唯一的出入口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": "n3"
 },
 {
  "节点ID": "n5",
  "名称": "龙乃中学东南路口",
  "x": 54.3,
  "y": 72,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n6",
  "名称": "龙乃中学东北路口",
  "x": 54.3,
  "y": 67.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n7",
  "名称": "龙乃中学东路入河口",
  "x": 54.3,
  "y": 68.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n8",
  "名称": "开阳河边",
  "x": 56.2,
  "y": 68.7,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n9",
  "名称": "贪狼峰",
  "x": 14.5,
  "y": 3.7,
  "描述": "温澜市西北处最边缘的大山，南面山脚下是浣能村",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n10",
  "名称": "巨门山",
  "x": 37,
  "y": 27.4,
  "描述": "位于温澜市区西方的小山，开发程度较高，常有人居住",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n11",
  "名称": "禄存丘",
  "x": 17.7,
  "y": 36,
  "描述": "温澜市西方丘陵深处的小丘，位于浣能村以南，文曲岗以北",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n12",
  "名称": "文曲岗",
  "x": 17.1,
  "y": 48.2,
  "描述": "温澜市西方丘陵深处的小丘，位于禄存丘以南，不死人中药园以北，天枢泊以西",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n13",
  "名称": "廉贞岭",
  "x": 35.3,
  "y": 59.9,
  "描述": "位于温澜市区偏西南方的小山，开发程度较高，常有人居住",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n14",
  "名称": "破军崖",
  "x": 10,
  "y": 87.8,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n15",
  "名称": "武曲坡",
  "x": 21.5,
  "y": 74.8,
  "描述": "温澜市西南方丘陵深处的小丘，西南方是黑岩监狱，东北方是廉贞岭",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n16",
  "名称": "天枢泊",
  "x": 30.8,
  "y": 45.4,
  "描述": "市区西侧巨门山与廉贞岭之间的大型水库",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n17",
  "名称": "天璇河",
  "x": 56.9,
  "y": 18,
  "描述": "温澜市最北方区分重工业区和市区的大型航运河道",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n18",
  "名称": "天权川",
  "x": 57.7,
  "y": 34.2,
  "描述": "温澜市东西走向贯穿中心市区的河流，连接东部海区与天枢泊水库",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n19",
  "名称": "玉衡堰",
  "x": 36.2,
  "y": 44.3,
  "描述": "在廉贞岭与巨门山之间限制天枢泊水库的水电站大坝，但因无人维护已停止发电",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n20",
  "名称": "摇光溪",
  "x": 62.8,
  "y": 64.5,
  "描述": "温澜市东西走向贯穿中心市区的小段河道，连接东部海区与开阳河",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n21",
  "名称": "开阳河",
  "x": 56.5,
  "y": 80.1,
  "描述": "位于温澜市区南北走向的漫长河流，与摇光溪相连",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n22",
  "名称": "天玑渠",
  "x": 43.7,
  "y": 65.7,
  "描述": "温澜市区边缘东北-西南走向的河道，连接天权川，位于廉贞山脚",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n23",
  "名称": "黑岩监狱",
  "x": 18.6,
  "y": 86.8,
  "描述": "关押凶恶囚犯的监狱，远离市区，高度封闭",
  "dm描述": "存放有枪械子弹",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n24",
  "名称": "黑岩监狱南入口",
  "x": 18.6,
  "y": 90.9,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n25",
  "名称": "黑岩监狱北入口",
  "x": 18.8,
  "y": 83.4,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n26",
  "名称": "武军谷",
  "x": 18,
  "y": 77.6,
  "描述": "破军崖和武曲坡的山谷，空气清新宜人，地形易守难攻。",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n28",
  "名称": "路口",
  "x": 23,
  "y": 33.8,
  "描述": "远离城市位于浣能村边上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n29",
  "名称": "浣能村",
  "x": 16.5,
  "y": 24.6,
  "描述": "位于贪狼峰南，巨门山西，禄存丘北，三山包围着的偏远村子，易守难攻。处在温澜市最西北角的丘陵里。",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n30",
  "名称": "不死人中药园",
  "x": 14.4,
  "y": 63.7,
  "描述": "远离城区，位于丘陵深处的中药园，人烟稀少，中药种类丰富",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n31",
  "名称": "怡人山谷",
  "x": 27.8,
  "y": 40.5,
  "描述": "位于天枢泊边上的高级度假小镇，夏天可钓鱼，冬天可滑雪",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n32",
  "名称": "看火人瞭望塔",
  "x": 10.3,
  "y": 43.3,
  "描述": "远离城市位于丘陵深处的瞭望塔，是一名森林消防员的住处",
  "dm描述": "该出的森林消防员在感染刚爆发就离开了瞭望塔，目前处于无主状态，有大量食物和信号枪配备\n书架上存放有童话《爱丽丝梦游仙境》",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n33",
  "名称": "米诺陶斯养殖厂",
  "x": 47.9,
  "y": 43.9,
  "描述": "位于市区西边，廉贞岭山脚的大型养牛场",
  "dm描述": "感染爆发初期牛就已经全部转化为了凶搏，在围栏里的牛不断同类相食等待出逃的时机",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n35",
  "名称": "豆沙包批发知识有限公司",
  "x": 52.5,
  "y": 83,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n36",
  "名称": "轻工业园区",
  "x": 51.2,
  "y": 84.1,
  "描述": "位于开阳河西侧，市区南方，温澜市最大的工业园区",
  "dm描述": "占地约100公顷，后期可孕育20只灾殃",
  "区域": "灰霾区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n37",
  "名称": "中出大学",
  "x": 62.8,
  "y": 83.6,
  "描述": "温澜市最出名的大学，位于定魂医院西侧，开阳河东侧，设施完善。",
  "dm描述": "大学图书馆内有温澜市地图\n占地约100公顷，后期分布着20只灾殃",
  "区域": "灰霾区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n38",
  "名称": "定魂医院",
  "x": 70,
  "y": 80.7,
  "描述": "温澜市最大的医院，位于温澜市东南角边缘，下设6栋不同分工的大楼",
  "dm描述": "设施完善的大型医院，能找到绝大部分医疗用品和药物\n因感染爆发初期汇聚了大量患者，感染者密集，地区危险程度高\n总占地15公顷，足够3只灾殃分布",
  "区域": "瘴流区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n39",
  "名称": "龙乃中学西南路口",
  "x": 49.3,
  "y": 70.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n40",
  "名称": "龙乃中学北路口",
  "x": 51.1,
  "y": 66.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n41",
  "名称": "路口",
  "x": 48,
  "y": 68.8,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n42",
  "名称": "路口",
  "x": 46.7,
  "y": 67.2,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n43",
  "名称": "路口",
  "x": 45.2,
  "y": 65.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n44",
  "名称": "路口",
  "x": 47.2,
  "y": 74.7,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n45",
  "名称": "路口",
  "x": 45.9,
  "y": 73.1,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n46",
  "名称": "路口",
  "x": 44.6,
  "y": 71.7,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n47",
  "名称": "路口",
  "x": 43.2,
  "y": 69.9,
  "描述": "城市南部大型居民区与天玑渠间的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n48",
  "名称": "路口",
  "x": 45.4,
  "y": 78.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n49",
  "名称": "路口",
  "x": 44.2,
  "y": 76.8,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n50",
  "名称": "路口",
  "x": 42.9,
  "y": 75.2,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n51",
  "名称": "路口",
  "x": 41.4,
  "y": 73.6,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n52",
  "名称": "路口",
  "x": 43.6,
  "y": 82.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n53",
  "名称": "路口",
  "x": 42.3,
  "y": 80.9,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n54",
  "名称": "路口",
  "x": 41,
  "y": 79.4,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n55",
  "名称": "路口",
  "x": 39.5,
  "y": 77.8,
  "描述": "城市南部大型居民区与天玑渠间的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n56",
  "名称": "路口",
  "x": 37.5,
  "y": 81.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n57",
  "名称": "路口",
  "x": 39.1,
  "y": 83.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n58",
  "名称": "路口",
  "x": 40.3,
  "y": 85.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n59",
  "名称": "路口",
  "x": 41.6,
  "y": 86.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n60",
  "名称": "路口",
  "x": 35,
  "y": 87.5,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n61",
  "名称": "出城南路",
  "x": 30.4,
  "y": 97.3,
  "描述": "向南方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n62",
  "名称": "路口",
  "x": 42.1,
  "y": 92.9,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n63",
  "名称": "路口",
  "x": 44.4,
  "y": 89.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n64",
  "名称": "路口",
  "x": 45.3,
  "y": 84.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n65",
  "名称": "路口",
  "x": 47.3,
  "y": 80.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n66",
  "名称": "路口",
  "x": 50.6,
  "y": 92.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n67",
  "名称": "路口",
  "x": 50.8,
  "y": 75.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n68",
  "名称": "路口",
  "x": 54.3,
  "y": 75.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n69",
  "名称": "路口",
  "x": 58.4,
  "y": 75.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n70",
  "名称": "中出大学西大门",
  "x": 58.4,
  "y": 82.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n71",
  "名称": "路口",
  "x": 58.4,
  "y": 92.8,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n72",
  "名称": "路口",
  "x": 54.3,
  "y": 93,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n73",
  "名称": "路口",
  "x": 44.5,
  "y": 92.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n74",
  "名称": "出城南路",
  "x": 54.2,
  "y": 98,
  "描述": "向南方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n75",
  "名称": "出城南路",
  "x": 58.4,
  "y": 98.3,
  "描述": "向南方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n76",
  "名称": "离城小道",
  "x": 14.8,
  "y": 97.4,
  "描述": "向西南深山离开温澜的小路",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n77",
  "名称": "出城南路",
  "x": 67.9,
  "y": 98.4,
  "描述": "向南方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n78",
  "名称": "出城南路",
  "x": 78,
  "y": 98.1,
  "描述": "靠近海边沙滩向南方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n79",
  "名称": "路口",
  "x": 67.9,
  "y": 93,
  "描述": "定魂医院西南角，中出大学东南角夹缝的路口\n靠近城市南部边缘",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n80",
  "名称": "双入口路口",
  "x": 67.9,
  "y": 86.1,
  "描述": "于定魂医院与中出大学夹缝间的十字路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n81",
  "名称": "路口",
  "x": 65.8,
  "y": 75.1,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n82",
  "名称": "路口",
  "x": 76.7,
  "y": 92.9,
  "描述": "定魂医院东南角靠近东部海边沙滩的出城公路路口\n靠近城市南部边缘",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n83",
  "名称": "定魂医院东大门",
  "x": 74.1,
  "y": 82.1,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n84",
  "名称": "路口",
  "x": 71.8,
  "y": 72.4,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n85",
  "名称": "定魂医院北大门",
  "x": 69,
  "y": 73.7,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n86",
  "名称": "中出大学北大门",
  "x": 62.8,
  "y": 75.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n87",
  "名称": "路口",
  "x": 60.9,
  "y": 75.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n88",
  "名称": "开阳河边",
  "x": 56.9,
  "y": 82,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n89",
  "名称": "希望沙滩",
  "x": 74.2,
  "y": 70.7,
  "描述": "环境优美的沙滩，据说日出时在这里表白绝对可以成功",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n90",
  "名称": "开阳河边",
  "x": 56.9,
  "y": 85.2,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n91",
  "名称": "开阳河边",
  "x": 56.2,
  "y": 85.3,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n92",
  "名称": "路口",
  "x": 54.3,
  "y": 85.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n95",
  "名称": "路口",
  "x": 60.9,
  "y": 69.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n96",
  "名称": "路口",
  "x": 62.8,
  "y": 69.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n97",
  "名称": "路口",
  "x": 62.8,
  "y": 72,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n98",
  "名称": "路口",
  "x": 60.9,
  "y": 72,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n99",
  "名称": "路口",
  "x": 58.4,
  "y": 72,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n100",
  "名称": "路口",
  "x": 58.7,
  "y": 69.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n101",
  "名称": "路口",
  "x": 65.3,
  "y": 69.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n102",
  "名称": "路口",
  "x": 65.4,
  "y": 71.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n103",
  "名称": "开阳河边",
  "x": 56.9,
  "y": 72.1,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n104",
  "名称": "开阳河边",
  "x": 56.9,
  "y": 69.1,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n105",
  "名称": "路口",
  "x": 68.1,
  "y": 70.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n106",
  "名称": "路口",
  "x": 67.8,
  "y": 67.9,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n107",
  "名称": "小巷",
  "x": 68.9,
  "y": 67.7,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n108",
  "名称": "路口",
  "x": 70.8,
  "y": 68.2,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n109",
  "名称": "路口",
  "x": 69.3,
  "y": 69.3,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n110",
  "名称": "定魂医院南大门",
  "x": 72.1,
  "y": 92.9,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n111",
  "名称": "中出大学南大门",
  "x": 62,
  "y": 92.8,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n112",
  "名称": "路口",
  "x": 50.8,
  "y": 80.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n113",
  "名称": "路口",
  "x": 50.6,
  "y": 85.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n114",
  "名称": "路口",
  "x": 69.8,
  "y": 64.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n115",
  "名称": "路口",
  "x": 65.1,
  "y": 66.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n116",
  "名称": "路口",
  "x": 59.1,
  "y": 66.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n117",
  "名称": "路口",
  "x": 67.3,
  "y": 65.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n118",
  "名称": "路口",
  "x": 62.8,
  "y": 66.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n119",
  "名称": "路口",
  "x": 60.9,
  "y": 66.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n120",
  "名称": "河间地大草坪",
  "x": 57.7,
  "y": 63.6,
  "描述": "位于开阳河和摇光溪间的大草坪，环境优美，是附近的约会圣地",
  "dm描述": "位于河边，灾殃“霆将”后期有概率出没",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n121",
  "名称": "路口",
  "x": 54.6,
  "y": 64.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n122",
  "名称": "路口",
  "x": 52.8,
  "y": 62.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n123",
  "名称": "路口",
  "x": 49.8,
  "y": 65.1,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n124",
  "名称": "路口",
  "x": 48.5,
  "y": 63.5,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n125",
  "名称": "路口",
  "x": 47,
  "y": 61.8,
  "描述": "城市南部大型居民区与天玑渠间的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n126",
  "名称": "路口",
  "x": 51.6,
  "y": 61.2,
  "描述": "城市南部大型居民区的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n127",
  "名称": "路口",
  "x": 50.3,
  "y": 59.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n128",
  "名称": "路口",
  "x": 48.8,
  "y": 58,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n34",
  "名称": "路口",
  "x": 50.9,
  "y": 72.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n129",
  "名称": "路口",
  "x": 69.5,
  "y": 75.8,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n130",
  "名称": "路口",
  "x": 70.3,
  "y": 79.4,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n131",
  "名称": "定魂医院中心路口",
  "x": 71.4,
  "y": 83.9,
  "描述": "",
  "dm描述": "感染初期北部有警察前来镇压混乱，小概率可发现配备枪支的尸体",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n132",
  "名称": "路口",
  "x": 72,
  "y": 91,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n133",
  "名称": "路口",
  "x": 71.7,
  "y": 86.1,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n134",
  "名称": "路口",
  "x": 58.4,
  "y": 85.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n135",
  "名称": "路口",
  "x": 49.1,
  "y": 75.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n136",
  "名称": "农家白酒厂",
  "x": 52.6,
  "y": 78,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n137",
  "名称": "温澜卷烟厂",
  "x": 48.9,
  "y": 82.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n138",
  "名称": "屠宰场",
  "x": 48.9,
  "y": 87.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n139",
  "名称": "皮革厂",
  "x": 46.1,
  "y": 87.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n140",
  "名称": "建材厂",
  "x": 52.4,
  "y": 87.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n141",
  "名称": "唐太宗制糖厂",
  "x": 55.1,
  "y": 77.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n142",
  "名称": "服装厂",
  "x": 48.8,
  "y": 91,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n36"
 },
 {
  "节点ID": "n143",
  "名称": "路口",
  "x": 29.1,
  "y": 81.3,
  "描述": "城市边缘临近丘陵的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n144",
  "名称": "路口",
  "x": 34.6,
  "y": 76.1,
  "描述": "温澜西南部临近廉贞岭的边缘路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n145",
  "名称": "路口",
  "x": 40.7,
  "y": 67,
  "描述": "温澜西南部临近廉贞岭的边缘路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n146",
  "名称": "公路",
  "x": 38.5,
  "y": 71.4,
  "描述": "温澜西南部临近廉贞岭的边缘公路",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n147",
  "名称": "山道",
  "x": 28.7,
  "y": 73.1,
  "描述": "由山脊爬上廉贞岭的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n148",
  "名称": "山道",
  "x": 29.8,
  "y": 67.3,
  "描述": "由山脊爬上廉贞岭的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n149",
  "名称": "山道",
  "x": 38.6,
  "y": 60.1,
  "描述": "由山脊爬上廉贞岭的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n150",
  "名称": "路口",
  "x": 41.4,
  "y": 64.9,
  "描述": "温澜西南部临近廉贞岭的边缘路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n151",
  "名称": "路口",
  "x": 45.7,
  "y": 53.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n152",
  "名称": "路口",
  "x": 36.1,
  "y": 80.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n153",
  "名称": "山道",
  "x": 39.6,
  "y": 53,
  "描述": "由山脊爬上廉贞岭的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n154",
  "名称": "阿敏服装店",
  "x": 57.6,
  "y": 70.5,
  "描述": "开阳河东边的一家独立服装店",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n155",
  "名称": "警察局",
  "x": 67,
  "y": 72.6,
  "描述": "温澜市南部市区的小警局",
  "dm描述": "枪弹库内配有枪支和子弹，正常手段无法打开",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n93",
  "名称": "工地",
  "x": 40.3,
  "y": 89.1,
  "描述": "位于轻工业园区西侧，居民区南方的工地，火热建造中",
  "dm描述": "因感染爆发散落着大量工具和建材\n占地约10公顷，后期可孕育两只灾殃",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n94",
  "名称": "图书馆之梦",
  "x": 54.3,
  "y": 61.9,
  "描述": "铺有令人安心绿色地毯的超大型古典图书馆，内有丰富书籍",
  "dm描述": "因无人光顾，感染者极少，幸存者也不认为有探索价值\n这里还存放着中医药材图鉴和求生类书籍\n地毯下有隐藏的暗室，内有隐藏书架（后期剧情使用）",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n156",
  "名称": "奶龙乐园",
  "x": 57.9,
  "y": 56.4,
  "描述": "温澜市中部无人不知的大型游乐场，分别被摇光溪和开阳河包围\n吉祥物是一只黄色圆润恐龙，喜欢做出搞怪表情",
  "dm描述": "占地约20公顷，后期可供养4只灾殃游荡",
  "区域": "灰霾区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n157",
  "名称": "电影院",
  "x": 59.3,
  "y": 30.6,
  "描述": "市中心的一家电影院",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n158",
  "名称": "太平百货",
  "x": 64.4,
  "y": 26.3,
  "描述": "处于全市最核心位置的超大商超，能买到除管制物品外的几乎所有物品",
  "dm描述": "商业最繁荣的位置，人口密集，是全市感染程度最高的地区",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n159",
  "名称": "小诊所",
  "x": 68.5,
  "y": 68.7,
  "描述": "海边城市内的小诊所",
  "dm描述": "因为爆发初期患者聚集，所以危险度高\n并没有太多专用药物，只有各类常备药品",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n160",
  "名称": "警察局",
  "x": 56.4,
  "y": 41.1,
  "描述": "负责管理温澜市中部市区的警察局，与银行隔了一个街道",
  "dm描述": "枪弹库内配有枪支和子弹，正常手段无法打开",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n161",
  "名称": "诊所",
  "x": 65.8,
  "y": 53.1,
  "描述": "温澜市东部市区内的一间诊所",
  "dm描述": "因为爆发初期患者聚集，所以危险度高\n并没有太多专用药物，只有各类常备药品",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n162",
  "名称": "诊所",
  "x": 60.5,
  "y": 24.9,
  "描述": "市中心的一家大诊所",
  "dm描述": "因为临近核心商业街，爆发初期患者聚集，危险度极高\n药品种类丰富，但不如正规医院",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n163",
  "名称": "药店",
  "x": 53.8,
  "y": 31.1,
  "描述": "市中心边缘的一家大型药店",
  "dm描述": "因为爆发初期患者聚集，危险度高\n药品种类丰富，但不如正规医院",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n164",
  "名称": "五金店",
  "x": 62,
  "y": 54.8,
  "描述": "温澜市中部市区内的一家五金店，有大量工具出售",
  "dm描述": "有射钉枪存放",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n165",
  "名称": "长沙人刀具店",
  "x": 62.3,
  "y": 32.3,
  "描述": "市中心的一家刀剑店，刀剑品质优异，据说老板是锻刀大赛评委",
  "dm描述": "是全市为数不多可获得杀伤类大型刀剑的地方",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n166",
  "名称": "动物园",
  "x": 52.5,
  "y": 35.3,
  "描述": "市区边缘的一家动物园，动物种类丰富，临近河边。",
  "dm描述": "动物大多在初期就被感染并逃出了，附近有各种各样的凶搏出没",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n167",
  "名称": "哈基米猫罐厂",
  "x": 47.8,
  "y": 19.8,
  "描述": "位于市区西北侧的猫罐头厂，主要借助北方的钢材加工厂生产，并依托相邻的天璇河运输",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n168",
  "名称": "警察局",
  "x": 69.2,
  "y": 34.9,
  "描述": "中心市区面向市区公园的大警察局",
  "dm描述": "枪弹库内配有枪支和子弹，正常手段无法打开",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n169",
  "名称": "修心箭馆",
  "x": 70.3,
  "y": 27.2,
  "描述": "中心市区附近的一家小箭馆",
  "dm描述": "有多把现代弓和大量现代箭矢",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n170",
  "名称": "射击场",
  "x": 65.2,
  "y": 31.3,
  "描述": "中心市区的一家专业靶场",
  "dm描述": "存放有大量枪支弹药，也是全市唯一可以获得珍贵比赛级减装药铜弹头子弹的地方",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n171",
  "名称": "银行",
  "x": 59.3,
  "y": 40.1,
  "描述": "温澜市中部市区内的一所银行",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n172",
  "名称": "超市",
  "x": 51.8,
  "y": 58.8,
  "描述": "一家大型超市，有大量的生活用品出售",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n173",
  "名称": "水族馆",
  "x": 63.8,
  "y": 59.5,
  "描述": "温澜市中部的一家大型水族馆，以超大的水箱和模拟的海底隧道而出名",
  "dm描述": "因为感染爆发时正好在歇业，所以几乎没有感染者\n水族馆里的大型鱼类会因为殃尘而感染，而小型鱼类却不会。感染鱼类凭借着同类相食和光合作用长期生存着\n感染后的水族馆有种诡异的魅力，巨大水箱内游动着半边腐烂的诡异鱼类，水草被替换为了灰色的菌丝，有种梦幻的美丽",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n174",
  "名称": "乃哇学校",
  "x": 59.1,
  "y": 50,
  "描述": "位于市区中部中小学一体的大型九年一贯制学校",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n175",
  "名称": "八足超市",
  "x": 61.9,
  "y": 73.6,
  "描述": "中出大学北部的超市",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n176",
  "名称": "五金店",
  "x": 45.3,
  "y": 81.5,
  "描述": "位于居民区东南侧与轻工业园西北侧之间的五金店",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n177",
  "名称": "政府东大楼",
  "x": 64.2,
  "y": 44.5,
  "描述": "温澜市中部市区内政府办公区的东部大楼\n位于天权川南岸",
  "dm描述": "这里是少数温澜市地图的获得点之一",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n178",
  "名称": "政府西大楼",
  "x": 60.8,
  "y": 42.8,
  "描述": "温澜市中部市区内政府办公区的西部大楼\n处于开阳河东岸与天权川南岸之间",
  "dm描述": "这里是少数温澜市地图的获得点之一",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n179",
  "名称": "文具店",
  "x": 55.3,
  "y": 73.6,
  "描述": "面向龙乃中学，背靠开阳河的小文具店，主要面向学生",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n180",
  "名称": "超市",
  "x": 40.4,
  "y": 70.2,
  "描述": "温澜西南部临近廉贞岭，背靠天玑渠的边缘超市",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n181",
  "名称": "超市",
  "x": 67.5,
  "y": 58.6,
  "描述": "温澜市东部市区内的一家大型超市，有大量的生活用品出售",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n182",
  "名称": "菜市场",
  "x": 47.2,
  "y": 77.2,
  "描述": "位于居民区东南侧与轻工业园西北侧之间的菜市场",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n183",
  "名称": "书店",
  "x": 61.6,
  "y": 57.9,
  "描述": "温澜市中部的一家书店，生意惨淡",
  "dm描述": "因无人光顾，感染者极少，幸存者也不认为有探索价值\n但这里也是少数温澜市地图的获得点之一\n这里还存放着中医药材图鉴和求生类书籍",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n184",
  "名称": "少县小吃",
  "x": 49.5,
  "y": 67.6,
  "描述": "一家熟悉的小吃店，在全国都有连锁店\n位于居民区东侧与龙乃中学西侧",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n185",
  "名称": "酒店",
  "x": 48.7,
  "y": 60.9,
  "描述": "位于居民区北部的大酒店，配备了各种高级设施\n还有面向情侣的情趣房间",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n186",
  "名称": "力斯来斯专卖店",
  "x": 63.9,
  "y": 68.1,
  "描述": "临近摇光溪南岸的高级跑车专卖店",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n187",
  "名称": "蜜穴冰城",
  "x": 54,
  "y": 49.9,
  "描述": "西部市区面向天玑渠东岸公路的饮品店，吉祥物是一个雪人",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n188",
  "名称": "一醉方休网吧",
  "x": 60,
  "y": 68,
  "描述": "温澜市最混乱的网吧，门口常年堆着各种鬼火摩托车",
  "dm描述": "内有大量烟酒槟榔",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n189",
  "名称": "齐齐哈尔烤肉",
  "x": 66.2,
  "y": 47.1,
  "描述": "温澜市东部市区内的烤肉店，背对着政府大楼\n吉祥物是一只捧腹大笑的黄色圆润恐龙",
  "dm描述": "店后厨有大量燃料堆积",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n190",
  "名称": "花生二手车",
  "x": 66.5,
  "y": 67.5,
  "描述": "临近摇光溪南岸的二手车市场",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n191",
  "名称": "化石加油站",
  "x": 69.9,
  "y": 71,
  "描述": "温澜南部沿海公路边上的加油站",
  "dm描述": "储备有大量燃油",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n192",
  "名称": "阿诺健身房",
  "x": 67.3,
  "y": 51,
  "描述": "温澜市东部市区内的健身房，店主的脑袋尖尖的",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n193",
  "名称": "第八公厕",
  "x": 43.5,
  "y": 56.4,
  "描述": "曾被评为全市最丑的旱厕",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n194",
  "名称": "科技馆",
  "x": 63.5,
  "y": 51.8,
  "描述": "温澜市中心市区内的一家大型科技馆，分为现代区和古代区两部分",
  "dm描述": "占地5公顷，后期可供养一只灾殃占据\n现代区有的重要物资有：\n航天器中的钛合金废料和精密金属\n各类柴油汽油发电机\n高纯度化学品\n……\n古代区的重要物资有：\n中国传统盔甲\n传统弓\n……",
  "区域": "暗雾区",
  "大小": "大",
  "父节点ID": null
 },
 {
  "节点ID": "n195",
  "名称": "化石加油站",
  "x": 56.6,
  "y": 25.4,
  "描述": "中心市区边缘的加油站",
  "dm描述": "有大量燃油储存",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n196",
  "名称": "体育场",
  "x": 53.7,
  "y": 56.5,
  "描述": "开阳河边上的一座大型体育场，包含各类运动场地，有着全市最大的恒温泳池",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n197",
  "名称": "钩牌运动鞋专卖店",
  "x": 56.4,
  "y": 45.7,
  "描述": "温澜市中部偏西边缘市区的一家鞋店，是国际大品牌\n背对着开阳河",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n198",
  "名称": "鹿头咖啡店",
  "x": 52.9,
  "y": 51.8,
  "描述": "西部市区面向天玑渠东岸公路的咖啡店，标志是一个鹿头",
  "dm描述": "店内有大量储存完好的咖啡豆",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n199",
  "名称": "农副产品批发市场",
  "x": 49.2,
  "y": 51.1,
  "描述": "米诺陶斯养殖场边上的批发市场，主要售卖牛奶、黄油等副产品",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n200",
  "名称": "消防站",
  "x": 57.6,
  "y": 73.4,
  "描述": "开阳河东边的消防站",
  "dm描述": "配有消防斧、电锯、防毒面罩等重要器材",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n201",
  "名称": "自来水厂",
  "x": 53.4,
  "y": 24.9,
  "描述": "市中心边缘的大型自来水厂，临近天璇河南岸",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n202",
  "名称": "消防站",
  "x": 68,
  "y": 43.4,
  "描述": "温澜东部沿海市区的消防站，正对着港口",
  "dm描述": "配有消防斧、电锯、防毒面罩等重要器材",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n203",
  "名称": "消防站",
  "x": 67.4,
  "y": 21.8,
  "描述": "中心市区的大消防站",
  "dm描述": "配有消防斧、电锯、防毒面罩等重要器材",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n204",
  "名称": "体育中心",
  "x": 60.8,
  "y": 23.1,
  "描述": "市中心的体育中心，包含各类运动场地",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n205",
  "名称": "广播电视台",
  "x": 54.9,
  "y": 43.6,
  "描述": "位于温澜市中部偏西的边缘市区，距离廉贞岭山顶信号发射台较近\n可用来向全市广播",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n206",
  "名称": "冷链物流基地",
  "x": 70,
  "y": 45.5,
  "描述": "海边的大型冷链物流基地",
  "dm描述": "现因停电而腐烂发臭，有大量虫子滋生",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n207",
  "名称": "危险品仓库",
  "x": 46.5,
  "y": 11.5,
  "描述": "位于城市最北方重工业区的危险品仓库，主要为北方的钢材加工厂和橡胶厂存放化学用品",
  "dm描述": "内涵腐蚀性化学品、易燃与助燃气体、易燃与活性金属、润滑油、液压油、切削液和部分有毒物质",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n208",
  "名称": "钢材加工厂",
  "x": 46.8,
  "y": 8.4,
  "描述": "位于城市最北方重工业区的钢材加工厂，面向铁路，背靠天璇河",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n209",
  "名称": "居民区",
  "x": 42.6,
  "y": 77.9,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n210",
  "名称": "航运港口",
  "x": 49.3,
  "y": 14.8,
  "描述": "位于城市最北方重工业区的航运港口，位于天璇河的北岸，主要进行大宗货物的运输",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n211",
  "名称": "航运港口",
  "x": 60.7,
  "y": 13.8,
  "描述": "位于城市最北方重工业区的航运港口，背靠铁路，位于天璇河的北岸，主要进行大宗货物的运输",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n212",
  "名称": "服装店",
  "x": 65.5,
  "y": 55.7,
  "描述": "温澜市东部市区内的一家繁荣的服装店，从户外服装到情趣内衣应有尽有",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n213",
  "名称": "兵击俱乐部",
  "x": 70.7,
  "y": 23.2,
  "描述": "中心市区东北方夹缝中的小俱乐部，是全市唯一的历史武术格斗俱乐部",
  "dm描述": "存放有全套的兵击防具，可完全覆盖全身，灵活性也还尚可",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n214",
  "名称": "向日葵田",
  "x": 30.9,
  "y": 16.4,
  "描述": "大片灿烂的向日葵田，被打理的极为精致",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n215",
  "名称": "向日葵小屋",
  "x": 29.7,
  "y": 19.2,
  "描述": "向日葵田中间的温馨木制小屋，被人整理地井井有条，但不知主人去向",
  "dm描述": "屋内书架上存放有童话《格林童话》",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n216",
  "名称": "古寺",
  "x": 36.9,
  "y": 56.6,
  "描述": "廉贞岭山顶的古寺，因能俯瞰整个市区而成了网红打卡点",
  "dm描述": "感染者较少，但在高处容易被山下的灾殃“贯魁”投掷石块攻击",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n13"
 },
 {
  "节点ID": "n217",
  "名称": "信号发射塔",
  "x": 34.5,
  "y": 58.7,
  "描述": "廉贞岭山顶隶属于广播电视台的发射台，可用来向全市广播",
  "dm描述": "感染者较少，但在高处容易被山下的灾殃“贯魁”投掷石块攻击\n有信号枪存放",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n13"
 },
 {
  "节点ID": "n218",
  "名称": "气象站",
  "x": 34.8,
  "y": 27.9,
  "描述": "位于市区西侧，巨门山顶的气象站",
  "dm描述": "有信号枪存放",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n10"
 },
 {
  "节点ID": "n219",
  "名称": "居住区",
  "x": 32,
  "y": 63,
  "描述": "廉贞岭山顶供供发射台工作人员休息的居住房屋",
  "dm描述": "感染者较少，但在高处容易被山下的灾殃“贯魁”投掷石块攻击\n因为远离人烟，有丰富的储藏食物",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n13"
 },
 {
  "节点ID": "n220",
  "名称": "居住区",
  "x": 39.4,
  "y": 27.8,
  "描述": "巨门山顶气象站工作人员的居住区",
  "dm描述": "因为远离人烟有丰富的储藏食物",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n10"
 },
 {
  "节点ID": "n221",
  "名称": "机车库",
  "x": 70.2,
  "y": 8,
  "描述": "位于城市最北方重工业区铁路的机车库",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n222",
  "名称": "火车站",
  "x": 75.5,
  "y": 10.3,
  "描述": "位于城市最北方重工业区铁路的火车站，主要用于大宗货物运输",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n223",
  "名称": "装货卸货区",
  "x": 73.8,
  "y": 12.9,
  "描述": "位于城市最北方重工业区铁路的装货卸货区，有大量的大宗货物堆积",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n224",
  "名称": "危险品仓库",
  "x": 77,
  "y": 14.1,
  "描述": "位于城市最北方重工业区铁路边的危险品仓库",
  "dm描述": "存有爆炸品、压缩气体和液化气体、易燃液体、腐蚀品",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n225",
  "名称": "储煤场",
  "x": 68.5,
  "y": 12.5,
  "描述": "位于城市最北方重工业区铁路的储煤场，有海量煤炭堆积",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n226",
  "名称": "橡胶厂",
  "x": 50.8,
  "y": 13.6,
  "描述": "位于城市最北方重工业区的橡胶厂，面向铁路，背靠天璇河",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n227",
  "名称": "海关大楼",
  "x": 74.4,
  "y": 61.2,
  "描述": "温澜市东部港口的海关大楼",
  "dm描述": "为防止武装走私犯而配有枪支",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n228",
  "名称": "教学区",
  "x": 60.3,
  "y": 87.4,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n37"
 },
 {
  "节点ID": "n229",
  "名称": "运动区",
  "x": 66.6,
  "y": 89.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n37"
 },
 {
  "节点ID": "n230",
  "名称": "生活区",
  "x": 63.7,
  "y": 90.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n37"
 },
 {
  "节点ID": "n231",
  "名称": "试验区",
  "x": 65.6,
  "y": 79.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n37"
 },
 {
  "节点ID": "n232",
  "名称": "图书馆",
  "x": 63.9,
  "y": 81.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n37"
 },
 {
  "节点ID": "n233",
  "名称": "后勤区",
  "x": 60.1,
  "y": 78.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n37"
 },
 {
  "节点ID": "n234",
  "名称": "住院楼",
  "x": 69.9,
  "y": 89.1,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n235",
  "名称": "门诊楼",
  "x": 69.2,
  "y": 82.4,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n236",
  "名称": "外科楼",
  "x": 73.8,
  "y": 90.7,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n237",
  "名称": "内科楼",
  "x": 73,
  "y": 84.6,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n238",
  "名称": "中医楼",
  "x": 71.9,
  "y": 78.7,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n239",
  "名称": "后勤楼",
  "x": 67.5,
  "y": 76.9,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "中",
  "父节点ID": "n38"
 },
 {
  "节点ID": "n240",
  "名称": "路口",
  "x": 62.1,
  "y": 88.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n241",
  "名称": "路口",
  "x": 63.9,
  "y": 84.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n242",
  "名称": "路口",
  "x": 60.8,
  "y": 82.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n243",
  "名称": "试验区入口",
  "x": 64.9,
  "y": 80.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n244",
  "名称": "路口",
  "x": 62.8,
  "y": 78.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n245",
  "名称": "路口",
  "x": 66.1,
  "y": 86.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n246",
  "名称": "后勤区入口",
  "x": 61.3,
  "y": 79.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n247",
  "名称": "图书馆入口",
  "x": 64.8,
  "y": 82.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n248",
  "名称": "家",
  "x": 55.1,
  "y": 69.7,
  "描述": "熟悉的家，西面对着龙乃学校，东面对着开阳河",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n249",
  "名称": "路口",
  "x": 52.5,
  "y": 85.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n250",
  "名称": "路口",
  "x": 48.8,
  "y": 85.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n251",
  "名称": "路口",
  "x": 46.3,
  "y": 85.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n252",
  "名称": "路口",
  "x": 50.6,
  "y": 90.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n253",
  "名称": "路口",
  "x": 54.3,
  "y": 77.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n254",
  "名称": "路口",
  "x": 50.8,
  "y": 78,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n255",
  "名称": "路口",
  "x": 49,
  "y": 80.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n256",
  "名称": "路口",
  "x": 46.4,
  "y": 76.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n257",
  "名称": "路口",
  "x": 44.6,
  "y": 80.3,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n258",
  "名称": "路口",
  "x": 38.3,
  "y": 90.6,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n259",
  "名称": "路口",
  "x": 50.2,
  "y": 68.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n260",
  "名称": "路口",
  "x": 54.3,
  "y": 73.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n261",
  "名称": "路口",
  "x": 54.3,
  "y": 69.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n262",
  "名称": "路口",
  "x": 47.9,
  "y": 59.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n263",
  "名称": "路口",
  "x": 53.7,
  "y": 63.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n264",
  "名称": "超市",
  "x": 52.2,
  "y": 73.3,
  "描述": "龙乃中学正对面的超市",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n265",
  "名称": "路口",
  "x": 58.4,
  "y": 73.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n266",
  "名称": "路口",
  "x": 58.5,
  "y": 70.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n267",
  "名称": "路口",
  "x": 60,
  "y": 69.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n268",
  "名称": "路口",
  "x": 61.9,
  "y": 75.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n269",
  "名称": "路口",
  "x": 63.9,
  "y": 66.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n270",
  "名称": "路口",
  "x": 66.2,
  "y": 66,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n271",
  "名称": "路口",
  "x": 71.3,
  "y": 70.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n272",
  "名称": "警局门口",
  "x": 65.6,
  "y": 73.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n273",
  "名称": "路口",
  "x": 39.6,
  "y": 69.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n274",
  "名称": "路口",
  "x": 44.2,
  "y": 57.3,
  "描述": "温澜西南部临近廉贞岭的边缘路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n275",
  "名称": "草料厂",
  "x": 44,
  "y": 60.8,
  "描述": "位于廉贞岭东边，天玑渠西边的草料场\n主要服务于北方的米诺陶斯养殖场",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n276",
  "名称": "路口",
  "x": 43.2,
  "y": 60.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n277",
  "名称": "路口",
  "x": 47.5,
  "y": 50.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n278",
  "名称": "路口",
  "x": 48.4,
  "y": 49.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n279",
  "名称": "路口",
  "x": 49.3,
  "y": 48.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n280",
  "名称": "路口",
  "x": 44.4,
  "y": 48.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n281",
  "名称": "路口",
  "x": 41,
  "y": 44.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n282",
  "名称": "路口",
  "x": 47.4,
  "y": 40.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n283",
  "名称": "路口",
  "x": 53.5,
  "y": 43.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n284",
  "名称": "路口",
  "x": 36.8,
  "y": 47.1,
  "描述": "位于天枢泊与廉贞岭之间的偏僻公路，周围偶尔有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n285",
  "名称": "公路",
  "x": 35.2,
  "y": 49.8,
  "描述": "位于天枢泊与廉贞岭之间的偏僻公路，周围偶尔有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n286",
  "名称": "公路",
  "x": 32.6,
  "y": 51.1,
  "描述": "位于天枢泊与廉贞岭之间的偏僻公路，周围偶尔有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n287",
  "名称": "公路",
  "x": 29.9,
  "y": 54.9,
  "描述": "位于天枢泊与廉贞岭之间的偏僻公路，周围偶尔有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n288",
  "名称": "公路",
  "x": 27.2,
  "y": 57.1,
  "描述": "位于天枢泊与廉贞岭之间的偏僻公路，周围偶尔有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n289",
  "名称": "路口",
  "x": 22.7,
  "y": 63.9,
  "描述": "远离城市位于丘陵中的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n290",
  "名称": "谷仓",
  "x": 43.5,
  "y": 44.3,
  "描述": "养殖场的谷仓",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n291",
  "名称": "路口",
  "x": 42.8,
  "y": 46.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n292",
  "名称": "山道",
  "x": 33.4,
  "y": 54.3,
  "描述": "由山脊爬上廉贞岭的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n293",
  "名称": "路口",
  "x": 25,
  "y": 73.2,
  "描述": "位于廉贞岭与武曲坡之间的偏僻公路，远离市区，周围没有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n294",
  "名称": "小路",
  "x": 26.7,
  "y": 83.1,
  "描述": "通往黑岩监狱，远离市区的小路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n295",
  "名称": "小路",
  "x": 24.2,
  "y": 87.2,
  "描述": "通往黑岩监狱，远离市区的小路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n296",
  "名称": "小路",
  "x": 20.2,
  "y": 91,
  "描述": "通往黑岩监狱，远离市区的小路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n297",
  "名称": "小路",
  "x": 16.8,
  "y": 93.3,
  "描述": "远离市区的小路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n27",
  "名称": "路口",
  "x": 15.7,
  "y": 71.3,
  "描述": "远离城市位于丘陵中的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n298",
  "名称": "出城西路",
  "x": 9.4,
  "y": 78.7,
  "描述": "向西方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n299",
  "名称": "公路",
  "x": 21.2,
  "y": 56.6,
  "描述": "远离城市位于丘陵中的公路，周围几乎没有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n300",
  "名称": "公路",
  "x": 20.9,
  "y": 50.5,
  "描述": "远离城市位于丘陵中的公路，周围几乎没有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n301",
  "名称": "公路",
  "x": 21.4,
  "y": 44.6,
  "描述": "远离城市位于丘陵中的公路，周围几乎没有房屋",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n302",
  "名称": "小径",
  "x": 14.4,
  "y": 55,
  "描述": "远离城市位于丘陵深处的小径，周围没有房屋，通向看火人瞭望塔",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n303",
  "名称": "看火人的花田",
  "x": 10.8,
  "y": 49.6,
  "描述": "看火人种植的大片花海",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n304",
  "名称": "小径",
  "x": 14.4,
  "y": 44.2,
  "描述": "远离城市位于丘陵深处的小径，周围没有房屋，通向看火人瞭望塔",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n305",
  "名称": "廉贞小镇",
  "x": 34.3,
  "y": 73.2,
  "描述": "在廉贞岭山脚与天玑渠间细长空地上建起的小镇，在市区西侧",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n306",
  "名称": "浣能村出城公路",
  "x": 9.2,
  "y": 24.6,
  "描述": "浣能村边上向西离开温澜的公路",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n307",
  "名称": "东侧农田",
  "x": 20.6,
  "y": 27.5,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n29"
 },
 {
  "节点ID": "n308",
  "名称": "西侧农田",
  "x": 11.8,
  "y": 22.9,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n29"
 },
 {
  "节点ID": "n309",
  "名称": "浣能村聚居地",
  "x": 16.7,
  "y": 25.3,
  "描述": "浣能村中心的聚居地，算是比较大的村子",
  "dm描述": "外人极难获得村民信任",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n29"
 },
 {
  "节点ID": "n310",
  "名称": "路口",
  "x": 13.2,
  "y": 27.3,
  "描述": "远离城市位于浣能村边上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n311",
  "名称": "路口",
  "x": 19.5,
  "y": 31.9,
  "描述": "远离城市位于浣能村边上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n312",
  "名称": "路口",
  "x": 23.7,
  "y": 28.6,
  "描述": "远离城市位于浣能村边上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n313",
  "名称": "路口",
  "x": 25.4,
  "y": 20.3,
  "描述": "贪婪峰与巨门山之间的山谷公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n314",
  "名称": "小道",
  "x": 12.3,
  "y": 32.1,
  "描述": "位于禄存丘山脚的小道，连接浣能村与溪流",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n315",
  "名称": "小道",
  "x": 10.5,
  "y": 36.7,
  "描述": "浣能村村民在禄存丘山脚溪流的取水点",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n316",
  "名称": "路口",
  "x": 15.8,
  "y": 29.4,
  "描述": "远离城市位于浣能村边上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n317",
  "名称": "山道",
  "x": 27.9,
  "y": 29.4,
  "描述": "由山脊爬上巨门山的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n318",
  "名称": "山道",
  "x": 32.4,
  "y": 29.6,
  "描述": "由山脊爬上巨门山的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n319",
  "名称": "巨门山鞍部",
  "x": 36.8,
  "y": 28.6,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n320",
  "名称": "山道",
  "x": 36.8,
  "y": 31.8,
  "描述": "由山脊爬上巨门山的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n321",
  "名称": "山道",
  "x": 37,
  "y": 37.2,
  "描述": "由山脊爬上巨门山的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n322",
  "名称": "山道",
  "x": 42.2,
  "y": 28.9,
  "描述": "连接巨门山上气象站居住区与观景台的山道",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n323",
  "名称": "山道",
  "x": 40.6,
  "y": 24,
  "描述": "由山脊爬上巨门山的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n324",
  "名称": "山道",
  "x": 41.4,
  "y": 20.1,
  "描述": "由山脊爬上巨门山的蜿蜒山路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n325",
  "名称": "路口",
  "x": 28.1,
  "y": 37.1,
  "描述": "位于天枢泊与巨门山之间的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n326",
  "名称": "路口",
  "x": 36,
  "y": 41.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n327",
  "名称": "路口",
  "x": 40.4,
  "y": 40.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n328",
  "名称": "观景台",
  "x": 44.8,
  "y": 30,
  "描述": "巨门山山腰的大型观景台配备了固定望远镜，可直观俯视市区的景观",
  "dm描述": "感染者较少，但在高处容易被山下的灾殃“贯魁”投掷石块攻击",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n10"
 },
 {
  "节点ID": "n329",
  "名称": "公路",
  "x": 32,
  "y": 39.7,
  "描述": "位于天枢泊与巨门山之间的公路",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n330",
  "名称": "路口",
  "x": 28.7,
  "y": 15.3,
  "描述": "贪婪峰与巨门山之间的山谷公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n331",
  "名称": "钓鱼小屋",
  "x": 35.5,
  "y": 52.1,
  "描述": "位于廉贞岭北侧山脚与天枢泊水库之间的零散钓鱼小屋，是钓鱼爱好者的天堂",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n332",
  "名称": "钓鱼小屋",
  "x": 31.3,
  "y": 56.5,
  "描述": "位于廉贞岭北侧山脚与天枢泊水库之间的零散钓鱼小屋，是钓鱼爱好者的天堂",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n333",
  "名称": "热气球基地",
  "x": 73.6,
  "y": 74.1,
  "描述": "可以在沙滩上体验热气球的设施，最高可飞30米，是独特的体验",
  "dm描述": "玩家曾经来过体验",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n334",
  "名称": "路口",
  "x": 73,
  "y": 71.9,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n335",
  "名称": "路口",
  "x": 55.5,
  "y": 61.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n336",
  "名称": "路口",
  "x": 54.2,
  "y": 59.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n337",
  "名称": "路口",
  "x": 53,
  "y": 58,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n338",
  "名称": "路口",
  "x": 51.7,
  "y": 56.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n339",
  "名称": "路口",
  "x": 50.4,
  "y": 54.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n340",
  "名称": "路口",
  "x": 51.6,
  "y": 52.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n341",
  "名称": "路口",
  "x": 52.8,
  "y": 53.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n342",
  "名称": "路口",
  "x": 53.8,
  "y": 51.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n343",
  "名称": "路口",
  "x": 52.8,
  "y": 50.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n344",
  "名称": "路口",
  "x": 54,
  "y": 47.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n345",
  "名称": "路口",
  "x": 55.1,
  "y": 49.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n346",
  "名称": "河边路口",
  "x": 56.1,
  "y": 50.4,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n347",
  "名称": "河边路口",
  "x": 55.2,
  "y": 53.5,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n348",
  "名称": "河边小路",
  "x": 54.7,
  "y": 56.3,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n349",
  "名称": "路口",
  "x": 53.7,
  "y": 54.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n350",
  "名称": "路口",
  "x": 54.9,
  "y": 46.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n351",
  "名称": "路口",
  "x": 54.9,
  "y": 41.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n352",
  "名称": "路口",
  "x": 56.4,
  "y": 43.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n353",
  "名称": "路口",
  "x": 52.8,
  "y": 38.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n354",
  "名称": "路口",
  "x": 54.1,
  "y": 38,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n355",
  "名称": "路口",
  "x": 56.3,
  "y": 36,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n356",
  "名称": "路口",
  "x": 58,
  "y": 37.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n357",
  "名称": "路口",
  "x": 59,
  "y": 38.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n358",
  "名称": "开阳河边",
  "x": 56.6,
  "y": 48.1,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n359",
  "名称": "路口",
  "x": 53.4,
  "y": 49,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n360",
  "名称": "路口",
  "x": 52.2,
  "y": 51.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n361",
  "名称": "路口",
  "x": 51.1,
  "y": 58.1,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n362",
  "名称": "路口",
  "x": 60.4,
  "y": 39.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n363",
  "名称": "路口",
  "x": 58.4,
  "y": 39.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n364",
  "名称": "路口",
  "x": 58.1,
  "y": 45.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n365",
  "名称": "河边路口",
  "x": 56.8,
  "y": 51.2,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n366",
  "名称": "奶龙乐园西门",
  "x": 56,
  "y": 54.1,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n367",
  "名称": "路口",
  "x": 63,
  "y": 39.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n368",
  "名称": "路口",
  "x": 62.7,
  "y": 41.7,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n369",
  "名称": "路口",
  "x": 62,
  "y": 46,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n370",
  "名称": "路口",
  "x": 61.8,
  "y": 48.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n371",
  "名称": "路口",
  "x": 63.8,
  "y": 48.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n372",
  "名称": "路口",
  "x": 65.5,
  "y": 49,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n373",
  "名称": "路口",
  "x": 65.9,
  "y": 44.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n374",
  "名称": "路口",
  "x": 66.3,
  "y": 40.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n375",
  "名称": "路口",
  "x": 67.6,
  "y": 41.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n376",
  "名称": "路口",
  "x": 69.2,
  "y": 42.2,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n377",
  "名称": "路口",
  "x": 67.2,
  "y": 45.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n378",
  "名称": "路口",
  "x": 68.8,
  "y": 45.6,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n379",
  "名称": "路口",
  "x": 69,
  "y": 43.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n380",
  "名称": "路口",
  "x": 67,
  "y": 47.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n381",
  "名称": "路口",
  "x": 66.8,
  "y": 49.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n382",
  "名称": "路口",
  "x": 68.4,
  "y": 49.7,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n383",
  "名称": "路口",
  "x": 66.7,
  "y": 50.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n384",
  "名称": "路口",
  "x": 68.1,
  "y": 52.6,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n385",
  "名称": "路口",
  "x": 66.5,
  "y": 52.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n386",
  "名称": "路口",
  "x": 65.2,
  "y": 51.8,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n387",
  "名称": "路口",
  "x": 64.9,
  "y": 54.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n388",
  "名称": "路口",
  "x": 66.3,
  "y": 54.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n389",
  "名称": "路口",
  "x": 66.1,
  "y": 57.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n390",
  "名称": "路口",
  "x": 64.6,
  "y": 57.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n391",
  "名称": "路口",
  "x": 63.1,
  "y": 56.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n392",
  "名称": "路口",
  "x": 63.4,
  "y": 53.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n393",
  "名称": "路口",
  "x": 61.1,
  "y": 53.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n394",
  "名称": "路口",
  "x": 60.6,
  "y": 56,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n395",
  "名称": "奶龙乐园北门",
  "x": 58.4,
  "y": 52.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n396",
  "名称": "奶龙乐园东门",
  "x": 60.2,
  "y": 58.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n397",
  "名称": "路口",
  "x": 60.4,
  "y": 57.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n398",
  "名称": "路口",
  "x": 59.9,
  "y": 61,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n399",
  "名称": "路口",
  "x": 62.7,
  "y": 61.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n400",
  "名称": "路口",
  "x": 64.8,
  "y": 61.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n401",
  "名称": "路口",
  "x": 66.8,
  "y": 61.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n402",
  "名称": "路口",
  "x": 68.8,
  "y": 60,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n403",
  "名称": "路口",
  "x": 68,
  "y": 56.5,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n404",
  "名称": "路口",
  "x": 62.8,
  "y": 59.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n405",
  "名称": "路口",
  "x": 66.4,
  "y": 59.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n406",
  "名称": "路口",
  "x": 64.8,
  "y": 55.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n407",
  "名称": "路口",
  "x": 65.1,
  "y": 53,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n408",
  "名称": "路口",
  "x": 57.2,
  "y": 41.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n409",
  "名称": "路口",
  "x": 55.6,
  "y": 42.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n410",
  "名称": "路口",
  "x": 55.6,
  "y": 44.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n411",
  "名称": "奶龙乐园南门",
  "x": 55.8,
  "y": 57.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n412",
  "名称": "河边小路",
  "x": 56.7,
  "y": 61.1,
  "描述": "",
  "dm描述": "位于河边，灾殃“霆将”后期小概率出没",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n413",
  "名称": "路口",
  "x": 59.7,
  "y": 62.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n414",
  "名称": "路口",
  "x": 61.8,
  "y": 56.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n415",
  "名称": "路口",
  "x": 69.8,
  "y": 48.8,
  "描述": "温澜市东部沿海港口上的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n416",
  "名称": "港口堆场",
  "x": 69.9,
  "y": 58.1,
  "描述": "常年有大量五颜六色的集装箱堆积，旁边还配有大型龙门吊\n欢乐的开盲盒时间到了",
  "dm描述": "集装箱类似盲盒，内容物覆盖了除枪支外的所有资源",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n417",
  "名称": "路口",
  "x": 71.2,
  "y": 62.4,
  "描述": "温澜市东部沿海港口上的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n418",
  "名称": "路口",
  "x": 69.3,
  "y": 53,
  "描述": "温澜市东部沿海港口上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n420",
  "名称": "港区调度中心",
  "x": 72,
  "y": 31.4,
  "描述": "温澜东部面向海边的港区调度中心",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n421",
  "名称": "旧灯塔",
  "x": 74.1,
  "y": 44.8,
  "描述": "温澜市东部沿海港口上的老旧灯塔，风景绝美，已成为历史性建筑",
  "dm描述": "纪念厅内的书架上存放有《安徒生童话》",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n422",
  "名称": "路口",
  "x": 70.8,
  "y": 43.7,
  "描述": "温澜市东部沿海港口上的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n419",
  "名称": "市区公园",
  "x": 68,
  "y": 32.1,
  "描述": "中心市区附近的大型公园，有大片草原和一条小河流经，常有行人游玩",
  "dm描述": "5公顷大小，后期固定有一只灾殃“歌者”在其中游荡",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n423",
  "名称": "乃哇学校中学区",
  "x": 58.5,
  "y": 48,
  "描述": "乃哇学校的中学区",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n174"
 },
 {
  "节点ID": "n424",
  "名称": "乃哇学校小学区",
  "x": 60.5,
  "y": 49.1,
  "描述": "乃哇学校的小学区",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n174"
 },
 {
  "节点ID": "n425",
  "名称": "乃哇学校后勤区",
  "x": 59.9,
  "y": 52.1,
  "描述": "乃哇学校的食堂",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n174"
 },
 {
  "节点ID": "n426",
  "名称": "乃哇学校宿舍区",
  "x": 58.1,
  "y": 50.8,
  "描述": "乃哇学校的宿舍",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n174"
 },
 {
  "节点ID": "n427",
  "名称": "科技馆现代区",
  "x": 62.5,
  "y": 51,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n194"
 },
 {
  "节点ID": "n428",
  "名称": "科技馆古代区",
  "x": 64.5,
  "y": 51.3,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": "n194"
 },
 {
  "节点ID": "n429",
  "名称": "游乐园冒险区",
  "x": 57.9,
  "y": 59.3,
  "描述": "游乐园南部面向成人的区域",
  "dm描述": "主要设施有：\n过山车\n跳楼机\n鬼屋\n海盗船\n摩天轮\n等等",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n156"
 },
 {
  "节点ID": "n430",
  "名称": "游乐园卡通区",
  "x": 59.6,
  "y": 56.3,
  "描述": "游乐园内东北部面向亲子儿童的区域",
  "dm描述": "主要设施有：\n架空游览车\n旋转木马\n咖啡杯\n碰碰车\n卡丁车\n各类无动力设施等",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n156"
 },
 {
  "节点ID": "n431",
  "名称": "游乐园水上区",
  "x": 57.9,
  "y": 56.8,
  "描述": "游乐园中心的水上乐园区以水滑梯、激流勇、造浪池等水上项目为主",
  "dm描述": "水池附近在后期必然有一只“霆将”霸占",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n156"
 },
 {
  "节点ID": "n432",
  "名称": "游乐园表演区",
  "x": 57.2,
  "y": 53.3,
  "描述": "游乐园内西北部的剧场",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n156"
 },
 {
  "节点ID": "n433",
  "名称": "游乐园商业区",
  "x": 56.7,
  "y": 55.7,
  "描述": "游乐园西部商业化程度高的区域，出售大量奶龙纪念品",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": "n156"
 },
 {
  "节点ID": "n434",
  "名称": "路口",
  "x": 57.8,
  "y": 55.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n435",
  "名称": "路口",
  "x": 58.7,
  "y": 56.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n436",
  "名称": "路口",
  "x": 58.8,
  "y": 58.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n437",
  "名称": "路口",
  "x": 56.9,
  "y": 57.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n438",
  "名称": "路口",
  "x": 70.4,
  "y": 38.8,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n439",
  "名称": "路口",
  "x": 66.5,
  "y": 37.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n440",
  "名称": "路口",
  "x": 63.4,
  "y": 37.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n441",
  "名称": "路口",
  "x": 60.8,
  "y": 34.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n442",
  "名称": "路口",
  "x": 59.5,
  "y": 33.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n443",
  "名称": "路口",
  "x": 55,
  "y": 31.7,
  "描述": "",
  "dm描述": "附近有动物园动物逃出，有概率遇见特殊动物凶搏",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n444",
  "名称": "路口",
  "x": 53.2,
  "y": 33.1,
  "描述": "",
  "dm描述": "附近有动物园动物逃出，有概率遇见特殊动物凶搏",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n445",
  "名称": "路口",
  "x": 51.3,
  "y": 34.4,
  "描述": "",
  "dm描述": "附近有动物园动物逃出，有概率遇见特殊动物凶搏",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n446",
  "名称": "路口",
  "x": 51.3,
  "y": 29.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n447",
  "名称": "路口",
  "x": 51.8,
  "y": 26.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n448",
  "名称": "路口",
  "x": 53.3,
  "y": 26.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n449",
  "名称": "路口",
  "x": 53,
  "y": 29.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n450",
  "名称": "路口",
  "x": 55,
  "y": 30.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n451",
  "名称": "路口",
  "x": 54.9,
  "y": 26.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n453",
  "名称": "路口",
  "x": 54.9,
  "y": 23.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n454",
  "名称": "路口",
  "x": 57.2,
  "y": 23.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n455",
  "名称": "路口",
  "x": 56.7,
  "y": 27.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n456",
  "名称": "路口",
  "x": 57.2,
  "y": 30.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n457",
  "名称": "路口",
  "x": 57.6,
  "y": 27.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n458",
  "名称": "路口",
  "x": 58.2,
  "y": 29.6,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n459",
  "名称": "路口",
  "x": 59.8,
  "y": 26.6,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n460",
  "名称": "路口",
  "x": 59.7,
  "y": 23.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n461",
  "名称": "路口",
  "x": 60,
  "y": 28.4,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n462",
  "名称": "路口",
  "x": 54.8,
  "y": 22.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n463",
  "名称": "路口",
  "x": 52.8,
  "y": 23.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n464",
  "名称": "路口",
  "x": 60.1,
  "y": 31.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n465",
  "名称": "路口",
  "x": 61.3,
  "y": 32.8,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n466",
  "名称": "路口",
  "x": 61.6,
  "y": 30,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n467",
  "名称": "路口",
  "x": 63,
  "y": 31.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n468",
  "名称": "路口",
  "x": 62.5,
  "y": 34,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n469",
  "名称": "路口",
  "x": 62,
  "y": 35.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n470",
  "名称": "路口",
  "x": 64.1,
  "y": 32.8,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n471",
  "名称": "路口",
  "x": 63.7,
  "y": 34.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n472",
  "名称": "路口",
  "x": 56.8,
  "y": 20.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n473",
  "名称": "路口",
  "x": 59.1,
  "y": 18.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n474",
  "名称": "路口",
  "x": 61,
  "y": 17.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n475",
  "名称": "路口",
  "x": 61.1,
  "y": 19.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n476",
  "名称": "路口",
  "x": 61.3,
  "y": 21.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n477",
  "名称": "路口",
  "x": 61.5,
  "y": 22.8,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n478",
  "名称": "路口",
  "x": 61.6,
  "y": 24.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n479",
  "名称": "路口",
  "x": 61.6,
  "y": 26,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n480",
  "名称": "路口",
  "x": 60.2,
  "y": 22.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n481",
  "名称": "路口",
  "x": 59.4,
  "y": 20,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n482",
  "名称": "路口",
  "x": 58.3,
  "y": 21.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n483",
  "名称": "路口",
  "x": 61.6,
  "y": 27.5,
  "描述": "温澜市最繁荣的街道路口之一",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n484",
  "名称": "路口",
  "x": 62.6,
  "y": 27.8,
  "描述": "温澜市最繁荣的街道路口之一",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n485",
  "名称": "路口",
  "x": 62.7,
  "y": 25.3,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n486",
  "名称": "路口",
  "x": 63,
  "y": 24,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n487",
  "名称": "路口",
  "x": 63.7,
  "y": 21.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n488",
  "名称": "路口",
  "x": 62.6,
  "y": 21.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n489",
  "名称": "路口",
  "x": 62.7,
  "y": 19.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n490",
  "名称": "路口",
  "x": 64.1,
  "y": 19.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n491",
  "名称": "路口",
  "x": 64.3,
  "y": 18,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n492",
  "名称": "路口",
  "x": 67.3,
  "y": 20,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n493",
  "名称": "路口",
  "x": 67.3,
  "y": 18,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n494",
  "名称": "路口",
  "x": 64.1,
  "y": 28.1,
  "描述": "温澜市最繁荣的街道路口之一",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n495",
  "名称": "路口",
  "x": 67.8,
  "y": 28.9,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n496",
  "名称": "路口",
  "x": 66.4,
  "y": 27.9,
  "描述": "温澜市最繁荣的街道路口之一",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n497",
  "名称": "路口",
  "x": 67,
  "y": 25.6,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n498",
  "名称": "路口",
  "x": 65.9,
  "y": 24.8,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n499",
  "名称": "路口",
  "x": 68.4,
  "y": 28,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n500",
  "名称": "路口",
  "x": 66.5,
  "y": 22.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n501",
  "名称": "路口",
  "x": 66.4,
  "y": 30.4,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n502",
  "名称": "路口",
  "x": 67.4,
  "y": 30.9,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n503",
  "名称": "路口",
  "x": 66.5,
  "y": 35,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n504",
  "名称": "路口",
  "x": 65.7,
  "y": 33.7,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n505",
  "名称": "路口",
  "x": 64.8,
  "y": 28.9,
  "描述": "温澜市最繁荣的街道路口之一",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n506",
  "名称": "路口",
  "x": 65.1,
  "y": 36,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n507",
  "名称": "路口",
  "x": 65,
  "y": 37.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n508",
  "名称": "路口",
  "x": 67.7,
  "y": 36.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n509",
  "名称": "路口",
  "x": 69,
  "y": 32.3,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n510",
  "名称": "路口",
  "x": 70.6,
  "y": 30.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n511",
  "名称": "路口",
  "x": 69.2,
  "y": 30,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n512",
  "名称": "路口",
  "x": 70,
  "y": 29.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n513",
  "名称": "路口",
  "x": 69.1,
  "y": 27,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n514",
  "名称": "路口",
  "x": 68.5,
  "y": 25.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n515",
  "名称": "路口",
  "x": 67.6,
  "y": 23.8,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n516",
  "名称": "路口",
  "x": 71,
  "y": 32.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n517",
  "名称": "路口",
  "x": 70.9,
  "y": 34.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n518",
  "名称": "路口",
  "x": 71.9,
  "y": 35.1,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n519",
  "名称": "路口",
  "x": 69.4,
  "y": 37.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n520",
  "名称": "路口",
  "x": 72.8,
  "y": 32.8,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n521",
  "名称": "路口",
  "x": 73.5,
  "y": 30.8,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n522",
  "名称": "路口",
  "x": 72.4,
  "y": 28.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n523",
  "名称": "路口",
  "x": 73.5,
  "y": 27.5,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n524",
  "名称": "路口",
  "x": 75.1,
  "y": 27.5,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n525",
  "名称": "路口",
  "x": 74.6,
  "y": 26.2,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n526",
  "名称": "路口",
  "x": 71.6,
  "y": 27.2,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n527",
  "名称": "路口",
  "x": 70.6,
  "y": 25.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n528",
  "名称": "路口",
  "x": 69.9,
  "y": 23.9,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n529",
  "名称": "路口",
  "x": 69.4,
  "y": 22.9,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n530",
  "名称": "路口",
  "x": 68.9,
  "y": 20.6,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n531",
  "名称": "路口",
  "x": 70.5,
  "y": 21.6,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n532",
  "名称": "路口",
  "x": 71.6,
  "y": 24,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n533",
  "名称": "路口",
  "x": 72.6,
  "y": 25.9,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n534",
  "名称": "路口",
  "x": 71.6,
  "y": 20.2,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n535",
  "名称": "路口",
  "x": 72.7,
  "y": 22.5,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n536",
  "名称": "路口",
  "x": 73.8,
  "y": 24.5,
  "描述": "市区中心居民区的路口",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n537",
  "名称": "路口",
  "x": 74.9,
  "y": 23.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n538",
  "名称": "路口",
  "x": 73.9,
  "y": 21.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n539",
  "名称": "路口",
  "x": 74.1,
  "y": 20.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n540",
  "名称": "路口",
  "x": 71.9,
  "y": 19.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n541",
  "名称": "路口",
  "x": 76.1,
  "y": 21.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n542",
  "名称": "路口",
  "x": 76.6,
  "y": 23.2,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n543",
  "名称": "路口",
  "x": 69.3,
  "y": 18.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n544",
  "名称": "路口",
  "x": 69.7,
  "y": 31.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n545",
  "名称": "路口",
  "x": 66.5,
  "y": 36.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n546",
  "名称": "路口",
  "x": 68.2,
  "y": 34.1,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n547",
  "名称": "路口",
  "x": 66.1,
  "y": 32,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n548",
  "名称": "路口",
  "x": 61.6,
  "y": 31.5,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n549",
  "名称": "路口",
  "x": 58.7,
  "y": 31.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n550",
  "名称": "路口",
  "x": 54.1,
  "y": 32.4,
  "描述": "",
  "dm描述": "附近有动物园动物逃出，有概率遇见特殊动物凶搏",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n452",
  "名称": "路口",
  "x": 52.2,
  "y": 33.8,
  "描述": "",
  "dm描述": "附近有动物园动物逃出，有概率遇见特殊动物凶搏",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n551",
  "名称": "路口",
  "x": 60.2,
  "y": 29.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n552",
  "名称": "路口",
  "x": 60.6,
  "y": 26.1,
  "描述": "",
  "dm描述": "",
  "区域": "瘴流区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n553",
  "名称": "路口",
  "x": 61.6,
  "y": 25.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n554",
  "名称": "路口",
  "x": 68.2,
  "y": 22.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n555",
  "名称": "路口",
  "x": 69.8,
  "y": 26.2,
  "描述": "",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n556",
  "名称": "路口",
  "x": 72.4,
  "y": 38.4,
  "描述": "温澜市东部沿海港口上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n557",
  "名称": "码头",
  "x": 77.8,
  "y": 43,
  "描述": "温澜市东部沿海港口上的码头，若有船便能向东航行到海上",
  "dm描述": "11月7日之后会有庇护所的人在这里接应想进入船上庇护所的人",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n558",
  "名称": "路口",
  "x": 74.7,
  "y": 31.8,
  "描述": "温澜市东部沿海港口上的路口",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n559",
  "名称": "码头",
  "x": 81.6,
  "y": 38.9,
  "描述": "温澜市东部沿海港口上的码头，若有船便能向东航行到海上",
  "dm描述": "11月7日之后会有庇护所的人在这里接应想进入船上庇护所的人",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n560",
  "名称": "码头",
  "x": 75.9,
  "y": 49.8,
  "描述": "温澜市东部沿海港口上的码头，若有船便能向东航行到海上",
  "dm描述": "11月7日之后会有庇护所的人在这里接应想进入船上庇护所的人",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n561",
  "名称": "海上",
  "x": 82.7,
  "y": 49.1,
  "描述": "温澜市东部的临近海域",
  "dm描述": "10月20日的台风把一艘大型轮船从泊位吹到了沿海海区搁浅\n11月7日之后这艘半瘫痪的大型轮船成为了新的庇护所基地，只有使用船只才能出入",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n562",
  "名称": "路口",
  "x": 78.4,
  "y": 14.7,
  "描述": "温澜市最东部工业区边沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n563",
  "名称": "路口",
  "x": 79.4,
  "y": 10,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n564",
  "名称": "出城北路",
  "x": 82.5,
  "y": 1.4,
  "描述": "沿着海边向北方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n565",
  "名称": "路口",
  "x": 78,
  "y": 17,
  "描述": "温澜市最东部沿海公路的路口",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n566",
  "名称": "路口",
  "x": 73.8,
  "y": 15.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n567",
  "名称": "路口",
  "x": 70,
  "y": 14.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n568",
  "名称": "路口",
  "x": 54.6,
  "y": 15.2,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n569",
  "名称": "路口",
  "x": 72.4,
  "y": 6,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n570",
  "名称": "路口",
  "x": 70.5,
  "y": 12.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n571",
  "名称": "公路",
  "x": 75.7,
  "y": 7.9,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n572",
  "名称": "路口",
  "x": 71.8,
  "y": 8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n573",
  "名称": "公路",
  "x": 67.7,
  "y": 4.3,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n574",
  "名称": "公路",
  "x": 64.2,
  "y": 5.5,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n575",
  "名称": "公路",
  "x": 61.2,
  "y": 8.2,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n576",
  "名称": "公路",
  "x": 57.3,
  "y": 10.3,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n577",
  "名称": "公路",
  "x": 53.3,
  "y": 9.2,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n578",
  "名称": "公路",
  "x": 49,
  "y": 5.6,
  "描述": "位于温澜最北方沿着铁路远离人烟的公路",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n579",
  "名称": "出城北路",
  "x": 44.7,
  "y": 0.9,
  "描述": "向北方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n580",
  "名称": "路口",
  "x": 42.8,
  "y": 4,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n581",
  "名称": "路口",
  "x": 45.8,
  "y": 5.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n582",
  "名称": "路口",
  "x": 47.6,
  "y": 6.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n583",
  "名称": "路口",
  "x": 49.4,
  "y": 9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n584",
  "名称": "路口",
  "x": 51.9,
  "y": 11.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n585",
  "名称": "路口",
  "x": 47.7,
  "y": 12.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n586",
  "名称": "路口",
  "x": 65.9,
  "y": 13.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n587",
  "名称": "路口",
  "x": 56.7,
  "y": 13.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n588",
  "名称": "出城北路",
  "x": 74,
  "y": 1,
  "描述": "向北方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n589",
  "名称": "垃圾分拣场",
  "x": 37.1,
  "y": 13.2,
  "描述": "位于市区西北方远离人烟的垃圾分拣厂",
  "dm描述": "有大量的纯铜废料",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n590",
  "名称": "手工酿酒坊",
  "x": 43.9,
  "y": 16.2,
  "描述": "市区西北侧的手工酿酒坊，专门生产高度白酒",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n591",
  "名称": "手工皂工坊",
  "x": 44.8,
  "y": 37.2,
  "描述": "位于市区西侧边缘，巨门山山脚的一家手工皂工坊，因为品质而小有名气",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n592",
  "名称": "路口",
  "x": 39,
  "y": 12.5,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n593",
  "名称": "出城北路",
  "x": 40.2,
  "y": 1.8,
  "描述": "向北方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n594",
  "名称": "路口",
  "x": 34.8,
  "y": 7.4,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n595",
  "名称": "出城北路",
  "x": 30.2,
  "y": 1.4,
  "描述": "向北方离开温澜市的公路之一",
  "dm描述": "感染刚爆发就已经完全被报废车辆堵死，不可能通过",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n596",
  "名称": "路口",
  "x": 37.8,
  "y": 11.2,
  "描述": "",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n597",
  "名称": "路口",
  "x": 44.7,
  "y": 19,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n598",
  "名称": "猫罐头仓库",
  "x": 46.3,
  "y": 23.1,
  "描述": "位于市区西北侧的罐头仓库，是北方哈基米猫罐厂的专用仓库，存储了大量猫罐头",
  "dm描述": "因为远离城市且封闭，在9月21日后成为了最大的庇护所之一",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n599",
  "名称": "路口",
  "x": 50.5,
  "y": 25.4,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n600",
  "名称": "路口",
  "x": 50.1,
  "y": 35.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n601",
  "名称": "路口",
  "x": 46.7,
  "y": 37.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n602",
  "名称": "路口",
  "x": 44.9,
  "y": 38.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n603",
  "名称": "路口",
  "x": 47,
  "y": 21.7,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n604",
  "名称": "路口",
  "x": 48.1,
  "y": 32.1,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n605",
  "名称": "路口",
  "x": 50.1,
  "y": 32.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n606",
  "名称": "路口",
  "x": 42.3,
  "y": 16.3,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n607",
  "名称": "路口",
  "x": 41.9,
  "y": 18,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n608",
  "名称": "路口",
  "x": 43.5,
  "y": 17.6,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n609",
  "名称": "禄存丘聚居地",
  "x": 15.1,
  "y": 33.4,
  "描述": "在浣能村对面的幸存者聚居地",
  "dm描述": "",
  "区域": "清朗区",
  "大小": "中",
  "父节点ID": "n11"
 },
 {
  "节点ID": "n610",
  "名称": "烟花厂",
  "x": 49.4,
  "y": 33.7,
  "描述": "巨门山东面山脚下的中型烟花厂，仓库屯有大量摔炮和各种烟花",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "中",
  "父节点ID": null
 },
 {
  "节点ID": "n611",
  "名称": "路口",
  "x": 50.1,
  "y": 33.9,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n612",
  "名称": "路口",
  "x": 54.1,
  "y": 26.8,
  "描述": "",
  "dm描述": "",
  "区域": "灰霾区",
  "大小": "小",
  "父节点ID": null
 },
 {
  "节点ID": "n613",
  "名称": "照相馆",
  "x": 54,
  "y": 28.4,
  "描述": "核心市区西边的一家高级照相馆，从胶片相机到数码相机应有尽有",
  "dm描述": "",
  "区域": "暗雾区",
  "大小": "中",
  "父节点ID": null
 }
],
  路段表: [
 {
  "路段ID": "e1",
  "起点": "n2",
  "终点": "n3",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e2",
  "起点": "n1",
  "终点": "n3",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e3",
  "起点": "n1",
  "终点": "n2",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e4",
  "起点": "n4",
  "终点": "n1",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e5",
  "起点": "n4",
  "终点": "n2",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e7",
  "起点": "n7",
  "终点": "n8",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e6",
  "起点": "n23",
  "终点": "n25",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e8",
  "起点": "n23",
  "终点": "n24",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e9",
  "起点": "n78",
  "终点": "n82",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e10",
  "起点": "n79",
  "终点": "n77",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e11",
  "起点": "n71",
  "终点": "n75",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e12",
  "起点": "n72",
  "终点": "n74",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e13",
  "起点": "n60",
  "终点": "n61",
  "时间": 300,
  "风险": ""
 },
 {
  "路段ID": "e14",
  "起点": "n82",
  "终点": "n110",
  "时间": 120,
  "风险": "有感染者可能从北部定魂医院逃出"
 },
 {
  "路段ID": "e15",
  "起点": "n110",
  "终点": "n79",
  "时间": 120,
  "风险": "有感染者可能从北部定魂医院逃出"
 },
 {
  "路段ID": "e16",
  "起点": "n111",
  "终点": "n79",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e17",
  "起点": "n111",
  "终点": "n71",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e19",
  "起点": "n70",
  "终点": "n69",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e20",
  "起点": "n87",
  "终点": "n69",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e22",
  "起点": "n81",
  "终点": "n86",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e23",
  "起点": "n80",
  "终点": "n81",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e24",
  "起点": "n80",
  "终点": "n79",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e18",
  "起点": "n70",
  "终点": "n134",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e25",
  "起点": "n134",
  "终点": "n71",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e26",
  "起点": "n80",
  "终点": "n131",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e27",
  "起点": "n131",
  "终点": "n83",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e28",
  "起点": "n131",
  "终点": "n133",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e29",
  "起点": "n133",
  "终点": "n132",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e30",
  "起点": "n132",
  "终点": "n110",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e31",
  "起点": "n131",
  "终点": "n130",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e32",
  "起点": "n130",
  "终点": "n129",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e33",
  "起点": "n129",
  "终点": "n85",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e34",
  "起点": "n81",
  "终点": "n85",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e35",
  "起点": "n85",
  "终点": "n84",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e36",
  "起点": "n83",
  "终点": "n84",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e37",
  "起点": "n83",
  "终点": "n82",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e38",
  "起点": "n69",
  "终点": "n68",
  "时间": 180,
  "风险": "经过开阳河上方"
 },
 {
  "路段ID": "e40",
  "起点": "n108",
  "终点": "n114",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e41",
  "起点": "n114",
  "终点": "n117",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e44",
  "起点": "n118",
  "终点": "n119",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e45",
  "起点": "n119",
  "终点": "n116",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e48",
  "起点": "n100",
  "终点": "n116",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e50",
  "起点": "n102",
  "终点": "n101",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e51",
  "起点": "n101",
  "终点": "n115",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e52",
  "起点": "n87",
  "终点": "n98",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e53",
  "起点": "n98",
  "终点": "n95",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e54",
  "起点": "n95",
  "终点": "n119",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e55",
  "起点": "n86",
  "终点": "n97",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e56",
  "起点": "n97",
  "终点": "n96",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e57",
  "起点": "n96",
  "终点": "n118",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e58",
  "起点": "n98",
  "终点": "n97",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e59",
  "起点": "n98",
  "终点": "n99",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e63",
  "起点": "n97",
  "终点": "n102",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e64",
  "起点": "n101",
  "终点": "n96",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e65",
  "起点": "n102",
  "终点": "n105",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e66",
  "起点": "n105",
  "终点": "n109",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e67",
  "起点": "n105",
  "终点": "n85",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e68",
  "起点": "n109",
  "终点": "n108",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e69",
  "起点": "n109",
  "终点": "n107",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e70",
  "起点": "n105",
  "终点": "n106",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e71",
  "起点": "n106",
  "终点": "n107",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e72",
  "起点": "n106",
  "终点": "n101",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e73",
  "起点": "n106",
  "终点": "n117",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e74",
  "起点": "n100",
  "终点": "n104",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e75",
  "起点": "n99",
  "终点": "n103",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e76",
  "起点": "n70",
  "终点": "n88",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e77",
  "起点": "n134",
  "终点": "n90",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e79",
  "起点": "n68",
  "终点": "n67",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e80",
  "起点": "n34",
  "终点": "n4",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e81",
  "起点": "n4",
  "终点": "n5",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e83",
  "起点": "n7",
  "终点": "n6",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e84",
  "起点": "n6",
  "终点": "n121",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e85",
  "起点": "n67",
  "终点": "n34",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e86",
  "起点": "n88",
  "终点": "n103",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e87",
  "起点": "n103",
  "终点": "n104",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e88",
  "起点": "n88",
  "终点": "n90",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e89",
  "起点": "n91",
  "终点": "n8",
  "时间": 300,
  "风险": ""
 },
 {
  "路段ID": "e90",
  "起点": "n116",
  "终点": "n120",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e91",
  "起点": "n71",
  "终点": "n72",
  "时间": 180,
  "风险": "经过开阳河上方"
 },
 {
  "路段ID": "e92",
  "起点": "n72",
  "终点": "n66",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e93",
  "起点": "n66",
  "终点": "n73",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e94",
  "起点": "n73",
  "终点": "n62",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e96",
  "起点": "n60",
  "终点": "n56",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e97",
  "起点": "n56",
  "终点": "n55",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e98",
  "起点": "n55",
  "终点": "n51",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e99",
  "起点": "n51",
  "终点": "n47",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e100",
  "起点": "n47",
  "终点": "n43",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e101",
  "起点": "n43",
  "终点": "n125",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e103",
  "起点": "n57",
  "终点": "n54",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e104",
  "起点": "n54",
  "终点": "n50",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e105",
  "起点": "n50",
  "终点": "n46",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e106",
  "起点": "n46",
  "终点": "n42",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e107",
  "起点": "n42",
  "终点": "n124",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e108",
  "起点": "n124",
  "终点": "n127",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e109",
  "起点": "n58",
  "终点": "n53",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e110",
  "起点": "n53",
  "终点": "n49",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e111",
  "起点": "n49",
  "终点": "n45",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e112",
  "起点": "n45",
  "终点": "n41",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e113",
  "起点": "n41",
  "终点": "n123",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e114",
  "起点": "n123",
  "终点": "n126",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e115",
  "起点": "n122",
  "终点": "n40",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e117",
  "起点": "n39",
  "终点": "n44",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e120",
  "起点": "n52",
  "终点": "n59",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e121",
  "起点": "n56",
  "终点": "n57",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e122",
  "起点": "n57",
  "终点": "n58",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e123",
  "起点": "n58",
  "终点": "n59",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e124",
  "起点": "n52",
  "终点": "n53",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e125",
  "起点": "n53",
  "终点": "n54",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e126",
  "起点": "n54",
  "终点": "n55",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e127",
  "起点": "n48",
  "终点": "n49",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e128",
  "起点": "n49",
  "终点": "n50",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e129",
  "起点": "n50",
  "终点": "n51",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e130",
  "起点": "n44",
  "终点": "n45",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e131",
  "起点": "n45",
  "终点": "n46",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e132",
  "起点": "n46",
  "终点": "n47",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e133",
  "起点": "n39",
  "终点": "n41",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e134",
  "起点": "n41",
  "终点": "n42",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e135",
  "起点": "n42",
  "终点": "n43",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e136",
  "起点": "n40",
  "终点": "n123",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e137",
  "起点": "n123",
  "终点": "n124",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e138",
  "起点": "n124",
  "终点": "n125",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e139",
  "起点": "n122",
  "终点": "n126",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e140",
  "起点": "n126",
  "终点": "n127",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e141",
  "起点": "n127",
  "终点": "n128",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e143",
  "起点": "n121",
  "终点": "n116",
  "时间": 210,
  "风险": "经过开阳河上方"
 },
 {
  "路段ID": "e144",
  "起点": "n63",
  "终点": "n59",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e145",
  "起点": "n64",
  "终点": "n52",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e146",
  "起点": "n65",
  "终点": "n48",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e148",
  "起点": "n39",
  "终点": "n34",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e149",
  "起点": "n40",
  "终点": "n6",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e152",
  "起点": "n73",
  "终点": "n63",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e153",
  "起点": "n63",
  "终点": "n64",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e154",
  "起点": "n64",
  "终点": "n65",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e147",
  "起点": "n67",
  "终点": "n135",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e155",
  "起点": "n135",
  "终点": "n44",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e156",
  "起点": "n135",
  "终点": "n65",
  "时间": 210,
  "风险": ""
 },
 {
  "路段ID": "e61",
  "起点": "n96",
  "终点": "n95",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e62",
  "起点": "n38",
  "终点": "n239",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e157",
  "起点": "n38",
  "终点": "n238",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e158",
  "起点": "n38",
  "终点": "n235",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e159",
  "起点": "n38",
  "终点": "n237",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e160",
  "起点": "n234",
  "终点": "n38",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e161",
  "起点": "n236",
  "终点": "n38",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e162",
  "起点": "n132",
  "终点": "n236",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e163",
  "起点": "n132",
  "终点": "n234",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e164",
  "起点": "n133",
  "终点": "n234",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e165",
  "起点": "n133",
  "终点": "n237",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e166",
  "起点": "n131",
  "终点": "n235",
  "时间": 45,
  "风险": ""
 },
 {
  "路段ID": "e167",
  "起点": "n235",
  "终点": "n130",
  "时间": 45,
  "风险": ""
 },
 {
  "路段ID": "e168",
  "起点": "n130",
  "终点": "n238",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e169",
  "起点": "n129",
  "终点": "n239",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e170",
  "起点": "n131",
  "终点": "n38",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e171",
  "起点": "n129",
  "终点": "n38",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e172",
  "起点": "n111",
  "终点": "n240",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e173",
  "起点": "n240",
  "终点": "n241",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e174",
  "起点": "n241",
  "终点": "n245",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e175",
  "起点": "n245",
  "终点": "n80",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e176",
  "起点": "n241",
  "终点": "n242",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e177",
  "起点": "n242",
  "终点": "n70",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e180",
  "起点": "n243",
  "终点": "n244",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e181",
  "起点": "n86",
  "终点": "n244",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e178",
  "起点": "n246",
  "终点": "n242",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e182",
  "起点": "n246",
  "终点": "n244",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e183",
  "起点": "n246",
  "终点": "n233",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e184",
  "起点": "n243",
  "终点": "n231",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e179",
  "起点": "n247",
  "终点": "n241",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e185",
  "起点": "n247",
  "终点": "n243",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e186",
  "起点": "n247",
  "终点": "n232",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e187",
  "起点": "n229",
  "终点": "n245",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e188",
  "起点": "n229",
  "终点": "n230",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e189",
  "起点": "n230",
  "终点": "n240",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e190",
  "起点": "n240",
  "终点": "n228",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e191",
  "起点": "n37",
  "终点": "n228",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e192",
  "起点": "n37",
  "终点": "n230",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e193",
  "起点": "n37",
  "终点": "n229",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e194",
  "起点": "n37",
  "终点": "n232",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e195",
  "起点": "n37",
  "终点": "n231",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e196",
  "起点": "n37",
  "终点": "n233",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e197",
  "起点": "n72",
  "终点": "n92",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e198",
  "起点": "n92",
  "终点": "n253",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e199",
  "起点": "n253",
  "终点": "n68",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e200",
  "起点": "n253",
  "终点": "n141",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e201",
  "起点": "n253",
  "终点": "n136",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e202",
  "起点": "n92",
  "终点": "n249",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e203",
  "起点": "n92",
  "终点": "n91",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e204",
  "起点": "n249",
  "终点": "n113",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e205",
  "起点": "n113",
  "终点": "n250",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e206",
  "起点": "n250",
  "终点": "n251",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e207",
  "起点": "n251",
  "终点": "n64",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e150",
  "起点": "n255",
  "终点": "n65",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e151",
  "起点": "n255",
  "终点": "n112",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e208",
  "起点": "n112",
  "终点": "n254",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e209",
  "起点": "n254",
  "终点": "n67",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e210",
  "起点": "n254",
  "终点": "n136",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e211",
  "起点": "n137",
  "终点": "n255",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e212",
  "起点": "n137",
  "终点": "n250",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e213",
  "起点": "n249",
  "终点": "n35",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e214",
  "起点": "n249",
  "终点": "n140",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e215",
  "起点": "n113",
  "终点": "n252",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e216",
  "起点": "n252",
  "终点": "n66",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e217",
  "起点": "n252",
  "终点": "n142",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e218",
  "起点": "n250",
  "终点": "n138",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e219",
  "起点": "n251",
  "终点": "n139",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e220",
  "起点": "n36",
  "终点": "n140",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e221",
  "起点": "n36",
  "终点": "n35",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e222",
  "起点": "n36",
  "终点": "n136",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e223",
  "起点": "n36",
  "终点": "n137",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e224",
  "起点": "n36",
  "终点": "n138",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e225",
  "起点": "n36",
  "终点": "n142",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e226",
  "起点": "n36",
  "终点": "n139",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e227",
  "起点": "n141",
  "终点": "n36",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e118",
  "起点": "n256",
  "终点": "n182",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e228",
  "起点": "n256",
  "终点": "n44",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e229",
  "起点": "n256",
  "终点": "n48",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e119",
  "起点": "n257",
  "终点": "n176",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e230",
  "起点": "n257",
  "终点": "n48",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e231",
  "起点": "n257",
  "终点": "n52",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e232",
  "起点": "n59",
  "终点": "n93",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e233",
  "起点": "n93",
  "终点": "n62",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e234",
  "起点": "n58",
  "终点": "n93",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e235",
  "起点": "n57",
  "终点": "n93",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e95",
  "起点": "n62",
  "终点": "n258",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e236",
  "起点": "n258",
  "终点": "n60",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e237",
  "起点": "n93",
  "终点": "n258",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e116",
  "起点": "n259",
  "终点": "n39",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e238",
  "起点": "n259",
  "终点": "n40",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e239",
  "起点": "n259",
  "终点": "n184",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e78",
  "起点": "n260",
  "终点": "n179",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e240",
  "起点": "n260",
  "终点": "n5",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e241",
  "起点": "n260",
  "终点": "n68",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e82",
  "起点": "n261",
  "终点": "n248",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e242",
  "起点": "n261",
  "终点": "n5",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e243",
  "起点": "n261",
  "终点": "n7",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e102",
  "起点": "n262",
  "终点": "n185",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e244",
  "起点": "n262",
  "终点": "n125",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e245",
  "起点": "n262",
  "终点": "n128",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e142",
  "起点": "n263",
  "终点": "n94",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e246",
  "起点": "n263",
  "终点": "n121",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e247",
  "起点": "n263",
  "终点": "n122",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e248",
  "起点": "n264",
  "终点": "n4",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e46",
  "起点": "n265",
  "终点": "n200",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e249",
  "起点": "n265",
  "终点": "n69",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e250",
  "起点": "n265",
  "终点": "n99",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e47",
  "起点": "n266",
  "终点": "n154",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e251",
  "起点": "n266",
  "终点": "n99",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e252",
  "起点": "n266",
  "终点": "n100",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e60",
  "起点": "n267",
  "终点": "n95",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e253",
  "起点": "n267",
  "终点": "n100",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e254",
  "起点": "n267",
  "终点": "n188",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e21",
  "起点": "n86",
  "终点": "n268",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e255",
  "起点": "n268",
  "终点": "n87",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e256",
  "起点": "n268",
  "终点": "n175",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e43",
  "起点": "n269",
  "终点": "n186",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e257",
  "起点": "n115",
  "终点": "n269",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e258",
  "起点": "n269",
  "终点": "n118",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e42",
  "起点": "n270",
  "终点": "n190",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e259",
  "起点": "n270",
  "终点": "n115",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e260",
  "起点": "n270",
  "终点": "n117",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e261",
  "起点": "n105",
  "终点": "n159",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e39",
  "起点": "n271",
  "终点": "n191",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e49",
  "起点": "n271",
  "终点": "n84",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e262",
  "起点": "n271",
  "终点": "n108",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e263",
  "起点": "n272",
  "终点": "n155",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e264",
  "起点": "n81",
  "终点": "n272",
  "时间": 45,
  "风险": ""
 },
 {
  "路段ID": "e265",
  "起点": "n272",
  "终点": "n102",
  "时间": 45,
  "风险": ""
 },
 {
  "路段ID": "e266",
  "起点": "n60",
  "终点": "n143",
  "时间": 240,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e267",
  "起点": "n143",
  "终点": "n144",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e268",
  "起点": "n144",
  "终点": "n146",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e269",
  "起点": "n273",
  "终点": "n146",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e270",
  "起点": "n273",
  "终点": "n145",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e271",
  "起点": "n273",
  "终点": "n180",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e272",
  "起点": "n145",
  "终点": "n150",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e274",
  "起点": "n274",
  "终点": "n151",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e275",
  "起点": "n128",
  "终点": "n151",
  "时间": 120,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e276",
  "起点": "n47",
  "终点": "n145",
  "时间": 120,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e277",
  "起点": "n56",
  "终点": "n152",
  "时间": 30,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e278",
  "起点": "n152",
  "终点": "n144",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e279",
  "起点": "n274",
  "终点": "n193",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e273",
  "起点": "n276",
  "终点": "n150",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e280",
  "起点": "n276",
  "终点": "n275",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e281",
  "起点": "n276",
  "终点": "n274",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e282",
  "起点": "n150",
  "终点": "n149",
  "时间": 360,
  "风险": ""
 },
 {
  "路段ID": "e283",
  "起点": "n149",
  "终点": "n216",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e284",
  "起点": "n143",
  "终点": "n147",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e285",
  "起点": "n147",
  "终点": "n148",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e286",
  "起点": "n148",
  "终点": "n219",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e287",
  "起点": "n153",
  "终点": "n216",
  "时间": 300,
  "风险": ""
 },
 {
  "路段ID": "e288",
  "起点": "n153",
  "终点": "n280",
  "时间": 360,
  "风险": ""
 },
 {
  "路段ID": "e289",
  "起点": "n151",
  "终点": "n277",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e290",
  "起点": "n277",
  "终点": "n278",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e291",
  "起点": "n278",
  "终点": "n279",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e292",
  "起点": "n278",
  "终点": "n199",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e293",
  "起点": "n279",
  "终点": "n283",
  "时间": 240,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e294",
  "起点": "n279",
  "终点": "n33",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e295",
  "起点": "n33",
  "终点": "n282",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e296",
  "起点": "n282",
  "终点": "n281",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e298",
  "起点": "n280",
  "终点": "n151",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e297",
  "起点": "n291",
  "终点": "n280",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e299",
  "起点": "n291",
  "终点": "n281",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e300",
  "起点": "n291",
  "终点": "n290",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e301",
  "起点": "n281",
  "终点": "n284",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e302",
  "起点": "n284",
  "终点": "n285",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e303",
  "起点": "n285",
  "终点": "n286",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e304",
  "起点": "n286",
  "终点": "n287",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e305",
  "起点": "n287",
  "终点": "n288",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e306",
  "起点": "n288",
  "终点": "n289",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e307",
  "起点": "n216",
  "终点": "n217",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e308",
  "起点": "n217",
  "终点": "n219",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e309",
  "起点": "n217",
  "终点": "n292",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e310",
  "起点": "n292",
  "终点": "n286",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e311",
  "起点": "n13",
  "终点": "n217",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e312",
  "起点": "n13",
  "终点": "n216",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e313",
  "起点": "n13",
  "终点": "n219",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e314",
  "起点": "n293",
  "终点": "n143",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e315",
  "起点": "n293",
  "终点": "n289",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e316",
  "起点": "n143",
  "终点": "n294",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e317",
  "起点": "n294",
  "终点": "n295",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e318",
  "起点": "n295",
  "终点": "n296",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e319",
  "起点": "n24",
  "终点": "n296",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e320",
  "起点": "n24",
  "终点": "n297",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e321",
  "起点": "n297",
  "终点": "n76",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e322",
  "起点": "n25",
  "终点": "n26",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e323",
  "起点": "n26",
  "终点": "n27",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e324",
  "起点": "n27",
  "终点": "n30",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e325",
  "起点": "n289",
  "终点": "n27",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e326",
  "起点": "n27",
  "终点": "n298",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e327",
  "起点": "n289",
  "终点": "n299",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e328",
  "起点": "n299",
  "终点": "n300",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e329",
  "起点": "n300",
  "终点": "n301",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e330",
  "起点": "n301",
  "终点": "n28",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e331",
  "起点": "n304",
  "终点": "n301",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e332",
  "起点": "n302",
  "终点": "n300",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e333",
  "起点": "n302",
  "终点": "n303",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e334",
  "起点": "n304",
  "终点": "n303",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e335",
  "起点": "n303",
  "终点": "n32",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e336",
  "起点": "n305",
  "终点": "n144",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e337",
  "起点": "n28",
  "终点": "n311",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e339",
  "起点": "n310",
  "终点": "n306",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e340",
  "起点": "n310",
  "终点": "n314",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e341",
  "起点": "n314",
  "终点": "n315",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e342",
  "起点": "n311",
  "终点": "n307",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e343",
  "起点": "n307",
  "终点": "n312",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e344",
  "起点": "n312",
  "终点": "n28",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e345",
  "起点": "n312",
  "终点": "n313",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e346",
  "起点": "n307",
  "终点": "n309",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e347",
  "起点": "n309",
  "终点": "n308",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e338",
  "起点": "n316",
  "终点": "n309",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e348",
  "起点": "n316",
  "终点": "n311",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e349",
  "起点": "n316",
  "终点": "n310",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e350",
  "起点": "n310",
  "终点": "n308",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e351",
  "起点": "n29",
  "终点": "n309",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e352",
  "起点": "n29",
  "终点": "n307",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e353",
  "起点": "n29",
  "终点": "n308",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e354",
  "起点": "n317",
  "终点": "n312",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e355",
  "起点": "n317",
  "终点": "n318",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e356",
  "起点": "n318",
  "终点": "n218",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e357",
  "起点": "n218",
  "终点": "n319",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e358",
  "起点": "n319",
  "终点": "n220",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e359",
  "起点": "n319",
  "终点": "n320",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e360",
  "起点": "n320",
  "终点": "n321",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e361",
  "起点": "n321",
  "终点": "n326",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e362",
  "起点": "n220",
  "终点": "n322",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e363",
  "起点": "n322",
  "终点": "n328",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e364",
  "起点": "n220",
  "终点": "n323",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e365",
  "起点": "n323",
  "终点": "n324",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e366",
  "起点": "n220",
  "终点": "n10",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e367",
  "起点": "n10",
  "终点": "n218",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e368",
  "起点": "n313",
  "终点": "n330",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e369",
  "起点": "n330",
  "终点": "n214",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e370",
  "起点": "n214",
  "终点": "n215",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e371",
  "起点": "n215",
  "终点": "n330",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e372",
  "起点": "n28",
  "终点": "n325",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e373",
  "起点": "n325",
  "终点": "n329",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e374",
  "起点": "n329",
  "终点": "n326",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e375",
  "起点": "n31",
  "终点": "n325",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e376",
  "起点": "n19",
  "终点": "n326",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e377",
  "起点": "n19",
  "终点": "n284",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e378",
  "起点": "n331",
  "终点": "n285",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e379",
  "起点": "n332",
  "终点": "n287",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e380",
  "起点": "n326",
  "终点": "n327",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e381",
  "起点": "n281",
  "终点": "n327",
  "时间": 60,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e382",
  "起点": "n334",
  "终点": "n84",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e383",
  "起点": "n334",
  "终点": "n89",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e384",
  "起点": "n333",
  "终点": "n334",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e385",
  "起点": "n114",
  "终点": "n402",
  "时间": 120,
  "风险": "经过摇光溪上方"
 },
 {
  "路段ID": "e386",
  "起点": "n115",
  "终点": "n400",
  "时间": 120,
  "风险": "经过摇光溪上方"
 },
 {
  "路段ID": "e388",
  "起点": "n366",
  "终点": "n347",
  "时间": 30,
  "风险": "经过开阳河上方"
 },
 {
  "路段ID": "e389",
  "起点": "n365",
  "终点": "n346",
  "时间": 30,
  "风险": "经过开阳河上方"
 },
 {
  "路段ID": "e390",
  "起点": "n128",
  "终点": "n339",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e391",
  "起点": "n339",
  "终点": "n340",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e392",
  "起点": "n340",
  "终点": "n360",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e393",
  "起点": "n360",
  "终点": "n343",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e394",
  "起点": "n343",
  "终点": "n359",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e395",
  "起点": "n359",
  "终点": "n344",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e396",
  "起点": "n344",
  "终点": "n350",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e399",
  "起点": "n363",
  "终点": "n357",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e400",
  "起点": "n340",
  "终点": "n341",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e401",
  "起点": "n343",
  "终点": "n342",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e402",
  "起点": "n342",
  "终点": "n341",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e403",
  "起点": "n344",
  "终点": "n345",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e404",
  "起点": "n345",
  "终点": "n342",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e405",
  "起点": "n341",
  "终点": "n349",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e406",
  "起点": "n341",
  "终点": "n338",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e407",
  "起点": "n338",
  "终点": "n339",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e408",
  "起点": "n338",
  "终点": "n361",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e409",
  "起点": "n361",
  "终点": "n127",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e410",
  "起点": "n338",
  "终点": "n337",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e411",
  "起点": "n337",
  "终点": "n336",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e412",
  "起点": "n336",
  "终点": "n335",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e413",
  "起点": "n348",
  "终点": "n335",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e414",
  "起点": "n348",
  "终点": "n347",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e415",
  "起点": "n337",
  "终点": "n126",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e416",
  "起点": "n336",
  "终点": "n122",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e417",
  "起点": "n335",
  "终点": "n121",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e418",
  "起点": "n361",
  "终点": "n172",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e419",
  "起点": "n349",
  "终点": "n196",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e420",
  "起点": "n337",
  "终点": "n196",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e421",
  "起点": "n342",
  "终点": "n347",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e422",
  "起点": "n345",
  "终点": "n346",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e423",
  "起点": "n359",
  "终点": "n187",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e424",
  "起点": "n198",
  "终点": "n360",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e425",
  "起点": "n350",
  "终点": "n358",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e426",
  "起点": "n346",
  "终点": "n347",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e427",
  "起点": "n352",
  "终点": "n364",
  "时间": 90,
  "风险": "经过开阳河上方"
 },
 {
  "路段ID": "e428",
  "起点": "n350",
  "终点": "n283",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e397",
  "起点": "n350",
  "终点": "n410",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e398",
  "起点": "n410",
  "终点": "n352",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e429",
  "起点": "n410",
  "终点": "n197",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e430",
  "起点": "n409",
  "终点": "n205",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e431",
  "起点": "n352",
  "终点": "n409",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e432",
  "起点": "n409",
  "终点": "n351",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e433",
  "起点": "n351",
  "终点": "n283",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e434",
  "起点": "n352",
  "终点": "n408",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e435",
  "起点": "n408",
  "终点": "n363",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e436",
  "起点": "n363",
  "终点": "n171",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e437",
  "起点": "n408",
  "终点": "n160",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e438",
  "起点": "n356",
  "终点": "n351",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e439",
  "起点": "n357",
  "终点": "n356",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e440",
  "起点": "n356",
  "终点": "n355",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e441",
  "起点": "n355",
  "终点": "n354",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e442",
  "起点": "n354",
  "终点": "n353",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e443",
  "起点": "n353",
  "终点": "n283",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e444",
  "起点": "n354",
  "终点": "n351",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e445",
  "起点": "n357",
  "终点": "n362",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e446",
  "起点": "n362",
  "终点": "n364",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e447",
  "起点": "n364",
  "终点": "n365",
  "时间": 150,
  "风险": ""
 },
 {
  "路段ID": "e448",
  "起点": "n365",
  "终点": "n366",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e449",
  "起点": "n398",
  "终点": "n396",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e450",
  "起点": "n396",
  "终点": "n397",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e451",
  "起点": "n397",
  "终点": "n394",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e452",
  "起点": "n394",
  "终点": "n393",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e453",
  "起点": "n393",
  "终点": "n370",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e454",
  "起点": "n370",
  "终点": "n369",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e455",
  "起点": "n369",
  "终点": "n368",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e456",
  "起点": "n368",
  "终点": "n367",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e457",
  "起点": "n362",
  "终点": "n367",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e458",
  "起点": "n364",
  "终点": "n370",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e459",
  "起点": "n368",
  "终点": "n178",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e460",
  "起点": "n369",
  "终点": "n178",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e461",
  "起点": "n369",
  "终点": "n177",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e462",
  "起点": "n368",
  "终点": "n177",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e463",
  "起点": "n367",
  "终点": "n374",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e464",
  "起点": "n370",
  "终点": "n371",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e465",
  "起点": "n371",
  "终点": "n372",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e466",
  "起点": "n372",
  "终点": "n373",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e467",
  "起点": "n373",
  "终点": "n374",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e468",
  "起点": "n365",
  "终点": "n395",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e469",
  "起点": "n395",
  "终点": "n394",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e471",
  "起点": "n411",
  "终点": "n366",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e472",
  "起点": "n411",
  "终点": "n412",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e387",
  "起点": "n413",
  "终点": "n116",
  "时间": 120,
  "风险": "经过摇光溪上方"
 },
 {
  "路段ID": "e473",
  "起点": "n413",
  "终点": "n398",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e474",
  "起点": "n413",
  "终点": "n412",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e475",
  "起点": "n399",
  "终点": "n398",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e476",
  "起点": "n404",
  "终点": "n396",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e477",
  "起点": "n397",
  "终点": "n183",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e479",
  "起点": "n392",
  "终点": "n393",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e478",
  "起点": "n414",
  "终点": "n394",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e480",
  "起点": "n414",
  "终点": "n391",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e481",
  "起点": "n414",
  "终点": "n164",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e482",
  "起点": "n392",
  "终点": "n387",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e483",
  "起点": "n392",
  "终点": "n391",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e486",
  "起点": "n371",
  "终点": "n177",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e487",
  "起点": "n374",
  "终点": "n375",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e488",
  "起点": "n375",
  "终点": "n376",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e489",
  "起点": "n376",
  "终点": "n379",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e490",
  "起点": "n379",
  "终点": "n378",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e491",
  "起点": "n379",
  "终点": "n202",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e492",
  "起点": "n378",
  "终点": "n377",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e493",
  "起点": "n377",
  "终点": "n373",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e494",
  "起点": "n377",
  "终点": "n375",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e495",
  "起点": "n378",
  "终点": "n382",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e496",
  "起点": "n377",
  "终点": "n380",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e497",
  "起点": "n380",
  "终点": "n381",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e498",
  "起点": "n380",
  "终点": "n189",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e499",
  "起点": "n381",
  "终点": "n372",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e500",
  "起点": "n381",
  "终点": "n382",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e501",
  "起点": "n383",
  "终点": "n192",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e502",
  "起点": "n383",
  "终点": "n381",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e503",
  "起点": "n383",
  "终点": "n385",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e504",
  "起点": "n386",
  "终点": "n372",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e505",
  "起点": "n382",
  "终点": "n384",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e506",
  "起点": "n386",
  "终点": "n407",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e507",
  "起点": "n407",
  "终点": "n387",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e508",
  "起点": "n407",
  "终点": "n161",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e509",
  "起点": "n385",
  "终点": "n388",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e510",
  "起点": "n387",
  "终点": "n406",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e511",
  "起点": "n406",
  "终点": "n390",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e512",
  "起点": "n390",
  "终点": "n391",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e513",
  "起点": "n390",
  "终点": "n389",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e514",
  "起点": "n389",
  "终点": "n388",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e515",
  "起点": "n388",
  "终点": "n387",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e516",
  "起点": "n385",
  "终点": "n386",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e517",
  "起点": "n384",
  "终点": "n403",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e518",
  "起点": "n403",
  "终点": "n402",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e519",
  "起点": "n403",
  "终点": "n389",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e520",
  "起点": "n384",
  "终点": "n385",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e521",
  "起点": "n415",
  "终点": "n382",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e522",
  "起点": "n406",
  "终点": "n212",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e523",
  "起点": "n405",
  "终点": "n181",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e524",
  "起点": "n405",
  "终点": "n389",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e525",
  "起点": "n405",
  "终点": "n401",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e526",
  "起点": "n401",
  "终点": "n402",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e527",
  "起点": "n401",
  "终点": "n400",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e528",
  "起点": "n400",
  "终点": "n390",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e529",
  "起点": "n391",
  "终点": "n404",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e530",
  "起点": "n404",
  "终点": "n399",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e531",
  "起点": "n173",
  "终点": "n404",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e532",
  "起点": "n400",
  "终点": "n399",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e533",
  "起点": "n416",
  "终点": "n402",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e534",
  "起点": "n416",
  "终点": "n417",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e535",
  "起点": "n417",
  "终点": "n227",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e536",
  "起点": "n418",
  "终点": "n384",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e537",
  "起点": "n416",
  "终点": "n418",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e538",
  "起点": "n418",
  "终点": "n415",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e540",
  "起点": "n415",
  "终点": "n206",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e541",
  "起点": "n206",
  "终点": "n378",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e542",
  "起点": "n422",
  "终点": "n206",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e543",
  "起点": "n422",
  "终点": "n421",
  "时间": 45,
  "风险": ""
 },
 {
  "路段ID": "e470",
  "起点": "n194",
  "终点": "n427",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e484",
  "起点": "n194",
  "终点": "n428",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e485",
  "起点": "n371",
  "终点": "n427",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e539",
  "起点": "n371",
  "终点": "n428",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e544",
  "起点": "n427",
  "终点": "n392",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e545",
  "起点": "n428",
  "终点": "n392",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e546",
  "起点": "n427",
  "终点": "n428",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e547",
  "起点": "n174",
  "终点": "n426",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e548",
  "起点": "n174",
  "终点": "n425",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e549",
  "起点": "n174",
  "终点": "n424",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e550",
  "起点": "n174",
  "终点": "n423",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e551",
  "起点": "n423",
  "终点": "n424",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e552",
  "起点": "n424",
  "终点": "n425",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e553",
  "起点": "n425",
  "终点": "n426",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e554",
  "起点": "n426",
  "终点": "n423",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e555",
  "起点": "n395",
  "终点": "n425",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e556",
  "起点": "n395",
  "终点": "n426",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e557",
  "起点": "n425",
  "终点": "n423",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e558",
  "起点": "n426",
  "终点": "n424",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e559",
  "起点": "n156",
  "终点": "n429",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e560",
  "起点": "n156",
  "终点": "n431",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e561",
  "起点": "n156",
  "终点": "n433",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e562",
  "起点": "n156",
  "终点": "n430",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e563",
  "起点": "n156",
  "终点": "n432",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e564",
  "起点": "n10",
  "终点": "n328",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e565",
  "起点": "n436",
  "终点": "n429",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e566",
  "起点": "n436",
  "终点": "n435",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e567",
  "起点": "n435",
  "终点": "n434",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e568",
  "起点": "n434",
  "终点": "n437",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e569",
  "起点": "n437",
  "终点": "n411",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e570",
  "起点": "n434",
  "终点": "n366",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e571",
  "起点": "n436",
  "终点": "n396",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e572",
  "起点": "n434",
  "终点": "n395",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e573",
  "起点": "n429",
  "终点": "n437",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e574",
  "起点": "n437",
  "终点": "n433",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e575",
  "起点": "n434",
  "终点": "n433",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e576",
  "起点": "n434",
  "终点": "n432",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e577",
  "起点": "n435",
  "终点": "n430",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e578",
  "起点": "n435",
  "终点": "n431",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e579",
  "起点": "n431",
  "终点": "n437",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e580",
  "起点": "n438",
  "终点": "n376",
  "时间": 120,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e581",
  "起点": "n439",
  "终点": "n374",
  "时间": 60,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e582",
  "起点": "n440",
  "终点": "n367",
  "时间": 60,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e583",
  "起点": "n441",
  "终点": "n357",
  "时间": 120,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e584",
  "起点": "n442",
  "终点": "n356",
  "时间": 120,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e585",
  "起点": "n443",
  "终点": "n355",
  "时间": 120,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e586",
  "起点": "n444",
  "终点": "n354",
  "时间": 120,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e587",
  "起点": "n438",
  "终点": "n518",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e588",
  "起点": "n518",
  "终点": "n520",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e589",
  "起点": "n520",
  "终点": "n521",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e590",
  "起点": "n521",
  "终点": "n524",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e591",
  "起点": "n524",
  "终点": "n542",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e592",
  "起点": "n438",
  "终点": "n519",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e593",
  "起点": "n518",
  "终点": "n517",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e594",
  "起点": "n517",
  "终点": "n519",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e595",
  "起点": "n519",
  "终点": "n508",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e596",
  "起点": "n517",
  "终点": "n509",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e597",
  "起点": "n509",
  "终点": "n546",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e598",
  "起点": "n546",
  "终点": "n508",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e599",
  "起点": "n546",
  "终点": "n168",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e600",
  "起点": "n439",
  "终点": "n508",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e601",
  "起点": "n439",
  "终点": "n545",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e602",
  "起点": "n545",
  "终点": "n503",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e603",
  "起点": "n508",
  "终点": "n503",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e604",
  "起点": "n439",
  "终点": "n507",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e605",
  "起点": "n507",
  "终点": "n440",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e606",
  "起点": "n507",
  "终点": "n506",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e607",
  "起点": "n506",
  "终点": "n545",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e608",
  "起点": "n506",
  "终点": "n504",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e609",
  "起点": "n506",
  "终点": "n471",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e610",
  "起点": "n440",
  "终点": "n471",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e611",
  "起点": "n503",
  "终点": "n504",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e612",
  "起点": "n440",
  "终点": "n469",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e613",
  "起点": "n469",
  "终点": "n468",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e614",
  "起点": "n471",
  "终点": "n468",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e615",
  "起点": "n468",
  "终点": "n465",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e616",
  "起点": "n469",
  "终点": "n441",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e617",
  "起点": "n471",
  "终点": "n470",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e618",
  "起点": "n470",
  "终点": "n504",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e619",
  "起点": "n465",
  "终点": "n441",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e620",
  "起点": "n464",
  "终点": "n442",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e621",
  "起点": "n441",
  "终点": "n442",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e622",
  "起点": "n465",
  "终点": "n464",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e623",
  "起点": "n465",
  "终点": "n548",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e624",
  "起点": "n548",
  "终点": "n466",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e625",
  "起点": "n464",
  "终点": "n551",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e626",
  "起点": "n551",
  "终点": "n466",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e627",
  "起点": "n466",
  "终点": "n467",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e628",
  "起点": "n467",
  "终点": "n468",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e629",
  "起点": "n467",
  "终点": "n470",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e630",
  "起点": "n549",
  "终点": "n442",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e631",
  "起点": "n549",
  "终点": "n458",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e632",
  "起点": "n551",
  "终点": "n461",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e633",
  "起点": "n466",
  "终点": "n483",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e634",
  "起点": "n503",
  "终点": "n502",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e635",
  "起点": "n504",
  "终点": "n547",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e636",
  "起点": "n547",
  "终点": "n501",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e637",
  "起点": "n501",
  "终点": "n502",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e638",
  "起点": "n547",
  "终点": "n170",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e639",
  "起点": "n502",
  "终点": "n495",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e640",
  "起点": "n495",
  "终点": "n499",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e641",
  "起点": "n499",
  "终点": "n511",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e642",
  "起点": "n511",
  "终点": "n544",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e643",
  "起点": "n544",
  "终点": "n509",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e644",
  "起点": "n544",
  "终点": "n510",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e645",
  "起点": "n510",
  "终点": "n512",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e646",
  "起点": "n512",
  "终点": "n511",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e647",
  "起点": "n510",
  "终点": "n516",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e648",
  "起点": "n516",
  "终点": "n517",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e649",
  "起点": "n512",
  "终点": "n513",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e650",
  "起点": "n499",
  "终点": "n513",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e651",
  "起点": "n521",
  "终点": "n522",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e652",
  "起点": "n522",
  "终点": "n510",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e653",
  "起点": "n520",
  "终点": "n420",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e654",
  "起点": "n512",
  "终点": "n526",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e655",
  "起点": "n526",
  "终点": "n527",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e657",
  "起点": "n526",
  "终点": "n522",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e658",
  "起点": "n523",
  "终点": "n522",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e659",
  "起点": "n525",
  "终点": "n523",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e660",
  "起点": "n523",
  "终点": "n533",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e661",
  "起点": "n536",
  "终点": "n525",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e662",
  "起点": "n536",
  "终点": "n533",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e663",
  "起点": "n533",
  "终点": "n526",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e664",
  "起点": "n533",
  "终点": "n532",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e665",
  "起点": "n532",
  "终点": "n527",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e666",
  "起点": "n532",
  "终点": "n535",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e667",
  "起点": "n535",
  "终点": "n536",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e668",
  "起点": "n536",
  "终点": "n537",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e669",
  "起点": "n537",
  "终点": "n538",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e670",
  "起点": "n538",
  "终点": "n535",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e671",
  "起点": "n542",
  "终点": "n541",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e672",
  "起点": "n541",
  "终点": "n539",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e673",
  "起点": "n538",
  "终点": "n539",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e674",
  "起点": "n534",
  "终点": "n540",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e675",
  "起点": "n530",
  "终点": "n543",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e676",
  "起点": "n539",
  "终点": "n540",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e677",
  "起点": "n540",
  "终点": "n543",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e678",
  "起点": "n535",
  "终点": "n534",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e679",
  "起点": "n534",
  "终点": "n531",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e680",
  "起点": "n532",
  "终点": "n531",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e681",
  "起点": "n531",
  "终点": "n529",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e682",
  "起点": "n528",
  "终点": "n527",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e683",
  "起点": "n528",
  "终点": "n529",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e684",
  "起点": "n528",
  "终点": "n213",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e685",
  "起点": "n537",
  "终点": "n525",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e686",
  "起点": "n524",
  "终点": "n525",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e687",
  "起点": "n531",
  "终点": "n530",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e688",
  "起点": "n529",
  "终点": "n530",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e690",
  "起点": "n515",
  "终点": "n497",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e691",
  "起点": "n497",
  "终点": "n496",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e692",
  "起点": "n515",
  "终点": "n514",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e693",
  "起点": "n528",
  "终点": "n514",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e694",
  "起点": "n497",
  "终点": "n499",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e695",
  "起点": "n514",
  "终点": "n513",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e696",
  "起点": "n496",
  "终点": "n495",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e697",
  "起点": "n496",
  "终点": "n505",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e698",
  "起点": "n505",
  "终点": "n494",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e699",
  "起点": "n494",
  "终点": "n484",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e700",
  "起点": "n484",
  "终点": "n485",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e701",
  "起点": "n484",
  "终点": "n483",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e702",
  "起点": "n483",
  "终点": "n479",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e703",
  "起点": "n501",
  "终点": "n505",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e704",
  "起点": "n505",
  "终点": "n470",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e705",
  "起点": "n553",
  "终点": "n485",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e706",
  "起点": "n553",
  "终点": "n479",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e707",
  "起点": "n553",
  "终点": "n478",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e708",
  "起点": "n479",
  "终点": "n552",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e709",
  "起点": "n552",
  "终点": "n459",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e710",
  "起点": "n552",
  "终点": "n162",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e711",
  "起点": "n459",
  "终点": "n461",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e712",
  "起点": "n461",
  "终点": "n483",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e713",
  "起点": "n485",
  "终点": "n486",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e714",
  "起点": "n478",
  "终点": "n477",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e715",
  "起点": "n477",
  "终点": "n486",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e716",
  "起点": "n486",
  "终点": "n498",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e717",
  "起点": "n494",
  "终点": "n158",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e718",
  "起点": "n498",
  "终点": "n497",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e719",
  "起点": "n500",
  "终点": "n498",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e720",
  "起点": "n500",
  "终点": "n515",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e721",
  "起点": "n500",
  "终点": "n492",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e722",
  "起点": "n492",
  "终点": "n530",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e723",
  "起点": "n492",
  "终点": "n493",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e724",
  "起点": "n493",
  "终点": "n543",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e725",
  "起点": "n500",
  "终点": "n487",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e726",
  "起点": "n490",
  "终点": "n492",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e727",
  "起点": "n491",
  "终点": "n493",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e728",
  "起点": "n491",
  "终点": "n490",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e729",
  "起点": "n490",
  "终点": "n487",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e730",
  "起点": "n487",
  "终点": "n486",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e689",
  "起点": "n554",
  "终点": "n515",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e731",
  "起点": "n554",
  "终点": "n530",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e732",
  "起点": "n554",
  "终点": "n203",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e656",
  "起点": "n555",
  "终点": "n169",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e733",
  "起点": "n555",
  "终点": "n513",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e734",
  "起点": "n555",
  "终点": "n527",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e735",
  "起点": "n548",
  "终点": "n165",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e736",
  "起点": "n487",
  "终点": "n488",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e737",
  "起点": "n488",
  "终点": "n476",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e738",
  "起点": "n476",
  "终点": "n477",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e739",
  "起点": "n489",
  "终点": "n490",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e740",
  "起点": "n489",
  "终点": "n475",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e741",
  "起点": "n474",
  "终点": "n491",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e742",
  "起点": "n489",
  "终点": "n488",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e743",
  "起点": "n474",
  "终点": "n475",
  "时间": 50,
  "风险": ""
 },
 {
  "路段ID": "e744",
  "起点": "n475",
  "终点": "n476",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e745",
  "起点": "n474",
  "终点": "n473",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e746",
  "起点": "n473",
  "终点": "n472",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e747",
  "起点": "n472",
  "终点": "n462",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e748",
  "起点": "n462",
  "终点": "n463",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e749",
  "起点": "n463",
  "终点": "n447",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e750",
  "起点": "n481",
  "终点": "n475",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e751",
  "起点": "n476",
  "终点": "n480",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e752",
  "起点": "n480",
  "终点": "n460",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e753",
  "起点": "n460",
  "终点": "n478",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e754",
  "起点": "n460",
  "终点": "n459",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e755",
  "起点": "n481",
  "终点": "n482",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e756",
  "起点": "n482",
  "终点": "n454",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e757",
  "起点": "n454",
  "终点": "n460",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e758",
  "起点": "n453",
  "终点": "n462",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e759",
  "起点": "n453",
  "终点": "n454",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e760",
  "起点": "n453",
  "终点": "n451",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e762",
  "起点": "n448",
  "终点": "n447",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e763",
  "起点": "n448",
  "终点": "n201",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e764",
  "起点": "n451",
  "终点": "n455",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e765",
  "起点": "n455",
  "终点": "n457",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e766",
  "起点": "n455",
  "终点": "n195",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e767",
  "起点": "n457",
  "终点": "n454",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e768",
  "起点": "n457",
  "终点": "n459",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e769",
  "起点": "n461",
  "终点": "n458",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e770",
  "起点": "n458",
  "终点": "n456",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e771",
  "起点": "n458",
  "终点": "n457",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e772",
  "起点": "n456",
  "终点": "n455",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e773",
  "起点": "n451",
  "终点": "n450",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e774",
  "起点": "n448",
  "终点": "n449",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e775",
  "起点": "n447",
  "终点": "n446",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e776",
  "起点": "n446",
  "终点": "n449",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e777",
  "起点": "n449",
  "终点": "n450",
  "时间": 80,
  "风险": ""
 },
 {
  "路段ID": "e778",
  "起点": "n450",
  "终点": "n443",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e779",
  "起点": "n443",
  "终点": "n456",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e780",
  "起点": "n443",
  "终点": "n550",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e781",
  "起点": "n163",
  "终点": "n550",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e782",
  "起点": "n550",
  "终点": "n444",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e783",
  "起点": "n444",
  "终点": "n449",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e784",
  "起点": "n444",
  "终点": "n452",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e785",
  "起点": "n446",
  "终点": "n445",
  "时间": 150,
  "风险": ""
 },
 {
  "路段ID": "e786",
  "起点": "n445",
  "终点": "n452",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e787",
  "起点": "n452",
  "终点": "n166",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e788",
  "起点": "n157",
  "终点": "n549",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e789",
  "起点": "n556",
  "终点": "n422",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e790",
  "起点": "n556",
  "终点": "n438",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e791",
  "起点": "n556",
  "终点": "n518",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e792",
  "起点": "n556",
  "终点": "n557",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e793",
  "起点": "n558",
  "终点": "n521",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e794",
  "起点": "n559",
  "终点": "n558",
  "时间": 150,
  "风险": ""
 },
 {
  "路段ID": "e795",
  "起点": "n558",
  "终点": "n556",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e796",
  "起点": "n560",
  "终点": "n415",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e797",
  "起点": "n561",
  "终点": "n559",
  "时间": 60,
  "风险": "海上航路，务必要用船才能到达"
 },
 {
  "路段ID": "e798",
  "起点": "n557",
  "终点": "n561",
  "时间": 60,
  "风险": "海上航路，务必要用船才能到达"
 },
 {
  "路段ID": "e799",
  "起点": "n560",
  "终点": "n561",
  "时间": 60,
  "风险": "海上航路，务必要用船才能到达"
 },
 {
  "路段ID": "e801",
  "起点": "n563",
  "终点": "n562",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e802",
  "起点": "n563",
  "终点": "n564",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e803",
  "起点": "n562",
  "终点": "n224",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e800",
  "起点": "n562",
  "终点": "n565",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e804",
  "起点": "n565",
  "终点": "n542",
  "时间": 120,
  "风险": "经过天璇河上方"
 },
 {
  "路段ID": "e805",
  "起点": "n568",
  "终点": "n462",
  "时间": 180,
  "风险": "经过天璇河上方"
 },
 {
  "路段ID": "e806",
  "起点": "n567",
  "终点": "n543",
  "时间": 90,
  "风险": "经过天璇河上方"
 },
 {
  "路段ID": "e807",
  "起点": "n566",
  "终点": "n565",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e808",
  "起点": "n566",
  "终点": "n567",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e809",
  "起点": "n566",
  "终点": "n223",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e810",
  "起点": "n567",
  "终点": "n586",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e811",
  "起点": "n586",
  "终点": "n211",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e812",
  "起点": "n225",
  "终点": "n570",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e813",
  "起点": "n570",
  "终点": "n567",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e814",
  "起点": "n570",
  "终点": "n223",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e815",
  "起点": "n571",
  "终点": "n222",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e816",
  "起点": "n563",
  "终点": "n571",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e817",
  "起点": "n571",
  "终点": "n569",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e818",
  "起点": "n569",
  "终点": "n573",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e819",
  "起点": "n573",
  "终点": "n574",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e820",
  "起点": "n574",
  "终点": "n575",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e821",
  "起点": "n575",
  "终点": "n576",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e822",
  "起点": "n576",
  "终点": "n577",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e823",
  "起点": "n577",
  "终点": "n578",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e824",
  "起点": "n578",
  "终点": "n579",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e825",
  "起点": "n569",
  "终点": "n572",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e826",
  "起点": "n572",
  "终点": "n570",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e827",
  "起点": "n572",
  "终点": "n221",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e828",
  "起点": "n588",
  "终点": "n569",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e829",
  "起点": "n576",
  "终点": "n587",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e830",
  "起点": "n587",
  "终点": "n211",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e831",
  "起点": "n587",
  "终点": "n568",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e832",
  "起点": "n568",
  "终点": "n584",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e833",
  "起点": "n584",
  "终点": "n583",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e834",
  "起点": "n583",
  "终点": "n582",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e835",
  "起点": "n582",
  "终点": "n581",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e836",
  "起点": "n581",
  "终点": "n580",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e837",
  "起点": "n584",
  "终点": "n226",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e838",
  "起点": "n582",
  "终点": "n208",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e839",
  "起点": "n583",
  "终点": "n585",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e840",
  "起点": "n579",
  "终点": "n580",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e841",
  "起点": "n585",
  "终点": "n210",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e842",
  "起点": "n585",
  "终点": "n207",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e843",
  "起点": "n597",
  "终点": "n585",
  "时间": 180,
  "风险": "经过天璇河上方"
 },
 {
  "路段ID": "e844",
  "起点": "n592",
  "终点": "n580",
  "时间": 240,
  "风险": "经过天璇河上方"
 },
 {
  "路段ID": "e845",
  "起点": "n593",
  "终点": "n594",
  "时间": 240,
  "风险": "经过天璇河上方"
 },
 {
  "路段ID": "e846",
  "起点": "n580",
  "终点": "n593",
  "时间": 90,
  "风险": ""
 },
 {
  "路段ID": "e847",
  "起点": "n599",
  "终点": "n447",
  "时间": 30,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e848",
  "起点": "n445",
  "终点": "n600",
  "时间": 30,
  "风险": "经过天玑渠上方"
 },
 {
  "路段ID": "e849",
  "起点": "n282",
  "终点": "n601",
  "时间": 60,
  "风险": "经过天权川上方"
 },
 {
  "路段ID": "e850",
  "起点": "n602",
  "终点": "n601",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e851",
  "起点": "n602",
  "终点": "n327",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e852",
  "起点": "n602",
  "终点": "n591",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e853",
  "起点": "n601",
  "终点": "n600",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e855",
  "起点": "n599",
  "终点": "n603",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e856",
  "起点": "n604",
  "终点": "n328",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e857",
  "起点": "n604",
  "终点": "n605",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e858",
  "起点": "n605",
  "终点": "n599",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e859",
  "起点": "n598",
  "终点": "n603",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e860",
  "起点": "n603",
  "终点": "n167",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e861",
  "起点": "n603",
  "终点": "n597",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e862",
  "起点": "n608",
  "终点": "n597",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e863",
  "起点": "n608",
  "终点": "n606",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e864",
  "起点": "n608",
  "终点": "n590",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e865",
  "起点": "n606",
  "终点": "n607",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e866",
  "起点": "n607",
  "终点": "n324",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e867",
  "起点": "n606",
  "终点": "n592",
  "时间": 180,
  "风险": ""
 },
 {
  "路段ID": "e868",
  "起点": "n592",
  "终点": "n596",
  "时间": 60,
  "风险": ""
 },
 {
  "路段ID": "e869",
  "起点": "n596",
  "终点": "n589",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e870",
  "起点": "n596",
  "终点": "n594",
  "时间": 120,
  "风险": ""
 },
 {
  "路段ID": "e871",
  "起点": "n594",
  "终点": "n595",
  "时间": 240,
  "风险": ""
 },
 {
  "路段ID": "e872",
  "起点": "n594",
  "终点": "n330",
  "时间": 300,
  "风险": ""
 },
 {
  "路段ID": "e873",
  "起点": "n546",
  "终点": "n419",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e874",
  "起点": "n419",
  "终点": "n502",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e875",
  "起点": "n419",
  "终点": "n509",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e876",
  "起点": "n511",
  "终点": "n419",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e877",
  "起点": "n477",
  "终点": "n204",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e878",
  "起点": "n609",
  "终点": "n316",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e879",
  "起点": "n609",
  "终点": "n11",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e854",
  "起点": "n611",
  "终点": "n605",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e880",
  "起点": "n611",
  "终点": "n600",
  "时间": 30,
  "风险": ""
 },
 {
  "路段ID": "e881",
  "起点": "n610",
  "终点": "n611",
  "时间": 15,
  "风险": ""
 },
 {
  "路段ID": "e761",
  "起点": "n612",
  "终点": "n451",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e882",
  "起点": "n612",
  "终点": "n448",
  "时间": 40,
  "风险": ""
 },
 {
  "路段ID": "e883",
  "起点": "n612",
  "终点": "n613",
  "时间": 15,
  "风险": ""
 }
],
  路线表: [],
};
// @@路网_END@@

const 路网节点 = id => 路网.节点表.find(n => n.节点ID === id);

export function coldStoryMovementReport(请求) {
  return !!请求 && !请求.请求ID && !请求.规划节点链?.length
    && (请求.等效步行分钟 != null || (请求.路线ID == null || 请求.路线ID === '' || 请求.路线ID === '本轮步行')
      && typeof 请求.终点节点ID === 'string' && !!请求.终点节点ID);
}

export function coldInheritedWalkingJump(state) {
  const top = state.顶层, movement = top?.地图系统?.移动状态, jump = top?.跳跃时间;
  if (!movement || jump?.跳跃状态 !== '请求中' || movement.途经节点链?.length !== 2 ||
      jump.跳跃前时间 !== movement.开始时间 ||
      jump.跳跃分钟数 !== movement.总时间) return false;
  const [from, to] = movement.途经节点链;
  if (top.地图系统.当前节点ID !== from || movement.目标节点ID !== to || !路网.路段表.some(edge =>
      edge.路段ID === movement.路线ID && (edge.起点 === from && edge.终点 === to || edge.起点 === to && edge.终点 === from))) return false;
  const epoch = value => typeof value === 'string' ? Date.parse(value.replace(' ', 'T') + 'Z') : NaN;
  return epoch(jump.目标时间) - epoch(jump.跳跃前时间) === movement.总时间 * 60000;
}

export function coldJumpWrite(path) {
  return path[0] === '顶层' && path[1] === '跳跃时间';
}

function coldCancellation(event) {
  return event.entry.路径.join('.') === '顶层.地图系统.移动状态' && event.entry.值 === null;
}

export function createColdMechanicalKernel(options) {
function 结构化篝火条目() { return { 名称: '篝火', 属性: ['火边', '光照充足', { 临界值因素: -10 }], _来源: '篝火' }; }
function 是结构化篝火(row) { return row?._来源 === '篝火'; }
function 清理篝火(顶层) {
  const 派 = 顶层._派生 || (顶层._派生 = {});
  顶层.附加环境 = asArr(顶层.附加环境).filter(x => !是结构化篝火(x));
  派.火堆燃料 = null;
  派.篝火剩余分钟 = 0;
  派.点火时间 = '';
  派.篝火地点 = '';
}
function 有燃篝火(顶层) {
  return asArr(顶层?.附加环境).some(是结构化篝火) && Number(顶层?._派生?.篝火剩余分钟) > 0;
}
const 手臂部位枚举 = ['左上臂', '右上臂', '左下臂', '右下臂'];
function 已定义疾病恶化明细(疾病) {
  if (!疾病 || typeof 疾病 !== 'object') return undefined;
  const 名称 = String(疾病.疾病名 || '').trim();
  const 部位 = String(疾病.部位 || '').trim();
  if (名称 === '动脉破裂') return { 触发条件: '持续恶化', 间隔分钟: 1, 每次减少健康值: 4, 作用部位: 部位 };
  // schema 的手臂部位枚举为 左上臂/右上臂/左下臂/右下臂，不含泛化「手臂」；只认这四个，其余部位不匹配
  if (名称 === '手臂骨折' || (名称 === '骨折' && 手臂部位枚举.includes(部位))) return { 触发条件: '持续恶化', 间隔分钟: 30, 每次减少健康值: 1, 作用部位: 部位 };
  if (名称 === '腹泻') return { 触发条件: '持续恶化', 间隔分钟: 120, 每次减少健康值: 1, 作用部位: 部位 };
  if (名称 === '肌肉拉伤' || 名称 === '轻感冒' || 名称 === '感冒') return null;
  return undefined;
}
function 应用已定义疾病恶化规则(疾病) {
  const 明细 = 已定义疾病恶化明细(疾病);
  if (明细 === undefined) return;
  if (明细 === null) { if (疾病 && typeof 疾病 === 'object') delete 疾病.健康损失明细; return; }
  疾病.健康损失明细 = 明细;
}
function 抑制疾病(病) {
  病.状态 = '抑制中';
  病.治愈方式 = '药物治疗';
  病.治愈剩余时间 = 0;
  病.自然自愈计时 = false;
  病._恶化累加 = 0;
}
function 结算已抑制疾病(数据) {
  const 疾病表 = [数据.主角?.疾病];
  for (const 类 of ['重要角色', '路人角色']) {
    for (const r of Object.values(数据.角色?.[类] || {})) 疾病表.push(r?.角色疾病);
  }
  for (const 表 of 疾病表) {
    for (const 病 of Object.values(表 || {})) if (病?.状态 === '抑制中') 抑制疾病(病);
  }
}

function 应用疾病治疗状态(疾病, 效果列表 = null, 疾病ID = '') {
  if (!疾病 || typeof 疾病 !== 'object') return;
  const 状态 = String(疾病.状态 || ''), 方式 = String(疾病.治愈方式 || '');
  const 自然 = 方式 === '自然自愈' && (状态 === '未治愈' || 状态 === '治愈中');
  const 药物 = 方式 === '药物治疗' && 状态 === '治愈中';
  if (!自然 && !药物) return;
  delete 疾病.健康损失明细;
  if (Object.prototype.hasOwnProperty.call(疾病, '_恶化累加')) 疾病._恶化累加 = 0;
  if (药物 && Array.isArray(效果列表) && 疾病ID) {
    for (let i = 效果列表.length - 1; i >= 0; i--) if (效果列表[i]?.来源 === 疾病ID) 效果列表.splice(i, 1);
  }
}
function 主角疾病路径(疾病ID) { return ['主角', '疾病', String(疾病ID)]; }
function 确保腹泻水分效果(疾病ID, 疾病, 效果列表, 持有者 = '主角', 结束路径 = null) {
  if (疾病?.疾病名 !== '腹泻' || !疾病ID || !Array.isArray(效果列表)) return;
  const 效果ID = 疾病ID + '_水分';
  const 目标变量 = 持有者 + '.水分消耗速度';
  const 同源 = 效果 => 效果?.效果ID === 效果ID || (效果?.来源 === 疾病ID && 效果?.目标变量 === 目标变量);
  const 自然自愈保留 = 疾病.治愈方式 === '自然自愈' && (疾病.状态 === '未治愈' || 疾病.状态 === '治愈中');
  if (!['未治愈', '抑制中'].includes(疾病.状态) && !自然自愈保留) {
    for (let i = 效果列表.length - 1; i >= 0; i--) if (同源(效果列表[i])) 效果列表.splice(i, 1);
    return;
  }
  const 路径 = Array.isArray(结束路径) && 结束路径.length && 结束路径.every(x => typeof x === 'string' && x && !['__proto__', 'prototype', 'constructor'].includes(x))
    ? 结束路径.slice() : (持有者 === '主角' ? 主角疾病路径(疾病ID) : null);
  if (!路径) return; // 同伴缺少自身容器路径：不造指向别处的效果
  const 已存在 = 效果列表.find(同源);
  if (已存在) { 已存在.结束条件 = { 变量路径: 路径, 判定: '不存在' }; return; } // 幂等：只校正路径，不叠加
  const 时长 = Number(疾病.治愈剩余时间);
  效果列表.push({
    效果ID, 效果名称: '腹泻脱水倾向', 目标变量,
    数值: 100, 类型: 'percent', 部位: '全身',
    剩余分钟: Number.isFinite(时长) && 时长 > 0 ? 时长 : null,
    结束条件: { 变量路径: 路径, 判定: '不存在' },
    来源: 疾病ID,
  });
}
function 铜毒通知仍有效(数据, 事件) {
  if (!事件 || 事件.类型 !== '铜毒') return true;
  let 键; try { 键 = JSON.parse(事件.事实键); } catch { return false; }
  if (!Array.isArray(键) || 键[0] !== '铜毒') return false;
  const c = 数据?.敌人?.感染者敌人?.[键[1]]?.铜毒;
  return c?.状态 === '活动' && c._提示身份 === 事件.身份
    && 数据?.顶层?._派生?.时间线状态?.当前序号 === 事件.线;
}
function 维护铜毒状态(数据) {
  const 表 = 数据?.敌人?.感染者敌人 || {};
  for (const [id, e] of Object.entries(表)) {
    if (!e || typeof e !== 'object') continue;
    const c = e.铜毒;
    const 旧 = Object.prototype.hasOwnProperty.call(e, '纯铜异物') || !!(c && typeof c === 'object'
      && ['是否触发', '致死量', '剩余分钟', '是否暂停'].some(k => Object.prototype.hasOwnProperty.call(c, k)));
    if (旧) {
      delete e.纯铜异物;
      delete e.铜毒;
      if (Array.isArray(e.敌人状态?.核心)) e.敌人状态.核心 = e.敌人状态.核心.filter(x => x !== '铜毒' && x !== '铜毒致死');
      continue;
    }
    if (!c || c.状态 !== '活动') continue;
    const 类型 = String(e.敌人类型 || '');
    if (!['秽行', '凶搏', '灾殃'].includes(类型)) { delete e.铜毒; continue; }
    c._累计战斗分钟 = Math.max(0, Number(c._累计战斗分钟) || 0);
    c._连续休息分钟 = Math.max(0, Number(c._连续休息分钟) || 0);
  }
  清理铜毒待发通知(数据);
}
function 结算铜毒(数据, 分钟, 起始毫秒, 时间前态 = null) {
  维护铜毒状态(数据);
  const 顶 = 数据?.顶层;
  const 战斗 = 顶?.情境标志?.战斗中;
  const 前战斗 = 时间前态?.顶层?.情境标志?.战斗中;
  const 原战斗 = typeof 前战斗 === 'boolean' ? 前战斗 : 战斗;
  const 线 = 顶?._派生?.时间线状态?.当前序号;
  const 时长 = Number(分钟), 起 = Number(起始毫秒), 止 = 起 + 时长 * 60000;
  if (typeof 战斗 !== 'boolean' || !Number.isSafeInteger(线) || 线 < 1
    || !Number.isFinite(起) || 起始毫秒 == null || !Number.isFinite(时长) || 时长 <= 0 || !Number.isFinite(止)) return;
  const 阈值表 = { 秽行: 20, 凶搏: 15, 灾殃: 240 };
  for (const [id, e] of Object.entries(数据?.敌人?.感染者敌人 || {})) {
    const c = e?.铜毒, 类型 = e?.敌人类型;
    if (c?.状态 !== '活动' || !Object.prototype.hasOwnProperty.call(阈值表, 类型)) continue;
    // 还原到另一条时间线时只保留状态与已存累计；旧线水位不能压住新线时间段。
    const 同线 = c._时间线 === 线;
    const 水位 = 同线 && Number.isFinite(c._结算止毫秒) ? c._结算止毫秒 : 起;
    const 档 = 数据?.敌人?.灾殃与尸山血海档案?.[id];
    const 前档 = 时间前态?.敌人?.灾殃与尸山血海档案?.[id];
    const 前毒 = 时间前态?.敌人?.感染者敌人?.[id]?.铜毒;
    const 本态 = 战斗 ? '战斗' : 档?.敌人类型 === '灾殃' && 档.当前状态 === '恢复中' ? '休息' : '';
    const 前态 = !时间前态 ? 本态 : 前毒?.状态 !== '活动' ? null
      : 原战斗 ? '战斗' : 前档?.敌人类型 === '灾殃' && 前档.当前状态 === '恢复中' ? '休息' : '';
    const 中 = (起 + 止) / 2;
    const 区间 = 前态 === 本态 ? [[起, 止, 本态]] : [[起, 中, 前态], [中, 止, 本态]];
    let 已结至 = 水位;
    for (const [段起, 段止, 状态] of 区间) {
      const 新起 = Math.max(段起, 已结至), 新分 = Math.max(0, (段止 - 新起) / 60000);
      if (状态 === null || 新分 <= 0) continue;
      if (!Number.isFinite(c._周期起毫秒)) c._周期起毫秒 = 新起;
      if (状态 === '战斗') { c._累计战斗分钟 += 新分; c._连续休息分钟 = 0; }
      else if (状态 === '休息' && 类型 === '灾殃') {
        c._连续休息分钟 = (同线 && 段起 <= 已结至 ? c._连续休息分钟 : 0) + 新分;
        if (c._连续休息分钟 >= 480) { delete e.铜毒; break; }
      } else c._连续休息分钟 = 0;
      c._时间线 = 线;
      c._结算止毫秒 = 已结至 = 段止;
    }
    if (!e.铜毒) continue;
    if (c._累计战斗分钟 >= 阈值表[类型] && !c._提示身份) {
      const 事实键 = JSON.stringify(['铜毒', id, 线, c._周期起毫秒]);
      const 身份 = 记剧情通知事件(顶, '铜毒', `《注意！！！${String(e.敌人名称 || id)}的铜毒已到致死阶段。正文必须描写毒发和死亡；确认死亡后，它不能再攻击、追赶或自行恢复。请按现场可察觉的变化承接。》`, 事实键);
      // 入仓失败不提前记已通知；持久化/模型交付由既有剧情通知通道负责。
      if (身份) c._提示身份 = 身份;
    }
  }
  清理铜毒待发通知(数据);
}
function 清理铜毒待发通知(数据) {
  const 顶 = 数据?.顶层, w = 顶?._派生?.$剧情通知;
  if (!Array.isArray(w?.事件)) return;
  const 归属 = 剧情通知归属(顶);
  if (!归属) return;
  for (let i = w.事件.length - 1; i >= 0; i--) {
    const e = w.事件[i];
    if (e?.类型 !== '铜毒' || e.已交付 === true || e.线 !== 归属.线 || e.聊天 !== 归属.聊天 || 铜毒通知仍有效(数据, e)) continue;
    w.事件.splice(i, 1);
  }
}
if (!options || typeof options.lodash?.cloneDeep !== 'function') throw Error('LODASH_REQUIRED');
  const nativeMath = BrowserMath, NativeDate = BrowserDate;
  const _ = options.lodash;
  const clone = value => _.cloneDeep(value);
  const frozenView = clone(options.achievementView || {});
  const entropy=options.entropyProducer;
  const observeLocation=options.executionPermit&&coldExecutionPermits.has(options.executionPermit);
  if(options.executionPermit&&!observeLocation)throw Error('REAL_EXECUTION_PERMIT_REQUIRED');
  if(entropy&&!coldEntropyProducers.has(entropy))throw Error('REAL_ENTROPY_PRODUCER_REQUIRED');
  const tape = [...(options.randomTape || [])];
  if(entropy){options={...options,clockMs:entropy.clockMs};}
  if(tape.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>=1))throw Error('RANDOM_TAPE_INVALID');
  if(options.clockMs!==undefined&&(!Number.isSafeInteger(options.clockMs)||options.clockMs<0))throw Error('CLOCK_INVALID');
  let boot = true, disposed = false, randomIndex = 0, denied = null,pipelineUsed=false,primitiveUsed=false;
  const deny = kind => { denied = kind; throw Error('CAPABILITY_DENIED:' + kind); };
  const Math = Object.create(nativeMath);
  Math.random = () => {
    if (boot) return 0.123;
    if(entropy){const value=entropy.next();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)return deny('RANDOM_PRODUCER_INVALID');tape.push(value);}
    if (randomIndex >= tape.length) return deny('RANDOM_TAPE_MISSING');
    return tape[randomIndex++];
  };
  class Date extends NativeDate { constructor(...args){super(...(args.length?args:[options.clockMs??1791000000000]));} static now() { return options.clockMs ?? 1791000000000; } }
  const capturedContext=clone(options.context||{chat:[],chatMetadata:{},chatId:'cold-fixture'});
  const root = {}, handlers = [], effectAttempts = [], localContext = {...capturedContext,getCurrentChatId:()=>capturedContext.chatId};
  const globalThis = { document: { documentElement: root } };
  const window = globalThis, self = globalThis, top = globalThis, parent = globalThis;
  window.window = window; window.self = self; window.top = top; window.parent = parent;
  const document = globalThis.document;
  const diagnostics=[];
  const console = { info(){}, warn(...args){diagnostics.push(clone(args));}, log(){}, error(...args){diagnostics.push(clone(args));} };
  const identityProducer=options.identityProducer;
  if(identityProducer&&!identityEntropyProducers.has(identityProducer))throw Error('PRIVATE_IDENTITY_PRODUCER_REQUIRED');
  const identityReplay=options.identityReplay;
  if(identityReplay!==undefined&&(identityReplay?.version!==1||!Array.isArray(identityReplay.entries)||!Number.isSafeInteger(identityReplay.used)||identityReplay.used!==identityReplay.entries.length))throw Error('IDENTITY_REPLAY_PROTOCOL_REQUIRED');
  const identityTape=clone(identityReplay?.entries??[]);let identityIndex=0,identityPrefixWindow=false;
  const validIdentity=e=>e&&Object.keys(e).sort().join(',')==='api,value'&&(e.api==='randomUUID'&&typeof e.value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(e.value)||e.api==='getRandomValues'&&Array.isArray(e.value)&&e.value.length===16&&e.value.every(x=>Number.isInteger(x)&&x>=0&&x<=255));
  if(identityTape.some(e=>!validIdentity(e)))throw Error('IDENTITY_REPLAY_VALUE_INVALID');
  const identityNext=api=>{try{return identityRead(api);}catch(e){denied=e.message;throw e;}};
  const identityRead=api=>{if(boot)throw Error('IDENTITY_BOOT_FORBIDDEN');
    if(identityIndex===identityTape.length&&identityProducer){const e=identityProducer.next(api);if(!validIdentity(e)||e.api!==api)throw Error('IDENTITY_NATIVE_VALUE_INVALID');identityTape.push(clone(e));}
    const e=identityTape[identityIndex];if(!e)throw Error('IDENTITY_REPLAY_MISSING');if(e.api!==api)throw Error('IDENTITY_REPLAY_API_MISMATCH');identityIndex++;
    return clone(e.value);
  };
  const crypto={randomUUID:()=>identityNext('randomUUID'),getRandomValues:a=>{if(Object.prototype.toString.call(a)!=='[object Uint8Array]'||a.length!==16)throw Error('IDENTITY_RANDOM_VALUES_SHAPE');a.set(identityNext('getRandomValues'));return a;}};
  const syncIdentityRecord=()=>{if(冷记录请求)冷记录请求.identityEntropy={version:1,entries:clone(identityTape.slice(0,identityIndex)),used:identityIndex};};
  globalThis.crypto = crypto;
  const setTimeout = () => 0, setInterval = () => 0, clearTimeout = () => {}, clearInterval = () => {};
  const eventOn = (event, handler) => { handlers.push({ event, handler }); return {stop(){}}; };
  const eventMakeFirst = () => ({stop(){}}), eventMakeLast = () => ({stop(){}}), eventClearAll = () => {};
  const $ = () => ({ on(){}, off(){} });
  const getContext = () => localContext;
  const initializeGlobal = (name, fn) => { globalThis[name] = fn; };
  const waitGlobalInitialized = async () => {};
  const Mvu = { events: {VARIABLE_UPDATE_ENDED: 'private-update'}, getMvuData: (target) => {
    if(target?.type!=='message')return deny('MVU_READ_SCOPE_UNPROVEN');
    const index=target.message_id==='latest'?localContext.chat.length-1:target.message_id;
    if(!Number.isSafeInteger(index)||index<0)return null;
    const message=localContext.chat[index],page=message?.swipe_id??0;
    return Number.isSafeInteger(page)&&page>=0?message?.variables?.[page]??null:null;
  }, replaceMvuData: () => deny('MVU_WRITE') };
  globalThis.Mvu = Mvu;
  const SillyTavern = {getContext}; globalThis.SillyTavern = SillyTavern;
  const injectPrompts = (...args) => {if (!boot) effectAttempts.push({kind:'inject',args:clone(args)});};
  const uninjectPrompts = (...args) => {if (!boot) effectAttempts.push({kind:'uninject',args:clone(args)});};
  const toastr = { info: () => deny('UI'), warning: () => deny('UI'), error: () => deny('UI') };
  const fetch = () => deny('NETWORK'), localStorage = { getItem: () => deny('STORAGE'), setItem: () => deny('STORAGE') };
  const __exports = {};
function 记制作停工事件(顶层, 主角, 目标, 原因, 序) {
  const 名 = String(目标?.制作专属?.目标物品名 || 目标?.物品名 || '');
  if (!名 || !原因) return null;
  return 同步记剧情通知事实事件(顶层, '制作停工',
    `《注意！！！由于${原因}，{{user}}暂时无法继续制作${名}，此前完成的部分仍保留，请描写停下手中工作的经过。》`,
    JSON.stringify(['制作停工', String(目标?._实例ID || ''), 序]));
}
function 制作状态账(顶层, 目标) {
  const 身份 = String(目标?._实例ID || '').trim();
  if (!身份) return null; // 无可靠实例身份：不凑身份、不记账、不发停工
  // 可靠线：必须完整时间线状态可证（缺时间线状态时 移动线号 会回落 1，不得据此伪造可靠身份）
  const 派0 = 顶层?._派生;
  if (!派0 || !派0.时间线状态 || typeof 派0.时间线状态 !== 'object' || Array.isArray(派0.时间线状态)) return null;
  const 线 = 剧情通知现线(派0);
  if (线 === null) return null;
  const w = 剧情通知仓(顶层);
  if (!w.制作状态 || typeof w.制作状态 !== 'object' || Array.isArray(w.制作状态)) w.制作状态 = {};
  let 账 = w.制作状态[身份];
  // 旧线账（线不一致/线不可证）必须重建且未武装：旧线已推进不得被当前轮误用
  if (!账 || typeof 账 !== 'object' || Array.isArray(账) || 账.线 !== 线) {
    账 = { 线, 已用时间: Number(目标?.制作专属?.已用时间) || 0, 已推进: false, 停工: '', 停工序号: 0 };
    w.制作状态[身份] = 账;
  }
  return 账;
}
function data_顶层(数据) { return (数据 && 数据.顶层 && typeof 数据.顶层 === 'object') ? 数据.顶层 : {}; }
function 清制作状态(顶层, 目标) {
  const 身份 = String(目标?._实例ID || '').trim();
  if (!身份) return;
  const w = 顶层?._派生?.$剧情通知;
  if (w && w.制作状态 && typeof w.制作状态 === 'object' && !Array.isArray(w.制作状态)) delete w.制作状态[身份];
}
function 清扫制作状态(顶层, 主角) {
  const w = 顶层?._派生?.$剧情通知;
  if (!w || !w.制作状态 || typeof w.制作状态 !== 'object' || Array.isArray(w.制作状态)) return;
  const 派0 = 顶层?._派生;
  const 有完整线 = !!(派0 && 派0.时间线状态 && typeof 派0.时间线状态 === 'object' && !Array.isArray(派0.时间线状态));
  const 线 = 有完整线 ? 剧情通知现线(派0) : null;
  const 活身份 = new Set(背包栏(主角).filter(it => it?.制作专属).map(it => String(it._实例ID || '').trim()).filter(Boolean));
  // 物品已不在（转成品/移除）+ 旧线账（线不符/线不可证）一并清：即使当下未制作，也不让旧账永久增长
  for (const 键 of Object.keys(w.制作状态)) {
    const 账 = w.制作状态[键];
    if (!活身份.has(键) || 线 === null || !账 || typeof 账 !== 'object' || 账.线 !== 线) delete w.制作状态[键];
  }
}
function 记制作停工(顶层, 主角, 目标, 原因, 账) {
  if (!账) return null;
  if (账.停工) return null; // 已处停工态（含换原因）：不重播、不再记
  const 序 = (Number.isSafeInteger(账.停工序号) ? 账.停工序号 : 0) + 1;
  // 先造事件：成功才落账（失败不写成已停工，避免以后漏发）
  const 身份 = 记制作停工事件(顶层, 主角, 目标, 原因, 序);
  if (!身份) throw new Error('制作停工通知事件存储失败');
  账.停工 = 原因;
  账.停工序号 = 序;
  return 身份;
}
function 记制作完成通知(顶层, 半成品ID, 新成品ID, 物品名) {
  if (!顶层 || typeof 顶层 !== "object") return null;
  const 名 = String(物品名 == null ? "" : 物品名).trim();
  if (!名) return null;
  const 派 = 顶层._派生;
  const 半ID = String(半成品ID == null ? "" : 半成品ID).trim();
  const 成ID = String(新成品ID == null ? "" : 新成品ID).trim();
  if (!半ID || !成ID) return null;
  const 回执 = 派 && 派.结果回执ID ? 派.结果回执ID["制作结果"] : null;
  const 序号 = Number(派 && 派.日志序号);
  if (!回执 || !Number.isSafeInteger(序号) || 序号 <= 0) return null;
  const 正文 = "《注意！！！{{user}}已完成" + 名 + "的制作，请描写最后的加工过程与成品的实际状况。》";
  const 事实键 = (typeof 第三批结果事实键 === "function") ? 第三批结果事实键("制作完成", [半ID, 成ID], "制作结果", 回执, 序号) : JSON.stringify(["制作完成", 半ID, 成ID, 回执, 序号]);
  const 身份 = 同步记剧情通知事实事件(顶层, "制作完成", 正文, 事实键);
  if (!身份) throw new Error("制作完成通知事件存储失败");
  if (typeof 撤未交付制作停工 === "function") 撤未交付制作停工(顶层, 半ID);
  return 身份;
}
function 撤未交付制作停工(顶层, 半成品实例ID) {
  const id = String(半成品实例ID || '').trim();
  if (!id) return 0;
  const w = 剧情通知仓(顶层), src = 剧情通知归属(顶层), line = 剧情通知现线(顶层?._派生);
  const chat = src?.聊天 || '';
  if (!chat || line === null || !Array.isArray(w.事件)) return 0;
  let removed = 0;
  for (let i = w.事件.length - 1; i >= 0; i--) {
    const e = w.事件[i];
    if (!e || e.类型 !== '制作停工' || e.已交付 === true || e.聊天 !== chat || e.线 !== line) continue;
    let outer = null, inner = null;
    try { outer = JSON.parse(String(e.事实键 || '')); inner = Array.isArray(outer) ? JSON.parse(String(outer[0] || '')) : null; } catch { continue; }
    if (!Array.isArray(inner) || inner[0] !== '制作停工' || String(inner[1] || '') !== id) continue;
    w.事件.splice(i, 1);  removed++;
  }
  return removed;
}
function 剧情通知现线(派){return 决战重围现线(派);}
function 用药病名可读(病名) {
  const s = String(病名 == null ? '' : 病名).trim();
  return !!s && !/(未知|不明|待确认|未命名|不确定|疑似)/.test(s);
}
function 用药部位命中(目标, 疾病部位) {
  const a = String(目标 == null ? '' : 目标).trim();
  const b = String(疾病部位 == null ? '' : 疾病部位).trim();
  if (!a || !b) return false;
  if (a === '任意') return true;
  if (a === '全身' || b === '全身') return true;
  if (a === '各肢体') return new Set(['左上臂', '右上臂', '左下臂', '右下臂', '左大腿', '右大腿', '左小腿', '右小腿']).has(b);
  return a === b;
}
function 用药适用命中(疾病名, 适用) {
  const d = String(疾病名 == null ? '' : 疾病名).trim();
  return !!d && Array.isArray(适用) && 适用.some(k => {
    const s = String(k == null ? '' : k).trim();
    return !!s && (d.includes(s) || s.includes(d));
  });
}
function 选择用药未治病症(归属, 请求部位, 药部位, 药适用) {
  const 疾病 = 目标疾病集(归属);
  const 部位 = 请求部位 || 药部位 || '';
  if (!部位) return null;
  const 候选 = Object.values(疾病 || {}).filter(d => {
    if (!d || !['未治愈', '抑制中'].includes(d.状态) || !用药病名可读(d.疾病名)) return false;
    if (!用药部位命中(部位, d.部位)) return false;
    return !用药适用命中(d.疾病名, 药适用);
  });
  return 候选.length === 1 ? 候选[0] : null;
}
function 第三批结果事实键(类型, 事实身份, 结果键, 回执ID, 日志序号 = 0) {
  const t = String(类型 || '').trim(), r = String(结果键 || '').trim(), id = String(回执ID || '').trim();
  const n = Number(日志序号);
  if (!t || !r || !id || !Number.isSafeInteger(n) || n < 0) return '';
  const f = Array.isArray(事实身份) ? 事实身份.map(x => String(x == null ? '' : x)) : String(事实身份 || '');
  if (Array.isArray(f) && f.some(x => !x)) return '';
  if (!Array.isArray(f) && !f) return '';
  return JSON.stringify([t, f, r, id, n]);
}
function 记用药未治通知(顶层, 药名, 病名, 药实例ID) {
  const 派 = 顶层?._派生 || (顶层._派生 = {}), 线 = 剧情通知现线(顶层?._派生);
  const 回执 = 派.结果回执ID?.使用结果, 序号 = Number(派.日志序号);
  const 药 = String(药名 || '').trim(), 病 = String(病名 || '').trim(), 实例 = String(药实例ID || '').trim();
  if (!药 || !病 || !实例 || 线 === null || !Number.isSafeInteger(序号) || 序号 < 1) return null;
  const 事实键 = 第三批结果事实键('用药未治', [实例, '主角', String(线), 病], '使用结果', 回执, 序号);
  if (!事实键) return null;
  const 正文 = `《注意！！！{{user}}已使用${药}，这次用药未对原有的${病}起到治疗作用，请结合当前症状描写用药后的身体状况。》`;
  return 记剧情通知事件(顶层, '用药未治', 正文, 事实键);
}
function 决战重围现线(派) {
  const n = 派?.时间线状态?.当前序号;
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}
function 记决战重围事件(顶层, 地点) {
  const w = 剧情通知仓(顶层);
  if (!w.决战重围 || typeof w.决战重围 !== 'object' || Array.isArray(w.决战重围)) w.决战重围 = { 认领: '', 周期: '' };
  const 线 = 决战重围现线(顶层?._派生);
  const 基准 = 决战重围周期基准(顶层);
  if (线 === null || !决战重围到点(顶层)) return null;
  const 周期 = JSON.stringify([线, 基准]);
  if (w.决战重围.周期 === 周期 && w.决战重围.认领) return w.决战重围.认领; // 同周期已生产/已消费：不重复
  const 处 = String(地点 || 顶层?.地点 || '');
  if (!处) return null; // 地点不可证：不编事件（保持待触发）
  const 身份 = 记剧情通知事件(顶层, '决战重围',
    `《注意！！！玛丽·安安排的烬骨、歌者和王骸已在${处}将{{user}}包围，常规退路已经封死。正文必须先写重围形成和{{user}}眼下能察觉的处境，然后停在人物仍需决定如何应对的地方。突围、逃脱和后续行动须等到实际发生再写。》`,
    JSON.stringify(['决战重围', 周期]));
  if (身份) w.决战重围 = { 认领: String(身份), 周期 };
  return 身份;
}
function 记口罩耗尽事实(顶层, 数据, 主角, 物品) {
  // 会累积＝按 算暴露等级最终 与 环序/级序 同源判断（与 暴露结算 同一口径）：仅当
  //   暴露等级 < 环境要求 才累积；耗尽后降为中暴露，环境同级/更低则不累积；能力豁免计入。
  //   环境枚举外/不可证不猜；已感染由既有感染事件/现况承接。
  const 环序 = { 清朗: 0, 灰霾: 1, 暗雾: 2, 瘴流: 3 };
  const 级序 = { 高暴露: 0, 中暴露: 1, 低暴露: 2, 无暴露: 3 };
  const 环境 = String(顶层?.环境感染度 || '');
  const 已感染 = 主角?.感染倒计时?.是否感染 === true;
  let 会累积 = false;
  try {
    if (Object.prototype.hasOwnProperty.call(环序, 环境)) {
      const 等级 = (typeof 算暴露等级最终 === 'function') ? 算暴露等级最终(顶层, 主角?.装备) : '无暴露';
      if (Object.prototype.hasOwnProperty.call(级序, 等级)) 会累积 = 级序[等级] < 环序[环境];
    }
  } catch (e) { 会累积 = false; }
  // 已感染由既有感染事件/现况承接，不再声称「开始累积」→ 恒用通用版
  const 正文 = (会累积 && !已感染)
    ? '注意：{{user}}呼吸时感到口罩内的空气变得沉重、夹有异味，请结合当前身体状况描写轻咳、喉咙不适等可察觉的反应。'
    : '注意：{{user}}呼吸时感到口罩内的空气变得沉重、夹有异味，请描写这些能察觉的变化。';
  // 生产键＝物品稳定身份（稳定，不含时刻）：同一物品只有在真实跨零时才推进序号；
  // 无可靠身份退回「无身份」桶（仍由序号去重，不按物品名凑身份）。
  const 身份 = String(物品?._实例ID || '').trim();
  const 键 = JSON.stringify(['口罩耗尽', 身份 || '无身份']);
  return 同步记剧情通知事实事件(顶层, '口罩耗尽', 正文, 键);
}
function 空气感染通知归属(数据, 角色) {
  if (!角色) return { 生产键: JSON.stringify(['空气感染', '主角']), 名称: '{{user}}' };
  const 命中 = Object.entries(数据?.角色?.重要角色 || {}).filter(([, 对象]) => 对象 === 角色);
  if (命中.length !== 1) throw new Error('空气感染角色来源不可唯一定位');
  const 键 = 命中[0][0];
  const 卡们 = Array.isArray(数据?.角色?.登场人物卡片) ? 数据.角色.登场人物卡片 : [];
  const 卡 = 卡们.filter(x => x && x.NPC识别名 === 键);
  let 卡身份 = '';
  if (!Object.prototype.hasOwnProperty.call(数据?.角色?.路人角色 || {}, 键) && 卡.length === 1) {
    const 身 = String(卡[0]._身份 || '').trim();
    if (/^[CB](?:[0-9]+|X)H(?:[0-9a-z]{1,8}|X)F(?:[0-9]+|X)P(?:[0-9]+|X)N[0-9]{1,4}$/.test(身) && !/^[CB]XH/.test(身) && 卡们.filter(x => x && x._身份 === 身).length === 1) 卡身份 = 身;
  }
  return { 生产键: JSON.stringify(['空气感染', '角色', '重要角色', 键, 卡身份]), 名称: String(角色.角色名 || 角色.姓名 || 角色.名称 || 键) };
}
function 空气暴露感染(数据, 角色 = null, 感染时刻 = 数据?.顶层?.时间) {
  const 顶层 = 数据?.顶层;
  const 持有者 = 角色 || 数据?.主角;
  const 感染 = 角色 ? 持有者?.角色感染倒计时 : 持有者?.感染倒计时;
  const 暴露度 = 角色 ? 持有者?.角色暴露度 : 持有者?.暴露度;
  const 生命状态 = 角色 ? 持有者?.角色生命状态 : 持有者?.生命状态;
  if (!顶层 || !持有者 || !感染 || 生命状态 !== '存活' || 感染.是否感染 === true) return false;
  if (!感染度门槛({ 当前难度: 顶层.当前难度, 时间: 感染时刻 }) || (Number(暴露度?.累计暴露时长) || 0) < 60) return false;
  感染.是否感染 = true;
  感染.感染时间 = String(感染时刻 || '');
  感染.感染来源 = '空气暴露';
  感染.受伤部位 = null;
  感染.健康已扣除 = 0;
  感染.治愈窗口剩余 = 20;
  感染.是否可救治 = true;
  if (!角色) 顶层._感染已初始化 = true;
  const 归属 = 空气感染通知归属(数据, 角色);
  const 通知身份 = 同步记剧情通知事实事件(顶层, '灰缕症感染', `《注意！！！${归属.名称}已经因暴露感染灰缕症。正文必须让这次变化有所体现，请描写当时能察觉的身体反应，以及它对眼前行动的影响。人物只按自己看见或感到的情况作判断。》`, 归属.生产键);
  if (!通知身份) throw new Error('空气感染通知事件存储失败');
  return true;
}
function 发食物新病通知(顶层, 数据, 新病, 同伴名 = null) {
  if (!新病 || !新病.疾病ID) return null;
  const 归属 = 空气感染通知归属(数据, 同伴名 ? 数据.角色?.重要角色?.[同伴名] : null);
  const 身份 = 同步记剧情通知事实事件(顶层, '食物新病',
    `《注意！！！${同伴名 ? 剧情字段文本(同伴名) : '{{user}}'}此前的饮食引发了${新病.病名}，请结合当前身体状况描写发作时的表现。》`,
    JSON.stringify(['食物新病', 归属.生产键, 新病.疾病ID]));
  if (!身份) throw new Error('食物新病通知事件存储失败');
  return 身份;
}

  let notificationBinding=null,notificationSource=null;
  const recordedNotificationSource=options.notificationReplay;
  const sourceShape=s=>s&&Object.keys(s).sort().join(',')==='chatId,index,line,revision,swipeId,uid,version'&&s.version===1&&typeof s.chatId==='string'&&s.chatId&&typeof s.uid==='string'&&s.uid&&typeof s.revision==='string'&&s.revision&&Number.isSafeInteger(s.index)&&s.index>=0&&Number.isSafeInteger(s.swipeId)&&s.swipeId>=0&&Number.isSafeInteger(s.line)&&s.line>0;
  if(recordedNotificationSource!==undefined&&!sourceShape(recordedNotificationSource))throw Error('NOTIFICATION_REPLAY_SOURCE_INVALID');
  function 剧情通知归属(顶层) {
    const b=notificationBinding, owner=options.notificationOwner;
    if(recordedNotificationSource!==undefined){
      if(!notificationSource||顶层?._派生?.时间线状态?.当前序号!==notificationSource.line)throw Error('NOTIFICATION_REPLAY_TIMELINE_CHANGED');
      return {聊天:notificationSource.chatId,线:notificationSource.line,楼:notificationSource.index,页:notificationSource.swipeId};
    }
    if(!b||!isNotificationLedgerOwner(owner)||!owner.alive()||!owner.checkSourceLease(b.lease))return null;
    const p=顶层?._派生?.时间线状态?.当前序号;
    if(!Number.isSafeInteger(p)||p!==b.line)throw Error('NOTIFICATION_TIMELINE_CHANGED');
    return {聊天:b.lease.chatId,线:p,楼:b.lease.index,页:b.lease.swipeId??0};
  }
  function 新剧情通知(顶层,类型,正文,事实键) {
    const a=剧情通知归属(顶层),w=剧情通知仓(顶层);
    if(!a||!String(正文||'').trim()||!String(事实键||'')||!Number.isSafeInteger(w.序号)||w.序号<0||!Number.isSafeInteger(w.序号+1))return null;
    return {身份:JSON.stringify([a.聊天,a.线,a.楼,a.页,w.序号+1]),类型:String(类型),正文:String(正文).trim(),聊天:a.聊天,线:a.线,源楼:a.楼,源页:a.页,事实键:String(事实键),来源已证:true,已交付:false};
  }
  function 记剧情通知事件(顶层,类型,正文,事实键) {
    const a=剧情通知归属(顶层);if(!a)return null;
    const w=剧情通知仓(顶层),old=w.事件.find(x=>x&&x.类型===类型&&x.事实键===String(事实键)&&x.聊天===a.聊天&&x.线===a.线&&x.源楼===a.楼&&x.源页===a.页);
    if(old)return old.身份;const e=新剧情通知(顶层,类型,正文,事实键);if(!e)return null;w.序号+=1;w.事件.push(e);return e.身份;
  }
  function 剧情通知仓(顶层) {
  const p = 顶层._派生 || (顶层._派生 = {});
  if (!p.$剧情通知 || typeof p.$剧情通知 !== 'object' || Array.isArray(p.$剧情通知)) p.$剧情通知 = { 序号: 0, 生产序号: {}, 事件: [], 行军: null };
  const w = p.$剧情通知;
  if (!Array.isArray(w.事件)) w.事件 = [];
  w.事件 = w.事件.filter(e => !e || e.类型 !== '封锁停程' || e.已交付 === true);
  if (!w.生产序号 || typeof w.生产序号 !== 'object' || Array.isArray(w.生产序号)) w.生产序号 = {};
  return w;
}
  function 同步记剧情通知事实事件(顶层, 类型, 正文, 生产键, 明归 = null) {
  const w = 剧情通知仓(顶层), key = String(生产键 || '');
  const n = Object.prototype.hasOwnProperty.call(w.生产序号, key) ? w.生产序号[key] : w.序号;
  if (!key || !Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(n + 1)) return null;
  const id = 记剧情通知事件(顶层, 类型, 正文, JSON.stringify([key, n + 1]), 明归);
  if (id) w.生产序号[key] = n + 1;
  return id;
}

  // ============================================================
// 冷代码结算（全量版）
// 覆盖全部机械计算：时间批量结算、派生计算、跳跃/回归/生理周期/暴露等
// 挂载：Mvu.events.VARIABLE_UPDATE_ENDED（每次 MVU 变量更新后结算）
// 冷代码写入的 _ 前缀字段：
// 顶层._上次结算时间 / 顶层._派生 / 顶层._死亡已处理 / 顶层._感染已初始化
// 疾病._恶化累加
// 输入侧由叙事维护（时间/气温/附加环境/装备/行动标签/难度/环境感染度等）
// 所有机械结算与派生值由本脚本计算，叙事不维护。
// ============================================================

// ============================================================
// 热重载安全：同一页面内本脚本被替换/重复导入（含双份脚本树）时，旧实例退场，不留双份监听与残留
//   · 代次登记挂在父页 <html> 上（不写 window.top 直属性，免被框架卸载时的还原动作清掉）
//   · 新实例装载先调旧实例 退场()；脚本退场() 内 eventClearAll() 摘掉本 iframe 的全部事件监听
//   · 长生命周期回调开头判 脚本在任()：旧实例即便仍被事件触发也直接返回
// ============================================================
// Inserted into the isolated cold candidate; no business formula is replaced.
let 冷记录请求 = null;
let 签名食水扣量 = [];
let 冷记录段 = null;
let 冷绑定请求 = null;
let 冷取样驱动 = null; // Only installed in a private isolated factory; normal entry remains unchanged.
let 冷取样目标 = null;
let 冷跳跃在途 = false;
let 冷跳跃段驱动 = null;
let 冷跳跃目标 = null, 冷跳跃变量 = null;
function 冷代码绑定取样请求(验证结果, 在任) {
  if (!脚本在任() || typeof 在任 !== 'function' || !在任() || !验证结果?.ok || !验证结果.plan?.base) return {ok:false,code:'REQUEST_BINDING_REJECTED'};
  冷绑定请求 = {plan:_.cloneDeep(验证结果.plan),在任};
  return {ok:true};
}
function 冷记录开始(数据) {
  冷记录请求 = { version: COLD_RECORD_PROTOCOL, notificationSource:clone(notificationSource), identityEntropy:{version:1,entries:[],used:0}, clockMs:Date.now(), entryTime: 数据.顶层?.时间, cursor: 数据.顶层?.时间, segments: [], random: [], acceptedEventCursor:_.cloneDeep(冷取样目标?.entryEventCursor ?? []), completed:false,
    jumpConsumed: 数据.顶层?.跳跃时间?.跳跃状态 === '请求中' ? {version:1,request:_.cloneDeep(数据.顶层.跳跃时间),actions:[],feeds:[]} : null,
    binding:冷绑定请求?.在任() ? _.cloneDeep(冷绑定请求.plan) : null };
}
function 冷记录随机() {
  const value = Math.random();
  if (冷记录请求) 冷记录请求.random.push(value);
  if (冷记录段) 冷记录段.random.push(value);
  return value;
}
function 取共享接口(名) {
  const fn = 冷原取共享接口(名);
  if (!冷记录段 || typeof fn !== 'function') return fn;
  if (!['成就聚合', '应用成就加成', '结算手机'].includes(名)) return fn;
  return function (...args) {
    const out = fn.apply(this, args);
    if (名 === '结算手机') 冷记录段.phoneCalls++;
    else 冷记录段.reads.push({ name: 名, args: _.cloneDeep(args), value: _.cloneDeep(out) });
    return out;
  };
}
function 结算(数据, 分钟, 是否睡眠, 跳跃中 = false, 事件 = null, 本段起时 = null, 选项 = null, 准备 = null) {
  if (!冷记录请求 || 冷记录段) {
    准备?.();
    return 冷原结算(数据, 分钟, 是否睡眠, 跳跃中, 事件, 本段起时, 选项);
  }
  const start = 本段起时 ?? ((跳跃中 || 冷跳跃在途) ? 冷记录请求.cursor : 格式化(new Date(数据.顶层.时间).getTime() - 分钟 * 60000));
  const segment = { start, end: addMin(new Date(start).getTime(), 分钟), minutes: 分钟,
    sleep: 是否睡眠, jump: 跳跃中, before: _.cloneDeep(数据), randomOffset:冷记录请求.random.length,
    random: [], reads: [], phoneCalls: 0 };
  冷记录段 = segment;
  const 完成=result=>{
    segment.after = _.cloneDeep(数据);
    冷记录请求.segments.push(segment);
    冷记录请求.cursor = segment.executedEnd;
    if(segment.partial)throw {coldPrefixPause:true,state:_.cloneDeep(数据),time:冷取样目标.time,
      natural:{start,end:segment.end,minutes:分钟,sleep:是否睡眠,jump:跳跃中,prefixMinutes:segment.executedMinutes,before:segment.before}};
    return result;
  };
  const 失败=error=>{
    if(error?.coldDeath){
      segment.after=_.cloneDeep(error.coldDeath.state);segment.stoppedByDeath=true;segment.executedEnd=error.coldDeath.time;
      segment.executedMinutes=Math.max(0,minutesBetween(error.coldDeath.time,start));
      if(!冷记录请求.segments.includes(segment))冷记录请求.segments.push(segment);
      冷记录请求.cursor=error.coldDeath.time;
    }
    throw error;
  };
  let 异步=false;
  try {
    const 截点 = 冷取样目标 && 冷跳跃在途 && 冷取样目标.time < 冷取样目标.endTime &&
      冷取样目标.time >= start && 冷取样目标.time < segment.end;
    const 实分 = 截点 ? Math.max(0,minutesBetween(冷取样目标.time,start)) : 分钟;
    segment.executedMinutes=实分;segment.partial=!!截点;segment.executedEnd=截点?冷取样目标.time:segment.end;
    if (准备 && 实分 > 0) {
      准备();
      segment.before = _.cloneDeep(数据);
    }
    const result = 冷跳跃在途 && 冷跳跃段驱动
      ? 冷跳跃段驱动(数据,实分,是否睡眠,跳跃中,事件,start,segment.executedEnd,选项)
      : 冷原结算(数据, 实分, 是否睡眠, 跳跃中, 事件, start, 选项);
    if(result&&typeof result.then==='function'){
      异步=true;return result.then(完成).catch(失败).finally(()=>{冷记录段=null;});
    }
    return 完成(result);
  } catch(error) {
    return 失败(error);
  } finally { if(!异步)冷记录段 = null; }
}
async function 跳跃结算(数据, ...参数) {
  const 原在途=冷跳跃在途,原目标=冷跳跃目标,原变量=冷跳跃变量;冷跳跃在途=true;
  冷跳跃目标=参数[0];冷跳跃变量=参数[1];
  try{return await 冷原跳跃结算(数据,...参数);}
  catch(error){
    if(!冷取样目标||!error?.coldPrefixPause)throw error;
    error.state.顶层.时间=error.time;error.state.顶层._上次结算时间=error.time;
    就地同步(数据,error.state);冷取样目标.natural=error.natural;
    return {成功:true,仅私有前缀:true}; // No archive/commit receipt; mechanical pause only.
  }finally{冷跳跃在途=原在途;冷跳跃目标=原目标;冷跳跃变量=原变量;}
}

// Candidate-only observation; original handlers retain their formulas/order.
const 冷一次性请求键 = ['创伤救治请求', '营养补记申报','操作序列','生火请求','装备请求','饮食请求','洗澡请求','设备开关请求','使用请求','制作请求','制作标记请求','充电请求','丢弃请求','拆分请求','储藏点请求','赠予请求'];
const 冷空请求 = v => v == null || v === '' || Array.isArray(v) && v.length === 0;
const 睡眠资源倍率 = 0.6;
function 同行实际睡眠分钟(数据, 名称, 分钟, 可随行休息, 计划, 段起) {
  // 在结算副本中扣剩余时长。途中存档可以继续读取本段起点余额，结算完成即清除。
  const 余量 = 数据.顶层?._派生?.同行睡眠分钟;
  if (!余量 || !Object.hasOwn(余量, 名称)) return 可随行休息 ? 分钟 : 0;
  const 剩余 = Number(余量[名称]);
  if (!Number.isFinite(剩余) || 剩余 <= 0) return 0;
  // 跨多夜的实睡合计分摊到各夜。不能在第一天一次加完，余下几天全按值守扣减。
  let 实睡 = Math.min(分钟, 剩余);
  if (计划?.length && 段起) {
    const 当前 = 时间基准ms(段起);
    const 待睡 = 计划.reduce((和, 段) => 和 + Math.max(0, 段.结束 - Math.max(段.开始, 当前)), 0) / 60000;
    if (待睡 > 0) 实睡 = 可随行休息 ? Math.min(实睡, 剩余 * 分钟 / 待睡)
      : Math.min(分钟, Math.max(0, 剩余 - 待睡));
  }
  余量[名称] = Math.max(0, 剩余 - 实睡);
  return 实睡;
}

const 决战灾殃 = ['烬骨', '歌者', '王骸'];
function 结算灾殃消灭(数据, 旧数据) {
  const 顶 = 数据.顶层;
  const 旧阶段 = 旧数据?.顶层?.童话事件?.阶段;
  const 阶段 = 顶?.童话事件;
  if (!阶段 || (旧阶段 !== '决战' && 阶段.阶段 !== '决战')) return;
  const 敌表 = 数据.敌人?.感染者敌人;
  if (!数据.敌人) return;
  const 档案 = 数据.敌人.灾殃与尸山血海档案 ||= {};
  const 归名 = 名 => 决战灾殃.find(真名 => String(名 ?? '').includes(真名));
  const 终局 = new Set();
  for (const [id, 档] of Object.entries(旧数据?.敌人?.灾殃与尸山血海档案 ?? {})) {
    if (档?.当前状态 === '已消灭' && 归名(档.敌人名称 ?? id)) 档案[id] = { ...档 };
  }
  for (const [id, 档] of Object.entries(档案)) {
    if (档?.当前状态 !== '已消灭' || 档.敌人类型 !== '灾殃') continue;
    const 名 = 归名(档.敌人名称 ?? id);
    if (名) 终局.add(名);
  }
  for (const [id, 敌] of Object.entries(敌表 ?? {})) {
    if (敌?.敌人类型 !== '灾殃') continue;
    const 名 = 归名(敌.敌人名称);
    if (!名) continue;
    if (敌.敌人状态?.整体状态 === '已消灭' && !终局.has(名)) {
      档案[id] = { ...档案[id], 敌人类型: '灾殃', 敌人名称: 名, 当前状态: '已消灭',
        最后已知地点: 顶.地点, 最后遭遇时间: 顶.时间 };
      终局.add(名);
    }
  }
  for (const [id, 敌] of Object.entries(敌表 ?? {})) {
    if (敌?.敌人类型 === '灾殃' && 终局.has(归名(敌.敌人名称))) delete 敌表[id];
  }
  if (决战灾殃.every(名 => 终局.has(名))) 阶段.阶段 = '结束';
  else if (旧阶段 === '决战' && 阶段.阶段 === '结束') 阶段.阶段 = '决战';
}

function 处理即时请求(数据, ...参数) {
  const journal=冷记录请求?.jumpConsumed;
  if(!journal)return 冷原处理即时请求(数据,...参数);
  const before=冷一次性请求键.filter(k=>!冷空请求(数据.顶层?._派生?.[k])).map(k=>({path:['顶层','_派生',k],before:_.cloneDeep(数据.顶层._派生[k])}));
  const time=数据.顶层.时间,inputCursor=_.cloneDeep(冷记录请求.acceptedEventCursor);
  const out=冷原处理即时请求(数据,...参数);
  for(const action of before)journal.actions.push({...action,time,inputCursor,cleared:冷空请求(_.get(数据,action.path))});
  return out;
}
async function 路径移动结算(数据, ...参数) {
  const journal=冷记录请求?.jumpConsumed,request=数据.顶层?._派生?.移动请求;
  if(!journal||冷空请求(request))return await 冷原路径移动结算(数据,...参数);
  const before=_.cloneDeep(request),time=数据.顶层.时间,inputCursor=_.cloneDeep(冷记录请求.acceptedEventCursor);
  const out=await 冷原路径移动结算(数据,...参数);
  journal.actions.push({path:['顶层','_派生','移动请求'],before,time,inputCursor,cleared:冷空请求(数据.顶层._派生.移动请求)});
  return out;
}

function 冷记录完成(数据) {
  if(冷记录请求){冷记录请求.completed=true;冷记录请求.endpoint=_.cloneDeep(数据);}
}
function 冷代码自然段记录() {
  if (!脚本在任()) return { ok: false, code: 'STALE_REQUEST' };
  if (冷绑定请求 && !冷绑定请求.在任()) return { ok:false, code:'STALE_REQUEST' };
  return { ok: true, record: _.cloneDeep(冷记录请求) };
}

const 热重载键名 = '冷代码';
const 热重载书 = (function () {
  const 取书 = function (宿主) { try { return 宿主.__DSH热重载 || (宿主.__DSH热重载 = {}); } catch (e) { return null; } };
  try { const 书 = 取书(window.top.document.documentElement); if (书) return 书; } catch (e) { /* 无父页 */ }
  // 不把 window.top 当权威宿主：框架的清理保护器会在本 iframe 卸载时还原它记录过的父页属性，
  // 用它会出现「注册表被清空 → 所有实例都判在任」；父页 <html> 上的 expando 不受该还原影响。
  try { const 书 = 取书(globalThis); if (书) return 书; } catch (e) { /* 忽略 */ }
  return 取书(globalThis) || {};
})();
const 热重载旧 = 热重载书[热重载键名] || null;
// 代次必须单调唯一（挂在注册表上的自增计数）：条目可能被接管者卸载删除，按「条目代次 + 1」会与复活实例撞号
const 本脚本代次 = (function () {
  try {
    const 键 = '__代次_' + 热重载键名;
    const n = (Number(热重载书[键]) || 0) + 1;
    热重载书[键] = n;
    return n;
  } catch (e) { return 1; }
})();
// 每次装载的唯一身份：在任判定只认令牌 —— 不认代次，也不认 DOM 存在性
                                                                 
const 本实例令牌 = (function () { try { return Date.now().toString(36) + '-' + 冷记录随机().toString(36).slice(2, 10); } catch (e) { return 'tok-' + 冷记录随机().toString(36).slice(2, 10); } })();
const 退场栈 = [];
let 本脚本已销毁 = false;
function 登记退场(函数) { try { if (typeof 函数 === 'function') 退场栈.push(函数); } catch (e) { /* 忽略 */ } }
// 候选表（父页 <html> expando，同一脚本的历次装载共用）：每条记录自己的令牌与「已销毁」标记。
                                                                            
function 候选表() { try { const 书 = 热重载书; let 表 = 书[热重载键名 + '__候选']; if (!Array.isArray(表)) 表 = 书[热重载键名 + '__候选'] = []; return 表; } catch (e) { return []; } }
// 在任判定（fail-closed）：自己是候选表里最后一个「未销毁」的候选才算在任；查不到自己 → 不在任。
// 已销毁的实例永不复位（其 pagehide 之后恒为 false，迟到心跳/异步续体同样拿不到资格）。
function 脚本在任() {
  if (本脚本已销毁) return false;
  try {
    const 表 = 候选表();
    for (let i = 表.length - 1; i >= 0; i--) {
      const 条 = 表[i];
      if (!条 || 条.已销毁) continue;
      return 条.令牌 === 本实例令牌;
    }
  } catch (e) { return false; }
  return false;
}
// 让位：由新实例装载时调用 —— 只清自己的产物，保留事件监听（本实例若仍存活，新实例日后被移除时可自动复位）
function 脚本退场() {
  for (let i = 退场栈.length - 1; i >= 0; i--) { try { 退场栈[i](); } catch (e) { /* 忽略 */ } }
  退场栈.length = 0;
}
// 销毁：绑定自身的 pagehide/unload —— 不可逆退出（标已销毁 + 清产物 + 摘掉本 iframe 的监听）
function 脚本销毁() {
  if (本脚本已销毁) return;
  本脚本已销毁 = true;
  for (let i = 退场栈.length - 1; i >= 0; i--) { try { 退场栈[i](); } catch (e) { /* 忽略 */ } }
  退场栈.length = 0;
  try { const 表 = 候选表(); for (const 条 of 表) if (条 && 条.令牌 === 本实例令牌) 条.已销毁 = true; } catch (e) { /* 忽略 */ }
  try { if (typeof eventClearAll === 'function') eventClearAll(); } catch (e) { /* 忽略 */ }
}
try { 候选表().push({ 令牌: 本实例令牌, 代: 本脚本代次, 时间: Date.now(), 已销毁: false }); } catch (e) { /* 忽略 */ }
热重载书[热重载键名] = { 代: 本脚本代次, 令牌: 本实例令牌, 退场: 脚本退场 };
// 让位顺序：先登记自己 → 再叫旧实例让位（旧实例只清产物、保留监听，其自身 pagehide 到来时才标记已销毁）
try { if (热重载旧 && typeof 热重载旧.退场 === 'function') 热重载旧.退场(); } catch (e) { /* 忽略 */ }
try { if (typeof $ === 'function') { $(window).on('un' + 'load', 脚本销毁); $(window).on('page' + 'hide', 脚本销毁); } } catch (e) { /* 忽略 */ }

// --- 工具 ---
const clamp = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
const minutesBetween = (t1, t2) => (t1 && t2 ? (new Date(t1) - new Date(t2)) / 60000 : 0);
const hasTag = (tags, t) => Array.isArray(tags) && tags.includes(t);
// 类型白名单清洗（事件桥可绕过 schema 直写原始类型，字段被写成字符串/标量时统一归一为容器默认，防数组方法 TypeError 中断整轮结算）
const asArr = v => Array.isArray(v) ? v : [];
const asObj = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
const 有效时间 = t => { if (t == null) return ''; const ms = new Date(t).getTime(); return Number.isFinite(ms) ? t : ''; };
// 堆叠件同定义判定：基=名/类型/状态/质量；特=各专属的身份字段。
const 物品基S = it => it && it.物品名 ? JSON.stringify({ n: it.物品名, t: it.物品类型, s: it.物品状态, q: it.物品质量 }) : '';
const 物品同定义S = it => {
  try {
    if (!it || !it.物品名) return '';
    const 排 = v => Array.isArray(v) ? v.map(排) : (v && typeof v === 'object' ? Object.keys(v).sort().reduce((c, k) => (c[k] = 排(v[k]), c), {}) : v);
    // 数量与容器标记不参与身份；物品描述按规则枚举的合并键（名/类型/成色/质量/关键专属）同样不参与。
    const c = {};
    for (const k of Object.keys(it)) { if (k === '物品数量' || k === '是否装备' || k === '装备槽位' || k === '物品描述' || k === '_实例ID' || k === '_独立堆叠') continue; c[k] = it[k]; }
    return JSON.stringify(排(c));
  } catch (e) { return ''; }
};
const _剔 = (o, ks) => { const r = {}; for (const [k, v] of Object.entries(o || {})) if (!ks.includes(k)) r[k] = v; return r; };
const 物品特S = it => {
  try {
    const 组 = [];
    const 加 = (k, o) => { if (o) 组.push(k + ':' + JSON.stringify(_剔(o, ['当前电量', '剩余电量', '口罩可用剩余时长', '是否开启', '已用时间', '使用次数', '物品数量', '是否在制作', '剩余分钟', '持续时间', '数量']))); };
    加('食物', it.食物专属); 加('药物', it.药物专属); 加('电器', it.电器专属); 加('电池', it.电池专属); 加('充电宝', it.充电宝专属); 加('口罩', it.口罩专属); 加('子弹', it.子弹专属); 加('燃料', it.燃料专属); 加('生火物', it.生火物专属); 加('遮蔽', it.遮蔽专属); 加('制作', it.制作专属); 加('状态效果', it.状态效果专属); 加('服装', it.服装专属); 加('枪械', it.枪械武器专属); 加('纯铜', it.纯铜专属);
    return 组.sort().join('|');
  } catch (e) { return ''; }
};
function 背包零数量清理(主角) {
  const 栏 = 主角?.背包?.物品栏;
  if (!Array.isArray(栏)) return;
  for (let i = 栏.length - 1; i >= 0; i--) {
    const it = 栏[i];
    if (!it || !it.物品名 || (it.物品数量 != null && Number(it.物品数量) <= 0)) 栏.splice(i, 1);
  }
}
function 背包去重整理(主角, 数据 = null, 合并堆叠 = true) {
  const 栏 = 主角?.背包?.物品栏;
  if (!Array.isArray(栏)) return;
  const 新栏 = [];
  for (const it of 栏) {
    if (!it || !it.物品名) continue; // 空名占位物（schema prefault/解析残缺）直接丢弃
    if (it.物品数量 != null && Number(it.物品数量) <= 0) continue;
    // 字段完全相同的非堆叠物品也可能是两件真实物品，不能按内容去重。
    if (it.是否堆叠 !== true) {
      // 解析助手可能把「获得两件」写成单条数量 2；下游按记录计负重与装备，先展开成实体。
      const 件数 = Math.min(9999, Math.max(1, Math.floor(Number(it.物品数量) || 1)));
      it.物品数量 = 1;
      新栏.push(it);
      // 展开＝复制出真正的新件：副件铸新身份（随机源不可用时不造号，退化为无ID件）；源件保留自己的身份
      const 占集 = (件数 > 1) ? 已占身份集(数据 || { 主角: 主角 }) : null;
      for (let i = 1; i < 件数; i++) {
        const 副 = _.cloneDeep(it);
        副._实例ID = '';
        if (占集) { const t = 铸身份令牌(占集); if (t) 副._实例ID = t; }
        新栏.push(副);
      }
      continue;
    }
    if (!合并堆叠) { 新栏.push(it); continue; }
    const b = 物品基S(it), 同定义 = 物品同定义S(it);
    let 命中 = null;
    for (const 已 of 新栏) {
      if (!已 || !已.物品名) continue;
      if (已.是否堆叠 !== true) continue;
      if (件独立(已) || 件独立(it)) continue; // 拆分/独立条目不自动合回
      if (物品基S(已) !== b) continue;
      // 同定义才合并：空专属不得当通配（两侧专属身份必须逐字段相等），且被 物品特S 剔除的现时机械状态
      // （当前电量/剩余电量/口罩可用剩余时长/是否开启/已用时间/使用次数/是否在制作/剩余分钟/持续时间/数量）
      // 与 可使用次数/状态效果专属/制作专属 一并参与比较——任一处不同即并存，不静默丢一条的状态。
      if (物品同定义S(已) !== 同定义) continue;
      命中 = 已; break;
    }
    if (命中) {
      命中.物品数量 = (Number(命中.物品数量) || 0) + (Number(it.物品数量) || 0);
    } else 新栏.push(it);
  }
  栏.length = 0; 新栏.forEach(x => 栏.push(x));
}
function 整理同行背包(数据) {
  for (const 名 of asArr(数据.主角?.同行栏)) {
    const 背包 = 数据.角色?.重要角色?.[名]?.角色背包;
    if (!Array.isArray(背包?.物品栏)) continue;
    背包去重整理({ 背包 }, 数据, false); // 保留同行已存在的堆叠条目及实例身份
  }
}
// 本地时区格式化（new Date('YYYY-MM-DD HH:mm:ss') 本地解析一致，避免 UTC 偏移）
const 格式化 = ms => {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
const addMin = (ms, m) => 格式化(ms + m * 60000);
const 日期串 = t => String(t || '').slice(0, 10);
const 现在ms = 顶层 => new Date(顶层?.时间 || Date.now()).getTime();
// 时间基准（宽松）：Date 解析优先；失败时按数字正则提取（"2025年9月5日 10:00" 等写法亦可）；全失败返回 NaN
const 时间基准ms = t => {
  if (t == null) return NaN;
  const 直 = new Date(t).getTime();
  if (Number.isFinite(直)) return 直;
  const m = String(t).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}))?)?/);
  if (!m) return NaN;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)).getTime();
};
const 战斗中判定 = 顶层 => hasTag(顶层?.行动标签, '战斗') || 顶层?.情境标志?.战斗中 === true;
// 浩劫、厄难从9月7日上午九点起计算空气暴露。天灾保留豁免。
const 空气传播时刻 = '2025-09-07 09:00:00';
const 空气传播起点 = 时间基准ms(空气传播时刻);
const 污染开始时刻 = 顶 => 顶?.当前难度 === '天灾' ? 时间基准ms('2025-09-08 00:00:00') : 空气传播起点;
const 环境污染度门控 = 顶 => 时间基准ms(顶?.时间) < 污染开始时刻(顶);
const 感染度门槛 = 顶 => 顶?.当前难度 !== '天灾' && !环境污染度门控(顶);
const 人类感染生效 = (感染, 顶层) =>
  感染?.是否感染 === true && (感染.感染来源 !== '空气暴露' || 感染度门槛(顶层));
function 人类感染起点(感染, 默认时刻) {
  const 感染时刻 = 时间基准ms(感染?.感染时间);
  const 起点 = Number.isFinite(感染时刻) ? 感染时刻 : 默认时刻;
  return 感染?.感染来源 === '空气暴露' ? Math.max(空气传播起点, 起点) : 起点;
}
const 暴露结算 = 顶层 => 顶层?.当前难度 !== '天灾';
// 事件中的 variables 引用（供"检查点生成"调用死亡回归存读档脚本定义的全局写入存档楼层接口）
let 当前变量 = null;
// 当前时间批次的临时事件时钟：自然病只能消费其生成后的剩余分钟；不写入持久变量。
// 结算入口用 try/finally 保存并恢复它，避免异常、外部调用和嵌套结算读到陈旧上下文。
let 当前自然疾病批次 = null;

// ============================================================
// 路径系统 · 静态路网数据（AI 不可见，不占 stat_data token）
// 由 写卡/历史版本/暂不使用/地图工具/_gen_路网.mjs 从同目录 地图路径制作器/map.json 注入（改地图后重跑该生成器）
// 节点区域: 安全类（清朗区/灰霾区，可走整条路线）| 危险类（暗雾区/瘴流区，只能逐路段推进）
// 路线各段时间 = 途经节点链逐段分钟，中断时用于定位停靠节点；总时间 = 各段之和
// ============================================================

// ============================================================
// 天气基准表 · 静态数据（AI 不可见，不占 stat_data token）
// 由 写卡/历史版本/暂不使用/天气基准/_gen_天气基准.mjs 生成注入（改数据后重跑该生成器）
// 行格式：[日期, 星期, 主天气, 附加天气[], 最高温, 最低温]
// 派生消费：顶层._派生.今日天气基准（按 顶层.时间 日期查表；表外日期 null → AI 按通用规则生成）
// ============================================================
// @@天气基准表_BEGIN@@
const 天气基准表 = [["2025-09-01","一","晴",["极光(夜)"],28,21],["2025-09-02","二","大雨",["雷电","极光(夜)"],25,19],["2025-09-03","三","多云",["极光(夜)"],24,18],["2025-09-04","四","多云转晴",[],25,18],["2025-09-05","五","晴",[],26,19],["2025-09-06","六","晴间多云",[],26,19],["2025-09-07","日","晴",["大风(全天)"],27,20],["2025-09-08","一","多云",[],26,18],["2025-09-09","二","晴",[],25,17],["2025-09-10","三","多云",[],25,17],["2025-09-11","四","阴",[],24,17],["2025-09-12","五","小雨",[],23,16],["2025-09-13","六","阴转多云",[],24,16],["2025-09-14","日","晴",["晨雾"],24,15],["2025-09-15","一","晴",["流星雨(夜)"],24,15],["2025-09-16","二","晴间多云",[],23,15],["2025-09-17","三","多云转阴",[],22,15],["2025-09-18","四","暴雨",["雷电"],21,16],["2025-09-19","五","中雨转小雨",["彩虹"],21,15],["2025-09-20","六","多云",[],22,15],["2025-09-21","日","晴",["晨雾"],22,14],["2025-09-22","一","晴间多云",[],21,13],["2025-09-23","二","多云",[],21,13],["2025-09-24","三","阴",["海雾"],20,13],["2025-09-25","四","小雨",[],19,13],["2025-09-26","五","中雨",[],18,13],["2025-09-27","六","小雨",[],19,13],["2025-09-28","日","中雨",[],18,12],["2025-09-29","一","阴有小雨",[],18,12],["2025-09-30","二","中雨",[],18,12],["2025-10-01","三","小雨",[],18,13],["2025-10-02","四","中雨",[],17,12],["2025-10-03","五","小雨",[],17,12],["2025-10-04","六","中雨转小雨",[],17,11],["2025-10-05","日","小雨",[],17,11],["2025-10-06","一","阴",["海雾"],17,10],["2025-10-07","二","多云",[],18,9],["2025-10-08","三","晴",[],19,9],["2025-10-09","四","晴间多云",[],19,9],["2025-10-10","五","多云",[],19,10],["2025-10-11","六","晴",[],20,10],["2025-10-12","日","晴",["晨雾"],20,10],["2025-10-13","一","晴",[],21,11],["2025-10-14","二","晴",[],21,11],["2025-10-15","三","晴",[],22,12],["2025-10-16","四","晴",[],22,12],["2025-10-17","五","小雨转中雨",[],20,13],["2025-10-18","六","中雨",["大风"],19,13],["2025-10-19","日","大雨",["大风"],18,12],["2025-10-20","一","暴雨",["台风","大风","雷电"],17,12],["2025-10-21","二","大雨",[],17,12],["2025-10-22","三","中到大雨",[],16,11],["2025-10-23","四","中雨",[],16,11],["2025-10-24","五","小雨转中雨",[],16,10],["2025-10-25","六","小雨",[],15,9],["2025-10-26","日","阴有小雨",[],15,8],["2025-10-27","一","阴",[],14,7],["2025-10-28","二","多云",["大雾"],14,7],["2025-10-29","三","晴间多云",[],13,6],["2025-10-30","四","晴",[],13,5],["2025-10-31","五","晴",["晨雾"],13,5],["2025-11-01","六","晴",[],16,5],["2025-11-02","日","晴",[],17,5],["2025-11-03","一","晴间多云",["晨雾"],17,6],["2025-11-04","二","多云",[],16,6],["2025-11-05","三","多云",["大风"],8,1],["2025-11-06","四","晴",[],6,-1],["2025-11-07","五","晴",[],5,-2],["2025-11-08","六","晴",[],5,-3],["2025-11-09","日","多云",[],4,-3],["2025-11-10","一","晴",["霜冻"],4,-4],["2025-11-11","二","晴",[],12,1],["2025-11-12","三","晴",[],13,1],["2025-11-13","四","多云",[],13,2],["2025-11-14","五","晴间多云",[],14,3],["2025-11-15","六","晴",["大风"],8,-1],["2025-11-16","日","晴",[],4,-3],["2025-11-17","一","小雪",[],3,-4],["2025-11-18","二","晴",[],2,-5],["2025-11-19","三","晴",["霜冻"],2,-6],["2025-11-20","四","晴",[],1,-6],["2025-11-21","五","晴",[],9,-2],["2025-11-22","六","晴",[],10,-2],["2025-11-23","日","多云",[],10,-1],["2025-11-24","一","晴间多云",[],11,0],["2025-11-25","二","小雪",["大风"],3,-5],["2025-11-26","三","多云转晴",["霜冻"],2,-6],["2025-11-27","四","晴",["霜冻"],1,-7],["2025-11-28","五","中雪",["结冰"],0,-7],["2025-11-29","六","多云转晴",[],1,-8],["2025-11-30","日","晴",["霜冻","结冰"],0,-8],["2025-12-01","一","晴",["霜冻"],1,-8],["2025-12-02","二","中雪",[],1,-7],["2025-12-03","三","多云",[],2,-6],["2025-12-04","四","阴",[],2,-5],["2025-12-05","五","小雪",[],1,-5],["2025-12-06","六","多云转晴",[],2,-6],["2025-12-07","日","晴",["晨雾"],2,-6],["2025-12-08","一","多云",[],3,-5],["2025-12-09","二","阴",[],3,-4],["2025-12-10","三","小雪",[],2,-5],["2025-12-11","四","阴",[],1,-5],["2025-12-12","五","多云",[],1,-6],["2025-12-13","六","晴",["晨雾"],1,-6],["2025-12-14","日","大雪",["大风"],0,-6],["2025-12-15","一","暴风雪",["结冰"],-1,-8],["2025-12-16","二","暴风雪",[],-2,-9],["2025-12-17","三","暴风雪",[],-2,-10],["2025-12-18","四","暴风雪",[],-3,-10],["2025-12-19","五","暴风雪",[],-3,-11],["2025-12-20","六","暴风雪",["结冰"],-2,-10],["2025-12-21","日","暴风雪",[],-3,-11],["2025-12-22","一","暴风雪",[],-4,-12],["2025-12-23","二","暴风雪",[],-4,-12],["2025-12-24","三","暴风雪",[],-3,-11],["2025-12-25","四","暴风雪",[],-4,-12],["2025-12-26","五","暴风雪",["结冰"],-5,-13],["2025-12-27","六","暴风雪",[],-5,-13],["2025-12-28","日","暴风雪",[],-4,-12],["2025-12-29","一","暴风雪",[],-5,-13],["2025-12-30","二","暴风雪",[],-5,-14],["2025-12-31","三","暴风雪",[],-4,-13],["2026-01-01","四","晴",["结冰"],0,-10]];
// @@天气基准表_END@@
const 天气基准索引 = new Map((天气基准表 || []).map(x => [x[0], x])); // 日期 → 行（O(1) 查表；派生与跳跃逐日设温共用）
const 安全类区域 = ['清朗区', '灰霾区'];
const 是否安全类 = 区域 => 安全类区域.includes(区域);
const 是否危险类 = 区域 => !是否安全类(区域);
const 路网路段 = id => (路网.路段表 || []).find(e => e.路段ID === id);
const 路网路线 = id => (路网.路线表 || []).find(r => r.路线ID === id);
// ---- 区域污染与场景污染----
// 区域映射：路网节点区域 → 环境感染度四档枚举（与 _开局初始化.js 同名表同源，改一处必须同时改另一处）
const 区域映射 = { '清朗区': '清朗', '灰霾区': '灰霾', '暗雾区': '暗雾', '瘴流区': '瘴流' };
const 环境枚举 = ['清朗', '灰霾', '暗雾', '瘴流'];
// 临时状态软标记：同步状态() 维护的派生条目（现场块写 主角.状态.全身 时必须保留；供现场块脚本经桥读取）
const 临时状态软标记 = ['饥饿', '缺水', '寒冷', '月经期', '排卵期'];
const 环境告警已见 = new Set();
function 环境告警(原文, 原因) {
  try {
    const k = String(原文) + '|' + 原因;
    if (环境告警已见.has(k) || 环境告警已见.size > 50) return;
    环境告警已见.add(k);
    console.warn('[冷代码] 环境感染度未更新（' + 原因 + '）：' + String(原文).slice(0, 24));
  } catch (e) { }
}
// 算：当前节点区域 → 环境感染度；无节点/节点不存在/无区域/区域非法一律返回 null（保持既有值，不清空、不猜测）
function 算环境感染度(顶层) {
  const id = 顶层 && 顶层.地图系统 ? 顶层.地图系统.当前节点ID : null;
  if (id == null || String(id).trim() === '') return null;
  const 节点 = 路网节点(String(id).trim());
  if (!节点) { 环境告警(id, '节点不存在'); return null; }
  const 区 = String(节点.区域 == null ? '' : 节点.区域).trim();
  if (!区) { 环境告警(id, '节点无区域'); return null; }
  const 值 = 区域映射[区];
  if (!值) { 环境告警(区, '区域非法'); return null; }
  return 值;
}
// 同步：污染开始前恒清朗（既有时序门控）；否则按当前节点区域写入（同值不写）
function 已知节点污染转场(前顶, 后顶, 起点, 终点) {
  const 前节点 = 前顶?.地图系统?.当前节点ID, 后节点 = 后顶?.地图系统?.当前节点ID;
  if (!前节点 || !后节点 || 前节点 === 后节点 || !Number.isFinite(起点 + 终点) || 起点 >= 终点) return null;
  const 原环境 = 前顶.环境感染度 || 算环境感染度(前顶), 环境 = 后顶.环境感染度 || 算环境感染度(后顶);
  if (!原环境 || !环境 || 原环境 === 环境 || 环境污染度门控(后顶)) return null;
  return { 原环境, 环境, 起点, 终点 };
}
function 同步环境感染度(顶层, 回归区域 = false, 已报现场 = false) {
  if (!顶层) return;
  if (环境污染度门控(顶层)) {
    顶层.区域污染等级 = '清朗';
    顶层.环境感染度 = '清朗';
    return;
  }
  const 旧区域 = 顶层.区域污染等级;
  const 区域 = 算环境感染度(顶层);
  if (区域) 顶层.区域污染等级 = 区域;
  if (区域 && (回归区域 || !环境枚举.includes(顶层.环境感染度)
    || (!已报现场 && 旧区域 === '清朗' && 顶层.环境感染度 === 旧区域 && 区域 !== 旧区域))) 顶层.环境感染度 = 区域;
}

// --- 路径系统工具：时段 / 时段边界 / 路段对查找 ---
// 一天三段: 06:00-12:00 上半天 / 12:00-18:00 下半天 / 18:00-次日06:00 晚上
function 算当前时段(时间) {
  if (!时间 || !有效时间(时间)) return '上半天';
  const d = new Date(时间);
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 6 && h < 12) return '上半天';
  if (h >= 12 && h < 18) return '下半天';
  return '晚上';
}
// 下一时段边界（返回字符串时间）：上半天→当天12:00、下半天→当天18:00、晚上→次日06:00
function 算下一时段边界(时间) {
  if (!时间 || !有效时间(时间)) return '';
  const d = new Date(时间);
  const 段 = 算当前时段(时间);
  if (段 === '上半天') return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0).getTime());
  if (段 === '下半天') return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 0, 0).getTime());
  return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 6, 0, 0).getTime());
}
// 急行军时段边界：下一个 0/6/12/18 时整（每 6 小时一段，一天 4 段对话，24h 持续推进不睡觉）
function 算6小时边界(时间) {
  if (!时间 || !有效时间(时间)) return '';
  const d = new Date(时间);
  const 下一个 = (Math.floor(d.getHours() / 6) + 1) * 6;
  // hour=24 自动进位到次日 0 点
  return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 下一个, 0, 0, 0).getTime());
}
// 两个时间点之间的白天分钟数（06:00-18:00；晚上 18:00-次日06:00 视作原地休息，不计入路程）
// 赶路扣减只按白天计算：晚上流逝的时间不消耗路程时间
function 白天分钟数(t1, t2) {
  const a = new Date(t1), b = new Date(t2);
  if (!(a.getTime() > 0 && b.getTime() > 0) || b <= a) return 0;
  let 总 = 0;
  // 逐日累加白天窗口 [06:00, 18:00) 与 [a, b] 的交集
  const 日 = new Date(a.getFullYear(), a.getMonth(), a.getDate(), 0, 0, 0);
  for (; 日 < b; 日.setDate(日.getDate() + 1)) {
    const 日始 = new Date(日.getFullYear(), 日.getMonth(), 日.getDate(), 6, 0, 0);
    const 日终 = new Date(日.getFullYear(), 日.getMonth(), 日.getDate(), 18, 0, 0);
    const 起 = a > 日始 ? a : 日始;
    const 止 = b < 日终 ? b : 日终;
    if (止 > 起) 总 += (止 - 起) / 60000;
  }
  return 总;
}


// 查找连接 节点a-节点b 的路段（无向）
function 查找路段(起点ID, 终点ID) {
  return (路网.路段表 || []).find(e =>
    (e.起点 === 起点ID && e.终点 === 终点ID) || (e.起点 === 终点ID && e.终点 === 起点ID));
}

// 节点信息（随移动信息发送给 AI）：{ 节点ID, 节点名, 描述, dm描述?, 父节点情报? }
// 所有途经/当前节点恒列出（AI 叙事素材）；dm描述 为隐藏叙事规则（玩家不可见）；
// 父节点情报 在节点有父级时附带（经过子级地点 → 父级信息一并发送，仅一层，父级恒为大节点无再父）
function 节点情报(节点ID, 参照节点ID) {
  const n = 路网节点(节点ID);
  if (!n) return null;
  const 父 = n.父节点ID ? 路网节点(n.父节点ID) : null;
  const info = { 节点ID: n.节点ID, 节点名: n.名称 };
  const 方向 = 节点相对方位(路网节点(参照节点ID), n);
  if (方向) info.方向 = 方向;
  if (n.描述) info.描述 = n.描述;
  if (n.dm描述) info.dm描述 = n.dm描述;
  if (父) {
    info.父节点情报 = { 节点ID: 父.节点ID, 节点名: 父.名称 };
    if (父.描述) info.父节点情报.描述 = 父.描述;
    if (父.dm描述) info.父节点情报.dm描述 = 父.dm描述;
  }
  return info;
}

// 相邻节点（当前节点可直达的节点名；路网内嵌本脚本，外部脚本读不到，需经桥）
function 相邻节点情报(节点ID) {
  const 当前 = 路网节点(节点ID), 列表 = [];
  for (const 段 of (路网.路段表 || [])) {
    const 对端 = 段 && 段.起点 === 节点ID ? 段.终点 : (段 && 段.终点 === 节点ID ? 段.起点 : null);
    if (!对端 || 列表.some(x => x.节点ID === 对端)) continue;
    const n = 路网节点(对端);
    if (!n) continue;
    列表.push({ 节点ID: n.节点ID, 节点名: n.名称, 方向: 节点相对方位(当前, n) });
  }
  return 列表;
}


// 按已走分钟在节点链上定位停靠节点（各段时间逐段扣减；未走完一段则停在该段起点）
function 定位停靠节点(节点链, 各段时间, 已走分钟) {
  const 链 = 节点链 || [];
  const 段 = 各段时间 || [];
  let 剩余 = Math.max(0, Number(已走分钟) || 0);
  for (let i = 0; i < 链.length - 1 && i < 段.length; i++) {
    if (剩余 < (Number(段[i]) || 0)) return 链[i]; // 未走完本段 → 停在本段起点
    剩余 -= Number(段[i]) || 0;
  }
  return 链[链.length - 1] || null; // 走完全程 → 终点
}

// --- 成就加成聚合（拆分后由独立「成就系统模块」单点维护：手写=内嵌常量、AI生成=chatMetadata；此处优先调用全局接口，全局缺失时兜底旧 stat_data 单对象聚合——仅用于测试/降级）---
function 加成聚合(成就库, 目标) {
  const 桥成就聚合 = 取共享接口('成就聚合');
  if (typeof 桥成就聚合 === 'function') return 桥成就聚合.call(globalThis, 目标);
  // 全球接口未桥接时，仅当 成就库 有内容（测试/旧数据）才兜底；否则加成按 0 并一次性告警（防静默丢加成）
  const 有库 = 成就库 && typeof 成就库 === 'object' && !Array.isArray(成就库) && Object.keys(成就库).length > 0;
  if (!有库) { try { if (!globalThis.__成就加成缺失告警__) { globalThis.__成就加成缺失告警__ = true; console.warn('[冷代码] 成就聚合 全局接口未桥接（成就系统未先加载？），成就加成按 0'); } } catch (e) { /* 忽略 */ } return { add: 0, percent: 0, mult: [], div: [] }; }
  let add = 0, percent = 0, mult = [], div = [];
  Object.values(成就库 || {}).forEach(a => {
    if (!a || !a.是否解锁 || !a.加成效果) return;
    const 列表 = Array.isArray(a.加成效果) ? a.加成效果 : [a.加成效果];
    列表.forEach(e => {
      if (!e || e.目标变量 !== 目标) return;
      const 数值 = Number(e.数值) || 0;
      if (e.类型 === 'add') add += 数值;
      else if (e.类型 === 'subtract') add -= 数值;
      else if (e.类型 === 'percent') percent += 数值;
      else if (e.类型 === 'multiply') mult.push(数值);
      else if (e.类型 === 'divide') div.push(数值);
    });
  });
  return { add, percent, mult, div };
}
function 应用加成(基础, 加成) {
  const 桥应用加成 = 取共享接口('应用成就加成');
  if (typeof 桥应用加成 === 'function') return 桥应用加成.call(globalThis, 基础, 加成);
  let v = 基础 + (加成.add || 0);
  if (加成.percent) v *= 1 + (加成.percent / 100);
  (加成.mult || []).forEach(m => { v *= m; });
  (加成.div || []).forEach(d => { if (d) v /= d; });
  return v;
}

// --- 温差：当前气温 + 已装备服装保暖值之和 - 当前临界值（保留一位小数）---
function 环境修正(附加环境, 天气, 遮蔽) {
  return 结构化环境汇总(附加环境).临界值因素;
}
function 装备保暖(装备) {
  let sum = 0;
  Object.values((装备 || {}).服装槽位 || {}).forEach(item => {
    if (item && item.服装专属 && item.服装专属.保暖值) sum += Number(item.服装专属.保暖值);
  });
  return sum;
}
// 服装保暖值公式：小型 min(质量×rand(0.8~1.5),4.0)、大型 min(质量×rand(1.0~1.8),6.0)；全套最高 +34°C
function 算保暖值(质量, 类型) {
  const 小型 = ['帽子', '手套', '袜子', '鞋子'];
  const m = Number(质量) || 0;
  if (小型.includes(类型)) return Math.min(m * (0.8 + 冷记录随机() * 0.7), 4.0);
  return Math.min(m * (1.0 + 冷记录随机() * 0.8), 6.0);
}
// ===== 灾殃技能参数内置表（数值权威源=030_战斗规则·灾殃技能与限制·个体参数；个体条目/相生相克 补充说明；
// 霆将 高压电 雨雪 20→10 米为天气动态修正项；范围仅限 AI 参考，不进状态栏与正文——防剧透）=====
const 灾殃技能表 = {
  噪鬼: {
    濒死嚎叫: { 类型: '半径', 数值: 10, 说明: '濒死时以撕裂声带为代价爆发；10米内人类听觉器官急性损伤（封闭空间更剧），并吸引周围感染者；短暂震聋并剥夺周边感染者的听觉索敌（相生相克）' },
  },
  贯魁: {
    狙击单发: { 类型: '射程', 数值: 100, 说明: '重投掷前后摇合计1分钟；10kg级重物，100米内误差小于1米；副手供弹可连续投掷；不计算跳弹溅射（易误伤同类）' },
    近战散射: { 类型: '近战', 数值: null, 说明: '突脸/多目标时同时投掷大量碎石无差别面杀伤' },
    生化攻城: { 类型: '投掷', 数值: 100, 说明: '攻击庇护所时精准投掷"寂壳期"感染体，在内部引爆高浓度殃尘' },
  },
  王骸: {
    冲刺: { 类型: '近战', 数值: null, 说明: '冲刺前后摇合计1分钟，可连续冲刺；短距离爆发弹跳跨越楼顶，落地震碎周边混凝土地面；冲撞后巨大物理后摇；仅直线冲刺无法中途转向（极易撞翻前方同类感染者，相生相克）' },
    静滞期: { 类型: '计时', 数值: null, 说明: '高强度战斗每满10分钟，强制进入10分钟静滞期（仅能缓慢移动，装甲不减）' },
  },
  烬骨: {
    强酸: { 类型: '射程', 数值: 20, 蓄力秒: 60, 持续秒: 120, 冷却秒: 360, 说明: '喷射前腹部与下颌膨胀蓄力1分钟；高压易燃强酸接触空气自燃，持续燃烧2分钟；可引燃有机物并软化同类硬质外壳' },
    发酵囊爆燃: { 类型: '半径', 数值: 30, 说明: '濒死主动呕出发酵囊引爆，制造大范围高热爆燃区，随后主体高机动逃逸' },
  },
  蛛暝: {
    频闪强光: { 类型: '半径', 数值: 20, 持续秒: 180, 冷却秒: 360, 说明: '5000流明20赫兹频闪，20米内致盲3分钟并可诱发光敏性癫痫；无视敌我' },
    光学拟态: { 类型: '计时', 数值: null, 持续秒: 120, 说明: '低速/静止时体色融入环境，2分钟完全融入' },
  },
  霆将: {
    高压电: { 类型: '半径', 数值: 20, 雨雪数值: 10, 持续秒: 120, 冷却秒: 360, 说明: '浓雾导电全场电击；雨雪天气改用自然降水作介质，半径缩减至10米；无差别麻痹范围内所有生物，麻痹持续2分钟' },
    电解水雾: { 类型: '半径', 数值: 20, 说明: '周身半径20米以上极难消散的高导电白色浓雾（雾内视野丧失、衣物浸透）；雾内方可放电' },
  },
  歌者: {
    嚎歌: { 类型: '半径分档', 数值: [10, 50, 150, 250], 蓄力秒: 120, 持续秒: 60, 冷却秒: 360, 说明: '原地蓄力2分钟后发声，持续发声最多1分钟；10米内脏破裂致死并引爆寂壳；50米内脏剧痛丧失行动力；150米前庭受损丧失瞄准并呕吐；250米偏头痛烦躁；进食后无法发声，危机时呕出半消化物恢复；无差别震荡同类内脏与前庭，大幅削弱其反应与行动力（相生相克）' },
  },
  不可视之马: {
    瞬发突进: { 类型: '近战', 数值: null, 说明: '无前后摇连续突进连续高速突进；精准冲撞（撞断树干/粉碎肋骨）；领地内潜行绝对失效（全域声波与地面微震感知）；目标重创或退回城市边界即停止突进' },
  },
};
// ===== 灾殃技能波及判定：技能不只打主角，也波及范围内其他生物 =====
// 坐标系：主角=原点；每个生物由「距离(米) + 26向方位」换算为水平投影点（上/下 无仰角数据，不参与水平距离）。
// 判定：以技能中心（灾殃自身）到目标点的欧氏距离 + 相对方位（技能瞄准对象=主角）公式化命中；半径=圆、半径分档=同心圆环、射程=朝主角的走廊、近战=接触半径。
const 波及冲击值 = { 毁灭: 100, 重击: 25, 中击: 12, 轻击: 5 }; // 落档代表值（四档口径=解析助手申报尺度 轻击1~5/中击6~15/重击16~30/毁灭31+）；
// 毁灭档取 100 = 10 格架势：多数目标（架势上限 8~11）被一击清空 → 强制打断/重心不稳；致死仍严格按 030 战斗规则·伤害与击杀设定 由叙事判定（本机制只清架势，不直接判死）
const 波及走廊半宽 = 2; // 射程型走廊半宽（米）
const 波及近战半径 = 3; // 近战型触及半径（米）
function 方位水平向量(方位) {
  const t = String(方位 || '');
  let x = 0, y = 0;
  if (t.includes('左')) x -= 1;
  if (t.includes('右')) x += 1;
  if (t.includes('前')) y += 1;
  if (t.includes('后')) y -= 1;
  const 长 = Math.hypot(x, y);
  return 长 > 0 ? { x: x / 长, y: y / 长 } : { x: 0, y: 0 }; // 仅 上/下 → 水平投影为原点
}
function 由方位距离取坐标(距离, 方位) {
  const v = 方位水平向量(方位);
  const d = Number.isFinite(Number(距离)) ? Math.max(0, Number(距离)) : 0;
  return { x: v.x * d, y: v.y * d };
}
function 取水平方位(dx, dy) {
  if (Math.hypot(dx, dy) < 0.05) return '原地';
  // +1e-6 抵消浮点误差：8 向坐标之间常出现恰好 22.5° 的边界值（如 前右→正前 的方位）
  // 不加会因 22.500000000000004/45 = -0.5000000000000001 落到相邻档（结果随浮点漂移）
  const 段 = Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 0.000001) / 45) * 45;
  const 表 = { '0': '右', '45': '前右', '90': '前', '135': '前左', '180': '左', '-180': '左', '-135': '后左', '-90': '后', '-45': '后右' };
  return 表[String(段)] || '原地';
}
function 点到线段距离(p, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y;
  const 长2 = vx * vx + vy * vy;
  if (长2 <= 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / 长2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}
// 生物名册：主角（原点）+ 人类敌人 + 感染者敌人（含其他灾殃）——技能范围判定的全部候选
// 可定位：距离为 >0 的有限数 且 方位有水平分量（空/原地/上/下 = 方位未确定 → 不可定位）。
// 原实现把非法方位/非法距离一并折成 (0,0)，而主角恒在原点 →
// 灾殃水平投影永远落到主角头上，殃及判定必中最高档（毁灭100）。不可定位者一律不参与判定（不猜位置）。
function 可定位(距离, 方位) {
  const 数 = Number(距离);
  if (!Number.isFinite(数) || 数 <= 0) return false;
  const v = 方位水平向量(方位);
  return Math.hypot(v.x, v.y) > 0;
}

function 生物名册(数据) {
  const 列 = [{ 类型: '主角', 标识: '', 名称: '主角', x: 0, y: 0, 可定位: true }];
  const 收 = (类型, 表) => Object.entries(表 || {}).forEach(([id, e]) => {
    if (!e || typeof e !== 'object') return;
    const 定 = 可定位(e.敌人距离, e.敌人方向);
    const p = 定 ? 由方位距离取坐标(e.敌人距离, e.敌人方向) : { x: 0, y: 0 };
    列.push({ 类型, 标识: id, 名称: String(e.敌人名称 || id), x: p.x, y: p.y, 可定位: 定 });
  });
  收('人类敌人', 数据.敌人?.人类敌人);
  收('感染者敌人', 数据.敌人?.感染者敌人);
  return 列;
}
// 冲击落档：个体参数显式给 波及档 时优先；否则由权威 说明 文本的关键词阶梯推档（不额外新增数值）
function 波及档由说明(说明, 参) {
  if (参 && typeof 参.波及档 === 'string' && 波及冲击值[参.波及档] != null) return 参.波及档;
  const t = String(说明 || '');
  if (/致死|吞噬|爆燃|粉碎|绝对致命/.test(t)) return '毁灭';
  if (/剧痛|致盲|急性损伤|撞翻|击飞|引燃|软化|重创|断裂/.test(t)) return '重击';
  if (/麻痹|痉挛|偏头痛|烦躁|致聋|剥夺|呕吐|丧失行动力|失衡/.test(t)) return '中击';
  return '轻击';
}
// 技能有效数值（单点）：内置表 + 天气动态修正——霆将 高压电 雨雪 20→10；电解水雾 雨雪失效。
// 派生（给 AI 看）与 波及结算（实际施加）共用本函数，防两处数值分叉
function 灾殃技能有效数值(顶层, 技能名, 参) {
  const 天气文 = String(顶层?.天气 || '');
  const 雨雪 = /雨|雪/.test(天气文);
  let 数值 = 参?.数值;
  if (技能名 === '高压电' && 雨雪 && 参?.雨雪数值 != null) 数值 = 参.雨雪数值;
  if (技能名 === '电解水雾' && 雨雪) 数值 = null; // 雨雪停止喷雾：本技能失效
  return { 类型: 参?.类型, 数值, 雨雪 };
}
// 命中名单：以技能中心（灾殃自身）到各生物的欧氏距离 + 相对方位判定；瞄准对象=主角（射程/近战走廊朝原点）
function 算灾殃技能范围(数据) {
  const 顶层 = 数据?.顶层 || {};
  const 灾殃范围 = {};
  Object.entries(数据?.敌人?.感染者敌人 || {}).forEach(([id, e]) => {
    const 名 = String(e?.敌人名称 || '');
    if (String(e?.敌人类型 || '') !== '灾殃' || !名) return; // 仅灾殃（秽行/凶搏/尸山血海无技能表）
    const 键 = Object.keys(灾殃技能表).find(k => 名.includes(k)); // 名称含灾殃名匹配（如「贯魁·某某」）
    if (!键) return;
    const 表 = 灾殃技能表[键];
    const 中心可定位 = 可定位(e.敌人距离, e.敌人方向);
    const A = 中心可定位 ? 由方位距离取坐标(e.敌人距离, e.敌人方向) : { x: 0, y: 0 }; // 灾殃自身在主角坐标系内的水平投影点（位置未确定 → 不出殃及名单）
    const 名册 = 生物名册(数据);                        // 主角 + 人类敌人 + 感染者敌人（含其他灾殃）
    const 距原 = Number(e?.敌人距离);
    const 距 = Number.isFinite(距原) ? Math.max(0, 距原) : 0; // 距离缺失/异常（如"30米"）→ 0（不判定距内，不产生 NaN 破坏 schema）
    const 技能 = {};
    Object.entries(表).forEach(([技能名, 参]) => {
      const 有效 = 灾殃技能有效数值(顶层, 技能名, 参); // 与波及结算共用同一套天气修正
      const 雨雪 = 有效.雨雪;
      let 数值 = 有效.数值;
      const 出 = { 类型: 参.类型, 数值: Array.isArray(数值) ? [...数值] : 数值 };
      if (参.持续秒 != null) 出.持续秒 = 参.持续秒;
      if (参.冷却秒 != null) 出.冷却秒 = 参.冷却秒;
      出.说明 = 参.说明;
      if (参.蓄力秒 != null) 出.说明 += '；' + 灾殃蓄力说明(e, 技能名, 参, new Date(顶层.时间).getTime());
      if (参.冷却秒 != null) 出.说明 += '；再次发动间隔' + 参.冷却秒 / 60 + '分钟；' + ((Number(e.技能冷却?.[技能名]) || 0) > 0 ? '冷却未结束，不能再次使用' : '冷却已结束，仍须满足准备、体能、伤势与其他使用条件，尚未发动');
      if (技能名 === '电解水雾' && 雨雪) { 出.数值 = null; 出.距内 = false; 出.说明 += '；雨雪天气停止喷雾，本技能失效'; } // 霆将 939100：雨雪时离开水域主动游猎、无雾（防 AI 误判仍有 20 米浓雾）
      // 波及名单（范围内所有生物；与主角距离无关——中心=灾殃自身，瞄准对象=主角）
      出.波及 = 中心可定位 ? 算波及(名册, A, 参, 出, id) : [];
      出.波及数 = 出.波及.length;
      if (Number.isFinite(距) && 距 > 0) {
        if (参.类型 === '半径' || 参.类型 === '射程') {
          if (Number.isFinite(Number(出.数值))) 出.距内 = 距 <= Number(出.数值); // 用修正后的 出.数值（电解水雾雨雪=null → 恒 false）
        } else if (参.类型 === '半径分档') {
          const 档 = [...数值].sort((a, b) => a - b);
          let 层 = -1;
          for (let i = 0; i < 档.length; i++) { if (距 <= 档[i]) { 层 = i; break; } }
          出.距内档 = 层; // 0=最近档（致死）…；-1=超出全部档
        }
        // 投掷（生化攻城=目标为庇护所而非主角）/近战/计时 型不计 距内
      }
      技能[技能名] = 出;
    });
    灾殃范围[id] = { 名称: 名, 距离: 距, 波及口径: '范围候选，非必定命中：本发是否命中由当轮叙事与解析助手判定（闪避/掩体/格挡/免疫/打断），判定填 技能阻拦记录', 技能 };
  });
  return 灾殃范围;
}

function 算波及(名册, A, 参, 出, 自身ID, 无法定位表) {
  const 列 = [];
  const 类型 = String(参.类型 || '');
  if (!['半径', '半径分档', '射程', '近战'].includes(类型)) return 列; // 投掷（目标=庇护所）/计时 型不判定生物
  const 数值 = 出.数值;
  const 数值有效 = 数值 != null && Number.isFinite(Number(数值)); // 失效技能（雨雪 电解水雾 数值=null）→ 半径/射程型不命中任何人（原 Number(null)=0 会命中同点生物）
  const 档表 = 类型 === '半径分档' ? [...(Array.isArray(数值) ? 数值 : [])].map(Number).sort((a, b) => a - b) : null;
  const 档名表 = ['毁灭', '重击', '中击', '轻击'];
  for (const 生 of 名册) {
    if (生.类型 === '感染者敌人' && 生.标识 === 自身ID) continue; // 自身不判定
    if (!生.可定位) { if (Array.isArray(无法定位表)) 无法定位表.push(生); continue; } // 位置未确定 → 不判定（严禁"必中"）
    const dx = 生.x - A.x, dy = 生.y - A.y;
    const 距A = Math.round(Math.hypot(dx, dy) * 100) / 100;
    let 命中 = false, 档 = null;
    if (类型 === '半径') 命中 = 数值有效 && 距A <= Number(数值);
    else if (类型 === '半径分档') {
      for (let i = 0; i < 档表.length; i++) { if (距A <= 档表[i]) { 档 = i; 命中 = true; break; } }
    } else if (类型 === '射程') 命中 = 数值有效 && 距A <= Number(数值) && 点到线段距离(生, A, { x: 0, y: 0 }) <= 波及走廊半宽;
    else if (类型 === '近战') 命中 = 距A <= 波及近战半径;
    if (!命中) continue;
    const 档名 = 档 != null ? (档名表[Math.min(档, 档名表.length - 1)]) : 波及档由说明(参.说明, 参);
    列.push({ 类型: 生.类型, 名称: 生.名称, 标识: 生.标识, 距离: 距A, 方位: 取水平方位(dx, dy), 档位: 档, 冲击: 波及冲击值[档名] || 0 });
  }
  return 列;
}
// 技能发动结算：解析助手发动技能时会填 敌人.技能使用记录[技能名]=时间；落在本次结算窗口内的记录 → 对范围内生物施加冲击
// （主角冲击走 主角.冲击；敌人冲击走 敌人冲击 —— 两者既有机制：每 10 点冲击扣 1 架势）
/* 时序：本函数必须在 结算() 之前调用——
 波及写入的冲击要与「解析助手本轮申报的冲击」在同一轮合并、并被同轮 主角架势/敌人架势 结算消费；
 若放在结算之后，冲击只能等下一轮，而解析助手每轮会把 冲击 覆盖式重写（未受击=0）→ 伤害被静默抹掉。
 按本发实际站位计算范围，并由逐发游标去重。 */
// 技能波及游标规整：对象原样使用；被写成 JSON 字符串时解析还原（防丢去重记录 → 同一发重复施加）；其余（数组/非对象/损坏）→ 空表
// 阻拦判定助手（技能可被阻拦，严禁绝对命中）——
// 解析助手填 技能阻拦记录[技能名]：{判定时间,是否被阻拦,未波及}；判定时间须与本次 技能使用记录 同刻。
function 同时刻(a, b) {
  const x = String(a || '').trim(), y = String(b || '').trim();
  if (!x || !y) return false;
  if (x === y) return true; // 串相等优先（多数场景直接命中）
  const mx = new Date(x.replace(/\//g, '-')).getTime(), my = new Date(y.replace(/\//g, '-')).getTime();
  return Number.isFinite(mx) && Number.isFinite(my) && mx === my; // 容忍 "10:00" 与 "10:00:00" 之类的格式差
}
function 取阻拦判定(e, 技能名, 时刻) {
  const 记 = e && e.技能阻拦记录;
  const 条 = (记 && typeof 记 === 'object' && !Array.isArray(记)) ? 记[技能名] : null;
  if (!条 || typeof 条 !== 'object' || Array.isArray(条)) return { 判定: null, 问题: '' };
  const tj = String(条.判定时间 || '').trim();
  if (!tj) return { 判定: null, 问题: '缺判定时间（须等于本次 技能使用记录 时刻）' };
  if (!同时刻(tj, 时刻)) return { 判定: null, 问题: '判定时间(' + tj + ')与使用记录(' + String(时刻) + ')不一致' };
  return { 判定: 条, 问题: '' };
}
// 未波及 匹配：主角填「主角」；敌人填 唯一ID / 敌名称 / 整类（人类敌人|感染者敌人）；名称包含（≥2 字）亦算命中
function 波及排除命中(生, 未波及表) {
  return (Array.isArray(未波及表) ? 未波及表 : []).some((v) => {
    const t = String(v == null ? '' : v).trim();
    if (!t) return false;
    if (生.类型 === '主角') return t === '主角';
    if (t === 生.类型 || t === 生.标识 || t === 生.名称) return true;
    return t.length >= 2 && String(生.名称 || '').includes(t);
  });
}
function 波及标注(生) { return 生.类型 === '主角' ? '主角' : (生.名称 ? 生.名称 + '（' + 生.标识 + '）' : String(生.标识)); }

function 规整游标(v) {
  if (typeof v === 'string' && v.trim().startsWith('{')) {
    try { const o = JSON.parse(v); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch (e) { /* 损坏：按空表处理 */ }
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  return {};
}

function 灾殃蓄力时刻(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(v)) return NaN;
  return new Date(v).getTime();
}
function 灾殃蓄力状态(e, 技能名, 参, 时刻, 上次使用 = e.技能使用记录?.[技能名]) {
  const 记 = e.技能蓄力记录?.[技能名];
  const 起 = 灾殃蓄力时刻(记?.开始时间), 断 = 灾殃蓄力时刻(记?.中断时间);
  const 用 = 灾殃蓄力时刻(上次使用);
  if (!Number.isFinite(起) || 起 > 时刻) return { 阶段: '未开始', 剩余秒: 参.蓄力秒 };
  if (Number.isFinite(断) && 断 >= 起 && 断 <= 时刻) return { 阶段: '已中断', 剩余秒: 参.蓄力秒 };
  if (Number.isFinite(用) && 用 >= 起 && 用 <= 时刻) return { 阶段: '已释放', 剩余秒: 参.蓄力秒 };
  const 剩余秒 = Math.max(0, 参.蓄力秒 - (时刻 - 起) / 1000);
  return { 阶段: 剩余秒 > 0 ? '蓄力中' : '已完成', 剩余秒 };
}
function 校核灾殃蓄力记录(e, 旧, 技能名, 参, 现在, 起点) {
  const 原 = 旧?.技能蓄力记录?.[技能名] || {}, 本 = e.技能蓄力记录?.[技能名] || {};
  const 原起 = 灾殃蓄力时刻(原.开始时间), 原断 = 灾殃蓄力时刻(原.中断时间);
  let 起 = 灾殃蓄力时刻(本.开始时间), 断 = 灾殃蓄力时刻(本.中断时间);
  const 有效新增 = t => Number.isFinite(t) && t <= 现在 && (!Number.isFinite(起点) || t >= 起点);
  if (!有效新增(断) || Number.isFinite(原断) && 断 < 原断) 断 = 原断;
  const 原阶段 = 灾殃蓄力状态(旧 || {}, 技能名, 参, 现在).阶段;
  const 原仍有效 = Number.isFinite(原起) && ['蓄力中', '已完成'].includes(原阶段) && !(Number.isFinite(断) && 断 >= 原起);
  const 上次使用 = 灾殃蓄力时刻(旧?.技能使用记录?.[技能名]);
  if (原仍有效 || !有效新增(起) || Number.isFinite(原起) && 起 < 原起 || Number.isFinite(断) && 起 <= 断 || Number.isFinite(上次使用) && 起 <= 上次使用) 起 = 原起;
  if (!Number.isFinite(起) && !Number.isFinite(断)) {
    if (e.技能蓄力记录) delete e.技能蓄力记录[技能名];
    return;
  }
  e.技能蓄力记录 = e.技能蓄力记录 || {};
  const 同时刻 = (a, t) => 灾殃蓄力时刻(a) === t;
  e.技能蓄力记录[技能名] = {
    开始时间: Number.isFinite(起) ? (同时刻(原.开始时间, 起) ? 原.开始时间 : 本.开始时间) : '',
    中断时间: Number.isFinite(断) ? (同时刻(原.中断时间, 断) ? 原.中断时间 : 本.中断时间) : '',
  };
}
function 灾殃蓄力说明(e, 技能名, 参, 现在) {
  const 态 = 灾殃蓄力状态(e, 技能名, 参, 现在);
  if (态.阶段 === '已完成') return '蓄力已完成，可直接释放本次攻击，仍须满足冷却与身体条件';
  if (态.阶段 === '蓄力中') return '正在蓄力，尚需' + Number((态.剩余秒 / 60).toFixed(2)) + '分钟，完成前不能释放';
  if (态.阶段 === '已中断') return '蓄力已中断，需重新开始并连续蓄力' + 参.蓄力秒 / 60 + '分钟';
  if (态.阶段 === '已释放') return '本次蓄力已随攻击释放，再次攻击需重新蓄力' + 参.蓄力秒 / 60 + '分钟';
  return '尚未开始蓄力，需要连续蓄力' + 参.蓄力秒 / 60 + '分钟，不能直接释放';
}

function 灾殃战斗时段(起, 止, 轮首战斗, 轮末战斗) {
  if (!(Number.isFinite(起) && Number.isFinite(止) && 止 > 起) || !轮首战斗 && !轮末战斗) return null;
  const 中点 = 起 + (止 - 起) / 2;
  return [轮首战斗 ? 起 : 中点, 轮末战斗 ? 止 : 中点];
}

function 校核灾殃技能发动(数据, 旧数据, 结算起点 = NaN, 本轮起点 = 结算起点) {
  if (!旧数据 || typeof 旧数据 !== 'object') return;
  const 现在 = new Date(数据.顶层?.时间).getTime();
  const 起点 = Number.isFinite(本轮起点) ? 本轮起点 : 时间基准ms(旧数据.顶层?._上次结算时间 || 旧数据.顶层?.时间);
  const 段首 = Number.isFinite(结算起点) ? 结算起点 : 起点;
  const 交战 = 灾殃战斗时段(段首, 现在, 战斗中判定(旧数据.顶层), 战斗中判定(数据.顶层));
  for (const [id, e] of Object.entries(数据.敌人?.感染者敌人 || {})) {
    if (!e || e.敌人类型 !== '灾殃') continue;
    const 键 = Object.keys(灾殃技能表).find(k => String(e.敌人名称 || '').includes(k));
    const 旧 = 旧数据.敌人?.感染者敌人?.[id];
    if (!键) continue;
    for (const [技能名, 参] of Object.entries(灾殃技能表[键])) {
      if (参.蓄力秒 != null) 校核灾殃蓄力记录(e, 旧, 技能名, 参, 现在, 起点);
      const 有冷却 = 参.冷却秒 != null;
      const 原录 = String(旧?.技能使用记录?.[技能名] || '');
      const 本录 = String(e.技能使用记录?.[技能名] || '');
      const 原冷 = 有冷却 ? Math.max(0, Number(旧?.技能冷却?.[技能名]) || 0) : 0;
      if (本录 === 原录 || 同时刻(本录, 原录)) {
        if (本录 !== 原录) e.技能使用记录[技能名] = 原录;
        if (旧 && 有冷却) { e.技能冷却 = e.技能冷却 || {}; e.技能冷却[技能名] = 原冷; }
        continue;
      }
      const 发动 = new Date(本录).getTime();
      const 已过 = 交战 && Number.isFinite(发动) ? Math.max(0, (Math.min(发动, 交战[1]) - 交战[0]) / 1000) : 0;
      if (!本录 || !Number.isFinite(发动) || !Number.isFinite(现在) || 发动 > 现在 || Number.isFinite(起点) && 发动 < 起点 || 原冷 > 已过 || 参.蓄力秒 != null && 灾殃蓄力状态(e, 技能名, 参, 发动, 原录).阶段 !== '已完成') {
        e.技能使用记录 = e.技能使用记录 || {};
        if (原录) e.技能使用记录[技能名] = 原录; else delete e.技能使用记录[技能名];
        if (有冷却) { e.技能冷却 = e.技能冷却 || {}; e.技能冷却[技能名] = 原冷; }
        if (e.技能阻拦记录) delete e.技能阻拦记录[技能名];
        continue;
      }
      if (有冷却) { e.技能冷却 = e.技能冷却 || {}; e.技能冷却[技能名] = 参.冷却秒; }
    }
  }
}
function 灾殃技能波及结算(数据, 旧数据 = null, 结算起点 = NaN, 本轮起点 = 结算起点) {
  校核灾殃技能发动(数据, 旧数据, 结算起点, 本轮起点);
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 旧游标 = 规整游标(派.技能波及游标);
  const 旧结果 = (派.技能波及结果 && typeof 派.技能波及结果 === 'object' && !Array.isArray(派.技能波及结果)) ? 派.技能波及结果 : {};
  const 新游标 = { ...旧游标 }; // 不按"仍在记录中"剪枝：灾殃离场一轮会被剪空，携同一发 技能使用记录 回归即重复施加
  const 新结果 = { ...旧结果 };
  const 名册 = 生物名册(数据); // 主角 + 人类敌人 + 感染者敌人（含其他灾殃）
  Object.entries(数据.敌人?.感染者敌人 || {}).forEach(([id, e]) => {
    if (!e || String(e.敌人类型 || '') !== '灾殃') return;
    const 记 = e.技能使用记录;
    if (!记 || typeof 记 !== 'object' || Array.isArray(记)) return;
    const 名 = String(e.敌人名称 || '');
    const 键 = Object.keys(灾殃技能表).find(k => 名.includes(k));
    if (!键) return;
    const 中心可定位 = 可定位(e.敌人距离, e.敌人方向); // 自身位置未确定 → 本发不判定（严禁退化成"贴脸必中"）
    const A = 中心可定位 ? 由方位距离取坐标(e.敌人距离, e.敌人方向) : { x: 0, y: 0 };
    Object.entries(记).forEach(([技能名, 时刻]) => {
      const t = String(时刻 || '');
      if (!t) return;
      const 游标键 = id + '|' + 技能名;
      if (同时刻(旧游标[游标键], t)) return; // 同一发只记一次，沿用已结算的原时刻。
      const 参 = 灾殃技能表[键]?.[技能名];
      if (!参) { 新游标[游标键] = t; if (e.技能阻拦记录 && typeof e.技能阻拦记录 === 'object') delete e.技能阻拦记录[技能名]; return; } // 未登记技能：消费记录与判定，不施加
      // 技能阻拦判定（解析助手申报）：判定时间必须等于本次 使用记录 时刻；用掉即删（含缺时刻/时刻不符的，防滞留到下一次发动被误用）
      const 阻 = 取阻拦判定(e, 技能名, t);
      if (e.技能阻拦记录 && typeof e.技能阻拦记录 === 'object') delete e.技能阻拦记录[技能名];
      const 完全阻拦 = !!(阻.判定 && 阻.判定.是否被阻拦 === true);
      const 申报 = 阻.判定 && Array.isArray(阻.判定.未波及) ? 阻.判定.未波及 : [];
      const 无法定位 = [];
      const 有效 = 灾殃技能有效数值(顶层, 技能名, 参);
      const 名单 = 中心可定位 ? 算波及(名册, A, { ...参, 类型: 有效.类型 }, { 数值: 有效.数值, 说明: 参.说明 }, id, 无法定位) : [];
      // 该发技能只结算一次（无论是否命中）：无目标也落游标——否则会被永久重试
      // 且"目标之后才进入范围"会被这一发旧技能补打（叙事早已过去）
      const 实际 = [], 未波及名 = [];
      名单.forEach((x) => {
        if (完全阻拦 || 波及排除命中(x, 申报)) { 未波及名.push(波及标注(x)); return; } // 被阻拦/申报排除 → 不施加自动冲击
        实际.push(x);
      });
      const 未匹配 = 完全阻拦 ? [] : 申报.map(v => String(v == null ? '' : v).trim()).filter(w => w && !名单.some(x => 波及排除命中(x, [w])));
      新结果[游标键] = {
        时刻: t, 敌人: 名, 技能: 技能名,
        是否被阻拦: 完全阻拦,
        实际受击: [], // 范围只说明风险；实际受击与冲击沿正文及既有申报链确定
        范围内: 实际.map(x => ({ 生物: 波及标注(x), 距离: x.距离, 档位: x.档位, 范围说明: 参.说明 })),
        未波及: 未波及名,
        未匹配: 未匹配,
        无法定位: 无法定位.map(波及标注),
        未判定: 中心可定位 ? '' : '灾殃自身方位/距离未确定 → 本发不判定殃及（如需命中，由解析助手按叙事自行申报冲击）',
        判定未生效: 阻.问题,
      };
      新游标[游标键] = t; // 已施加 → 落游标（同一发不再重复）
    });
  });
  const 键们 = Object.keys(新游标); // 超量时按插入顺序淘汰最旧（条目=敌人ID×技能名，正常对局远小于上限）
  if (键们.length > 400) 键们.slice(0, 键们.length - 400).forEach(k => delete 新游标[k]);
  Object.keys(新结果).forEach(k => { if (!(k in 新游标)) delete 新结果[k]; });
  const 技能波及结果上限 = 12; // 结果表只作近况参照：超量按首次出现顺序淘汰最旧（防长对局里胖条目挤占解析助手上下文）
  const 结果键们 = Object.keys(新结果);
  if (结果键们.length > 技能波及结果上限) 结果键们.slice(0, 结果键们.length - 技能波及结果上限).forEach(k => delete 新结果[k]);
  派.技能波及游标 = 新游标;
  派.技能波及结果 = 新结果;
}
// 响度来源映射：行动→响度，冷代码派生，AI 可覆盖；修正 = 成就 主角.环境响度修正（负值=降低级数，无声封顶）
function 算响度(顶层, 修正 = 0) {
  const 标签 = 顶层?.行动标签 || [];
  let 结果 = '可闻'; // 默认正常走路
  if (hasTag(标签, '潜行')) 结果 = '微声'; // 柔软静步=无声/正常静步=微声
  else if (hasTag(标签, '战斗')) 结果 = '响亮'; // 战斗通常伴随呼喊/奔跑
  else if (hasTag(标签, '奔跑')) 结果 = '响亮';
  else if (hasTag(标签, '探索')) 结果 = '可闻';
  else if (hasTag(标签, '休息') || hasTag(标签, '睡眠')) 结果 = '无声';
  const 序 = ['无声', '微声', '可闻', '响亮', '轰鸣'];
  const 级 = (序.indexOf(结果) || 0) + (Number(修正) || 0);
  return 序[Math.min(Math.max(级, 0), 4)];
}

// 敌人方位（26 立体方向）：与 schema 同口径——枚举内直通，近义/语序变体归一，非法 → ''（不抛错，防整条更新被拒）
const 方向表26 = ['前', '后', '左', '右', '上', '下', '前左', '前右', '后左', '后右', '前上', '前下', '后上', '后下', '左上', '左下', '右上', '右下', '前左上', '前右上', '前左下', '前右下', '后左上', '后右上', '后左下', '后右下'];
const 方向集26 = new Set(方向表26);
const 方向别名26 = { 正前: '前', 前方: '前', 正前方: '前', 正后: '后', 后方: '后', 正后方: '后', 左侧: '左', 左方: '左', 左边: '左', 右侧: '右', 右方: '右', 右边: '右', 上方: '上', 正上方: '上', 头顶: '上', 头上: '上', 下方: '下', 正下方: '下', 脚下: '下', 左前: '前左', 右前: '前右', 左后: '后左', 右后: '后右', 上左: '左上', 上右: '右上', 下左: '左下', 下右: '右下', 上前: '前上', 上后: '后上', 下前: '前下', 下后: '后下' };
function 规范方向(v) {
  const 原 = String(v ?? '').replace(/[\s·・,，。、]/g, '');
  if (!原) return '';
  if (方向集26.has(原)) return 原;
  if (方向别名26[原]) return 方向别名26[原];
  const 去尾 = 原.replace(/(方向|方位|位置|一侧|边上|侧|面|方|边|角|处)+$/g, '');
  if (方向集26.has(去尾)) return 去尾;
  if (方向别名26[去尾]) return 方向别名26[去尾];
  const 字 = Array.from(去尾);
  const 前后 = 字.find(c => c === '前' || c === '后') || '';
  const 左右 = 字.find(c => c === '左' || c === '右') || '';
  const 上下 = 字.find(c => c === '上' || c === '下') || '';
  const 组合 = 前后 + 左右 + 上下;
  return 组合 && 方向集26.has(组合) ? 组合 : '';
}
function 算温差(数据, 附加环境 = 数据.顶层?.附加环境,
    效果修正 = 效果加成聚合(数据.主角, '主角.温差临界值修正').add) {
  const 气温 = Number(数据.顶层?.气温) || 0;
  const 保暖 = 装备保暖(数据.主角?.装备);
  const 成就修正 = Number(加成聚合(数据.顶层?.成就系统?.成就库, '主角.温差临界值修正').add) || 0; // 成就 焚天余烬：临界值恒久 -5
  const 遮蔽 = 算遮蔽状态(数据.主角);
  const 临界值 = 10 + 环境修正(附加环境, 数据.顶层?.天气, 遮蔽) + 成就修正 + 效果修正;
  return Math.round((气温 + 保暖 - 临界值) * 10) / 10;
}

// --- 剧情阶段 / 健康区间 / 精神区间 / 生理周期阶段 ---
function 算剧情阶段(时间) {
  if (!时间 || !有效时间(时间)) return '妖异与崩坏';
  const t = new Date(时间).getTime();
  const p = (y, m, d) => new Date(y, m - 1, d).getTime();
  if (t < p(2025, 9, 8)) return '妖异与崩坏';
  if (t < p(2025, 9, 21)) return '混乱与萌芽';
  if (t < p(2025, 10, 15)) return '秩序与暗流';
  if (t < p(2025, 11, 1)) return '余烬与旋涡';
  if (t < p(2025, 12, 1)) return '跋涉与退行';
  return '寒冬与破晓';
}
function 算健康区间(健康) {
  const h = Number(健康) || 0;
  if (h >= 91) return '健康';
  if (h >= 81) return '亚健康';
  if (h >= 61) return '轻度衰弱';
  if (h >= 41) return '明显病态';
  if (h >= 21) return '严重失调';
  if (h >= 10) return '极度危急';
  if (h >= 1) return '濒死';
  return '死亡';
}
function 算精神区间(精神) {
  const s = Number(精神) || 0;
  if (s >= 81) return '敏锐';
  if (s >= 61) return '集中';
  if (s >= 41) return '疲倦';
  if (s >= 21) return '迟钝';
  return '恍惚';
}
function 算生理周期阶段(第几天) {
  const d = Number(第几天) || 1;
  if (d <= 4) return '月经期';
  if (d <= 13) return '卵泡期';
  if (d <= 17) return '排卵期';
  return '黄体期';
}

// --- 营养状态（按最近五天饮食判定）---
function 算营养状态(近期饮食) {
  const days = Object.values(近期饮食 || {}).filter(day =>
    Array.isArray(day?.摄入食物) && day.摄入食物.some(food => typeof food === 'string' && food.trim()));
  if (days.length < 2) return '正常';
  const 有营养 = new Set();
  let 种类 = new Set();
  days.forEach(d => {
    (d.覆盖营养 || []).forEach(n => 有营养.add(n));
    (d.摄入食物 || []).forEach(f => 种类.add(f));
  });
  const 有 = n => 有营养.has(n);
  const 齐全 = 有('蛋白质') && 有('碳水') && 有('脂肪') && 有('维生素');
  if (齐全) return '充沛';
  if (种类.size >= 3) return '正常';
  if (种类.size >= 1 && 有('碳水')) return '隐性失衡';
  if (种类.size >= 1) return '营养不良';
  return '严重匮乏';
}

// --- 环境污染度取值核对（枚举外取值只可能来自外部写入/旧档；按 清朗 兜底但必须留痕，同值只告警一次）---
function 环境异常告警(环境) {
  try {
    const 见 = globalThis.__环境污染告警__ || (globalThis.__环境污染告警__ = new Set());
    if (见.has(环境)) return;
    见.add(环境);
    console.warn('[冷代码] 环境污染度取值不在枚举内（清朗/灰霾/暗雾/瘴流）：' + String(环境) + '；本轮按 清朗 处理（不累计亦不衰减）');
  } catch (e) { /* 忽略 */ }
}

// --- 暴露等级推导（从已装备口罩的暴露防护等级；无口罩为高暴露）---
function 取佩戴口罩(装备) {
  const 槽内 = 装备?.服装槽位?.口罩;
  if (槽内?.口罩专属) return 槽内;
  const 旧位 = asArr(装备?.装备槽位).filter(item => item?.口罩专属);
  return 旧位.length === 1 ? 旧位[0] : null;
}
function 算暴露等级(装备) {
  const 罩 = 装备?.服装槽位?.口罩;
  if (罩 && 罩.口罩专属?.暴露防护等级) return 罩.口罩专属.暴露防护等级; // 口罩=专用服装槽（权威）；装备槽位旧数据兼容
  let 等级 = '高暴露';
  (装备?.装备槽位 || []).forEach(item => {
    if (item && item.口罩专属 && item.口罩专属.暴露防护等级) 等级 = item.口罩专属.暴露防护等级;
  });
  return 等级;
}
// 暴露等级叠加（唯一豁免来源）：成就「亡命之徒无路可退」奖励「暴露等级永久-1」→ 目标变量 主角.殃尘暴露耐受（add 级数），
// 无暴露封顶、高暴露封底；除此成就外没有任何输入源能改变等级。
function 提升暴露等级(等级, 加成) {
  const 序 = ['高暴露', '中暴露', '低暴露', '无暴露'];
  const 级 = (序.indexOf(等级) || 0) + (Number(加成?.add) || 0);
  return 序[Math.min(Math.max(级, 0), 3)];
}
// 暴露等级最终值（口罩防护等级 + 成就豁免）——脚本与状态栏统一经此函数取值，禁止各自重算
function 算暴露等级最终(顶层, 装备) {
  return 提升暴露等级(算暴露等级(装备), 加成聚合(顶层?.成就系统?.成就库, '主角.殃尘暴露耐受'));
}

// --- 负重（背包物品质量之和 + 已装备服装/装备槽位质量 + 火堆燃料质量之和，均含堆叠数量；燃料投入火堆后重量仍计入，燃烧期间负重不变）---
function 算负重(背包, 火堆燃料, 装备) {
  const 物品 = [...asArr(背包?.物品栏), ...asArr(装备?.装备槽位), ...Object.values(asObj(装备?.服装槽位))];
  const 自带 = 物品.reduce((sum, item) => {
    if (!item) return sum;
    const 数量 = Number(item.物品数量 ?? 1);
    const 质量 = Number(item.物品质量);
    return sum + (Number.isFinite(质量) && 质量 > 0 ? 质量 * (Number.isFinite(数量) ? Math.max(0, 数量) : 1) : 0);
  }, 0);
  const 燃料 = asArr(火堆燃料).reduce((sum, f) => sum + (Number(f?.物品质量) || 0) * (Number(f?.数量) || 0), 0);
  return Math.round((自带 + 燃料) * 100) / 100;
}

// --- 疾病恶化触发条件判断（AI 将触发条件置空即停止；治愈中不恶化）---
function 恶化触发(触发条件, 数据, 温差 = 算温差(数据)) {
  const 条件 = String(触发条件 || '');
  if (!条件) return false;
  if (条件.includes('寒冷')) return 温差 < -3; // 冻伤：寒冷条件下（温差 < -3）
  // 当前机械层只定义「持续」与「寒冷」两类可执行触发。
  // 未知字符串不能默认为持续，否则 AI 写入任意条件都会无条件扣血。
  return 条件.includes('持续');
}

// 新感染开启救治窗口。承接旧档时，只补可从感染时刻和已结算时刻确定的窗口。
function 感染初始化(感染, 原感染, 结算起点) {
  if (感染?.是否感染 !== true) return;
  const 新感染 = 原感染 && (原感染.是否感染 !== true || (感染.感染时间 && 感染.感染时间 !== 原感染.感染时间));
  if (新感染) {
    感染.健康已扣除 = 0;
    感染.治愈窗口剩余 = 20;
    感染.是否可救治 = true;
  } else if (感染.是否可救治 !== false && !(感染.治愈窗口剩余 > 0) && !(感染.健康已扣除 > 0)) {
    const 始 = 时间基准ms(感染.感染时间), 当前 = 时间基准ms(结算起点);
    const 已过 = Number.isFinite(始) && Number.isFinite(当前) ? Math.max(0, (当前 - 始) / 60000) : 20;
    感染.治愈窗口剩余 = Math.max(0, 20 - 已过);
    感染.是否可救治 = 感染.治愈窗口剩余 > 0;
  }
}
function 感染初始化全(数据, 顶层, 前态 = null) {
  const 旧感染 = 感染 => 前态 ? 感染 ?? {} : null;
  const 结算起点 = 前态?.顶层?.时间 ?? 顶层?.时间;
  const 感染 = 数据.主角?.感染倒计时;
  if (人类感染生效(感染, 顶层)) 感染初始化(感染, 旧感染(前态?.主角?.感染倒计时), 结算起点);
  顶层._感染已初始化 = 人类感染生效(感染, 顶层);
  for (const 类 of ['重要角色', '路人角色']) {
    for (const [名, 角色] of Object.entries(数据.角色?.[类] || {})) {
      if (人类感染生效(角色?.角色感染倒计时, 顶层)) 感染初始化(角色.角色感染倒计时, 旧感染(前态?.角色?.[类]?.[名]?.角色感染倒计时), 结算起点);
    }
  }
  for (const [ID, 敌] of Object.entries(数据.敌人?.人类敌人 || {})) {
    感染初始化(敌?.敌人感染倒计时, 旧感染(前态?.敌人?.人类敌人?.[ID]?.敌人感染倒计时), 结算起点);
  }
}

// --- 自然疾病池：只复用现有规则/演示中已有病名；自然生成统一走持续健康损失与自然自愈 ---
const 自然疾病定义 = [
  {
    疾病名: '腹泻', 危急度: 5, 部位: '腹', 水分流失: true,
    描述: '饮食不洁引起的肠道感染，腹部绞痛并伴随频繁腹泻', 状态栏提示: '注意补充水分',
  },
  {
    疾病名: '食物中毒', 危急度: 5, 部位: '腹', 水分流失: true,
    描述: '摄入不洁食物后出现恶心、腹痛与脱水', 状态栏提示: '少量补水',
  },
  {
    疾病名: '感冒', 危急度: 7, 部位: '心肺', 水分流失: false,
    描述: '受寒后出现鼻塞、咳嗽与浑身乏力', 状态栏提示: '注意保暖',
  },
  {
    疾病名: '高烧', 危急度: 4, 部位: '全身', 水分流失: true,
    描述: '体温持续攀升，浑身发烫并逐渐乏力', 状态栏提示: '尽快休息补水',
  },
];

function 疾病治愈分钟(d, 成就库) {
  const 危急度 = 读疾病危急度(d);
  if (危急度 === null) return 0; // 未知病伤待补正，不编造恢复天数
  let 天 = d?.治愈方式 === '药物治疗' ? Math.floor((100 - 10 * 危急度) / 8) : Math.floor((100 - 10 * 危急度) / 5);
  const 缩减 = 加成聚合(成就库, '疾病.治愈时间缩减');
  if (缩减.add) 天 = Math.max(0, 天 - (缩减.add / 1440));
  if (缩减.percent) 天 = Math.floor(天 * (1 - 缩减.percent / 100));
  return Math.max(1440, Math.max(0, 天) * 24 * 60);
}

function 同部位同名疾病存在(疾病记录, 疾病名, 部位) {
  return Object.values(疾病记录 || {}).some(d => d && d.疾病名 === 疾病名 && d.部位 === 部位 && ['未治愈', '治愈中', '抑制中'].includes(d.状态));
}

function 生成疾病ID(疾病记录, 疾病名, 获得时间) {
  const 时间片段 = String(获得时间 || '未知时间').replace(/[^0-9A-Za-z一-鿿]+/g, '_').replace(/^_|_$/g, '') || '未知时间';
  const 基础 = `${疾病名}_${时间片段}`;
  let id = 基础;
  let 序 = 1;
  while (疾病记录[id]) id = `${基础}_${序++}`;
  return id;
}

function 自然疾病候选(数据, 主角) {
  const 批 = 当前自然疾病批次;
  const 温差v = (批?.顶层 === 数据.顶层
    ? 批.温差段?.find(([, 止]) => 批.已过分钟 <= 止)?.[2] : null) ?? 算温差(数据);
  const 营养 = String(主角?.饮食?.营养状态 || '');
  const 水分不足 = Number(主角?.水分) <= 0 || ['隐性失衡', '营养不良', '严重匮乏'].includes(营养);
  if (温差v <= 0 && !水分不足) return 自然疾病定义.filter(d => d.疾病名 === '感冒' || d.疾病名 === '高烧');
  if (水分不足) return 自然疾病定义.filter(d => d.部位 === '腹' || d.疾病名 === '高烧');
  return 自然疾病定义.slice();
}

// 创建自然疾病；指定定义参数只供隔离探针验证同名不同部位规则，正常结算始终从自然疾病候选池随机选择。
function 生成自然疾病(数据, 指定定义 = null) {
  const 顶层 = 数据?.顶层 || {};
  const 主角 = 数据?.主角 || {};
  if (主角.生命状态 && 主角.生命状态 !== '存活') return null;
  const 候选 = 指定定义 ? [指定定义] : 自然疾病候选(数据, 主角);
  if (!候选.length) return null;
  const 定义 = 候选[Math.floor(Math.random() * 候选.length)] || 候选[0];
  const 病名 = String(定义.疾病名 || '').trim();
  const 部位 = String(定义.部位 || '').trim();
  if (!病名 || !部位) return null;
  主角.疾病 = 主角.疾病 || {};
  if (同部位同名疾病存在(主角.疾病, 病名, 部位)) return null;
  const id = 生成疾病ID(主角.疾病, 病名, 顶层.时间);
  const 病 = {
    疾病名: 病名,
    获得时间: String(顶层.时间 ?? ''),
    危急度: Number(定义.危急度) || 5,
    获得方式: '免疫力低下致病因',
    部位,
    状态: '未治愈',
    治愈方式: '自然自愈',
    治愈剩余时间: 0,
    自然自愈计时: true,
    描述: String(定义.描述 || ''),
    健康损失明细: { 触发条件: '持续恶化', 间隔分钟: 120, 每次减少健康值: 1, 作用部位: 部位 },
    状态栏提示: String(定义.状态栏提示 || ''),
    _恶化累加: 0,
  };
  病.治愈剩余时间 = 疾病治愈分钟(病, 顶层.成就系统?.成就库);
  应用已定义疾病恶化规则(病); // 已批准三组按规则覆盖；轻感冒等明确不附加恶化的病名删除明细
  主角.疾病[id] = 病;
  if (当前自然疾病批次) {
    const 出生分钟 = Math.min(当前自然疾病批次.总分钟, Math.max(0, Number(当前自然疾病批次.已过分钟) || 0));
    当前自然疾病批次.新病剩余分钟.set(id, Math.max(0, 当前自然疾病批次.总分钟 - 出生分钟));
    当前自然疾病批次.新病起始分钟.set(id, 出生分钟);
  }
  const 状态 = 主角.状态 || (主角.状态 = {});
  const 列表 = 状态[部位] || (状态[部位] = []);
  if (!列表.includes(病名)) 列表.push(病名);
  const 效果状态 = Array.isArray(主角.效果状态) ? 主角.效果状态 : (主角.效果状态 = []);
  if (定义.水分流失 && 病名 !== '腹泻') {
    效果状态.push({
      效果ID: `${id}_水分`, 效果名称: `${病名}脱水倾向`, 目标变量: '主角.水分消耗速度',
      数值: 100, 类型: 'percent', 部位: '全身', 剩余分钟: 病.治愈剩余时间, 来源: id,
    });
  }
  确保腹泻水分效果(id, 病, 效果状态, '主角', 主角疾病路径(id)); // 腹泻统一入口：幂等、治愈中移除、零时长改条件结束
  return id;
}

function 累计自然发病(数据, 实际损失) {
  const 主角 = 数据?.主角;
  if (!主角 || !(实际损失 > 0)) return;
  const 缺失 = 主角.健康累计缺失时长 || (主角.健康累计缺失时长 = {});
  缺失.自然发病累计健康损失 = Math.max(0, Number(缺失.自然发病累计健康损失) || 0) + 实际损失;
  while (缺失.自然发病累计健康损失 >= 20) {
    const 通知身份 = 同步记剧情通知事实事件(数据.顶层, '自然疾病', '《注意！！！{{user}}经历了持续的身体消耗，请综合当下全身状态和不良生活习惯，在正文中为其赋予一种合适的自然疾病。》', '自然疾病');
    if (!通知身份) throw new Error('自然疾病通知事件存储失败');
    缺失.自然发病累计健康损失 -= 20;
  }
}

// --- 疾病治愈剩余时间初始化（进入治愈中时按公式写入，成就 percent 减免）---
function 疾病初始化(疾病记录, 成就库) {
  Object.values(疾病记录 || {}).forEach(d => {
    if (!d) return;
    const 自愈 = d.状态 === '未治愈' && d.治愈方式 === '自然自愈';
    if (d.状态 !== '治愈中' && !自愈) return; // 合法自然自愈申报已确认既有安全、营养、休息条件
    if (Number(d.治愈剩余时间) > 0) { if (自愈) d.自然自愈计时 = true; return; }
    const 分钟 = 疾病治愈分钟(d, 成就库);
    if (!(分钟 > 0)) return; // 危急度未补全不得伪造病程
    d.治愈剩余时间 = 分钟;
    if (自愈) d.自然自愈计时 = true; // 未治愈和负效应保留至归零
  });
}
function 新自然自愈与连续交战冲突(数据, 旧数据) {
  const 顶 = 数据.顶层, 旧顶 = 旧数据?.顶层;
  return 战斗中判定(旧顶) && 战斗中判定(顶) && 读驻留条件(顶) === '危险'
    && !hasTag(顶.行动标签, '睡眠') && !hasTag(顶.行动标签, '休息')
    && !(时间基准ms(顶._派生?.本轮睡眠?.结束) > 时间基准ms(顶._派生?.本轮睡眠?.开始));
}
function 纠正交战中自愈(病, 旧病, 连续交战) {
  if (!连续交战 || 病?.治愈方式 !== '自然自愈' || 旧病?.自然自愈计时 === true) return;
  if (病.状态 !== '未治愈' && 病.状态 !== '治愈中') return;
  病.状态 = '未治愈';
  病.治愈方式 = '药物治疗'; // 疾病字段的既有缺省值，未治愈时不会启动药物疗程。
  病.治愈剩余时间 = 0;
  病.自然自愈计时 = false;
}
// 病情等级和持续扣健康各用一套余数。治疗只暂停度过的时间，保留这个病程。
function 保留病情恶化进度(病, 旧病, 归时原病) {
  if (!病 || !旧病 || 病.获得时间 && 旧病.获得时间 && 病.获得时间 !== 旧病.获得时间) return;
  if (病.病情恶化明细 === undefined && 旧病.病情恶化明细) 病.病情恶化明细 = { ...旧病.病情恶化明细 };
  const 原 = 旧病.病情恶化明细, 现 = 病.病情恶化明细;
  if (!现 || Number(原?.间隔分钟) !== Number(现.间隔分钟) || Number(原?.每次降低危急度) !== Number(现.每次降低危急度)) {
    delete 病._病情恶化累加;
  } else if (旧病._病情恶化累加 !== undefined) 病._病情恶化累加 = 旧病._病情恶化累加;
  const 已结危急度 = 读疾病危急度(旧病);
  if (现 && 归时原病 && 病.危急度 === 归时原病.危急度 && 已结危急度 !== null && 已结危急度 < 病.危急度) 病.危急度 = 已结危急度;
}
function 结算病情恶化(病, 分钟, 段起) {
  const 危急度 = 读疾病危急度(病), 规则 = 病.病情恶化明细;
  if (!规则 || 危急度 === null || 危急度 > 5 || 危急度 <= 1) return;
  if (病.状态 !== '未治愈' && 病.状态 !== '抑制中') return;
  if (病.自然自愈计时 === true && Number(病.治愈剩余时间) > 0) return;
  const 间隔 = Number(规则.间隔分钟), 降幅 = Number(规则.每次降低危急度);
  if (!Number.isFinite(间隔) || 间隔 <= 0 || !Number.isInteger(降幅) || 降幅 <= 0) return;
  const 发病 = 时间基准ms(病.获得时间);
  const 延迟 = Number.isFinite(段起) && Number.isFinite(发病) ? Math.max(0, (发病 - 段起) / 60000) : 0;
  const 有效 = Number(分钟) - 延迟;
  if (!Number.isFinite(有效) || 有效 <= 0) return;
  const 原余时 = Number(病._病情恶化累加);
  const 累计 = (Number.isFinite(原余时) && 原余时 > 0 ? 原余时 : 0) + 有效;
  const 周期数 = 累计 / 间隔;
  const 次数 = Math.floor(周期数 + Number.EPSILON * Math.max(1, 周期数));
  if (次数 > 0) 病.危急度 = Math.max(1, 危急度 - 次数 * 降幅);
  病._病情恶化累加 = 病.危急度 <= 1 ? 0 : Math.max(0, 累计 - 次数 * 间隔);
}
function 疾病初始化全(数据, 成就库, 旧数据, 归时原数据 = null) {
  const 连续交战 = 新自然自愈与连续交战冲突(数据, 旧数据);
  Object.entries(数据.主角?.疾病 || {}).forEach(([id, 病]) => {
    保留病情恶化进度(病, 旧数据?.主角?.疾病?.[id], 归时原数据?.主角?.疾病?.[id]);
    纠正交战中自愈(病, 旧数据?.主角?.疾病?.[id], 连续交战);
    应用疾病治疗状态(病, 数据.主角?.效果状态, id);
  });
  疾病初始化(数据.主角?.疾病, 成就库);
  ['重要角色', '路人角色'].forEach(类 => Object.entries(数据.角色?.[类] || {}).forEach(([角色名, 角色]) => {
    if (!角色) return;
    const 旧角色 = 旧数据?.角色?.[类]?.[角色名];
    角色.角色效果状态 = 归一状态效果(数据, 角色.角色效果状态, 旧角色?.角色效果状态,
      角色.角色疾病, 旧角色?.角色疾病, ['角色', 类, 角色名, '角色疾病']);
    const 共同交战 = 连续交战 && asArr(旧数据?.主角?.同行栏).includes(角色名) && asArr(数据.主角?.同行栏).includes(角色名)
      && !(Number(数据.顶层._派生?.同行睡眠分钟?.[角色名]) > 0);
    for (const [id, 病] of Object.entries(角色.角色疾病 || {})) {
      保留病情恶化进度(病, 旧角色?.角色疾病?.[id], 归时原数据?.角色?.[类]?.[角色名]?.角色疾病?.[id]);
      纠正交战中自愈(病, 旧角色?.角色疾病?.[id], 共同交战);
      应用疾病治疗状态(病, 角色.角色效果状态, id);
    }
    疾病初始化(角色.角色疾病, 成就库);
    同步已知疾病(角色);
  }));
  for (const 类 of ['人类敌人', '感染者敌人']) {
    for (const [id, 敌] of Object.entries(数据.敌人?.[类] || {})) {
      for (const [键, 病] of Object.entries(敌?.敌人疾病 || {}))
        保留病情恶化进度(病, 旧数据?.敌人?.[类]?.[id]?.敌人疾病?.[键], 归时原数据?.敌人?.[类]?.[id]?.敌人疾病?.[键]);
      疾病初始化(敌?.敌人疾病, 成就库);
    }
  }
}

// --- 状态同步辅助（治愈归零删除疾病时移除状态条目）---
function 病伤标签短名(标签, 部位) {
  const 名称 = String(标签 ?? '').replace(/[（(]治愈中[）)]\s*$/, '').trim();
  const 位置 = String(部位 ?? '').trim();
  const 肢体 = 位置.match(/^([左右])([上下]臂|[大小]腿)$/);
  const 前缀表 = [位置];
  if (肢体) {
    const 侧 = 肢体[1], 段 = 肢体[2], 肢 = 段.slice(-1);
    if (段 === '下臂') 前缀表.push(侧 + '前臂', '前臂');
    前缀表.push(段, 侧 + 肢, 肢);
  }
  for (const 前缀 of 前缀表) {
    if (前缀 && 名称.startsWith(前缀) && 名称.length > 前缀.length) return 名称.slice(前缀.length).trim();
  }
  return 名称;
}
function 移除状态条目(状态, 部位, 疾病名, 剩余疾病) {
  if (!部位 || !疾病名 || !Array.isArray(状态?.[部位])) return;
  const 名称 = 病伤标签短名(疾病名, 部位);
  if (Object.values(剩余疾病).some(d => d?.部位 === 部位 && 病伤标签短名(d.疾病名, 部位) === 名称)) return;
  状态[部位] = 状态[部位].filter(s => 病伤标签短名(s, 部位) !== 名称);
}

// --- 单条疾病结算：治愈剩余递减 / 恶化扣减 / 治愈归零删除 + 状态同步 ---
function 疾病每次健康损失(明细) {
  const n = Number(明细.每次减少健康值);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function 结算疾病条目(疾病记录, 键, d, 状态, 数据, 分钟, 扣健康, 效果列表 = null, 记录事件分钟 = null, 温差, 段起毫秒 = NaN) {
  if (!d) return;
  if (Array.isArray(温差)) {
    if (String(d.健康损失明细?.触发条件 || '').includes('寒冷') && 温差.length > 0) {
      for (const [起, 止, 值] of 温差) {
        结算疾病条目(疾病记录, 键, d, 状态, 数据, 止 - 起, 扣健康, 效果列表,
          记录事件分钟 && (m => 记录事件分钟(起 + m)), 值, 段起毫秒 + 起 * 60000);
        if (!Object.hasOwn(疾病记录, 键)) break;
      }
      return;
    }
    温差 = 温差[0]?.[2];
  }
  const 自然自愈倒计时 = d.自然自愈计时 === true && d.状态 === '未治愈' && Number(d.治愈剩余时间) > 0;
  if ((d.状态 === '治愈中' || 自然自愈倒计时) && Number(d.治愈剩余时间) > 0) {
    d.治愈剩余时间 = Math.max(0, Number(d.治愈剩余时间) - 分钟);
    if (d.治愈剩余时间 <= 0) { // 倒计时归零：删除疾病对象并同步移除状态条目 + 自动清理 来源=疾病ID 的效果（防止疾病型效果残留）
      delete 疾病记录[键];
      移除状态条目(状态, d.部位, d.疾病名, 疾病记录);
      // 规则允许状态侧把治愈标记单独写成「（治愈中）」；疾病删除后，
      // 只有同部位仍有其它治愈中疾病时才保留该标记，避免留下孤儿状态。
      const 部位列表 = 状态?.[d.部位];
      const 仍有治愈中 = Object.values(疾病记录 || {}).some(x => x && x.部位 === d.部位 && x.状态 === '治愈中');
      if (Array.isArray(部位列表) && !仍有治愈中) 状态[d.部位] = 部位列表.filter(s => s !== '（治愈中）');
      if (Array.isArray(效果列表)) {
        // 同一疾病来源可以附加多个不同目标/类型效果；治愈时按来源一次清掉全部，
        // 保留其它疾病或物品来源的效果。
        for (let i = 效果列表.length - 1; i >= 0; i--) {
          if (效果列表[i] && 效果列表[i].来源 === 键) 效果列表.splice(i, 1);
        }
      }
      return;
    }
  }
  if (温差 === null && String(d.健康损失明细?.触发条件 || '').includes('寒冷')) {
    结算病情恶化(d, 分钟, 段起毫秒);
    return;
  }
  let 病情已结分钟 = 0;
  const 病情结算至 = 事件分钟 => {
    结算病情恶化(d, 事件分钟 - 病情已结分钟, 段起毫秒 + 病情已结分钟 * 60000);
    病情已结分钟 = 事件分钟;
  };
  if (d.状态 === '未治愈' && d.健康损失明细 && 恶化触发(d.健康损失明细.触发条件, 数据, 温差)) {
    const 间隔 = Number(d.健康损失明细.间隔分钟) || 0;
    const 每次损失 = 疾病每次健康损失(d.健康损失明细);
    if (Number.isFinite(间隔) && 间隔 > 0 && 每次损失 > 0) {
      const 原恶化累加 = Number.isFinite(Number(d._恶化累加)) ? Math.max(0, Number(d._恶化累加)) : 0;
      const 本批分钟 = Number.isFinite(Number(分钟)) ? Math.max(0, Number(分钟)) : 0;
      const 已到期次数 = Math.floor(原恶化累加 / 间隔);
      const 旧余数 = 原恶化累加 - 已到期次数 * 间隔;
      const 本批累计 = 旧余数 + 本批分钟;
      const 本批到期次数 = Math.floor(本批累计 / 间隔);
      const 总次数 = 已到期次数 + 本批到期次数;
      if (总次数 > 0) {
        if (!Number.isSafeInteger(总次数)) {
          病情结算至(分钟);
          return;
        }
        for (let i = 0; i < 总次数; i++) {
          const 事件分钟 = i < 已到期次数 ? 0 : 间隔 - 旧余数 + (i - 已到期次数) * 间隔;
          病情结算至(Math.min(分钟, 事件分钟));
          if (typeof 记录事件分钟 === 'function') 记录事件分钟(事件分钟);
          扣健康(每次损失);
        }
        d._恶化累加 = 本批累计 - 本批到期次数 * 间隔;
      } else {
        d._恶化累加 = 本批累计;
      }
    }
  } else if (d.状态 === '未治愈') d._恶化累加 = 0;
  病情结算至(分钟);
}

function 处理创伤救治请求(数据) {
  const 顶 = 数据.顶层, 派 = 顶?._派生;
  const 请求 = 派?.创伤救治请求;
  if (!请求) return;
  派.创伤救治请求 = null;
  const 归属 = 解析使用归属(数据, 请求.目标角色);
  if (归属.失败 || !归属.对象) return;
  const 主角 = 归属.类型 === '主角', 对象 = 归属.对象;
  const 感染 = 主角 ? 对象.感染倒计时 : 对象.角色感染倒计时;
  const 生命 = 主角 ? 对象.生命状态 : 对象.角色生命状态;
  if (生命 !== '存活' || 感染?.是否感染 !== true || 感染.感染来源 !== '创伤' || 感染.受伤部位 !== 请求.部位) return;
  const 相隔分钟 = (时间基准ms(顶.时间) - 时间基准ms(感染.感染时间)) / 60000;
  if (!(相隔分钟 >= 0 && 相隔分钟 < 20) || 感染.是否可救治 !== true || !(感染.治愈窗口剩余 > 0)) return;
  if (请求.方式 === '截肢') {
    if (!/^[左右](?:上臂|下臂|大腿|小腿)$/.test(请求.部位)) return;
  } else if (请求.方式 === '铜剂救治') {
    const 疾病键 = 主角 ? '疾病' : '角色疾病';
    const 状态键 = 主角 ? '状态' : '角色状态';
    const 疾病表 = 对象[疾病键] ?? (对象[疾病键] = {});
    const 状态表 = 对象[状态键] ?? (对象[状态键] = {});
    疾病表[`铜中毒@${感染.感染时间}`] = {
      疾病名: '铜中毒', 获得时间: 顶.时间, 危急度: 3, 获得方式: '外部致病因', 部位: '全身',
      状态: '未治愈', 治愈方式: '药物治疗', 治愈剩余时间: 0, 描述: '铜剂救治后出现中毒',
    };
    状态表.全身 = [...new Set([...asArr(状态表.全身), '铜中毒'])];
  } else return;
  感染.是否感染 = false;
  感染.治愈窗口剩余 = 0;
  感染.是否可救治 = false;
  if (主角) 顶._感染已初始化 = false;
}

function 灰缕症转化(顶层, 角色, 是主角, 时刻 = 顶层?.时间) {
  const 健康 = 是主角 ? '健康' : '角色健康';
  const 生命 = 是主角 ? '生命状态' : '角色生命状态';
  const 感染 = 是主角 ? 角色?.感染倒计时 : 角色?.角色感染倒计时;
  if (角色?.[生命] !== '存活' || 角色[健康] == null || !(Number(角色[健康]) <= 0)
    || !人类感染生效(感染, 顶层)) return false;
  const 发生 = 时间基准ms(时刻), 开始 = 时间基准ms(感染.感染时间);
  if (Number.isFinite(发生) && Number.isFinite(开始) && 发生 < 开始) return false;
  角色[生命] = '感染转化';
  if (是主角) 记缓慢死亡({ 顶层, 主角: 角色 });
  感染.是否感染 = false;
  感染.治愈窗口剩余 = 0;
  感染.是否可救治 = false;
  return true;
}

function 灰缕症转化时刻(数据, 起, 止) {
  if (数据.主角?.生命状态 !== '感染转化') return null;
  return 数据.顶层?._派生?.数值历史?.findLast(row =>
    row?.对象 === '健康' && row.因素 === '感染侵蚀' && row.变化后 === 0 && row.时间 >= 起 && row.时间 <= 止)?.时间 ?? null;
}

function 推进灰缕症救治窗口(感染, 分钟) {
  感染.治愈窗口剩余 = Math.max(0, (Number(感染.治愈窗口剩余) || 0) - 分钟);
  if (感染.治愈窗口剩余 === 0) 感染.是否可救治 = false;
}

function 结算感染(数据, 分钟, 主角扣健康 = null, 其余健康损失 = null, 空气感染起时 = null) {
  const 顶层 = 数据.顶层;
  const 段起 = 当前自然疾病批次?.起始毫秒;
  const 开始偏移 = 感染 => Number.isFinite(段起)
    ? clamp((人类感染起点(感染, 段起) - 段起) / 60000, 0, 分钟) : 0;
  const 结算人物 = (角色, 是主角) => {
    const 健康 = 是主角 ? '健康' : '角色健康';
    const 生命 = 是主角 ? '生命状态' : '角色生命状态';
    const 感染 = 是主角 ? 角色?.感染倒计时 : 角色?.角色感染倒计时;
    const 空气偏移 = 空气感染起时?.get(角色);
    if (角色?.[生命] !== '存活' || !(空气偏移 >= 0 || 人类感染生效(感染, 顶层))) return;
    let 已结 = 空气偏移 ?? 开始偏移(感染);
    const 侵蚀至 = 终点 => {
      if (角色[生命] !== '存活' || 终点 < 已结) return;
      if (!感染.是否感染 && !空气暴露感染(数据, 是主角 ? null : 角色, 结算记史时刻(顶层, 已结))) return;
      const 前 = 有效健康(角色[健康] ?? 100, 是主角 ? 角色.疾病 : 角色.角色疾病);
      const 实际 = Math.min(终点 - 已结, Math.max(0, 前));
      const 扣到 = 已结 + 实际;
      已结 = 终点;
      推进灰缕症救治窗口(感染, 实际);
      if (实际 > 0) {
        if (是主角 && typeof 主角扣健康 === 'function') 主角扣健康(实际, false, '感染侵蚀', 扣到);
        else {
          角色[健康] = clamp(前 - 实际, 0, 100);
          记史(顶层, '健康', '感染侵蚀', 角色[健康], 是主角 ? 40 : 20, 是主角 ? null : 角色, 前, 结算记史时刻(顶层, 扣到));
        }
        感染.健康已扣除 = (Number(感染.健康已扣除) || 0) + 实际;
      }
      if (实际 > 0) 灰缕症转化(顶层, 角色, 是主角, 结算记史时刻(顶层, 扣到));
    };
    const 其他 = 其余健康损失?.get(角色) || [];
    for (const 项 of 其他.sort((a, b) => a.分钟 - b.分钟)) {
      侵蚀至(项.分钟);
      if (角色[生命] !== '存活') return;
      项.执行();
    }
    侵蚀至(分钟);
  };
  结算人物(数据.主角, true);
  for (const 类 of ['重要角色', '路人角色']) {
    for (const 角色 of Object.values(数据.角色?.[类] || {})) 结算人物(角色, false);
  }
  // 人类敌人的生命状态按实际遭遇登记，保留可判断的救治时限。
  for (const 敌 of Object.values(数据.敌人?.人类敌人 || {})) {
    const 感染 = 敌?.敌人感染倒计时;
    if (敌?.敌人生命状态 === '存活' && 人类感染生效(感染, 顶层)) 推进灰缕症救治窗口(感染, 分钟 - 开始偏移(感染));
  }
}

// ============================================================
// 时间批量结算（核心）：按 顶层.时间 增量批量结算全部时间驱动项
// 参数：是否睡眠（行动标签含"睡眠"或跳跃睡眠段）；跳跃中（同行角色自行觅食不结算消耗）
// ============================================================
// 生火请求处理（事件型，不依赖时间增量）：每次制作火堆固定消耗生火物（点火）
// 再按投入燃料的可燃烧时间 × 数量加算总燃烧时间；燃料脱离背包转入"火堆燃料"记录（不可回收）
// 其重量仍计入负重（燃烧期间负重不变）；生火结果写入 派.生火结果 供叙事反馈
// ============================================================
// 物品机制扩展：效果状态 / 能源（设备）/ 遮蔽 / 制作（半成品）
// ============================================================
// 效果加成聚合：主角.效果状态 → { 目标变量: {add, percent} }（未知目标不机械结算，仅展示/叙事）
function 效果加成聚合(主角, 目标) {
  let add = 0, percent = 0;
  asArr(主角?.效果状态 || 主角?.角色效果状态).forEach(e => {
    if (!效果期限有效(e) || e.目标变量 !== 目标) return;
    const 数值 = Number(e.数值) || 0;
    if (e.类型 === 'add') add += 数值;
    else if (e.类型 === 'subtract') add -= 数值;
    else if (e.类型 === 'percent') percent += 数值;
  });
  return { add, percent };
}
// 效果状态计时：每个状态都有持续时间——剩余分钟必须为正数，按游戏内时间递减归零移除；null/负/0/非数字一律立即移除（防永久残留兜底）；主角 + 重要角色/路人角色统一计时
function 效果段内到期分钟(效果, 疾病, 分钟) {
  let 截至 = 效果有时长(效果) ? Math.min(分钟, Number(效果.剩余分钟)) : 分钟;
  const 病 = 疾病 && Object.hasOwn(疾病, 效果.来源) ? 疾病[效果.来源] : null;
  if ((病?.自然自愈计时 === true || 病?.状态 === '治愈中') && Number(病.治愈剩余时间) > 0) {
    截至 = Math.min(截至, Number(病.治愈剩余时间));
  }
  return 截至;
}
function 段内温差(数据, 分钟, 附加环境) {
  const 结束点 = new Map([[分钟, 0]]);
  let 修正 = 0;
  for (const 效果 of asArr(数据.主角?.效果状态)) {
    if (!效果期限有效(效果) || 效果.目标变量 !== '主角.温差临界值修正') continue;
    const 数值 = Number(效果.数值);
    if (!Number.isFinite(数值) || 数值 === 0 || !['add', 'subtract'].includes(效果.类型)) continue;
    const 变动 = 效果.类型 === 'add' ? 数值 : -数值;
    const 到期 = 效果段内到期分钟(效果, 数据.主角?.疾病, 分钟);
    修正 += 变动;
    结束点.set(到期, (结束点.get(到期) ?? 0) + 变动);
  }
  const 段 = [];
  let 起 = 0;
  for (const [止, 到期] of [...结束点].sort(([a], [b]) => a - b)) {
    if (止 > 起) 段.push([起, 止, 算温差(数据, 附加环境, 修正)]);
    修正 -= 到期;
    起 = 止;
  }
  return 段;
}
function 疾病温差区间(温差段, 起, 分钟) {
  if (温差段.length === 1) return 温差段[0][2];
  const 止 = 起 + 分钟;
  return 温差段
    .map(([a, b, 温差]) => [Math.max(0, a - 起), Math.min(止, b) - 起, 温差])
    .filter(([a, b]) => b > a);
}
function 段内效果百分比(持有者, 目标, 分钟) {
  if (!(分钟 > 0)) return Math.max(-100, 效果加成聚合(持有者, 目标).percent);
  const 结束点 = new Map([[分钟, 0]]);
  let 当前 = 0;
  const 疾病 = 持有者?.疾病 ?? 持有者?.角色疾病;
  for (const 效果 of asArr(持有者?.效果状态 ?? 持有者?.角色效果状态)) {
    if (!效果期限有效(效果) || 效果.目标变量 !== 目标 || 效果.类型 !== 'percent') continue;
    const 数值 = Number(效果.数值);
    if (!Number.isFinite(数值) || 数值 === 0) continue;
    const 有效分钟 = 效果段内到期分钟(效果, 疾病, 分钟);
    当前 += 数值;
    结束点.set(有效分钟, (结束点.get(有效分钟) ?? 0) + 数值);
  }
  let 累计 = 0, 上一刻 = 0;
  for (const [结束, 到期] of [...结束点].sort(([a], [b]) => a - b)) {
    累计 += (结束 - 上一刻) * Math.max(-100, 当前);
    当前 -= 到期;
    上一刻 = 结束;
  }
  return 累计 / 分钟;
}
function 记状态效果结束(数据, e, 角色名 = '') {
  const 名 = String(e.效果名称 || '').trim();
  if (!数据.顶层 || !名 || asArr(e.结束条件?.变量路径).some(k => k === '疾病' || k === '角色疾病')) return;
  const 文 = 角色名 ? 角色名 + '身上' + 名 + '的作用已经消退。' : 名 + '的作用已经消退。';
  同步记剧情通知事实事件(数据.顶层, '状态效果结束', '注意：' + 文,
    JSON.stringify(['状态效果结束', 角色名, e.效果ID || 状态效果身份(e)]));
}
function 结算效果状态(数据, 分钟) {
  const 增量 = Number.isFinite(Number(分钟)) ? Math.max(0, Number(分钟)) : 0;
  const 计时 = (列表, 可提醒, 角色名) => asArr(列表).filter(e => {
    if (!e || 效果禁止回血(e)) return false;
    if (效果时长已尽(e)) return false;
    if (效果结束条件满足(数据, e.结束条件)) {
      if (可提醒) 记状态效果结束(数据, e, 角色名);
      return false;
    }
    if (!效果有时长(e) && !效果条件可检验(数据, e.结束条件)) return false;
    if (效果有时长(e)) {
      e.剩余分钟 = Math.max(0, Number(e.剩余分钟) - 增量);
      if (e.剩余分钟 <= 0) {
        if (可提醒) 记状态效果结束(数据, e, 角色名);
        return false;
      }
    }
    return true;
  });
  if (数据.主角?.效果状态?.length) 数据.主角.效果状态 = 计时(数据.主角.效果状态, true);
  for (const 类 of ['重要角色', '路人角色']) {
    for (const [角色名, 角色] of Object.entries(数据.角色?.[类] || {})) {
      const 列表 = 角色?.角色效果状态 || 角色?.效果状态;
      const 可提醒 = 类 === '重要角色' && asArr(数据.主角?.同行栏).includes(角色名);
      if (列表?.length) {
        角色.角色效果状态 = 计时(列表, 可提醒, 角色名);
        if (角色.效果状态 === 列表 && 角色.效果状态 !== 角色.角色效果状态) 角色.效果状态 = 角色.角色效果状态;
      }
    }
  }
}
// 照明设备：开启的照明类电器（名称含 手电/头灯/灯；收音机等非照明设备开启不算光源）
function 照明设备开启(主角) {
  // 仅装备槽位中的设备生效（背包中设备=未启用：手电放包里不能照明/耗电）
  const 池 = [...(主角?.装备?.装备槽位 || [])];
  return 池.some(it => it?.电器专属?.是否开启 === true && /手电|头灯|灯/.test(it.物品名 || ''));
}
// 遮蔽状态派生：当前生效遮蔽物（装备槽 手持 / 服装槽 穿着；帐篷等搭建由 AI 按附加环境登记）
function 算遮蔽状态(主角) {
  const 装备 = 主角?.装备;
  const 槽 = [...(装备?.装备槽位 || []), ...Object.values(装备?.服装槽位 || {})].filter(Boolean);
  const 遮蔽们 = 槽.filter(it => it?.遮蔽专属);
  if (!遮蔽们.length) return null;
  // 多件遮蔽（雨衣+雨伞等）聚合：防雨/防风 任一具备即生效；手持=任一手持；物品名=第一件
  return {
    防雨: 遮蔽们.some(it => !!it.遮蔽专属.防雨),
    防风: 遮蔽们.some(it => !!it.遮蔽专属.防风),
    手持: 遮蔽们.some(it => !!it.遮蔽专属.是否手持),
    物品名: 遮蔽们[0].物品名 || '',
  };
}
// 背包栏：兼容旧存档/AI 手写的字典物品栏（{}）——一律返回真数组；非数组时原地重置为 []
function 背包栏(主角) {
  const 背包 = 主角?.背包;
  const 栏 = 背包?.物品栏;
  if (Array.isArray(栏)) return 栏;
  if (背包) 背包.物品栏 = [];
  return [];
}
// 背包同名聚合持有数（堆叠按数量、非堆叠按件计）
function 背包持有数量(主角, 名) {
  const 栏 = 背包栏(主角);
  return 栏.filter(it => it && it.物品名 === 名).reduce((s, it) => s + (it.是否堆叠 ? (Number(it.物品数量) || 0) : 1), 0);
}
// 背包同名聚合扣减（FIFO：先扣列表前部旧条目，逐条减量/整件移除），返回实际扣得数
function 背包扣减(主角, 名, 数量) {
  const 栏 = 背包栏(主角);
  let 剩余 = Number(数量) || 0;
  if (剩余 <= 0) return 0;
  for (let i = 0; i < 栏.length && 剩余 > 0; i++) {
    const it = 栏[i];
    if (!it || it.物品名 !== 名) continue;
    const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
    const 取 = Math.min(现, 剩余);
    if (取 <= 0) continue;
    剩余 -= 取;
    if (it.是否堆叠) {
      it.物品数量 = 现 - 取;
      if (it.物品数量 <= 0) { 栏.splice(i, 1); i--; }
    } else { 栏.splice(i, 1); i--; }
  }
  return (Number(数量) || 0) - 剩余;
}
// 装备槽/服装槽同名列表（每件按 1 计）
function 槽位同名列表(主角, 名) {
  return [...(主角?.装备?.装备槽位 || []), ...Object.values(主角?.装备?.服装槽位 || {})].filter(e => e && e.物品名 === 名);
}
// 槽位同名详情（含位置/槽位；供 使用/饮食 跨槽位精确聚合与扣减）
function 槽位同名详情(主角, 名) {
  const 装备槽 = 主角?.装备?.装备槽位 || [];
  const 服装槽 = 主角?.装备?.服装槽位 || {};
  return [
    ...装备槽.filter(e => e && e.物品名 === 名).map(e => ({ it: e, 位置: '装备', 槽位: null })),
    ...Object.entries(服装槽).filter(([, e]) => e && e.物品名 === 名).map(([槽位, e]) => ({ it: e, 位置: '服装', 槽位 })),
  ];
}
// 槽位同名聚合持有数（堆叠按数量、非堆叠按件计——同名多条与背包并存时全量计入）
function 槽位持有数量(主角, 名) {
  return 槽位同名详情(主角, 名).reduce((s, x) => s + (x.it.是否堆叠 ? (Number(x.it.物品数量) || 0) : 1), 0);
}
// —— 物品稳定身份（_实例ID / _独立堆叠）与统一引用（脚本区；模型只读，schema 由变量结构侧声明）——
// 身份只作机械句柄：让「点中的那一件」跨事件、跨容器移动、跨同名多条仍指向同一件；不参与玩家可见文案、不作知识来源。
// 旧无ID数据保持既有按名/序号语义（明确兼容边界：不宣称旧下标已跨轮安全）。
const 身份令牌前缀 = 'I';
// 密码学随机源：优先 randomUUID，其次 getRandomValues；不可用一律返回 ''（调用方必须明确失败，不得用最小空号/Math.random 兜底）
function 随机身份令牌() {
  let c = null;
  try { c = (typeof globalThis !== 'undefined' && globalThis.crypto) ? globalThis.crypto : null; } catch (e) { c = null; }
  if (!c) return '';
  try {
    if (typeof c.randomUUID === 'function') {
      const u = String(c.randomUUID() || '').replace(/[^0-9a-fA-F]/g, '');
      if (u.length >= 16) return 身份令牌前缀 + u.slice(0, 32).toLowerCase();
    }
  } catch (e) { }
  try {
    if (typeof c.getRandomValues === 'function') {
      const a = new Uint8Array(16); c.getRandomValues(a);
      return 身份令牌前缀 + Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { }
  return '';
}
function 件身份(件) { if (!件 || typeof 件 !== 'object') return ''; return String(件._实例ID == null ? '' : 件._实例ID).trim(); }
function 件独立(件) { return !!(件 && typeof 件 === 'object' && 件._独立堆叠 === true); }
// 充电宝统一身份：物品自身 _实例ID 优先，旧档兼容嵌套 充电宝专属._实例ID
function 宝统一身份(件) { const t = 件身份(件); if (t) return t; return String((件 && 件.充电宝专属 && 件.充电宝专属._实例ID) == null ? '' : 件.充电宝专属._实例ID).trim(); }
// 宿主点选候选（主角与同伴同一套公式）：背包 → 装备槽 → 服装槽
function 宿主点选候选(宿主) {
  const out = [];
  for (const it of asArr(宿主?.背包?.物品栏)) if (it && typeof it === 'object') out.push({ it, 位置: '背包', 槽位: null });
  for (const it of asArr(宿主?.装备?.装备槽位)) if (it && typeof it === 'object') out.push({ it, 位置: '装备', 槽位: null });
  const 服 = (宿主 && 宿主.装备 && 宿主.装备.服装槽位) || {};
  for (const 槽 of Object.keys(服)) { const it = 服[槽]; if (it && typeof it === 'object') out.push({ it, 位置: '服装', 槽位: 槽 }); }
  return out;
}
function 背包候选(宿主) { return 宿主点选候选(宿主).filter(x => x.位置 === '背包'); }
// 全容器预占：主角各槽 + 储藏点 + 同伴/路人背包与装备（新件铸号前先占满，防与既有身份碰撞）
function 已占身份集(数据, 忽略件 = null) {
  const s = new Set();
  const 收 = (栏) => { if (!Array.isArray(栏)) return; for (const it of 栏) { if (it === 忽略件) continue; const id = 件身份(it); if (id) s.add(id); const n = 宝统一身份(it); if (n) s.add(n); } };
  const 主 = 数据 && 数据.主角;
  收(主 && 主.背包 && 主.背包.物品栏);
  收(主 && 主.装备 && 主.装备.装备槽位);
  收(主 && 主.装备 && Object.values(主.装备.服装槽位 || {}));
  const 点列 = (数据 && 数据.顶层 && 数据.顶层.地图系统 && 数据.顶层.地图系统.储藏点) || null;
  if (Array.isArray(点列)) for (const p of 点列) 收(p && p.物品栏);
  const 角 = 数据 && 数据.角色;
  if (角 && typeof 角 === 'object') for (const 组 of ['重要角色', '路人角色']) { const m = 角[组]; if (!m || typeof m !== 'object') continue; for (const k of Object.keys(m)) { const r = m[k]; if (!r) continue; 收(r.角色背包 && r.角色背包.物品栏); 收(r.背包 && r.背包.物品栏); 收(r.角色装备 && r.角色装备.装备槽位); 收(r.角色装备 && Object.values(r.角色装备.服装槽位 || {})); } }
  return s;
}
// 从预占集合取未占用令牌；随机源不可用或 24 次仍碰撞 → ''（调用方必须按失败处理，不造号）
function 铸身份令牌(占集) {
  const s = (占集 instanceof Set) ? 占集 : new Set();
  for (let i = 0; i < 24; i++) { const t = 随机身份令牌(); if (!t) return ''; if (!s.has(t)) { s.add(t); return t; } }
  return '';
}
function 待办引用ID(t) { const 判 = 引用类型判定(t ? t.实例ID : null); return 判.种类 === '身份' ? 判.值 : ''; }
function 引用类型判定(v) {
  if (v === null || v === undefined) return { 种类: '无' };
  if (typeof v === 'string') { const t = v.trim(); return t ? { 种类: '身份', 值: t } : { 种类: '无' }; }
  return { 种类: '非法' };
}
function 引用失败文(状态) {
  if (状态 === '身份非法') return '实例ID非法（只接受字符串或null）';
  if (状态 === '无此身份') return '物品不存在（实例ID无命中）';
  if (状态 === '身份重复') return '定位失败（实例ID重复命中）';
  if (状态 === '名称不符') return '物品不存在（实例ID与物品名不符）';
  if (状态 === '捕获缺失') return '定位已过期（捕获时该序号无此物品）';
  if (状态 === '已离开背包') return '定位已过期（物品已离开背包）';
  if (状态 === '已离开储藏点') return '定位已过期（物品已离开储藏点）';
  if (状态 === '未捕获' || 状态 === '按名') return '物品不存在';
  return '定位失败';
}
// 按身份在候选集内唯一定位：0 个 / 多于 1 个 / 名称不符 一律明确失败，绝不回退按名或按序号
function 按身份在候选(候选, 名, 值) {
  const 同 = (Array.isArray(候选) ? 候选 : []).filter(x => x && x.it && 件身份(x.it) === 值);
  if (同.length === 0) return { 状态: '无此身份', 件: null, 位置: '无', 槽位: null, 精确: true };
  if (同.length > 1) return { 状态: '身份重复', 件: null, 位置: '无', 槽位: null, 精确: true };
  const x = 同[0];
  if (名 != null && String(名) !== '' && String(x.it.物品名 == null ? '' : x.it.物品名) !== String(名)) return { 状态: '名称不符', 件: null, 位置: '无', 槽位: null, 精确: true };
  return { 状态: '命中', 件: x.it, 位置: x.位置, 槽位: x.槽位, 精确: true };
}
// 点选行解析（全族统一入口）：
//   ① 带 实例ID（非空字符串）→ 只按身份在该族候选集内唯一命中，0/多命中与名称不符一律明确失败；
//   ② 无 实例ID（缺省/null/空串）→ 既有语义：用序号时走同轮冻结/实时下标（用序号=false 的族直接交调用方按名）；
//   ③ 实例ID 类型非法（布尔/数字/对象/数组）→ 明确失败，不 coerce 成字符串、不回落按名。
function 解析点选行(主角, 族, 行, 候选, 点栏 = null, 储藏点名 = '', 用序号 = true) {
  const 判 = 引用类型判定(行 ? 行.实例ID : null);
  if (判.种类 === '非法') return { 状态: '身份非法', 件: null, 位置: '无', 槽位: null, 精确: true };
  if (判.种类 === '身份') return 按身份在候选(候选, 行 && 行.物品名, 判.值);
  if (用序号 && 行 && 行.序号 !== null && 行.序号 !== undefined) {
    if (Array.isArray(点栏)) {
      const 解 = 解析取回序号选择(储藏点名, 点栏, 行.物品名, 行.序号);
      return { 状态: (解.状态 === '未捕获' && 解.件) ? '命中' : 解.状态, 件: 解.件 || null, 位置: '储藏点', 槽位: null, 精确: true };
    }
    const 解 = 解析序号选择(主角, 族, 行.物品名, 行.序号);
    return { 状态: (解.状态 === '未捕获' && 解.件) ? '命中' : 解.状态, 件: 解.件 || null, 位置: '背包', 槽位: null, 精确: true };
  }
  return { 状态: '按名', 件: null, 位置: '无', 槽位: null, 精确: false };
}
// 待办引用附注：把点选引用（实例ID/序号）原样交给解析助手，供其逐字回抄进请求（不能前端存了而注入省掉ID）
function 引用附注(x) {
  if (!x || typeof x !== 'object') return '';
  const 判 = 引用类型判定(x.实例ID);
  const 段 = [];
  if (判.种类 === '身份') 段.push('实例ID：' + 判.值);
  if (x.序号 !== null && x.序号 !== undefined && Number.isInteger(Number(x.序号)) && Number(x.序号) >= 0) 段.push('序号：' + Number(x.序号));
  return 段.length ? '〔' + 段.join('；') + '〕' : '';
}
// 背包精确取：状态栏带 序号 时按背包物品栏下标精确命中（同名不同质多条可分别操作）；序号缺省 → 按名取第一条（旧协议）
function 背包精确取(主角, 名, 序号) {
  const 栏 = 背包栏(主角);
  if (序号 !== null && 序号 !== undefined) {
    const idx = Number(序号);
    if (!Number.isInteger(idx) || idx < 0) return null; // 显式序号必须为非负整数，否则视为无效（不静默回退按名）
    const it = 栏[idx];
    return (it && it.物品名 === 名) ? it : null;
  }
  return 栏.find(e => e && e.物品名 === 名) || null;
}
// FIFO 半成品预演：按名聚合扣 数量 单位，若途经 制作专属 条目返回 true（防半成品被连坐消耗/丢弃/赠予/储藏）
function 背包FIFO触及半成品(主角, 名, 数量) {
  const 栏 = 背包栏(主角);
  let 剩 = Number(数量) || 0;
  for (let i = 0; i < 栏.length && 剩 > 0; i++) {
    const it = 栏[i];
    if (!it || it.物品名 !== 名) continue;
    const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
    const 取 = Math.min(现, 剩);
    if (取 <= 0) continue;
    if (it.制作专属) return true;
    剩 -= 取;
  }
  return false;
}
// 按名单次预演：聚合总数（堆叠按数量、非堆叠按件）+ FIFO 扣 数量 是否途经 制作专属——等价替代 背包持有数量+背包FIFO触及半成品 两次全扫（同扫一次，语义完全一致）
function 背包按名预演(主角, 名, 数量) {
  const 栏 = 背包栏(主角);
  let 总数 = 0, 剩 = Number(数量) || 0, 触 = false;
  for (let i = 0; i < 栏.length; i++) {
    const it = 栏[i];
    if (!it || it.物品名 !== 名) continue;
    const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
    总数 += 现;
    if (剩 > 0 && !触) {
      const 取 = Math.min(现, 剩);
      if (取 > 0) { if (it.制作专属) 触 = true; else 剩 -= 取; }
    }
  }
  return { 总数, 触半成品: 触 };
}
// 持物查找：背包优先，其次装备槽/服装槽（装备类物品（电池/充电宝/随身设备等）即使被放了装备槽也能找到/使用）
function 找物品(主角, 名) {
  const 背包 = 背包栏(主角);
  const 在背包 = 背包.find(it => it && it.物品名 === 名);
  if (在背包) return { 物品: 在背包, 位置: '背包', 槽位: null };
  const 装备槽 = 主角?.装备?.装备槽位 || [];
  const 服装槽 = 主角?.装备?.服装槽位 || {};
  for (const it of 装备槽) if (it && it.物品名 === 名) return { 物品: it, 位置: '装备', 槽位: null };
  for (const [槽, it] of Object.entries(服装槽)) if (it && it.物品名 === 名) return { 物品: it, 位置: '服装', 槽位: 槽 };
  return { 物品: null, 位置: '无', 槽位: null };
}
// 持物查找（可选中）：按 背包→装备槽→服装槽 顺序取第一个满足 判据 的同名条目；
// 判据全不命中时回落 找物品 的首个条目（保持原有报错语义，以及「同名多条都可用时仍取最先者」的次序）
function 找物品可选中(主角, 名, 判据) {
  for (const it of 背包栏(主角)) if (it && it.物品名 === 名 && 判据(it)) return { 物品: it, 位置: '背包', 槽位: null };
  for (const x of 槽位同名详情(主角, 名)) if (判据(x.it)) return { 物品: x.it, 位置: x.位置, 槽位: x.槽位 };
  return 找物品(主角, 名);
}
// 持物移除：按 找物品 的位置删除（堆叠先减数量，余额仍留在原位置；归零/非堆叠才从该位置移除）
function 移除物品(主角, 名, 物品, 位置, 槽位, 数量 = 1) {
  if (!物品) return;
  if (物品.是否堆叠) {
    物品.物品数量 = (Number(物品.物品数量) || 0) - Number(数量);
    if ((Number(物品.物品数量) || 0) > 0) return; // 还有余量：留在原位置（背包/装备/服装槽均可）
  }
  const 找引用 = (容器) => {
    let i = 容器.findIndex(e => e === 物品);
    if (i < 0) i = 容器.findIndex(e => e && e.物品名 === 名); // 引用优先；找不到再按名兜底（防同名多条误删第一条）
    return i;
  };
  if (位置 === '装备') {
    const 装备槽 = 主角?.装备?.装备槽位 || [];
    const i = 找引用(装备槽);
    if (i >= 0) 装备槽.splice(i, 1);
  } else if (位置 === '服装') {
    const 服装槽 = 主角?.装备?.服装槽位 || {};
    if (服装槽[槽位] === 物品) delete 服装槽[槽位];
  } else {
    const 栏 = 背包栏(主角);
    const i = 找引用(栏);
    if (i >= 0) 栏.splice(i, 1);
  }
}
// 堆叠合并判定：等同名+同类型+同成色(物品状态)+同质量+关键专属完全一致 才可合并；
// 保质期例外：双方均 > 2026-01-01（超出游戏流程长度的长期品）→ 视为一致（抹保质期比较）；一长一短 → 必须精确一致
const 长期保质线 = '2026-01-01';
function 摊平价值(o) {
  if (o == null || typeof o !== 'object') return o;
  if (Array.isArray(o)) return o.map(摊平价值);
  const c = {};
  for (const k of Object.keys(o)) {
    if (k === '物品数量' || k === '是否装备' || k === '装备槽位' || k === '物品描述' || k === '_实例ID' || k === '_独立堆叠') continue;
    c[k] = 摊平价值(o[k]);
  }
  return c;
}
function 深相等(a, b) {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => 深相等(v, b[i]));
  }
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(k => kb.includes(k) && 深相等(a[k], b[k]));
}
function 可堆叠合并(a, b) {
  if (!a || !b) return false;
  if (a.物品名 !== b.物品名) return false;
  if (a.物品类型 !== b.物品类型) return false;
  if ((a.物品状态 || '') !== (b.物品状态 || '')) return false; // 成色一致
  if ((Number(a.物品质量) || 0) !== (Number(b.物品质量) || 0)) return false; // 单件质量一致（合并后总重=质量×数量）
  if (a.是否堆叠 !== true || b.是否堆叠 !== true) return false;
  if (a._独立堆叠 === true || b._独立堆叠 === true) return false; // 拆分/独立条目不自动合回（普通新获得的堆叠照常合并）
  const a1 = 摊平价值(a), b1 = 摊平价值(b);
  const 保a = a1.食物专属?.食物保质期 ?? a1.药物专属?.保质期 ?? null;
  const 保b = b1.食物专属?.食物保质期 ?? b1.药物专属?.保质期 ?? null;
  const a长 = typeof 保a === 'string' && 保a > 长期保质线;
  const b长 = typeof 保b === 'string' && 保b > 长期保质线;
  if (a长 !== b长) return false; // 一长一短：不合并
  if (a长 && b长) {
    if (a1.食物专属 && b1.食物专属) { delete a1.食物专属.食物保质期; delete b1.食物专属.食物保质期; }
    if (a1.药物专属 && b1.药物专属) { delete a1.药物专属.保质期; delete b1.药物专属.保质期; }
  }
  return 深相等(a1, b1);
}
// 栏插入：数组同构插入（背包/储藏点/同伴背包通用）——同名同质堆叠合并；否则新增条目（数组允许不同质同名并存）
function 栏插入(栏, 物品, 数量 = 1) {
  if (!Array.isArray(栏)) return 物品;
  let n = Number(数量) || 1;
  if (数量 === 1 && (Number(物品?.物品数量) || 0) > 1) n = Number(物品.物品数量) || 1; // 未显式指定数量时以物品自身数量为准（防堆叠装备/回背包丢数量）
  const 已有 = 栏.find(it => 可堆叠合并(it, 物品));
  if (已有) {
    已有.物品数量 = (Number(已有.物品数量) || 1) + n;
    return 已有;
  }
  物品.物品数量 = n;
  栏.push(物品);
  return 物品;
}
// 背包插入：同名同质堆叠 → 数量合并；否则新增条目
function 背包插入(主角, 物品, 数量 = 1) {
  if (!主角) return 物品;
  主角.背包 = 主角.背包 || {};
  主角.背包.物品栏 = 背包栏(主角);
  return 栏插入(主角.背包.物品栏, 物品, 数量);
}
// 背包移除：按对象引用从数组移除
function 背包移除(主角, 物品) {
  const 栏 = 背包栏(主角);
  const i = 栏.findIndex(e => e === 物品);
  if (i >= 0) 栏.splice(i, 1);
}
// 栏移除：数组同构移除（储藏点/同伴背包等非主角栏位通用）——引用优先，找不到再按名兜底
function 栏移除(栏, 物品, 名, 数量 = 1) {
  if (!物品 || !Array.isArray(栏)) return;
  if (物品.是否堆叠) {
    物品.物品数量 = (Number(物品.物品数量) || 0) - Number(数量);
    if ((Number(物品.物品数量) || 0) > 0) return; // 还有余量：留在原位
  }
  const i = 栏.findIndex(e => e === 物品);
  if (i >= 0) { 栏.splice(i, 1); return; }
  const j = 栏.findIndex(e => e && e.物品名 === 名);
  if (j >= 0) 栏.splice(j, 1);
}
// 物品操作日志：所有即时物品操作的结果汇报（供解析助手/主叙事 AI 下一轮叙事化；消费后清空）
function 结果码(结果) {
  const s = String(结果 || '');
  if (!s || /^成功/.test(s)) return '成功';
  if (/^无效/.test(s) || /无匹配疾病/.test(s)) return '无效';
  const 表 = ['数量不足', '物品不存在', '数量非法', '目标不存在', '目标电量已满', '无可用充电宝', '充电宝耗尽', '已装备物品请先卸下', '制作中物品不可丢弃', '非背包物品', '非堆叠物品', '名称冲突', '已有物品在制作', '不在装备槽', '材料不足', '工具不足', '环境不满足', '制作请求冲突', '超重', '非食物类', '切换目标', '开始', '暂停'];
  for (const k of 表) if (s.includes(k)) return k;
  if (s.startsWith('移动被打断')) return '移动打断';
  return '其他';
}
function 记日志(顶层, 操作, 物品名, 数量 = null, 目标 = null, 结果 = '', 码 = '') {
  const 派 = 顶层._派生 || (顶层._派生 = {});
  if (!Array.isArray(派.物品操作日志)) 派.物品操作日志 = [];
  派.日志序号 = (派.日志序号 || 0) + 1; // 自增序号：解析助手只消费 序号>日志游标 的条目（防重roll 重复消费）
  派.物品操作日志.push({ 时间: 顶层.时间 || '', 操作, 物品名: 物品名 || '', 数量: 数量 == null ? null : Number(数量), 目标: 目标 || null, 结果: 结果 || '', 序号: 派.日志序号, 码: 码 || 结果码(结果) });
  if (派.物品操作日志.length > 100) 派.物品操作日志.splice(0, 派.物品操作日志.length - 100); // 瞬态日志封顶：解析助手未及时消费时只保留最近 100 条（防 token 无界增长）
  // 同笔配对：记结果 之后紧邻写下的那条同键日志＝同一笔结算的日志（结算路径的固定次序，见 结果提示行 的去重口径）
  const 待 = 待配对结果;
  if (待) {
    待配对结果 = null; // 结果写入后的第一条日志即关窗（不论是否同键）：配对只认紧邻
    const 号 = Number(派.日志序号) || 0;
    if (日志结果映射[String(操作)] === 待.键 && 号 === 待.序号 + 1) 结果同笔日志.set(待.键, 号);
  }
}
// 叙事回执消费：解析助手确认【已描写】的待办 → 脚本移除对应待办（幂等；未描写/无法描写保留待办供提示与重试）
let 半字段回执已告警 = false; // 仅内存：归属只给一项的回执只告警一次（后台，不落盘、不进变量结构、不新增前端文案）
function 整理往轮通知(顶层) {
  const 派 = 顶层?._派生, 仓 = 派?.$剧情通知;
  if (!Array.isArray(仓?.事件)) return;
  const 线 = 派.时间线状态?.当前序号, 认领 = 仓.决战重围?.认领;
  const 日志 = new Set((Array.isArray(派.物品操作日志) ? 派.物品操作日志 : []).map(x => x?.序号));
  const 留 = [], 生产键 = new Set();
  let 旧数 = 0, 死亡已留 = false;
  for (let i = 仓.事件.length - 1; i >= 0; i--) {
    const e = 仓.事件[i];
    if (!e) continue;
    const 同线 = !线 || !e.线 || e.线 === 线;
    let 保留 = 同线 && e.已交付 !== true && e.来源已证 !== false || (认领 && e.身份 === 认领);
    if (!死亡已留 && 同线 && e.类型 === '缓慢死亡') { 保留 = true; 死亡已留 = true; }
    let 事实;
    try { 事实 = JSON.parse(e.事实键); } catch {}
    if (e.类型 === '状态栏食用' && 事实?.日志序号 != null && 日志.has(事实.日志序号)) 保留 = true;
    if (!保留 && ++旧数 > 40) continue;
    留.push(e);
    if (Array.isArray(事实) && Number.isSafeInteger(事实[1])) 生产键.add(事实[0]);
  }
  仓.事件 = 留.reverse();
  for (const 键 of Object.keys(仓.生产序号 || {})) if (!生产键.has(键)) delete 仓.生产序号[键];
}
function 消费叙事回执(顶层) {
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 回 = Array.isArray(派.叙事回执) ? 派.叙事回执 : [];
  if (!回.length) return;
  const 移除 = (arr, 谓) => { if (!Array.isArray(arr)) return; for (let i = arr.length - 1; i >= 0; i--) if (谓(arr[i])) arr.splice(i, 1); };
  for (const r of 回) {
    if (r?.状态 !== '已描写') continue;
    const 匹配 = (x) => {
        // 食用允许只填食用者；使用须同时有疗效目标和持有者。均缺省沿用主角自身。
        const 给了目标 = 归属给了(r.目标角色), 给了持有 = 归属给了(r.药品持有者);
        const 归属不完整 = r.操作 === '食用' ? (!给了目标 && 给了持有) : (给了目标 !== 给了持有);
        if (归属不完整) { if (!半字段回执已告警) { 半字段回执已告警 = true; try { console.warn('[冷代码] 叙事回执归属只给一项：按归属不完整处理，本次不清任何待办'); } catch (e) {} } return false; }
      // 同轮顺序（隔离候选）：回执带显式 待办ID → 只命中带同 ID 的条目，不再顺手清掉无 ID 条目
      if (r.待办ID) return !!x.待办ID && String(x.待办ID) === String(r.待办ID);
      const 部位 = v => String(v || '') === '任意' ? '' : String(v || '');
      if (r.操作 === '食用' || r.操作 === '使用') {
        if (!(String(x.操作) === String(r.操作) && String(x.物品名) === String(r.物品名) && 部位(x.部位) === 部位(r.部位))) return false;
        // 同伴用药归属贯穿：回执「填写了归属字段」即按归属逐字匹配（显式写 主角 也一样）；两字段都没写=旧回执 → 旧口径
        // 同轮顺序（隔离候选）：无待办ID 的兼容路径也逐字比对归属（回执没写归属＝主角，不得当通配）——不同归属的待办不因同名同部位被一并清空
        return 待办归属键(x) === (归一归属名(r.目标角色) + '\u0000' + 归一归属名(r.药品持有者));
      }
      if (r.操作 === '生火') return !!x.生火物 && String(x.生火物) === String(r.物品名);
      if (r.操作 === '制作') return String(x.物品名 || '') === String(r.物品名 || '');
      if (r.操作 === '储藏存入' || r.操作 === '储藏取回') return !!x.储藏点名 && String(x.储藏点名) === String(r.储藏点名 || r.物品名 || '');
      if (r.操作 === '赠予') return !!x.物品名 && String(x.物品名) === String(r.物品名 || '') && (r.同伴名 == null || String(x.同伴名 || '') === String(r.同伴名 || ''));
      return false;
    };
    for (const 键 of ['使用待办', '生火待办', '储藏点待办', '赠予待办', '制作待办']) 移除(派[键], 匹配);
  }
  // 空回执（无 待办ID/物品名/操作）既不能匹配待办也无法提示，直接丢弃（原逻辑永久保留 → 上下文滞留）
  const 已见 = new Set();
  派.叙事回执 = 回.slice().reverse().filter(r => {
    if (!r || !(r.待办ID || r.物品名 || r.操作)) return false;
    const 键 = r.待办ID || JSON.stringify([r.操作, r.物品名, r.部位, r.目标角色, r.药品持有者, r.同伴名, r.储藏点名]);
    if (已见.has(键)) return false;
    已见.add(键);
    return r.状态 !== '已描写';
  }).slice(0, 50).reverse();
}

// 日志操作 → 结果字段映射（结果复位与"陈旧"判定共用）
const 日志结果映射 = { 装备: '装备结果', 卸下: '装备结果', 丢弃: '丢弃结果', 拆分: '拆分结果', 生火: '生火结果', 储藏存入: '储藏点结果', 储藏取回: '储藏点结果', 赠予: '赠予结果', 使用: '使用结果', 食用: '饮食结果', 饮水: '饮食结果', 换电池: '设备状态结果', 设备开启: '设备状态结果', 设备关闭: '设备状态结果', 充电开始: '充电结果', 充电停止: '充电结果', 充电完成: '充电结果', 制作开始: '制作结果', 制作标记: '制作结果', 制作取消: '制作结果', 制作完成: '制作结果' };
const 结果键列表 = Array.from(new Set(Object.values(日志结果映射)));
// 无对应物品操作日志的结果键（对象型/不经日志的结果）：没有「日志已消费」可判，按「本轮未被改写」判定陈旧（见 修剪已消费日志）
const 无日志结果键 = ['移动结果', '洗澡结果', '长休结果']; // 长休结果＝存读档脚本经桥写入（无物品操作日志），按「本轮未被改写」复位
// 结果字段的「本轮真实写入」标记（覆盖全部结果回执键，移动/洗澡亦在内）：值相等的重写（冷却期再次洗澡、
//   同类失败再申报、同值连续两次结算）用值比较分辨不出，只能由写入端在 记结果 时打标。
//   仅内存、不落盘、不进变量结构；重 roll/重跑同一轮会重新执行并重新打标；
//   标记在每轮收尾（修剪已消费日志 末尾）清空，因此只服务「本轮写入 → 本轮可见 → 下轮复位」这一个窗口。
const 本轮重写的结果 = new Set();
// 结果 ↔ 同笔日志（脚本内瞬态配对；不落盘、不进变量结构）：结算路径一律「先 记结果、紧接着 记日志」，
//   因此某结果键写入后紧接着写下的那条同键日志＝同一笔结算的日志。去重据此判「这一笔是否已有日志在播报」，
//   而不是按「同键同结论」全表搜索——那会让更早的另一笔、或被展示窗口（末 8 条）截掉的日志压掉新结果。
const 结果同笔日志 = new Map(); // 结果键 → 同笔日志的 序号
let 待配对结果 = null;          // { 键, 序号 }：记结果 之后等待紧邻的一条日志（任何日志都关窗）
// 规划失效的本轮播报标记：失效原因写在 地图系统.剩余规划 上会长期保留，叙事只播报「本轮新失效」一次，
//   否则每轮复述会被读成新的失败。仅内存、不落盘；新规划把 剩余规划 换掉、或停下清空即自然不再播报。
let 本轮腿到达 = false; // 本轮路径推进结算是否真的到达/停靠（到达与失效同轮时，播报口径必须相容）
let 本轮规划失效 = null; // 归属化：{ 聊天, 元数据 }——防切聊天后把 A 的失效播报给 B（仅内存，不落盘）
// 归属取值：聊天 ID 优先；无 ID 时退回 chatMetadata 对象身份；两者皆取不到＝无法判归属（放行，保持既有行为）
function 规划失效归属() {
  const 标 = { 聊天: '', 元数据: null };
  try { 标.聊天 = String(当前聊天ID() || ''); } catch (e) { }
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    if (ctx && ctx.chatMetadata && typeof ctx.chatMetadata === 'object') 标.元数据 = ctx.chatMetadata;
  } catch (e) { }
  return 标;
}
function 同聊天失效(归属) {
  if (!归属) return false;
  const 现 = 规划失效归属();
  if (归属.聊天 && 现.聊天) return 归属.聊天 === 现.聊天;
  if (归属.元数据 && 现.元数据) return 归属.元数据 === 现.元数据;
  return true;
}
// 结果回执身份：14 类结果各自「最近一次非空写入」的唯一字符串 ID，与结果同层、随同一 stat_data 快照过桥。
// 前端据它判断「这是一次新结算」而不是「同一结果又推了一遍」：同文的新 ID 要提示、同 ID 的重复快照不提示。
// 仅冷代码写入（AI 只读，不进派生可写白名单）；写空串/null ＝ 只清值、不生成可提示 ID；
// 修剪/清理路径（修剪已消费日志、死亡回归）不得调用 记结果，否则会凭空产生新 ID 而复显旧结果。
const 结果回执键 = ['饮食结果', '使用结果', '设备状态结果', '装备结果', '充电结果', '制作结果', '丢弃结果', '拆分结果', '生火结果', '储藏点结果', '赠予结果', '洗澡结果', '长休结果', '移动结果'];
const 结果回执实例 = 冷记录随机().toString(36).slice(2, 8); // 每次装载换代：防热重载后计数归零与历史 ID 撞号
let 结果回执计数 = 0;
function 新结果回执ID() { 结果回执计数 += 1; return 结果回执实例 + '-' + Date.now().toString(36) + '-' + 结果回执计数.toString(36); }
function 结果值非空(值) { return !(值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim() === '')); }
// 结果赋值与身份生成的唯一入口：同一传入对象的同步动作（赋值与 ID 不会分家）
function 记结果(顶层, 键, 值) {
  const 派 = 顶层._派生 || (顶层._派生 = {});
  派[键] = 值;
  if (结果回执键.indexOf(键) < 0) return;
  if (!结果值非空(值)) return;
  本轮重写的结果.add(键); // 本轮真实写入（同值同样算重写）：收尾修剪保留一轮、结果提示行本轮播报
  结果同笔日志.set(键, 0); // 撤销同键旧配对：新结果在配对确立前默认「这一笔没有日志」（0＝无日志，不得被上一笔的日志压掉）
  待配对结果 = { 键, 序号: Number(派.日志序号) || 0 }; // 等待紧邻写下的同键日志（同笔配对）
  if (!派.结果回执ID || typeof 派.结果回执ID !== 'object' || Array.isArray(派.结果回执ID)) 派.结果回执ID = {};
  派.结果回执ID[键] = 新结果回执ID();
}
function 记无日志结果(顶层, 键, 值) {
  记结果(顶层, 键, 值);
  本轮重写的结果.add(键);
}
// 长休回执（死亡回归存读档脚本经全局桥调用）：与其它结果同一身份机制——每次非空写入生成新的 结果回执ID，
// 状态栏按 ID 去重提示（同文的新失败仍提示、同 ID 的重复快照不提示），主叙事按 结果提示行 衔接正文。
function 写长休结果(顶层, 文本) {
  if (!顶层 || typeof 顶层 !== 'object') return;
  记无日志结果(顶层, '长休结果', String(文本 == null ? '' : 文本));
}
function 取结果快照(顶层) { const 派 = (顶层 && 顶层._派生) || {}; const o = {}; for (const k of 结果键列表.concat(无日志结果键)) o[k] = 派[k]; return o; }

// 状态栏待办 → 叙事提示词注入：主叙事 AI 看不到 stat_data，前端"待办"若只写进变量，
// 叙事无从得知 → 解析助手按设计不转请求 → 待办永久残留。此处把未消费的待办清单以固定 id 注入
// （once:false，待办清空即撤销）；任何异常都不得影响结算。
const 待办注入ID = '状态栏待办告知';
// 等待期待办读前复核：尚未转成 移动请求 的 路线待办，在模型读前用「现有完整规划链校验 + 当前权威起点」复核。
// 判据与执行层同源（路径移动结算 17524-17528：规划链[0] 必须等于当前节点、规划链校验必须无错误）；
// 危险不入 规划链校验 的错误出口，故合法危险分段待确认路线原样保持；节点不存在/重复/后续无路 一律不给出发指令。
function 路线待办失效原因(顶层, 链, 名) {
  const 取 = typeof 名 === 'function' ? 名 : (x) => String(x);
  const 图 = 顶层 && 顶层.地图系统;
  const 当前 = 图 && 图.当前节点ID;
  const 当前可读 = !(当前 == null || String(当前).trim() === '');
  if (当前可读 && String(链[0]) !== String(当前)) return '等待期间位置已变：原定起点「' + 取(链[0]) + '」与当前所在「' + 取(当前) + '」不符，原路线不再可用';
  let 校 = null;
  try {
    校 = (typeof 规划链校验 === 'function') ? 规划链校验(链, 顶层) : null;
  } catch (e) { }
  if (校 && 校.错误) return '完整规划链校验未通过：' + String(校.错误);
  if (!当前可读) return '当前所在节点不可读，无法确认可按此路线出发（执行层会以「规划起点与当前节点不符」拒绝）';
  if (!校 || !Array.isArray(校.段)) return '完整规划链校验结果不可用，无法确认可按此路线出发';
  return '';
}
function 待办提示行(顶层) {
  const 派 = (顶层 && 顶层._派生) || {};
  const 行 = [];
  const 使用 = 派.使用待办;
  if (Array.isArray(使用)) for (const x of 使用) if (x && x.物品名) {
    const 归属 = [x.目标角色 && ('目标角色：' + x.目标角色), x.药品持有者 && ('持有者：' + x.药品持有者)].filter(Boolean);
    行.push('「' + (x.操作 === '使用' ? '使用' : '食用') + '」' + x.物品名 + '×' + (Number(x.数量) || 1) + (x.部位 ? '（部位：' + x.部位 + '）' : '') + (归属.length ? '（' + 归属.join('；') + '）' : '') + 引用附注(x));
  }
  const 生火 = 派.生火待办;
  if (生火 && (生火.生火物 || (Array.isArray(生火.燃料) && 生火.燃料.length))) 行.push('「生火」' + (生火.生火物 || '—') + (Array.isArray(生火.燃料) && 生火.燃料.length ? ' + 燃料 ' + 生火.燃料.map(f => (f && f.物品名) + '×' + (Number(f && f.数量) || 1)).join('、') : ''));
  const 路线原 = 派.路线待办;
  const 路线 = 移动许可匹配(顶层, 路线原) ? 路线原 : null;
  if (路线原 && !路线) 行.push('「路线·已失效」移动票据缺失或已取消，请重新提交路线；不得据旧待办写出发');
  if (路线 && Array.isArray(路线.规划节点链) && 路线.规划节点链.length >= 2) {
    // 完整传递规划链：逐节点列出实际地名（长度有界、不静默丢中间节点）；危险段前停下与逐段确认语义随行给出
    const 链 = 路线.规划节点链.map(x => String(x == null ? '' : x).trim()).filter(Boolean);
    let 名 = (id) => String(id);
    try { if (typeof 路网节点 === 'function') 名 = (id) => String((路网节点(id) || {}).名称 || '名称未明的地点').slice(0, 12); } catch (e) { }
    const 名们 = 链.map(名);
    const 链文 = 名们.length <= 8 ? 名们.join(' → ') : 名们.slice(0, 5).join(' → ') + ' → …（省略 ' + (名们.length - 7) + ' 站）→ ' + 名们.slice(-2).join(' → ');
    let 危文 = '';
    try {
      if (typeof 规划链校验 === 'function') {
        const 校 = 规划链校验(链, 顶层);
        if (校 && !校.错误 && Array.isArray(校.段)) {
          const 危 = 校.段.findIndex(x => x.危险);
          const 总 = 校.段.reduce((s, x) => s + (Number(x.时间) || 0), 0);
          if (危 >= 0) 危文 = '；前 ' + 危 + ' 段安全，到「' + 名(校.段[危].起) + '」停下后逐段确认危险路段「' + 名(校.段[危].起) + ' → ' + 名(校.段[危].止) + '」';
          else 危文 = '；全程 ' + 校.段.length + ' 段、共 ' + 总 + ' 分钟';
        }
      }
    } catch (e) { }
    let 失文 = '';
    try { 失文 = (typeof 路线待办失效原因 === 'function') ? 路线待办失效原因(顶层, 链, 名) : ''; } catch (e) { }
    if (失文) 行.push('「路线·已失效」原定路线（' + 链文 + '）在等待出发期间已失效：' + 失文 + '；不得按此路线写出发或途经，需重新规划后再出发');
    else 行.push('「路线」' + (路线.行军模式 || '常行军') + '（' + 链.length + ' 个节点）：' + 链文 + 危文 + '。正文须按此完整路径写出发与途经，危险路段未确认前不得写成已经通过');
  } else if (路线 && (路线.路线ID || 路线.终点节点ID)) 行.push('「路线」往 ' + (路网节点(路线.终点节点ID)?.名称 || '名称未明的地点') + '（' + (路线.行军模式 || '常行军') + '）');
  const 储藏 = 派.储藏点待办;
  if (储藏 && 储藏.储藏点名) 行.push('「储藏点·' + (储藏.操作 || '存取') + '」' + 储藏.储藏点名 + (Array.isArray(储藏.物品) && 储藏.物品.length ? '：' + 储藏.物品.map(x => (x && x.物品名) ? String(x.物品名) + 引用附注(x) : '').filter(Boolean).join('、') : ''));
  const 赠予 = 派.赠予待办;
  if (赠予?.交出方 && 赠予?.接收方) 行.push('「赠予」' + 赠予.交出方 + '交给' + 赠予.接收方 + (Array.isArray(赠予.物品) && 赠予.物品.length ? '：' + 赠予.物品.map(x => (x && x.物品名) ? String(x.物品名) + 引用附注(x) : '').filter(Boolean).join('、') : ''));
  const 制作 = 派.制作待办;
  if (制作 && 制作.物品名) {
    const 制分 = Number(制作.规划分钟) || 0;
    行.push('「继续制作」' + 制作.物品名 + (制分 > 0 ? '（拟做 ' + 制分 + ' 分钟）' : '')
      + '：按现场条件交代能否续做及实际用时，进度未满不得写成已完成。');
  }
  const 照片 = 派.照片展示待办;
  if (Array.isArray(照片)) for (const x of 照片) if (x && (x.画面描写 || x.照片ID)) {
    const 描 = String(x.画面描写 || x.照片ID);
    const 描上限 = 180; // 提示展示按字符串长度截断；照片入库按不计标点/空白的正文字数校验80~140字，两者计数不同；超限保留显式标记，不改相册正文
    行.push('「展示照片」' + (描.length > 描上限 ? 描.slice(0, 描上限) + '…（原文超 ' + 描上限 + ' 字已截断，按以上文字描写）' : 描));
  }
  return 行;
}
// 结果字段 → 叙事行（只服务「这一笔没有对应物品操作日志」的结果键；有日志的由日志行播报，不重复）：
//   对象型取「物品名 + 失败原因（成功写成功）」，字符串照写；失败原因绝不省略、也不改写成成功。
const 结果键标题 = { 饮食结果: '饮食', 使用结果: '使用', 设备状态结果: '设备', 装备结果: '装备', 充电结果: '充电', 制作结果: '制作', 丢弃结果: '丢弃', 拆分结果: '拆分', 生火结果: '生火', 储藏点结果: '储藏点', 赠予结果: '赠予' };
function 结果行文(键, 值) {
  const 题 = 结果键标题[键] || 键;
  let 名 = '', 文 = '';
  if (值 && typeof 值 === 'object' && !Array.isArray(值)) {
    名 = String(值.物品名 || '').trim();
    文 = 值.成功 === true ? '成功' : String(值.失败原因 || (值.成功 === false ? '失败' : '')).trim();
  } else 文 = String(值 == null ? '' : 值).trim();
  return { 行: 文 ? '「' + 题 + '」' + (名 ? 名 + '：' : '') + 文 : '', 结论: 文 };
}
// 该结果键「这一笔」的日志是否就在本轮提示行里：是 → 只出日志那一行（同一事件只到达一次）；
//   配对表为空（脚本刚重载）时退回保守判据：该键最近一条未消费日志在提示行里且结论相同。
//   ★配对过、但它的日志被展示窗口截掉时返回 false —— 结果行必须补上，保证这一笔结论不丢。
function 同笔日志已播报(键, 结论, 显示序号, 键最近日志) {
  if (结果同笔日志.has(键)) { // 本轮写过该键：配对状态以表内为准（0＝这一笔没有日志 → 结果行必须补上）
    const 号 = 结果同笔日志.get(键) || 0;
    return 号 > 0 && 显示序号.has(号);
  }
  // 本轮没写过该键（脚本重载或跨轮遗留）：退回保守判据——该键最近一条未消费日志在窗口内且结论相同
  const 最近 = 键最近日志.get(键);
  return !!(最近 && 显示序号.has(最近.号) && 最近.结论 === 结论);
}
// 结果/回执 → 叙事告知：主叙事 AI 看不到 stat_data，而叙事规则要求它「按 移动结果/洗澡结果/物品操作日志 落笔」，
// 此前只有待办类有注入通道 → 脚本写出的结果叙事读不到（六链断在 ④→⑥）。这里把「尚未消费的结果」并入同一条注入。
function 结果提示行(顶层) {
  const 派 = (顶层 && 顶层._派生) || {};
  const 行 = [];
  const 日志 = Array.isArray(派.物品操作日志) ? 派.物品操作日志 : [];
  const 游标 = Number(派.日志游标) || 0;
  const 未消费日志 = 日志.filter(v => Number((v && v.序号) || 0) > 游标);
  const 操作序结果 = (派.操作序列结果 && typeof 派.操作序列结果 === 'object' && Array.isArray(派.操作序列结果.步骤)) ? 派.操作序列结果 : null; // 同轮顺序（候选）：完整逐步读口
  const 本批日志序号 = new Set(); const 本批已报键 = new Set();
  if (操作序结果) for (const s of 操作序结果.步骤) { for (const l of (Array.isArray(s.日志) ? s.日志 : [])) 本批日志序号.add(Number((l && l.序号) || 0)); for (const r of (Array.isArray(s.结果) ? s.结果 : [])) { const 现 = (派.结果回执ID && r.回执ID) ? 派.结果回执ID[r.键] : null; if (现 && String(现) === String(r.回执ID)) 本批已报键.add(r.键); } }
  const 显示日志 = 未消费日志.filter(v => !本批日志序号.has(Number((v && v.序号) || 0))).slice(-8); // 只有这 8 条真正进入提示行——本批步骤的日志改由逐步读口完整给出，不占窗口
  const 显示序号 = new Set(显示日志.map(v => Number((v && v.序号) || 0)));
  const 键最近日志 = new Map(); // 结果键 → 最近一条未消费日志的 { 号, 结论 }（脚本重载后配对表为空时的保守判据）
  for (const x of 未消费日志) {
    const k = 日志结果映射[String((x && x.操作) || '')]; if (!k) continue;
    const 号 = Number((x && x.序号) || 0);
    if (号 > (((键最近日志.get(k) || {}).号) || 0)) 键最近日志.set(k, { 号, 结论: String((x && (x.结果 || x.码)) || '') });
  }
  if (操作序结果 && 操作序结果.已反馈 !== true) {
    if (操作序结果.已拒绝) 行.push('本笔操作未执行：' + (Array.isArray(操作序结果.原因) ? 操作序结果.原因.join('；') : ''));
    else for (const 注 of (Array.isArray(操作序结果.原因) ? 操作序结果.原因 : [])) 行.push(String(注)); // 注记（来源未证/重复到达）单独成行，不与步骤行混排
    for (const s of 操作序结果.步骤) {
      const 内 = [];
      for (const l of (Array.isArray(s.日志) ? s.日志 : [])) {
        const 操作 = String(l.操作 || ''), 阶 = 制作日志叙事要求(操作, l);
        内.push('「' + 操作 + '」' + String(l.物品名 || '') + (l.数量 != null ? '×' + l.数量 : '') + (l.目标 ? ' → ' + l.目标 : '') + '：' + String(l.结果 || '') + (阶 ? 阶.replace(/。$/, '') : ''));
      }
      for (const r of (Array.isArray(s.结果) ? s.结果 : [])) { const 文 = 结果行文(r.键, r.值); if (!文 || !文.行) continue; const 句 = 制作结果叙事要求(r.键, r.值, 文.行); 内.push(句 === 文.行 ? 句 : 句.replace(/。$/, '')); }
      for (const x of (Array.isArray(s.逐项) ? s.逐项 : [])) 内.push('「' + String((s.操作类型 === '赠予请求' ? '赠予' : '储藏点')) + '」' + String(x.物品名 || '') + '×' + String(x.数量 == null ? '' : x.数量) + '：' + String(x.结果 || '') + (x.原因 ? '（' + x.原因 + '）' : ''));
      if (!内.length) 内.push(String(s.判定 || '无回执'));
      行.push(内.join('；'));
    }
  }
  for (const x of 显示日志) {
    const 操作 = String((x && x.操作) || '');
    行.push('「' + 操作 + '」' + String((x && x.物品名) || '') + (x && x.数量 != null ? '×' + x.数量 : '') + (x && x.目标 ? ' → ' + x.目标 : '') + '：' + String((x && (x.结果 || x.码)) || '') + 制作日志叙事要求(操作, x));
  }
  const 移动 = 派.移动结果;
  if (移动 && typeof 移动 === 'object') {
    const 名段 = (id) => String((路网节点(id) || {}).名称 || '名称未明的地点').slice(0, 12);
    const 段0 = 移动.通过路段;
    const 段文 = (段0 && typeof 段0 === 'object' && (段0.起点 || 段0.终点)) ? '「' + 名段(段0.起点) + ' → ' + 名段(段0.终点) + '」' : '';
    const 耗 = Number(移动.实际耗时) || 0;
    if (移动.成功 && 移动.未达终点 && !移动.规划失效) 行.push('「移动」已到达停靠节点' + String(移动.到达节点名 || 路网节点(移动.到达节点ID)?.名称 || '名称未明的地点') + '（用时 ' + (Number(移动.实际耗时) || 0) + ' 分钟）——只是停靠、不是抵达目的地：前方仍有危险路段，需确认后逐段通过，正文不得写成已经到达终点');
    else if (移动.成功 && 段文) {
      const 余0 = (顶层 && 顶层.地图系统 && 顶层.地图系统.剩余规划) || null;
      const 待0 = 余0 && !余0.失效原因 ? 余0.待确认段 : null;
      const 续文 = 待0 ? '前方还有待确认路段「' + 名段(待0.起点) + ' → ' + 名段(待0.终点) + '」，需再次确认后逐段通过' : '已按剩余路线继续赶路';
      行.push('「移动」已通过危险路段' + 段文 + '（用时 ' + 耗 + ' 分钟）——现在在「' + String(移动.到达节点名 || 路网节点(移动.到达节点ID)?.名称 || '名称未明的地点') + '」，只是通过了这一段、不是抵达目的地：' + 续文 + '，正文写通过经过');
    }
    else if (移动.成功 && 移动.规划失效) {
      const 因 = String(移动.规划失效);
      行.push(移动.未达终点
        ? '「移动」停在「' + String(移动.到达节点名 || 路网节点(移动.到达节点ID)?.名称 || '名称未明的地点') + '」（用时 ' + 耗 + ' 分钟）——尚未到达原规划终点，且后续规划已失效：' + 因 + '，需重新规划；正文写走到此处被迫停下与计划作废，不得写成旅途结束或已抵达目的地'
        : '「移动」已到达「' + String(移动.到达节点名 || 路网节点(移动.到达节点ID)?.名称 || '名称未明的地点') + '」（用时 ' + 耗 + ' 分钟）——这只是原规划当前腿的终点、不是旅途终点：后续规划已失效：' + 因 + '，需重新规划；正文写到达与计划作废，不得写成旅途结束');
    }
    else if (移动.成功) 行.push('「移动」已到达' + String(移动.到达节点名 || 路网节点(移动.到达节点ID)?.名称 || '名称未明的地点') + '，耗时 ' + (Number(移动.实际耗时) || 0) + ' 分钟');
    else if (段文) 行.push('「移动」' + String(移动.失败原因 || '') + '——已通过路段' + 段文 + '（用时 ' + 耗 + ' 分钟），不是移动未发生');
    else if (/危险路段|需在起点确认|确认后逐段通过/.test(String(移动.失败原因 || ''))) 行.push('「移动」原地待确认：' + String(移动.失败原因 || '') + '——不是失败、也不是已经出发：正文写玩家在危险路段起点观望/准备，确认后逐段通过');
    else 行.push('「移动」未成行：' + String(移动.失败原因 || ''));
  }
  const 余规 = (顶层 && 顶层.地图系统 && 顶层.地图系统.剩余规划) || null;
  if (本轮规划失效 && 同聊天失效(本轮规划失效) && !本轮腿到达 && 余规 && 余规.失效原因) {
    const 因 = String(余规.失效原因);
    行.push('「路线」原规划已失效：' + (因.length > 60 ? 因.slice(0, 60) + '…' : 因) + '——本轮没有发生移动、也不是移动失败：正文写玩家发现原路线已走不通、需要重新规划，不得写成已出发、已通过或已抵达');
  }
  if (派.洗澡结果) 行.push('「洗澡」' + String(派.洗澡结果));
  if (派.长休结果) 行.push('「长休」' + String(派.长休结果));
  const 跳时已通知 = 本次跳时通知待发(顶层);
  if (!跳时已通知 && 派.跳跃打断原因) 行.push('《注意！！！' + 跳时原因转述(派.跳跃打断原因) + '，请结合当下状态描写这次经过。》');
  if (!跳时已通知 && 派.跳跃寒冷提醒) 行.push('《注意！！！这段时间里需要注意保暖，请结合当下状态描写。》');
  // 无日志覆盖的结算结果：这一笔没有对应物品操作日志在播报时补一行——
  // 修复「机械失败/完成只写在变量里，主叙事读不到，正文与结算相反」；同一笔的日志已在提示行里则只出日志那一行。
  //   ★判据不用「同键同结论全表搜索」：那会让更早的另一笔、或被展示窗口截掉的日志压掉新结果（信息丢失）。
  for (const 键 of 结果键列表) {
    if (!结果键标题[键]) continue; // 移动/洗澡由上方专用分支按语义播报
    const 值 = 派[键];
    if (!结果值非空(值)) continue;
    if (键 === '充电结果' && String(值) === '成功') continue; // 同目标同来源的幂等消费：没有新状态可衔接，不占叙事
    const { 行: 文, 结论 } = 结果行文(键, 值);
    if (!文) continue;
    if (同笔日志已播报(键, 结论, 显示序号, 键最近日志)) continue;
    if (本批已报键.has(键)) continue; // 同轮顺序（候选）：该键已由步骤行完整播报，同笔标量不再提示一次
    行.push(制作结果叙事要求(键, 值, 文));
  }
  return 行;
}
let 待办注入不可用已告警 = false;
let 注入最近成功 = false; // 同轮顺序：上一次同步注入是否真的调用了宿主 injectPrompts（未注入不得标已交叙事）
function 节点相对方位(起点, 终点) {
  if (!起点 || !终点 || ![起点.x, 起点.y, 终点.x, 终点.y].every(v => typeof v === 'number' && Number.isFinite(v))) return '';
  const dx = (终点.x - 起点.x) / 0.837083, dy = (终点.y - 起点.y) * (3584 / 4800);
  if (dx === 0 && dy === 0) return '';
  const 八向 = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'];
  return 八向[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}

function 制作结果叙事要求(键, 值, 文) {
  if (键 !== '制作结果' || !文) return 文;
  const 成 = !!(值 && typeof 值 === 'object' && 值.成功 === true);
  const 因 = (值 && typeof 值 === 'object') ? String(值.失败原因 || '').trim() : '';
  return 文 + (成
    ? '——按当下实际条件描写这一段经过；进度未满不得写成已完成。'
    : '——本次制作操作未能完成' + (因 ? '（' + 因 + '）' : '') + '，按所给原因描写，不能否认已发生的其他步骤。');
}

function 制作日志叙事要求(操作, 条) {
  if (操作 === '制作开始') return '——按当下实际条件描写这一段经过；未满总时间不得写成已完成。';
  if (操作 === '制作完成') return '——成品已产出。';
  if (操作 === '制作取消') return '——半成品已移除、材料不返还，按实际经过描写。';
  if (操作 === '制作标记') return '——进度保留，按实际经过描写。';
  return '';
}

function 同步待办注入(顶层) {
  try {
  注入最近成功 = false;
  const 注 = (typeof injectPrompts === 'function') ? injectPrompts : null;
    if (!注) {
      if (!待办注入不可用已告警) { 待办注入不可用已告警 = true; console.warn('[冷代码] 待办注入不可用：宿主未提供 injectPrompts'); }
      return;
    }
    const 待 = 待办提示行(顶层);
    const 果 = 结果提示行(顶层);
    if (!待.length && !果.length) { if (typeof uninjectPrompts === 'function') uninjectPrompts([待办注入ID]); return; }
    const 段s = [];
    if (待.length) 段s.push('【状态栏请求】玩家发起了下列操作。按当下情形接续，交代实际经过。\n'
      + 待.map(x => '· ' + x).join('\n')
      + '\n物品已不在=如实写执行失败；被束缚/昏迷/战斗等无法执行=写未能进行（物品保留）；份数不足=只写实际可用份数。');
    if (果.length) 段s.push('【操作结果】成功项已经发生，未成功项见所列原因。\n'
      + 果.map(x => '· ' + x).join('\n'));
    注([{
      id: 待办注入ID, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
      content: 段s.join('\n\n'),
    }], { once: false });
    注入最近成功 = true;
  } catch (e) {
    // 内部失败不得保留上一轮字符串：先撤销自己的固定 ID；撤销也失败时只留明确告警，不假称成功
    let 已撤 = false;
    try { if (typeof uninjectPrompts === 'function') { uninjectPrompts([待办注入ID]); 已撤 = true; } } catch (e2) { }
    console.warn('[冷代码] 待办注入内部失败' + (已撤 ? '（已撤销注入）' : '（撤销也失败，可能残留上一轮字符串）') + '：' + (e && e.message));
  }
}

// 修剪已消费日志：解析助手置 日志游标=∑已消费最大序号 后，冷代码清理 序号≤游标 的日志（避免重roll 重复消费/数组无界）
// 解析助手长期不写 日志游标 → 日志与结果字段永久滞留；
// 收尾时用「本轮开始时的既有日志峰值」兜底（上一轮叙事与解析助手已看过这批日志），只清旧、留本轮新增。
// 结果字段只在「本轮未被改写」且「该操作的最近一条日志已被消费」时清空——防把同轮刚写的结果误清。
function 修剪已消费日志(顶层, 兜底游标 = 0, 快照 = null) {
  const 派 = 顶层._派生 || (顶层._派生 = {});
  // 无日志的结果（失败出口/移动/洗澡）：没有「日志已消费」可判 → 只按「轮首未被改写」清空，防永久滞留。
  //   与 日志游标、物品操作日志 是否存在无关：解析助手长期不写 日志游标（或日志已清空）时这些结果同样要清，
  //   否则会连同 结果提示行 每轮复述（例：反复「已到达 xxx」）。
  if (快照) {
    for (const k of 无日志结果键) {
      if (本轮重写的结果.has(k)) continue; // 本轮真实处理路径重写过（同值同样算重写）→ 回执保留一轮
      const 值 = 派[k];
      if (值 == null || 值 === '') continue;
      if (JSON.stringify(快照[k]) !== JSON.stringify(值)) continue;
      if (typeof 值 === 'string') 派[k] = ''; else 派[k] = null;
    }
  }
  // 清除上限＝本轮开始时的日志峰值：本轮新增的日志（序号 > 峰值）一律留一轮
  //   ★旧写法取 max(AI游标, 峰值)：AI 误写大值会把本轮刚产生的日志与结果同轮清掉（叙事还没读到）
  const _声 = Number(派.日志游标) || 0;
  const _峰 = Math.max(0, Number(兜底游标) || 0);
  const 游标 = _声 > 0 ? Math.min(_声, _峰) : _峰;
  // 结果字段复位（单一来源）：本轮写过的保留一轮（给叙事一个窗口）；其余按「该操作最近一条日志是否已消费」复位。
  //   ★无日志出口（制作缺工具、生火缺燃料、设备状态失败、装备冲突、储藏点失败…）此前「没有日志可判」而永久滞留：
  //     现按 无日志结果键 同口径复位（该键从未写过日志、且轮首未被改写、值不变 → 清空）。
  //   ★复位判据不依赖 游标：解析助手长期不写 日志游标 时，无日志出口的结果同样要能复位。
  const 最新序号 = new Map(); // 结果键 → 该操作最近一条日志序号（只有"最近一条已被消费"才视为陈旧）
  for (const x of (Array.isArray(派.物品操作日志) ? 派.物品操作日志 : [])) { const k = 日志结果映射[String(x?.操作 || '')]; if (!k) continue; 最新序号.set(k, Math.max(最新序号.get(k) || 0, Number(x?.序号 || 0))); }
  for (const k of 结果键列表) {
    const 值 = 派[k];
    if (值 == null || 值 === '') continue;
    if (本轮重写的结果.has(k)) continue; // 本轮刚写过（同值重写也算）→ 保留一轮给叙事
    const 号 = 最新序号.get(k) || 0;
    if (号 > 0) {
      if (号 > 游标) continue; // 该操作的最近一条日志尚未消费 → 保留（由日志行播报）
    } else if (!快照) {
      continue; // 该键从未写过日志、又没有轮首快照：无从判断新旧 → 保留（不误清孤儿值）
    }
    if (快照 && JSON.stringify(快照[k]) !== JSON.stringify(值)) continue; // 与轮首不同＝本轮被改写 → 保留一轮
    if (typeof 值 === 'string') 派[k] = '';
    else 派[k] = null;
  }
  if (游标 > 0 && Array.isArray(派.物品操作日志)) 派.物品操作日志 = 派.物品操作日志.filter(x => Number(x?.序号 || 0) > 游标);
  本轮重写的结果.clear(); // 标记只服务本轮的收尾修剪（消费即清；重 roll 需由处理路径重新打标）
}

// 数值历史：每个数值（健康/能量/水分/精神/架势/体力/感染/周期）的变更记录滚动窗口
// 宿主=null 时写 顶层._派生.数值历史（主角 40 条）；宿主=重要角色对象 时写其 _派生.数值历史（同伴独立窗口 20 条，与主角完全隔离）
function 结算记史时刻(顶层, 事件分钟 = null) {
  const 批 = 当前自然疾病批次;
  if (!批 || 批.顶层 !== 顶层 || !Number.isFinite(批.起始毫秒)) return 顶层.时间 || '';
  const 分 = 事件分钟 === null ? 批.总分钟 : Math.min(批.总分钟, Math.max(0, Number(事件分钟) || 0));
  return 格式化(批.起始毫秒 + 分 * 60000);
}
function 记史(顶层, 对象, 因素, 变化后, 窗口 = 40, 宿主 = null, 实际前值 = undefined, 实际时刻 = '') {
  const 析 = 宿主 || 顶层;
  const 派 = 析._派生 || (析._派生 = {});
  if (!Array.isArray(派.数值历史)) 派.数值历史 = [];
  const 后 = Number(变化后) || 0;
  const 旧 = 实际前值 === undefined ? 派.数值历史.filter(x => x && x.对象 === 对象).map(x => Number(x.变化后)).pop() : Number(实际前值);
  // 首条（该对象此前无历史）无法推算变化量 → null（前端显示「—」）；不得伪造 0（会显示 +0 与实际增长矛盾）
  const 量 = Number.isFinite(旧) ? Math.round((后 - 旧) * 100) / 100 : null;
  const 上条 = 派.数值历史.filter(x => x && x.对象 === 对象).pop();
  if (上条 && 量 === 0) return; // 无变化不记（防前端 +0 噪音）
  const 时间 = 实际时刻 || 顶层.时间 || '';
  if (上条 && 上条.时间 === 时间 && Number(上条.变化后) === 后) return; // 同刻同值重复（重roll/多事件）不记
  派.数值历史.push({ 时间, 对象, 因素: 因素 || '', 变化量: 量, 变化后: 后 });
  const 该对象 = 派.数值历史.filter(x => x && x.对象 === 对象);
  if (该对象.length > 窗口) {
    const 溢出 = 该对象.length - 窗口;
    const 删 = new Set(该对象.slice(0, 溢出));
    派.数值历史 = 派.数值历史.filter(x => !(x && x.对象 === 对象 && 删.has(x)));
  }
}
// 敌人架势历史：写入 敌人.敌人架势历史（该敌人「架势」滚动窗口 20 条；机制同主角 记史）
// 因素口径：战斗消耗 / 受击 / 受击（伙伴·名）/ 力竭静滞
function 记敌史(顶层, e, 因素, 变化后, 实际前值 = undefined) {
  if (!e) return;
  if (!Array.isArray(e.敌人架势历史)) e.敌人架势历史 = [];
  const 后 = Number(变化后) || 0;
  const 旧 = 实际前值 !== undefined ? Number(实际前值) : e.敌人架势历史.filter(x => x && x.对象 === '架势').map(x => Number(x.变化后)).pop();
  const 量 = Number.isFinite(旧) ? Math.round((后 - 旧) * 100) / 100 : null; // 首条无前值 → null（前端显示「—」），不伪造 0
  const 上条 = e.敌人架势历史.filter(x => x && x.对象 === '架势').pop();
  if (上条 && 量 === 0) return; // 无变化不记（主角 记史 同口径）
  if (上条 && 上条.时间 === (顶层.时间 || '') && Number(上条.变化后) === 后) return;
  e.敌人架势历史.push({ 时间: 顶层.时间 || '', 对象: '架势', 因素: 因素 || '', 变化量: 量, 变化后: 后 });
  const 该对象 = e.敌人架势历史.filter(x => x && x.对象 === '架势');
  if (该对象.length > 20) {
    const 溢出 = 该对象.length - 20;
    const 删 = new Set(该对象.slice(0, 溢出));
    e.敌人架势历史 = e.敌人架势历史.filter(x => !(x && x.对象 === '架势' && 删.has(x)));
  }
}
// 充电宝实例身份（脚本区）：稳定识别「同一块充电宝」——跨批次、跨容器（背包/装备）移动、同名多件都指向同一件；
// 身份写在物品自身（充电宝专属._实例ID；'_' 前缀=解析助手只读），当前选中的身份存 主角._充电宝实例ID（同样 '_' 前缀只读）。
function 归一充电位置(v) {
  const t = String(v == null ? '' : v).trim();
  if (!t) return '';
  if (['背包', '背', '背包栏', '物品栏'].includes(t)) return '背包';
  if (['装备', '装', '装备槽', '装备槽位', '装备栏'].includes(t)) return '装备';
  return '';
}
function 充电宝池(主角) { return [...(主角?.装备?.装备槽位 || []), ...背包栏(主角)]; }
function 查充电设备(主角, 目标) {
  if (!目标 || 目标 === '手机') return null;
  return [...asArr(主角?.装备?.装备槽位), ...asArr(主角?.背包?.物品栏)]
    .find(件 => 件?.物品名 === 目标 && 件.电器专属?.电源类型 === '内置电池') ?? null;
}
// 充电宝统一身份：优先物品自身 _实例ID（统一引用）；否则继承既有嵌套 充电宝专属._实例ID（仅当该ID在全部容器内唯一、不与他件冲突）；
// 都没有→用密码学随机源铸新号并同步写入嵌套字段（旧读口兼容）。冲突一律拒绝冒认、不按内容重新分配（返回 ''）
function 宝身份(池, 宝, 数据 = null) {
  if (!宝 || !宝.充电宝专属 || typeof 宝.充电宝专属 !== 'object') return '';
  // charging identity accepts only item top-level _instanceID; missing request identity is rejected upstream.
  return 件身份(宝);
}
// 按身份在池中找回同一件（找不到 → null；同身份多条取第一件有电的）
function 按身份取宝(池, id) {
  const 标 = String(id == null ? '' : id).trim();
  if (!标) return null;
  const 同 = (池 || []).filter(x => x && x.充电宝专属 && 件身份(x) === 标);
  if (同.length !== 1) return null;
  return 同[0];
}
function 池内有电宝(池) { return (池 || []).find(x => x?.充电宝专属 && (Number(x.充电宝专属.剩余电量) || 0) > 1e-9) || null; }
// 充电宝内容指纹：只取可见稳定字段（不含脚本 _实例ID）；状态栏点击时生成、冷代码核对仍是同一件
// （背包页.ts 的 充电宝指纹 必须逐字同口径：字段集与归一一致，改一处必须改另一处）
function 充电宝指纹(项) {
  if (!项 || typeof 项 !== 'object') return '';
  const 专 = 项.充电宝专属 || {};
  const 数 = v => { const n = Number(v); return Number.isFinite(n) ? String(Math.round(n * 1e6) / 1e6) : ''; };
  return [String(项.物品名 ?? ''), String(项.物品类型 ?? ''), 数(项.物品质量), String(项.物品状态 ?? ''), 数(项.物品数量), 项.是否堆叠 === true ? '1' : '0', 数(专.剩余电量), String(专.输出功率 ?? '')].join('|');
}
// 该宝当前所在容器（'背包'|'装备'|''）：身份找回失败时，用基准指纹+容器做唯一性判定
function 宝所在位置(主角, 宝) {
  if (!宝) return '';
  if ((主角?.装备?.装备槽位 || []).indexOf(宝) >= 0) return '装备';
  if (背包栏(主角).indexOf(宝) >= 0) return '背包';
  return '';
}
// 选中基准：选中宝最近一次可证实的非身份特征（指纹 + 所在容器）
function 读充电宝基准(主角) {
  const b = 主角 && 主角._充电宝基准;
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { 指纹: '', 位置: '' };
  return { 指纹: String(b.指纹 || ''), 位置: String(b.位置 || '') };
}
function 写充电宝基准(主角, 宝) {
  if (!宝) return;
  主角._充电宝基准 = { 指纹: 充电宝指纹(宝), 位置: 宝所在位置(主角, 宝) };
}
// 身份在池中找不到时按基准指纹找回：唯一命中→把原身份附回并继续；零命中→确实不在；多命中且容器内唯一→取该件；否则无法确认
function 按基准找回宝(池, 主角, 记录ID) {
  const 基准 = 读充电宝基准(主角);
  const 候选 = 基准.指纹 ? (池 || []).filter(it => it?.充电宝专属 && 充电宝指纹(it) === 基准.指纹) : [];
  const 同容器 = 基准.位置 ? 候选.filter(it => 宝所在位置(主角, it) === 基准.位置) : [];
  let 宝 = null, 原因 = '';
  if (候选.length === 1) 宝 = 候选[0];
  else if (候选.length > 1 && 同容器.length === 1) 宝 = 同容器[0];
  else if (候选.length > 1) 原因 = '无法确认选中充电宝';
  else 原因 = '所选充电宝已不在';
  // 只有「自身尚无身份」的旧档件才允许按基准继承记录ID；已持有别的身份的件一律拒绝冒认（不复用已占身份、不错耗别的宝）
  if (宝) {
    const 现身份 = 宝统一身份(宝); // 顶层身份已存在时，不能因旧嵌套身份缺省而冒认另一件
    if (现身份 && 记录ID && 现身份 !== String(记录ID).trim()) { 宝 = null; 原因 = '所选充电宝身份不符'; }
    else if (!现身份 && 记录ID) 宝.充电宝专属._实例ID = 记录ID; // 唯一匹配且无身份 → 身份附回
  }
  return { 宝, 原因 };
}
// 清充电状态与选中身份/基准（停止/充满/目标消失/宝耗尽/来源缺失 等结束路径统一出口）
function 清充电状态(主角) { 主角.充电中 = false; 主角.充电目标 = null; 主角.充电来源 = null; 主角._充电宝实例ID = ''; 主角._充电宝基准 = { 指纹: '', 位置: '' }; }
// 充电请求：开始（充电宝+目标=手机或电器设备）/ 停止；冷代码置 主角.充电中/充电目标/充电来源 与 选中充电宝身份，时间结算按目标充电
function 处理充电请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.充电请求;
  if (!请求 || typeof 请求 !== 'object') return;
  if (请求.操作 === '停止') {
    const 旧目标 = 主角.充电目标 || '手机';
    清充电状态(主角);
    记结果(顶层, '充电结果', '成功');
    记日志(顶层, '充电停止', '', null, 旧目标, '成功');
    派.充电请求 = null;
    return;
  }
  const 目标 = 请求.目标 || '手机';
  const 池 = 充电宝池(主角);
  // 精确定位（状态栏详情带 位置+序号，必须成对）：按容器下标命中该件，再用 实例ID（优先）/内容指纹 核对仍是同一件；
  // 下标过期/指向别的物品/内容不符/非充电宝 → 明确失败并零扣电，绝不静默换宝；只给其一（含序号 0）→ 定位非法，不默认容器也不回退按名。
  // 位置与序号只校验点选未过期；任何开始请求均须携带顶层实例身份。
  const 位置原文 = String(请求.位置 == null ? '' : 请求.位置).trim();
  const 递实例ID = String(请求.实例ID == null ? '' : 请求.实例ID).trim();
  const 递指纹 = String(请求.指纹 == null ? '' : 请求.指纹).trim();
  const 有位置 = 位置原文 !== '';
  const 有序号 = 请求.序号 !== null && 请求.序号 !== undefined;
  let 宝 = null, 失败码 = '';
  if (引用类型判定(请求.实例ID).种类 !== '身份') {
    失败码 = '缺少或非法实例ID';
  } else if (有位置 !== 有序号) {
    失败码 = '定位非法'; // 单边定位：不得默认容器、不得按名回退
  } else if (有位置) {
    const 位置 = 归一充电位置(位置原文);
    const 序号 = Number(请求.序号);
    const 栏 = 位置 === '背包' ? 背包栏(主角) : (位置 === '装备' ? (Array.isArray(主角?.装备?.装备槽位) ? 主角.装备.装备槽位 : []) : null);
    if (!位置 || !栏 || !Number.isInteger(序号) || 序号 < 0) 失败码 = '定位非法';
    else {
      const 条目 = 栏[序号] || null;
      if (!条目 || !条目.充电宝专属) 失败码 = '定位已过期';
      else if (请求.充电宝名 && String(条目.物品名 || '') !== String(请求.充电宝名)) 失败码 = '定位已过期';
      else if (递实例ID && 件身份(条目) !== 递实例ID) 失败码 = '定位已过期';
      else if (递实例ID && (池 || []).filter(x => x?.充电宝专属 && 件身份(x) === 递实例ID).length !== 1) 失败码 = '定位已过期';
      else if (递指纹 && 充电宝指纹(条目) !== 递指纹) 失败码 = '定位已过期';
      else if ((Number(条目.充电宝专属.剩余电量) || 0) <= 0) 失败码 = '无可用充电宝';
      else 宝 = 条目;
    }
  } else if (引用类型判定(请求.实例ID).种类 === '非法') {
    失败码 = '定位非法'; // 实例ID 类型非法（只接受字符串/null）：不 coerce、不按名回退
  } else if (引用类型判定(请求.实例ID).种类 === '身份') {
    const 判C = 引用类型判定(请求.实例ID);
    const 位C = 按身份在候选((池 || []).map(it => ({ it, 位置: '充电宝池', 槽位: null })), 请求.充电宝名, 判C.值);
    if (位C.状态 === '命中' && (Number(位C.件?.充电宝专属?.剩余电量) || 0) > 0) 宝 = 位C.件;
    else 失败码 = (位C.状态 === '名称不符') ? '定位已过期' : (位C.状态 === '命中' ? '无可用充电宝' : 引用失败文(位C.状态));
  } else if (请求.充电宝名) {
    宝 = 池.find(it => it?.充电宝专属 && it.物品名 === 请求.充电宝名 && (Number(it.充电宝专属.剩余电量) || 0) > 0) || null;
    if (!宝) 失败码 = '无可用充电宝';
  } else {
    宝 = 池内有电宝(池);
    if (!宝) 失败码 = '无可用充电宝';
  }
  if (!宝) {
    记结果(顶层, '充电结果', 失败码 || '无可用充电宝');
    记日志(顶层, '充电开始', 请求.充电宝名 || '', null, 目标, 失败码 || '无可用充电宝');
    派.充电请求 = null;
    return;
  }
  if (目标 !== '手机') {
    const 设备 = 查充电设备(主角, 目标);
    if (!设备) { 记结果(顶层, '充电结果', '目标不存在'); 记日志(顶层, '充电开始', 宝.物品名 || '', null, 目标, '目标不存在'); 派.充电请求 = null; return; }
    if ((Number(设备.电器专属.当前电量) || 0) >= 100) { 记结果(顶层, '充电结果', '目标电量已满'); 记日志(顶层, '充电开始', 宝.物品名 || '', null, 目标, '目标电量已满'); 派.充电请求 = null; return; }
  } else if ((Number(主角.电量) || 0) >= 100) {
    记结果(顶层, '充电结果', '目标电量已满'); 记日志(顶层, '充电开始', 宝.物品名 || '', null, '手机', '目标电量已满'); 派.充电请求 = null; return;
  }
  const 宝ID = 宝身份(池, 宝, 数据);
  if (!宝ID) {
    记结果(顶层, '充电结果', '无法确认选中充电宝');
    记日志(顶层, '充电开始', 宝.物品名 || 请求.充电宝名 || '', null, 目标, '无法确认选中充电宝');
    派.充电请求 = null;
    return;
  }
  // 同目标 + 同来源（充电宝）+ 同一块宝：本笔没有新状态可写 → 幂等消费请求，不记「停止」/「开始」日志、不重复置位
  // （旧档无身份时按旧语义：池内第一块有电宝即当时在用的那块）；换宝或换目标 → 实际切换（先汇报旧目标停止）
  if (主角.充电中 === true && String(主角.充电来源 || '') === '充电宝' && String(主角.充电目标 || '手机') === String(目标)) {
    const 记录ID = String(主角._充电宝实例ID || '').trim();
    const 旧选中 = 记录ID ? 按身份取宝(池, 记录ID) : null;
    if (旧选中 === 宝) {
      if (!记录ID && 宝ID) { 主角._充电宝实例ID = 宝ID; 写充电宝基准(主角, 宝); } // 旧档补记身份与基准
      记结果(顶层, '充电结果', '成功');
      派.充电请求 = null;
      return;
    }
  }
  if (主角.充电中) 记日志(顶层, '充电停止', '', null, 主角.充电目标 || '手机', String(主角.充电目标 || '手机') === String(目标) ? '切换充电宝' : '切换目标');
  主角.充电中 = true;
  主角.充电目标 = 目标;
  主角.充电来源 = '充电宝'; // 充电请求必须有可用充电宝，来源固定为充电宝（防无来源误落固定电源）
  主角._充电宝实例ID = 宝ID || '';
  写充电宝基准(主角, 宝);
  记结果(顶层, '充电结果', '成功');
  记日志(顶层, '充电开始', 宝.物品名 || 请求.充电宝名 || '', null, 目标, '成功');
  派.充电请求 = null;
}
// 丢弃请求：背包物品丢弃（不可撤销）；装备/服装槽先卸下；半成品不可丢弃
function 处理丢弃请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.丢弃请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const 名 = 请求.物品名;
  const 数量 = Number(请求.数量) || 0;
  if (!Number.isInteger(数量) || 数量 < 1) { 记结果(顶层, '丢弃结果', '数量非法'); 记日志(顶层, '丢弃', 名, 数量, null, '数量非法'); 派.丢弃请求 = null; return; }
  // 点选引用：带 实例ID 时只按身份在背包内唯一定位（0/多命中、名称不符一律明确失败，绝不回退按名/序号）
  const 点 = 解析点选行(主角, '丢弃请求', 请求, 背包候选(主角));
  if (点.精确 && 点.状态 !== '命中') {
    const 文 = (点.状态 === '捕获缺失' || 点.状态 === '已离开背包') ? '定位已过期' : 引用失败文(点.状态);
    记结果(顶层, '丢弃结果', 文); 记日志(顶层, '丢弃', 名, 数量, null, 文); 派.丢弃请求 = null; return;
  }
  const 找到 = 点.精确 ? { 物品: 点.件, 位置: 点.位置, 槽位: 点.槽位 } : 找物品(主角, 名);
  if (!找到.物品) { 记结果(顶层, '丢弃结果', '物品不存在'); 记日志(顶层, '丢弃', 名, 数量, null, '物品不存在'); 派.丢弃请求 = null; return; }
  let 物品 = 找到.物品;
  if (物品.制作专属) { 记结果(顶层, '丢弃结果', '制作中物品不可丢弃'); 记日志(顶层, '丢弃', 名, 数量, null, '制作中物品不可丢弃'); 派.丢弃请求 = null; return; }
  if (找到.位置 !== '背包') { 记结果(顶层, '丢弃结果', '已装备物品请先卸下'); 记日志(顶层, '丢弃', 名, 数量, null, '已装备物品请先卸下'); 派.丢弃请求 = null; return; }
  let 扣 = 0;
  if (点.精确) {
    // 精确条目扣减：只动指定那一件（同名多条不连坐）；数量按该件校验
    const 可扣 = 物品.是否堆叠 ? (Number(物品.物品数量) || 0) : 1;
    if (可扣 < 数量) { 记结果(顶层, '丢弃结果', '数量不足'); 记日志(顶层, '丢弃', 名, 数量, null, '数量不足'); 派.丢弃请求 = null; return; }
    if (物品.是否堆叠) {
      物品.物品数量 = 可扣 - 数量; 扣 = 数量;
      if (物品.物品数量 <= 0) 背包移除(主角, 物品);
    } else { 背包移除(主角, 物品); 扣 = 1; }
  } else {
    if (背包持有数量(主角, 名) < 数量) { 记结果(顶层, '丢弃结果', '数量不足'); 记日志(顶层, '丢弃', 名, 数量, null, '数量不足'); 派.丢弃请求 = null; return; }
    if (背包FIFO触及半成品(主角, 名, 数量)) { 记结果(顶层, '丢弃结果', '制作中物品不可丢弃'); 记日志(顶层, '丢弃', 名, 数量, null, '制作中物品不可丢弃'); 派.丢弃请求 = null; return; } // FIFO 会途经半成品：拒绝（带序号才可精确丢普通件）
    扣 = 背包扣减(主角, 名, 数量);
  }
  记结果(顶层, '丢弃结果', 扣 >= 数量 ? '成功' : '数量不足');
  记日志(顶层, '丢弃', 名, 数量, null, 派.丢弃结果);
  派.丢弃请求 = null;
}
// 拆分请求：堆叠物品拆出指定数量为新条目（同类同质也不合并回——数组允许并存）
function 处理拆分请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.拆分请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const 名 = 请求.物品名;
  // 点选引用：带 实例ID 时只按身份在背包内唯一定位（0/多命中、名称不符一律明确失败，绝不回退按名/序号）
  const 点 = 解析点选行(主角, '拆分请求', 请求, 背包候选(主角));
  if (点.精确 && 点.状态 !== '命中') {
    const 文 = (点.状态 === '捕获缺失' || 点.状态 === '已离开背包') ? '定位已过期' : 引用失败文(点.状态);
    记结果(顶层, '拆分结果', 文); 记日志(顶层, '拆分', 名, Number(请求.数量) || 0, null, 文); 派.拆分请求 = null; return;
  }
  const 找到 = 点.精确 ? { 物品: 点.件, 位置: 点.位置, 槽位: 点.槽位 } : 找物品(主角, 名);
  if (!找到.物品) { 记结果(顶层, '拆分结果', '物品不存在'); 记日志(顶层, '拆分', 名, Number(请求.数量) || 0, null, '物品不存在'); 派.拆分请求 = null; return; }
  let 物品 = 找到.物品;
  if (找到.位置 !== '背包') { 记结果(顶层, '拆分结果', '非背包物品'); 记日志(顶层, '拆分', 名, Number(请求.数量) || 0, null, '非背包物品'); 派.拆分请求 = null; return; }
  if (物品.是否堆叠 !== true) { 记结果(顶层, '拆分结果', '非堆叠物品'); 记日志(顶层, '拆分', 名, Number(请求.数量) || 0, null, '非堆叠物品'); 派.拆分请求 = null; return; }
  const 现 = Number(物品.物品数量) || 0;
  const 拆 = Number(请求.数量) || 0;
  if (!Number.isInteger(拆) || 拆 < 1 || 拆 >= 现) { 记结果(顶层, '拆分结果', '数量非法'); 记日志(顶层, '拆分', 名, 拆, null, '数量非法'); 派.拆分请求 = null; return; }
  // 拆分＝复制出真正的新件：新件必须新身份、源保留原身份；两件都标记独立堆叠（后续事件不自动合回）
  const 占集 = 已占身份集(数据);
  const 源ID = 件身份(物品);
  const 新ID = 铸身份令牌(占集); // 随机源不可用或 24 次碰撞 → ''（源带身份时必须明确失败，不得两件同号）
  if (源ID && !新ID) { 记结果(顶层, '拆分结果', '身份源不可用'); 记日志(顶层, '拆分', 名, 拆, null, '身份源不可用'); 派.拆分请求 = null; return; }
  const 源新ID = (!源ID && 新ID) ? 铸身份令牌(占集) : '';
  const 新 = JSON.parse(JSON.stringify(物品));
  新.物品数量 = 拆;
  新._实例ID = 新ID;
  新._独立堆叠 = true;
  物品.物品数量 = 现 - 拆;
  物品._独立堆叠 = true;
  if (源新ID) 物品._实例ID = 源新ID;
  背包栏(主角).push(新);
  记结果(顶层, '拆分结果', '成功');
  记日志(顶层, '拆分', 名, 拆, null, '成功');
  派.拆分请求 = null;
}
// 储藏点请求：存入=主角背包物品移入 地图系统.储藏点[该点].物品栏（不占负重）；取回=移回背包（必须回到该点所在节点）
// 同轮顺序（候选）：逐项回执——每项实际成功/失败与数量，写在收执源头（不靠事后库存差猜）
function 记逐项(派, 请求键, 物品名, 数量, 结果, 原因) {
  if (!派 || typeof 派 !== 'object') return;
  if (!Array.isArray(派.逐项回执)) 派.逐项回执 = [];
  if (派.逐项回执.length >= 50) 派.逐项回执.splice(0, 派.逐项回执.length - 49);
  派.逐项回执.push({ 请求键: String(请求键 || ''), 物品名: String(物品名 || ''), 数量: Number.isFinite(Number(数量)) ? Number(数量) : null, 结果: String(结果 || ''), 原因: String(原因 || '') });
}
// 同轮顺序（候选）：整步结论由逐项事实决定，不再笼统写「成功」
function 终局结果(派, 请求键) {
  const 项 = Array.isArray(派.逐项回执) ? 派.逐项回执.filter(x => x.请求键 === 请求键) : [];
  if (!项.length) return '成功';
  const 败 = 项.filter(x => x.结果 !== '成功');
  if (!败.length) return '成功';
  const 成 = 项.filter(x => x.结果 === '成功');
  const 述 = 败.slice(0, 3).map(x => x.物品名 + '（' + (x.原因 || '失败') + '）').join('、') + (败.length > 3 ? ' 等' + 败.length + '项' : '');
  return (成.length ? '部分成功：' : '失败：') + 述;
}
// 同轮顺序（候选）：单请求原子预检——任一预检项失败即整笔不执行（恢复原机制，不做逐项继续）；
// 未执行项按逐项回执如实登记，与失败项的实际原因区分：不伪称已执行、也不伪称整笔零修改
function 记未执行(派, 请求键, 列表, 例外, 例外名) {
  for (const r of (Array.isArray(列表) ? 列表 : [])) {
    if (r === 例外) continue;
    if (例外名 && r && r.物品名 === 例外名) continue;
    记逐项(派, 请求键, r?.物品名 || '', r ? Number(r.数量) || 0 : null, '未执行', '同请求预检失败');
  }
}
// 同轮顺序（候选）：收尾对账——提交期异常会留下前缀修改，按「实际前缀 + 未执行尾部」如实反馈（不回滚、不伪称整笔零修改）
function 逐项收尾对账(派, 请求键, 列表, 执行异常) {
  for (const r of (Array.isArray(列表) ? 列表 : [])) {
    const 要 = Math.floor(Number(r && r.数量) || 0);
    if (!(要 > 0)) continue;
    const 名 = r && r.物品名;
    const 项 = (Array.isArray(派.逐项回执) ? 派.逐项回执 : []).filter(x => x.请求键 === 请求键 && x.物品名 === 名);
    const 得 = 项.filter(x => x.结果 === '成功').reduce((s, x) => s + (Number(x.数量) || 0), 0);
    if (得 >= 要) continue;
    if (项.some(x => x.结果 !== '成功')) continue;
    记逐项(派, 请求键, 名, 要 - 得, '未执行', 执行异常 ? ('执行中断：' + 执行异常) : '未按请求完成');
  }
}
// ID 与序号可指向同一实体：整体预检必须按已定位的对象合计，不能让两个引用账各自借满同一件。
function 精确转移超额(序号引用, 按ID需, 按序号需) {
  const 合计 = new Map();
  for (const 表 of [按ID需, 按序号需]) for (const [键, 需] of 表) {
    const 件 = 序号引用.get(键);
    if (件) 合计.set(件, (合计.get(件) || 0) + 需);
  }
  for (const [件, 需] of 合计) {
    const 可 = 件.是否堆叠 ? (Number(件.物品数量) || 0) : 1;
    if (可 < 需) return { 物品名: 件.物品名, 数量: 需 - 可 };
  }
  return null;
}
function 处理储藏点请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.储藏点请求;
  if (!请求 || typeof 请求 !== 'object') return;
  // 未命中操作（解析助手/前端写近义或残缺值时）：必须写显式结果并消费请求——否则请求永久残留、前端一直显示上一条结论
  if (String(请求.操作) !== '存入' && String(请求.操作) !== '取回') {
    记结果(顶层, '储藏点结果', '未知操作（应为 存入/取回）');
    派.储藏点请求 = null;
    return;
  }
  const 名 = 请求.储藏点名;
  const 地图 = 顶层.地图系统 || (顶层.地图系统 = { 是否开放: false });
  const 列表 = Array.isArray(请求.物品) ? 请求.物品 : [];
  const 失败 = (原因, r = null) => {
    记结果(顶层, '储藏点结果', 原因 + '（整笔未执行）');
    记日志(顶层, 请求.操作 === '存入' ? '储藏存入' : '储藏取回', r?.物品名 || '', r ? Number(r.数量) || 0 : null, 名, 原因);
    记逐项(派, '储藏点请求', r?.物品名 || '', r ? Number(r.数量) || 0 : null, '失败', 原因);
    记未执行(派, '储藏点请求', 列表, r, r?.物品名); // 原机制：任一预检项失败即整笔不执行，其余项按「未执行」登记
    派.储藏点请求 = null;
  };
  if (!地图 || typeof 地图 !== 'object' || Array.isArray(地图)) { 失败('储藏点格式异常'); return; }
  if (地图.储藏点 != null && !Array.isArray(地图.储藏点)) { 失败('储藏点格式异常'); return; } // 旧字典/异常格式不静默重置（防已有储藏点数据丢失）
  const 点列 = Array.isArray(地图.储藏点) ? 地图.储藏点 : (地图.储藏点 = []);
  const 当前节点 = 地图.当前节点ID || null;
  if (!名 || !String(名).trim()) { 失败('储藏点不存在'); return; } // 空/纯空白储藏点名无效
  if (!列表.length) { 失败('物品不存在'); return; }
  const 同名点 = 点列.find(p => p && p.储藏点名 === 名) || null;
  if (请求.操作 === '存入') {
    if (!当前节点) { 失败('不在该储藏点'); return; }
    if (同名点 && 同名点.节点ID !== 当前节点) { 失败('名称已存在于其他地点'); return; }
    if (同名点 && !Array.isArray(同名点.物品栏)) { 失败('储藏点格式异常'); return; } // 已有点物品栏必须是数组（防栏插入空转→物品凭空消失）
    // 先整体预演校验（防半途失败/部分入库）：数量正整数、序号精确条目、按名聚合足量、FIFO 不连坐半成品、同名不得混用序号/按名
    const 序号名 = new Set(), 名名 = new Set();
    const 按名需 = new Map(), 按序号需 = new Map(), 按ID需 = new Map(), 序号引用 = new Map();
    for (const r of 列表) {
      if (!r || !r.物品名) { 失败('物品不存在', r); return; }
      const 数 = Number(r.数量) || 0;
      if (!Number.isInteger(数) || 数 < 1) { 失败('数量非法', r); return; }
      const 判引 = 引用类型判定(r.实例ID);
      if (判引.种类 === '非法') { 失败('实例ID非法（只接受字符串或null）', r); return; }
      if (判引.种类 === '身份') {
        // 带实例ID：只按身份在背包内唯一定位（0/多命中、名称不符一律明确失败，不回落序号/按名）
        const 位 = 按身份在候选(背包候选(主角), r.物品名, 判引.值);
        if (位.状态 !== '命中') { 失败(引用失败文(位.状态), r); return; }
        if (位.件.制作专属) { 失败('制作中物品不可存储', r); return; }
        const 可I = 位.件.是否堆叠 ? (Number(位.件.物品数量) || 0) : 1;
        if (可I < 数) { 失败('数量不足', { 物品名: r.物品名, 数量: 数 - 可I }); return; }
        按ID需.set('ID:' + 判引.值, (按ID需.get('ID:' + 判引.值) || 0) + 数);
        序号引用.set('ID:' + 判引.值, 位.件);
        序号名.add(r.物品名);
        continue;
      }
      if (r.序号 !== null && r.序号 !== undefined) {
        序号名.add(r.物品名);
        const 键 = r.物品名 + '@' + Number(r.序号);
        按序号需.set(键, (按序号需.get(键) || 0) + 数);
      } else {
        名名.add(r.物品名);
        按名需.set(r.物品名, (按名需.get(r.物品名) || 0) + 数);
      }
    }
    for (const n of 名名) if (序号名.has(n)) { 失败('物品重复', { 物品名: n, 数量: 1 }); return; }
    for (const [键I, 需I] of 按ID需) {
      const itI = 序号引用.get(键I);
      const 可I = (itI && itI.是否堆叠) ? (Number(itI.物品数量) || 0) : (itI ? 1 : 0);
      if (可I < 需I) { 失败('数量不足', { 物品名: itI ? itI.物品名 : '', 数量: 需I - 可I }); return; }
    }
    for (const [键, 需] of 按序号需) {
      const at = 键.lastIndexOf('@'), n = 键.slice(0, at), idx = 键.slice(at + 1);
      const 解 = 解析序号选择(主角, '储藏点请求', n, Number(idx));
      if (解.状态 === '捕获缺失') { 失败('定位已过期（捕获时该序号无此物品）', { 物品名: n, 数量: 需 }); return; }
      if (解.状态 === '已离开背包') { 失败('定位已过期（物品已离开背包）', { 物品名: n, 数量: 需 }); return; }
      const it = 解.件;
      if (!it) { 失败('物品不存在', { 物品名: n, 数量: 需 }); return; }
      if (it.制作专属) { 失败('制作中物品不可存储', { 物品名: n, 数量: 需 }); return; }
      const 可 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
      if (可 < 需) { 失败('数量不足', { 物品名: n, 数量: 需 - 可 }); return; }
      序号引用.set(键, it); // 记住对象引用：后续按引用精确扣减（防同请求内先删前条导致下标漂移）
    }
    const 超额 = 精确转移超额(序号引用, 按ID需, 按序号需);
    if (超额) { 失败('数量不足', 超额); return; }
    for (const [n, 需] of 按名需) {
      const 找到 = 找物品(主角, n);
      if (!找到.物品) { 失败('物品不存在', { 物品名: n, 数量: 需 }); return; }
      if (找到.位置 !== '背包') { 失败('已装备物品请先卸下', { 物品名: n, 数量: 需 }); return; }
      const 预演 = 背包按名预演(主角, n, 需); // 一次全扫替代 背包持有数量+背包FIFO触及半成品
      if (预演.总数 < 需) { 失败('数量不足', { 物品名: n, 数量: 需 - (预演.总数 || 0) }); return; }
      if (预演.触半成品) { 失败('制作中物品不可存储', { 物品名: n, 数量: 需 }); return; }
    }
    let 点 = 同名点;
    if (!点) { 点 = { 储藏点名: 名, 节点ID: 当前节点, 物品栏: [] }; 点列.push(点); }
    let 总数量 = 0;
    const 占集 = 已占身份集(数据);
    const 栏 = 背包栏(主角); // 循环外只取一次（背包栏每次调用会做数组校验）
    for (const r of 列表) {
      const 数 = Math.floor(Number(r.数量) || 0);
      let 剩 = 数;
            const 判I = 引用类型判定(r.实例ID);
      if (判I.种类 !== '无' || (r.序号 !== null && r.序号 !== undefined)) {
        const it = 判I.种类 === '身份' ? 序号引用.get('ID:' + 判I.值) : 序号引用.get(r.物品名 + '@' + Number(r.序号));
        if (!it) continue;
        const 现件 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
        const 取 = Math.min(现件, 剩);
        if (取 <= 0) continue;
        const 件 = JSON.parse(JSON.stringify(it));
        // 部分转移＝复制出新件（铸新身份，源保留身份）；整件转移＝移动（原身份随件走）
        if (取 < 现件) { const 新ID = 铸身份令牌(占集); if (!新ID) { 失败('身份源不可用', r); return; } 件._实例ID = 新ID; if (件独立(it)) 件._独立堆叠 = true; }
        件.物品数量 = 取; 件.是否装备 = false; 件.装备槽位 = null;
        栏插入(点.物品栏, 件, 取);
        移除物品(主角, r.物品名, it, '背包', null, 取);
        剩 -= 取; 总数量 += 取; 记逐项(派, '储藏点请求', r.物品名, 取, '成功', '');
      } else {
        for (let i = 0; i < 栏.length && 剩 > 0; i++) {
          const it = 栏[i];
          if (!it || it.物品名 !== r.物品名) continue;
          const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
          const 取 = Math.min(现, 剩);
          if (取 <= 0) continue;
          const 件 = JSON.parse(JSON.stringify(it));
          // 按名FIFO的部分转移同样是复制出新件：源带身份时新件必须铸新号（防两件同ID造成身份重复）
          if (取 < 现 && 件身份(it)) { const 新ID = 铸身份令牌(占集); if (!新ID) { 失败('身份源不可用', r); return; } 件._实例ID = 新ID; if (件独立(it)) 件._独立堆叠 = true; }
          件.物品数量 = 取; 件.是否装备 = false; 件.装备槽位 = null;
          栏插入(点.物品栏, 件, 取);
          移除物品(主角, r.物品名, it, '背包', null, 取);
          剩 -= 取; 总数量 += 取; 记逐项(派, '储藏点请求', r.物品名, 取, '成功', '');
          i--; // 移除后数组收缩：下一同名字条已落到当前下标，防漏转却报成功
        }
      }
    }
    记结果(顶层, '储藏点结果', 终局结果(派, '储藏点请求'));
    逐项收尾对账(派, '储藏点请求', 列表, ''); // 提交期若中断（异常侧在 处理操作序列 补记）按实际前缀与未执行尾部如实反馈
    记日志(顶层, '储藏存入', 列表[0]?.物品名 || '', 总数量, 名, '成功');
    派.储藏点请求 = null;
  } else if (请求.操作 === '取回') {
    const 点 = 同名点;
    if (!点) { 失败('储藏点不存在'); return; }
    if (点.节点ID !== 当前节点) { 失败('不在该储藏点'); return; }
    if (!Array.isArray(点.物品栏)) { 失败('储藏点格式异常'); return; } // 物品栏异常（旧字典/null）不静默当作空点
    if (!点.物品栏.length) { 失败('储藏点已空'); return; }
    const 序号名 = new Set(), 名名 = new Set();
    const 按名需 = new Map(), 按序号需 = new Map(), 按ID需 = new Map(), 序号引用 = new Map();
    const 点栏 = 点.物品栏 || [];
    const 点栏候选 = 点栏.filter(e => e && typeof e === 'object').map(e => ({ it: e, 位置: '储藏点', 槽位: null }));
    for (const r of 列表) {
      if (!r || !r.物品名) { 失败('物品不存在', r); return; }
      const 数 = Number(r.数量) || 0;
      if (!Number.isInteger(数) || 数 < 1) { 失败('数量非法', r); return; }
      const 判引 = 引用类型判定(r.实例ID);
      if (判引.种类 === '非法') { 失败('实例ID非法（只接受字符串或null）', r); return; }
      if (判引.种类 === '身份') {
        // 带实例ID：只按身份在该储藏点内唯一定位（0/多命中、名称不符一律明确失败，不回落序号/按名）
        const 位 = 按身份在候选(点栏候选, r.物品名, 判引.值);
        if (位.状态 !== '命中') { 失败(引用失败文(位.状态), r); return; }
        按ID需.set('ID:' + 判引.值, (按ID需.get('ID:' + 判引.值) || 0) + 数);
        序号引用.set('ID:' + 判引.值, 位.件);
        序号名.add(r.物品名);
        continue;
      }
      if (r.序号 !== null && r.序号 !== undefined) {
        序号名.add(r.物品名);
        const 键 = r.物品名 + '@' + Number(r.序号);
        按序号需.set(键, (按序号需.get(键) || 0) + 数);
      } else {
        名名.add(r.物品名);
        按名需.set(r.物品名, (按名需.get(r.物品名) || 0) + 数);
      }
    }
    for (const n of 名名) if (序号名.has(n)) { 失败('物品重复', { 物品名: n, 数量: 1 }); return; }
    for (const [键I, 需I] of 按ID需) {
      const itI = 序号引用.get(键I);
      const 可I = (itI && itI.是否堆叠) ? (Number(itI.物品数量) || 0) : (itI ? 1 : 0);
      if (可I < 需I) { 失败('数量不足', { 物品名: itI ? itI.物品名 : '', 数量: 需I - 可I }); return; }
    }
    for (const [键, 需] of 按序号需) {
      const at = 键.lastIndexOf('@'), n = 键.slice(0, at), idx = 键.slice(at + 1);
      const 解 = 解析取回序号选择(名, 点栏, n, Number(idx));
      if (解.状态 === '捕获缺失') { 失败('定位已过期（捕获时该储藏点该序号无此物品）', { 物品名: n, 数量: 需 }); return; }
      if (解.状态 === '已离开储藏点') { 失败('定位已过期（物品已离开储藏点）', { 物品名: n, 数量: 需 }); return; }
      const it = 解.件;
      if (!it) { 失败('物品不存在', { 物品名: n, 数量: 需 }); return; }
      const 可 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
      if (可 < 需) { 失败('数量不足', { 物品名: n, 数量: 需 - 可 }); return; }
      序号引用.set(键, it); // 记住对象引用（防同请求内先删前条导致下标漂移）
    }
    const 超额 = 精确转移超额(序号引用, 按ID需, 按序号需);
    if (超额) { 失败('数量不足', 超额); return; }
    for (const [n, 需] of 按名需) {
      const 现总 = 点栏.filter(e => e && e.物品名 === n).reduce((sum, e) => sum + (e.是否堆叠 ? (Number(e.物品数量) || 0) : 1), 0);
      if (现总 < 需) { 失败('数量不足', { 物品名: n, 数量: 需 - 现总 }); return; }
    }
    let 总数量 = 0;
    const 占集 = 已占身份集(数据);
    const 栏 = 点.物品栏; // 循环外只取一次
    for (const r of 列表) {
      const 数 = Math.floor(Number(r.数量) || 0);
      let 剩 = 数;
            const 判I = 引用类型判定(r.实例ID);
      if (判I.种类 !== '无' || (r.序号 !== null && r.序号 !== undefined)) {
        const it = 判I.种类 === '身份' ? 序号引用.get('ID:' + 判I.值) : 序号引用.get(r.物品名 + '@' + Number(r.序号));
        if (!it) continue;
        const 现件 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
        const 取 = Math.min(现件, 剩);
        if (取 <= 0) continue;
        const 件 = JSON.parse(JSON.stringify(it));
        // 部分取回＝复制出新件（铸新身份，源保留身份）；整件取回＝移动（原身份随件走）
        if (取 < 现件) { const 新ID = 铸身份令牌(占集); if (!新ID) { 失败('身份源不可用', r); return; } 件._实例ID = 新ID; if (件独立(it)) 件._独立堆叠 = true; }
        件.物品数量 = 取;
        背包插入(主角, 件, 取);
        栏移除(栏, it, r.物品名, 取);
        剩 -= 取; 总数量 += 取; 记逐项(派, '储藏点请求', r.物品名, 取, '成功', '');
      } else {
        for (let i = 0; i < 栏.length && 剩 > 0; i++) {
          const it = 栏[i];
          if (!it || it.物品名 !== r.物品名) continue;
          const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
          const 取 = Math.min(现, 剩);
          if (取 <= 0) continue;
          const 件 = JSON.parse(JSON.stringify(it));
          // 按名FIFO的部分转移同样是复制出新件：源带身份时新件必须铸新号（防两件同ID造成身份重复）
          if (取 < 现 && 件身份(it)) { const 新ID = 铸身份令牌(占集); if (!新ID) { 失败('身份源不可用', r); return; } 件._实例ID = 新ID; if (件独立(it)) 件._独立堆叠 = true; }
          件.物品数量 = 取;
          背包插入(主角, 件, 取);
          栏移除(栏, it, r.物品名, 取);
          剩 -= 取; 总数量 += 取; 记逐项(派, '储藏点请求', r.物品名, 取, '成功', '');
          i--; // 移除后数组收缩：下一同名字条落到当前下标，防漏取却报成功
        }
      }
    }
    记结果(顶层, '储藏点结果', 终局结果(派, '储藏点请求'));
    逐项收尾对账(派, '储藏点请求', 列表, ''); // 提交期若中断（异常侧在 处理操作序列 补记）按实际前缀与未执行尾部如实反馈
    记日志(顶层, '储藏取回', 列表[0]?.物品名 || '', 总数量, 名, '成功');
    派.储藏点请求 = null;
  }
}
function 交接方名(请求) {
  const 名 = 值 => typeof 值 === 'string' ? 值.trim() : '';
  return { 交出: 名(请求?.交出方), 接收: 名(请求?.接收方) };
}
function 交接归属(数据, 名) {
  if (名 === '主角') return { 对象: 数据?.主角, 背包键: '背包', 装备键: '装备' };
  const 角色表 = 数据?.角色?.重要角色 || {};
  return { 对象: Object.hasOwn(角色表, 名) ? 角色表[名] : null, 背包键: '角色背包', 装备键: '角色装备' };
}
function 交接来源栏(数据, 名) {
  const 归属 = 交接归属(数据, 名);
  return asArr(归属.对象?.[归属.背包键]?.物品栏);
}
function 交接选择族(名) { return '赠予请求|' + JSON.stringify(名); }
function 仅同步赠予回执(真, 副) {
  const 真顶 = 真.顶层 || (真.顶层 = {}), 副顶 = 副?.顶层 || {};
  const 真派 = 真顶._派生 || (真顶._派生 = {}), 副派 = 副顶._派生 || {};
  // 失败副本不得覆盖主角/同伴库存；只提交结果、逐项回执、结果身份、日志和请求清理。
  for (const k of ['赠予结果', '逐项回执', '结果回执ID', '物品操作日志', '日志序号']) {
    if (Object.prototype.hasOwnProperty.call(副派, k)) 真派[k] = 克隆(副派[k]);
  }
  真派.赠予请求 = null;
}
function 克隆赠予冻结引用(源数据, 副本) {
  if (!同轮冻结选择) return null;
  const 表 = new Map(同轮冻结选择);
  for (const [键, 冻] of 同轮冻结选择) {
    if (!冻?.交出方 || !冻.件) continue;
    const 下标 = 交接来源栏(源数据, 冻.交出方).indexOf(冻.件);
    const 对应 = 下标 >= 0 ? 交接来源栏(副本, 冻.交出方)[下标] : null;
    表.set(键, { ...冻, 件: 对应 || 冻.件 });
  }
  return 表;
}
function 处理赠予请求(数据) {
  const 请求 = 数据?.顶层?._派生?.赠予请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const { 交出, 接收 } = 交接方名(请求);
  let 副本;
  try { 副本 = 克隆(数据) || {}; } catch (e) { throw new Error('赠予请求副本克隆失败：' + String((e && e.message) || e)); }
  const 原件 = new Map();
  for (const 名 of [交出, 接收]) {
    const 副栏 = 交接来源栏(副本, 名);
    交接来源栏(数据, 名).forEach((件, i) => 原件.set(副栏[i], 件));
  }
  const 跟随 = 跟随同行装备副本(数据, 副本, 接收);
  const 外层冻结 = 同轮冻结选择;
  同轮冻结选择 = 克隆赠予冻结引用(数据, 副本);
  try { 处理赠予请求_本(副本); } finally { 同轮冻结选择 = 外层冻结; }
  if (副本?.顶层?._派生?.赠予结果 === '成功') {
    for (const 名 of [交出, 接收]) {
      const 真 = 交接归属(数据, 名), 副 = 交接归属(副本, 名);
      const 包 = 真.对象[真.背包键] || (真.对象[真.背包键] = {});
      包.物品栏 = 副.对象[副.背包键].物品栏.map(件 => 就地同步(原件.get(件), 件));
      if (Array.isArray(副.对象.角色目击物品))
        真.对象.角色目击物品 = 就地同步(真.对象.角色目击物品, 副.对象.角色目击物品);
    }
    跟随();
  }
  仅同步赠予回执(数据, 副本);
}
function 处理赠予请求_本(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.赠予请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const { 交出, 接收 } = 交接方名(请求);
  const 来源 = 交接归属(数据, 交出), 去向 = 交接归属(数据, 接收);
  const 日志目标 = 交出 + ' → ' + 接收;
  const 列表 = Array.isArray(请求.物品) ? 请求.物品 : [];
  const 失败 = (原因, r = null) => {
    记结果(顶层, '赠予结果', 原因 + '（整笔未执行）');
    记日志(顶层, '赠予', r?.物品名 || '', r ? Number(r.数量) || 0 : null, 日志目标, 原因);
    记逐项(派, '赠予请求', r?.物品名 || '', r ? Number(r.数量) || 0 : null, '失败', 原因);
    记未执行(派, '赠予请求', 列表, r, r?.物品名); // 原机制：任一预检项失败即整笔不执行，其余项按「未执行」登记
    派.赠予请求 = null;
  };
  if (!交出 || !接收 || 交出 === 接收) { 失败('交接双方无效'); return; }
  if (!来源.对象 || !去向.对象) { 失败('交接角色不存在'); return; }
  if (!列表.length) { 失败('物品不存在'); return; }
  for (const [归属, 文] of [[来源, '来源背包格式异常'], [去向, '目标背包格式异常']]) {
    const 包 = 归属.对象[归属.背包键];
    if (包 != null && (!是普通对象(包) || (包.物品栏 != null && !Array.isArray(包.物品栏)))) { 失败(文); return; }
  }
  const 出包 = { 背包: 来源.对象[来源.背包键], 装备: 来源.对象[来源.装备键] };
  // 先整体预演校验：数量正整数、序号精确条目、按名聚合足量、FIFO 不连坐半成品、同名不得混用序号/按名
  const 序号名 = new Set(), 名名 = new Set();
  const 按名需 = new Map(), 按序号需 = new Map(), 按ID需 = new Map(), 序号引用 = new Map();
  for (const r of 列表) {
    if (!r || !r.物品名) { 失败('物品不存在', r); return; }
    const 数 = Number(r.数量) || 0;
    if (!Number.isInteger(数) || 数 < 1) { 失败('数量非法', r); return; }
    const 判引 = 引用类型判定(r.实例ID);
    if (判引.种类 === '非法') { 失败('实例ID非法（只接受字符串或null）', r); return; }
    if (判引.种类 === '身份') {
      // 带实例ID：只按身份在背包内唯一定位（0/多命中、名称不符一律明确失败，不回落序号/按名）
      const 位 = 按身份在候选(背包候选(出包), r.物品名, 判引.值);
      if (位.状态 !== '命中') { 失败(引用失败文(位.状态), r); return; }
      if (位.件.制作专属) { 失败('制作中物品不可赠予', r); return; }
      const 可I = 位.件.是否堆叠 ? (Number(位.件.物品数量) || 0) : 1;
      if (可I < 数) { 失败('数量不足', { 物品名: r.物品名, 数量: 数 - 可I }); return; }
      按ID需.set('ID:' + 判引.值, (按ID需.get('ID:' + 判引.值) || 0) + 数);
      序号引用.set('ID:' + 判引.值, 位.件);
      序号名.add(r.物品名);
      continue;
    }
    if (r.序号 !== null && r.序号 !== undefined) {
      序号名.add(r.物品名);
      const 键 = r.物品名 + '@' + Number(r.序号);
      按序号需.set(键, (按序号需.get(键) || 0) + 数);
    } else {
      名名.add(r.物品名);
      按名需.set(r.物品名, (按名需.get(r.物品名) || 0) + 数);
    }
  }
  for (const n of 名名) if (序号名.has(n)) { 失败('物品重复', { 物品名: n, 数量: 1 }); return; }
  for (const [键I, 需I] of 按ID需) {
    const itI = 序号引用.get(键I);
    const 可I = (itI && itI.是否堆叠) ? (Number(itI.物品数量) || 0) : (itI ? 1 : 0);
    if (可I < 需I) { 失败('数量不足', { 物品名: itI ? itI.物品名 : '', 数量: 需I - 可I }); return; }
  }
  for (const [键, 需] of 按序号需) {
    const at = 键.lastIndexOf('@'), n = 键.slice(0, at), idx = 键.slice(at + 1);
    const 解 = 解析序号选择(出包, 交接选择族(交出), n, Number(idx));
    if (解.状态 === '捕获缺失') { 失败('定位已过期（捕获时该序号无此物品）', { 物品名: n, 数量: 需 }); return; }
    if (解.状态 === '已离开背包') { 失败('定位已过期（物品已离开背包）', { 物品名: n, 数量: 需 }); return; }
    const it = 解.件;
    if (!it) { 失败('物品不存在', { 物品名: n, 数量: 需 }); return; }
    if (it.制作专属) { 失败('制作中物品不可赠予', { 物品名: n, 数量: 需 }); return; }
    const 可 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
    if (可 < 需) { 失败('数量不足', { 物品名: n, 数量: 需 - 可 }); return; }
    序号引用.set(键, it); // 记住对象引用（防同请求内先删前条导致下标漂移）
  }
  const 超额 = 精确转移超额(序号引用, 按ID需, 按序号需);
  if (超额) { 失败('数量不足', 超额); return; }
  for (const [n, 需] of 按名需) {
    const 找到 = 找物品(出包, n);
    if (!找到.物品) { 失败('物品不存在', { 物品名: n, 数量: 需 }); return; }
    if (找到.位置 !== '背包') { 失败('已装备物品请先卸下', { 物品名: n, 数量: 需 }); return; }
    const 预演 = 背包按名预演(出包, n, 需); // 一次全扫替代 背包持有数量+背包FIFO触及半成品
    if (预演.总数 < 需) { 失败('数量不足', { 物品名: n, 数量: 需 - (预演.总数 || 0) }); return; }
    if (预演.触半成品) { 失败('制作中物品不可赠予', { 物品名: n, 数量: 需 }); return; }
  }
  const 入包 = 去向.对象[去向.背包键] || (去向.对象[去向.背包键] = {});
  const 栏 = 入包.物品栏 || (入包.物品栏 = []);
  const 目击 = 去向.对象.角色目击物品;
  const 原持有名称 = new Set(宿主点选候选({ 背包: 入包, 装备: 去向.对象[去向.装备键] }).map(x => x.it.物品名));
  const 已目击名称 = new Set(asArr(目击).map(x => x?.物品名));
  const 交付 = new Map();
  const 已赠逐项 = [];
  const 交付物品 = (件, 数量) => {
    // 明确交接的有身份物品独立落位，后面的归还或使用仍可按原实例定位。
    const 保留身份 = 件身份(件);
    const 落位 = 保留身份 ? 件 : 栏插入(栏, 件, 数量);
    if (保留身份) {
      if (件.是否堆叠) 件._独立堆叠 = true;
      栏.push(件);
    }
    const 按名 = 交付.get(件.物品名) || new Map();
    按名.set(落位, (按名.get(落位) || 0) + 数量);
    交付.set(件.物品名, 按名);
    已赠逐项.push({ 物品名: 件.物品名, 数量 });
  };
  const 来源目击 = 来源.对象.角色目击物品;
  const 耗尽目击 = new Set();
  const 记出库 = (件, 数量) => {
    const 身份 = 件身份(件);
    const 名称唯一 = 宿主点选候选(出包).filter(x => x.it.物品名 === 件.物品名).length === 1;
    for (const 观察 of asArr(来源目击)) {
      if (观察?.置信度 !== '确认' || 观察.物品名 !== 件.物品名) continue;
      if (观察.实例ID ? 观察.实例ID !== 身份 : !名称唯一) continue;
      观察.数量 = Math.max(0, (Number(观察.数量) || 0) - 数量);
      if (观察.数量 === 0) 耗尽目击.add(观察);
    }
  };
  let 总数量 = 0;
  const 占集 = 已占身份集(数据);
  const 背包 = 背包栏(出包); // 循环外只取一次（背包栏每次调用会做数组校验）
  for (const r of 列表) {
    const 数 = Math.floor(Number(r.数量) || 0);
    let 剩 = 数;
        const 判I = 引用类型判定(r.实例ID);
    if (判I.种类 !== '无' || (r.序号 !== null && r.序号 !== undefined)) {
      const it = 判I.种类 === '身份' ? 序号引用.get('ID:' + 判I.值) : 序号引用.get(r.物品名 + '@' + Number(r.序号));
      if (!it) continue;
      const 现件 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
      const 取 = Math.min(现件, 剩);
      if (取 <= 0) continue;
      const 件 = JSON.parse(JSON.stringify(it));
      // 部分赠予＝复制出新件（铸新身份，源保留身份）；整件赠予＝移动（原身份随件走）
      if (取 < 现件) { const 新ID = 铸身份令牌(占集); if (!新ID) { 失败('身份源不可用', r); return; } 件._实例ID = 新ID; if (件独立(it)) 件._独立堆叠 = true; }
      件.物品数量 = 取; 件.是否装备 = false; 件.装备槽位 = null;
      交付物品(件, 取);
      记出库(it, 取);
      移除物品(出包, r.物品名, it, '背包', null, 取);
      剩 -= 取; 总数量 += 取;
    } else {
      for (let i = 0; i < 背包.length && 剩 > 0; i++) {
        const it = 背包[i];
        if (!it || it.物品名 !== r.物品名) continue;
        const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
        const 取 = Math.min(现, 剩);
        if (取 <= 0) continue;
        const 件 = JSON.parse(JSON.stringify(it));
        // 按名FIFO的部分转移同样是复制出新件：源带身份时新件必须铸新号（防两件同ID造成身份重复）
        if (取 < 现 && 件身份(it)) { const 新ID = 铸身份令牌(占集); if (!新ID) { 失败('身份源不可用', r); return; } 件._实例ID = 新ID; if (件独立(it)) 件._独立堆叠 = true; }
        件.物品数量 = 取; 件.是否装备 = false; 件.装备槽位 = null;
        交付物品(件, 取);
        记出库(it, 取);
        移除物品(出包, r.物品名, it, '背包', null, 取);
        剩 -= 取; 总数量 += 取;
        i--; // 移除后数组收缩：下一同名字条落到当前下标，防漏赠却报成功
      }
    }
  }
  if (Array.isArray(来源目击)) {
    for (let i = 来源目击.length - 1; i >= 0; i--) {
      if (耗尽目击.has(来源目击[i])) 来源目击.splice(i, 1);
    }
  }
  for (const { 物品名, 数量 } of 已赠逐项) 记逐项(派, '赠予请求', 物品名, 数量, '成功', '');
  if (Array.isArray(目击)) for (const [物品名, 条目] of 交付) {
    // 目击表按名取证；已有同名实物或旧观察时，无法把新交付绑定到唯一的一项。
    if (原持有名称.has(物品名) || 已目击名称.has(物品名) || 条目.size !== 1) continue;
    const [件, 数量] = 条目.entries().next().value;
    目击.push({
      物品名, 数量, ...(件身份(件) ? { 实例ID: 件身份(件) } : {}), 外观与状态: [件.物品描述, 件.物品状态].filter(Boolean).join('；'),
      得知场景: String(顶层.地点 || ''), 得知时间: String(顶层.时间 || ''),
      来源: '目击', 置信度: '确认',
    });
  }
  记结果(顶层, '赠予结果', 终局结果(派, '赠予请求'));
    逐项收尾对账(派, '赠予请求', 列表, ''); // 提交期若中断（异常侧在 处理操作序列 补记）按实际前缀与未执行尾部如实反馈
  记日志(顶层, '赠予', 列表[0]?.物品名 || '', 总数量, 日志目标, '成功');
  派.赠予请求 = null;
}
// 设备开关请求：开启/关闭耗能设备、更换电池
function 处理设备请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.设备开关请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const 物品栏 = 背包栏(主角);
  // 开关/换电池对象：设备在 装备槽 或 背包（背包中设备=未启用，仅可维护换电池）
  const 找设备 = 名 => (主角.装备?.装备槽位 || []).concat(背包栏(主角)).find(e => e?.物品名 === 名 && e?.电器专属);
  const 点设 = 解析点选行(主角, '设备开关请求', 请求, 宿主点选候选(主角).filter(x => x.位置 !== '服装'), null, '', false);
  if (点设.精确 && 点设.状态 !== '命中') { 记结果(顶层, '设备状态结果', 引用失败文(点设.状态)); 派.设备开关请求 = null; return; }
  const 设备 = 点设.精确 ? 点设.件 : 找设备(请求.物品名);
  if (!设备) { 记结果(顶层, '设备状态结果', '物品不存在'); 派.设备开关请求 = null; return; }
  if (!设备.电器专属) { 记结果(顶层, '设备状态结果', '非耗能设备'); 派.设备开关请求 = null; return; }
  const 电 = 设备.电器专属;
  // 未命中已知操作（开启/关闭/换电池/装入设备）：写显式结果，防前端一直显示上一条结论
  if (!['开启', '关闭', '换电池', '装入设备'].includes(String(请求.操作))) {
    记结果(顶层, '设备状态结果', '未知操作');
    派.设备开关请求 = null;
    return;
  }
  const 在槽 = (主角.装备?.装备槽位 || []).some(e => e === 设备);
  if (请求.操作 === '开启') {
    if (!在槽) { 记结果(顶层, '设备状态结果', '不在装备槽'); 派.设备开关请求 = null; return; }
    if (电.是否开启) 记结果(顶层, '设备状态结果', '开启中');
    else if ((Number(电.当前电量) || 0) <= 0) 记结果(顶层, '设备状态结果', '电池电量耗尽');
    else { 电.是否开启 = true; 记结果(顶层, '设备状态结果', '成功'); 记日志(顶层, '设备开启', 请求.物品名, null, null, '成功'); }
  } else if (请求.操作 === '关闭') {
    if (!在槽) { 记结果(顶层, '设备状态结果', '不在装备槽'); 派.设备开关请求 = null; return; }
    if (!电.是否开启) 记结果(顶层, '设备状态结果', '未开启');
    else { 电.是否开启 = false; 记结果(顶层, '设备状态结果', '成功'); 记日志(顶层, '设备关闭', 请求.物品名, null, null, '成功'); }
  } else if (请求.操作 === '换电池') {
    if (电.电源类型 !== '外接电池') { 记结果(顶层, '设备状态结果', '非外接电池设备'); 派.设备开关请求 = null; return; }
    // 同名多条（不同电量不可合并）：优先选 适配规格+有电 中 剩余电量最高 的背包电池；无候选再按同一判据筛槽位（装备/服装槽）
    const 候选 = 背包栏(主角).filter(B => B?.电池专属 && B.物品名 === 请求.电池名 && B.电池专属.电池规格 === 电.适配电池规格 && (Number(B.电池专属.剩余电量) || 0) > 0);
    let 电池 = null, 电池位置 = '无', 电池槽位 = null;
    if (候选.length) {
      电池 = 候选.sort((a, b) => (Number(b.电池专属.剩余电量) || 0) - (Number(a.电池专属.剩余电量) || 0))[0];
      电池位置 = '背包'; 电池槽位 = null;
    } else if (请求.电池名) {
      // 槽位兜底：按「适配规格 + 有电」筛整槽位——按名取首个同名条目时，背包里那颗没电/规格不符会挡住装备/服装槽里可用的那颗
      for (const x of 槽位同名详情(主角, 请求.电池名)) {
        if (x.it?.电池专属 && x.it.电池专属.电池规格 === 电.适配电池规格 && (Number(x.it.电池专属.剩余电量) || 0) > 0) { 电池 = x.it; 电池位置 = x.位置; 电池槽位 = x.槽位; break; }
      }
    }
    if (!电池?.电池专属) { 记结果(顶层, '设备状态结果', '无适配电池'); 派.设备开关请求 = null; return; }
    电.当前电量 = Number(电池.电池专属.剩余电量) || 100; // 换电池：设备电量=电池电量（设备旧电量丢弃）
    电.是否开启 = true; // 换电后默认开启
    if (电池位置 === '背包') 移除物品(主角, 请求.电池名, 电池, '背包', null, 1); // 按选中那颗电池精确扣减（同名多条 FIFO 会扣错条目）
    else 移除物品(主角, 请求.电池名, 电池, 电池位置, 电池槽位, 1);
    记结果(顶层, '设备状态结果', '成功');
    记日志(顶层, '换电池', 请求.物品名, null, 请求.电池名, '成功');
  }
  派.设备开关请求 = null;
}
// 使用待办合并：同操作+同物品名+同部位 → 数量求和（写入端已合并，此处为解析助手写入/异常数据的机械兜底）；非法条目丢弃
function 合并使用待办(数据) {
  const 派 = 数据.顶层?._派生;
  if (!派 || !Array.isArray(派.使用待办)) return;
  const 表 = new Map();
  for (const t of 派.使用待办) {
    if (!t || typeof t !== 'object') continue;
    const 操作 = String(t.操作 ?? '');
    if (操作 !== '食用' && 操作 !== '使用') continue;
    const 名 = String(t.物品名 ?? '').trim();
    const 数量 = Number(t.数量);
    if (!名 || !Number.isFinite(数量) || 数量 <= 0) continue;
    const 部位 = String(t.部位 ?? '').trim();
    const 部位键 = 部位 === '任意' ? '' : 部位;
    const 键 = 操作 + '\u0000' + 名 + '\u0000' + 部位键 + '\u0000' + 待办归属键(t) + '\u0000' + 待办引用ID(t);
    const 有 = 表.get(键);
    if (有) 有.数量 += 数量;
    else 表.set(键, { 操作, 物品名: 名, 数量, 部位: 部位键 || null, 实例ID: (待办引用ID(t) || null), 目标角色: (String(t.目标角色 ?? '').trim() || null), 药品持有者: (String(t.药品持有者 ?? '').trim() || null) });
  }
  派.使用待办 = [...表.values()];
}
// 使用待办消费：结算成功后按 同操作+同物品名+同部位 扣除已结算数量（解析助手清空为主路径，此处为防循环扣除的机械兜底）
// 归属键串＝调用方已解析的「目标／持有者」键（可选）：传了才按归属匹配（同伴请求不消费主角待办、主角请求也不消费同伴待办）；不传＝旧口径（只看 操作+物品名+部位，食用路径沿用）
function 消费使用待办(数据, 操作, 物品名, 数量, 部位, 归属键串, 实例ID = undefined) {
  const 派 = 数据.顶层?._派生;
  // 点选引用：带实例ID的请求只与同ID待办配对（旧无ID请求照旧只消费无ID待办），绝不跨身份错清
  const 现请求 = 操作 === '食用' ? 派?.饮食请求 : 派?.使用请求;
  const 请求ID = (实例ID === undefined) ? (现请求 ? 现请求.实例ID : null) : 实例ID;
  const 判I = 引用类型判定(请求ID);
  const 按ID = 判I.种类 === '身份';
  if (!派 || !Array.isArray(派.使用待办)) return;
  const 部位串 = String(部位 ?? '').trim();
  const 部位键 = 部位串 === '任意' ? '' : 部位串;
  let 剩 = Number(数量) || 0;
  const 归属键 = (归属键串 == null) ? 待办归属键(null) : 归属键串;
  const 候选 = 派.使用待办.filter(t => t && typeof t === 'object' && String(t.操作 ?? '') === 操作 && String(t.物品名 ?? '') === 物品名 && (待办归属键(t) === 归属键) && (按ID ? 待办引用ID(t) === 判I.值 : 待办引用ID(t) === ''));
  // 二级兜底：部位精确匹配不上、但「同操作+同物品名」只有一条待办 → 视为同一条（解析助手漏写部位/改写部位名时，
  // 纯精确匹配会让待办永久残留 → 前端面板与待办注入反复提示、叙事重复描写）
  const 部位命中 = 候选.filter(t => { const t部 = String(t.部位 ?? '').trim(); return (t部 === '任意' ? '' : t部) === 部位键; });
  const 目标 = 部位命中.length ? 部位命中 : (候选.length === 1 ? 候选 : []);
  for (const t of 目标) {
    if (剩 <= 0) break;
    const 减 = Math.min(Number(t.数量) || 0, 剩);
    t.数量 = (Number(t.数量) || 0) - 减;
    剩 -= 减;
  }
  派.使用待办 = 派.使用待办.filter(t => t && typeof t === 'object' && (Number(t.数量) || 0) > 0);
}
// 使用请求：使用带 状态效果专属 的消耗品 / 非食用药物（药物需指定部位；治疗由冷代码按 部位+适用疾病 判定，不匹配只消耗）
// 同伴用药归属：目标角色=效果作用对象、药品持有者=药品从谁的背包扣；两字段都缺失=旧请求（主角自用，原口径与回执逐字不变），
//   只填一项/空串/未找到/同名歧义一律保守失败（零扣药、可见回执）；同伴持有须由目击投影证明可用，未目击不猜、不读未目击背包。
const 主角归属名 = '主角';
const 主角归属令牌 = new Set([主角归属名, '自己', '我']);
function 归属给了(v) { return !(v == null || String(v).trim() === ''); }
function 归一归属名(v) { const t = String(v == null ? '' : v).trim(); return (!t || 主角归属令牌.has(t)) ? '' : t; }
function 待办归属键(t) { return 归一归属名(t && t.目标角色) + '\u0000' + 归一归属名(t && t.药品持有者); }
// 归属名解析：只按「主角令牌 / 角色.重要角色 / 角色.路人角色 的精确键」绑定对象，不做同名猜测、不从正文推断
function 解析使用归属(数据, 原名) {
  const 名 = String(原名 == null ? '' : 原名).trim();
  if (!名) return { 失败: '归属角色名为空' };
  if (主角归属令牌.has(名)) return { 类型: '主角', 名: 主角归属名, 对象: 数据.主角 || {} };
  const 重要 = (数据.角色 && 数据.角色.重要角色) || {};
  const 路人 = (数据.角色 && 数据.角色.路人角色) || {};
  const 命中 = [];
  if (重要[名]) 命中.push({ 表: '重要角色', 对象: 重要[名] });
  if (路人[名]) 命中.push({ 表: '路人角色', 对象: 路人[名] });
  if (!命中.length) return { 失败: '角色未找到：' + 名 };
  if (命中.length > 1) return { 失败: '角色同名歧义（重要角色与路人角色 各有一名「' + 名 + '」）：' + 名 };
  const { 对象, 表 } = 命中[0];
  const 同行 = 表 === '重要角色' && asArr(数据.主角?.同行栏).includes(名);
  return { 类型: '角色', 名, 对象, 表, 同行 };
}
// 持有容器：主角=其背包/装备；同伴=其 角色背包/角色装备（查找/扣减沿用主角同一套公式，只换宿主）
function 归属持有宿主(归属) {
  if (归属.类型 === '主角') return { 容器: 归属.对象 || {}, 角色对象: 归属.对象 || null };
  const r = 归属.对象 || {};
  // 只建内存垫片，绝不把空容器写回存档：未获可访问性证明前不得先建空背包/装备再失败（防全知）
  const 包 = (r.角色背包 && typeof r.角色背包 === 'object') ? r.角色背包 : { 物品栏: [] };
  const 装 = (r.角色装备 && typeof r.角色装备 === 'object') ? r.角色装备 : { 装备槽位: [], 服装槽位: {} };
  return { 容器: { 背包: 包, 装备: 装 }, 角色对象: r };
}
// 目标疾病集合：与状态栏「目击读」同口径三态——未建立视图→全可见；该项未目击/值非法→不可见；已目击→用快照值
function 目标疾病集(归属) {
  const r = 归属.对象 || {};
  if (归属.类型 === '主角') return r.疾病 || {};
  const 真 = r.角色疾病 || {};
  if (归属.同行) return 真;
  const 项 = r.角色状态目击?.疾病;
  if (项?.置信度 !== '确认' || !项.值 || typeof 项.值 !== 'object') return {};
  return Object.fromEntries(Object.entries(项.值).flatMap(([键, 已知])=>{
    const 匹配 = 已知疾病身份(真, 键, 已知);
    return 匹配 ? [[匹配.键, 匹配.病]] : [];
  }));
}
function 已知同伴物品候选(角色对象, 药名) {
  const 表 = 角色对象?.角色目击物品;
  const 已知 = asArr(表).filter(x=>x?.物品名 === 药名 && x.置信度 === '确认');
  if (!已知.length) return [];
  const 容器 = 归属持有宿主({ 类型:'角色', 对象:角色对象 }).容器;
  const 同名 = 宿主点选候选(容器).filter(x=>x.it?.物品名===药名);
  return 同名.filter(({it})=>已知.some(x=>x.实例ID ? x.实例ID === 件身份(it) : 同名.length === 1));
}
function 使用结果文(基文, 归属文) {
  if (!归属文) return 基文;
  return /）$/.test(基文) ? 基文.replace(/）$/, '；' + 归属文 + '）') : 基文 + '（' + 归属文 + '）';
}
function 已知疾病身份(真, 视图键, 观察) {
  if (!观察 || typeof 观察 !== 'object' || Array.isArray(观察)) return null;
  const 键 = typeof 观察._疾病ID === 'string' && 观察._疾病ID ? 观察._疾病ID : 视图键;
  const d = Object.prototype.hasOwnProperty.call(真, 键) ? 真[键] : null;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const 时 = 观察.获得时间;
  if (时 ? 时 !== d.获得时间 : 键 !== 视图键) return null;
  if (观察.疾病名 !== d.疾病名 || 观察.部位 !== d.部位) return null;
  return { 键, 病: d };
}
function 绑定真实疾病(归属, 观察) {
  const r = 归属.对象 || {};
  const 真 = (归属.类型 === '主角') ? (r.疾病 || {}) : (r.角色疾病 || {});
  for (const [键, d] of Object.entries(真)) if (d === 观察) return { 键, 病: d };
  const 值 = r.角色状态目击?.疾病?.值;
  if (值 && typeof 值 === 'object' && !Array.isArray(值)) {
    for (const [键, d] of Object.entries(值)) {
      if (d !== 观察) continue;
      const 绑定 = 已知疾病身份(真, 键, d);
      if (绑定 && ['未治愈', '抑制中'].includes(绑定.病.状态)) return 绑定;
    }
  }
  return { 失败: '目标疾病身份无法确认或已治愈' };
}
function 同步已知疾病(r, 痊愈 = null) {
  const 值 = r?.角色状态目击?.疾病?.值;
  if (!值 || typeof 值 !== 'object' || Array.isArray(值)) return;
  const 真 = r.角色疾病 || {};
  for (const [键, 观察] of Object.entries(值)) {
    const 绑定 = 已知疾病身份(真, 键, 观察);
    if (绑定) {
      观察._疾病ID = 绑定.键;
      for (const 字段 of ['治愈剩余时间', '状态', '治愈方式']) 观察[字段] = 绑定.病[字段];
      if (绑定.病.病情恶化明细) 观察.危急度 = 绑定.病.危急度;
    } else if (痊愈 && 已知疾病身份(痊愈, 键, 观察)) Object.assign(观察, {状态:'已治愈',治愈剩余时间:0});
  }
}
function 同步目击快照(归属, 键, 观察) {
  if (归属.类型 === '主角' || !键) return;
  同步已知疾病(归属.对象);
}
function 处理用掉物品(数据, 请求) {
  const 顶 = 数据.顶层, 派 = 顶._派生;
  const 名 = 请求.物品名, 数量 = Number(请求.数量 ?? 1);
  const 归属 = 解析使用归属(数据, 请求.药品持有者 || '主角');
  const 完成 = 结果 => {
    const 文 = 使用结果文(结果, 归属.类型 === '角色' ? '持有者：' + 归属.名 : '');
    记结果(顶, '使用结果', 文);
    记日志(顶, '使用', 名, 数量, 请求.部位 || null, 文);
    派.使用请求 = null;
  };
  if (归属.失败) return 完成(归属.失败);
  if (!Number.isSafeInteger(数量) || 数量 <= 0) return 完成('数量非法');
  const { 容器 } = 归属持有宿主(归属);
  const 按次 = it => !it.制作专属 && (it.药物专属?.使用次数 != null || it.可使用次数 != null);
  const 可选 = 宿主点选候选(容器).filter(x => x.位置 === '背包' || 按次(x.it));
  const 点 = 解析点选行(容器, '使用请求', 请求, 可选, null, '', false);
  if (点.精确 && 点.状态 !== '命中') return 完成(引用失败文(点.状态));
  const 来源 = (点.精确 ? [点.件] : 可选.map(x => x.it).filter(it => it.物品名 === 名))
    .filter(it => !it.制作专属);
  if (来源.some(按次)) return '按次使用';
  const 可取 = it => it.是否堆叠 ? Math.max(0, Number(it.物品数量) || 0) : 1;
  if (来源.reduce((和, it) => 和 + 可取(it), 0) < 数量) return 完成('物品不存在或数量不足');
  let 余 = 数量;
  for (const it of 来源) {
    if (余 <= 0) break;
    const 取 = Math.min(余, 可取(it));
    if (取 > 0) 移除物品(容器, 名, it, '背包', null, 取);
    余 -= 取;
  }
  消费使用待办(数据, '使用', 名, 数量, 请求.部位, 待办归属键(请求), 请求.实例ID);
  完成('成功');
}
function 处理使用请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.使用请求;
  if (!请求 || typeof 请求 !== 'object') return;
  if (请求.用掉 === true && 处理用掉物品(数据, 请求) !== '按次使用') return;
  const 请求量 = Math.max(1, Math.floor(Number(请求.数量) || 1));
  // —— 归属解析（先于一切副作用）——
  let 目标归属 = { 类型: '主角', 名: 主角归属名, 对象: 主角 };
  let 持有归属 = 目标归属, 归属文 = '';
  const 目标给了 = 归属给了(请求.目标角色), 持有给了 = 归属给了(请求.药品持有者);
  if (目标给了 || 持有给了) {
    let 失败 = '';
    if (目标给了 !== 持有给了) 失败 = '请求缺项（目标角色 与 药品持有者 必须同时填写）';
    if (!失败) {
      const a = 解析使用归属(数据, 请求.目标角色), b = 解析使用归属(数据, 请求.药品持有者);
      if (a.失败) 失败 = '治疗目标无效：' + a.失败;
      else if (b.失败) 失败 = '药品持有者无效：' + b.失败;
      else { 目标归属 = a; 持有归属 = b; }
    }
    if (失败) {
      记结果(顶层, '使用结果', 失败);
      记日志(顶层, '使用', 请求.物品名, 请求量, (请求.部位 || null), 失败);
      派.使用请求 = null;
      return; // 归属不可证：零扣药、不消费待办（玩家点击意图保留，可改填写法重试）
    }
    归属文 = '目标：' + 目标归属.名 + '／持有者：' + 持有归属.名;
  }
  // 归属键串＝本请求解析后的「目标／持有者」键（主角统一归一成空串）：主角请求不消费同伴待办，同伴请求也不消费主角待办。
  //   旧请求（两字段都缺）解析出的就是主角键，仍与无归属字段的历史待办逐字匹配（旧口径不变）。
  const 归属键串 = 归一归属名(目标归属.名) + '\u0000' + 归一归属名(持有归属.名);
  // 同伴持有：可访问性证明必须先于任何真实容器读取（只凭目击投影 + 本次请求）——
  // 未获证时「真实存在/不存在/次数型/数量型」的失败文案与副作用完全一致，不泄露未目击背包，也不先建空容器再失败
  const 同伴候选 = 持有归属.类型 === '主角' ? null : 已知同伴物品候选(持有归属.对象, 请求.物品名);
  if (同伴候选) {
    const 可用数量 = 同伴候选.reduce((和, {it})=>和+Math.max(0, Number(it.药物专属?.使用次数 ?? it.可使用次数 ?? it.物品数量)||0),0);
    if (可用数量 < 请求量) {
      const 文 = 使用结果文('同伴背包的该药品未被目击或数量不足（无法证明可用）', 归属文);
      记结果(顶层, '使用结果', 文);
      记日志(顶层, '使用', 请求.物品名, 请求量, (请求.部位 || null), 文);
      派.使用请求 = null;
      return; // 可访问性未获证：零副作用、不消费待办（玩家意图保留，可改填写法重试）
    }
  }
  const 持有壳 = 归属持有宿主(持有归属);
  const 命中宿主 = 持有壳.容器;
  // 可选中：同名多条里首个「无效果/无药/无次数」的条目不得遮挡后面的可生效条目
  // （判据与下方 无可生效效果 出口同源；同名多条都可生效时仍取最先者，次序不变）
  const 能生效 = (it) => (Array.isArray(it.状态效果专属) && it.状态效果专属.length > 0) || it.可使用次数 != null || !!it.药物专属;
  const 点用 = 解析点选行(主角, '使用请求', 请求, 同伴候选 ?? 宿主点选候选(命中宿主), null, '', false);
  if (点用.精确 && 点用.状态 !== '命中') {
    const 文0 = 使用结果文(引用失败文(点用.状态), 归属文);
    记结果(顶层, '使用结果', 文0); 记日志(顶层, '使用', 请求.物品名, 请求量, (请求.部位 || null), 文0);
    消费使用待办(数据, '使用', 请求.物品名, 请求量, (请求.部位 || null), 归属键串, 请求.实例ID);
    派.使用请求 = null; return;
  }
  const 同伴药 = 同伴候选?.find(x=>能生效(x.it)) ?? 同伴候选?.[0];
  const 找到 = 点用.精确 ? { 物品: 点用.件, 位置: 点用.位置, 槽位: 点用.槽位 }
    : 同伴药 ? { 物品: 同伴药.it, 位置: 同伴药.位置, 槽位: 同伴药.槽位 }
      : 找物品可选中(命中宿主, 请求.物品名, 能生效);
  const 物品 = 找到.物品;
  if (!物品) { const 文 = 使用结果文('物品不存在', 归属文); 记结果(顶层, '使用结果', 文); 记日志(顶层, '使用', 请求.物品名, 请求量, (请求.部位 || null), 文); 消费使用待办(数据, '使用', 请求.物品名, 请求量, (请求.部位 || null), 归属键串); 派.使用请求 = null; return; }
  const 效果列表 = 物品.状态效果专属 || [];
  const 药 = 物品.药物专属; // 非食用药物：使用次数/部位/适用疾病均来自 药物专属（旧字段 可使用次数 兼容）
  let 药实例ID = String(物品?._实例ID || 请求.实例ID || '').trim();
  const 次数 = 物品.可使用次数; // 无法计算的消耗类物品（碘伏/风油精等）：AI 生成时给具体次数，使用一次 -1 归零删除
  // 待办部位（单处归一，所有出口复用）：部位未申报时以 药物专属.使用部位 兜底 —— 消费使用待办 为「同操作+同物品名+同部位」精确匹配，
  // 漏写兜底会让待办扣不掉 → 前端面板/待办注入/叙事反复出现同一条（历史缺陷：5 个出口各拼一次、口径不一致）
  const 待办部位 = (请求.部位 || (药 && 药.使用部位) || null);
  if (!效果列表.length && 次数 == null && !药) { const 文 = 使用结果文('无可生效效果', 归属文); 记结果(顶层, '使用结果', 文); 记日志(顶层, '使用', 请求.物品名, 请求量, 待办部位, 文); 消费使用待办(数据, '使用', 请求.物品名, 请求量, 待办部位, 归属键串); 派.使用请求 = null; return; }
  const 数量 = Math.max(1, Math.floor(Number(请求.数量) || 1));
  const 药次数 = 药 ? (药.使用次数 != null ? Number(药.使用次数) : (次数 != null ? Number(次数) : 1)) : null; // 缺省=一次性（用一次即消耗）
  if (药) {
    if (药次数 < 数量) { const 文 = 使用结果文('数量不足', 归属文); 记结果(顶层, '使用结果', 文); 记日志(顶层, '使用', 请求.物品名, 请求量, 待办部位, 文); 消费使用待办(数据, '使用', 请求.物品名, 请求量, 待办部位, 归属键串); 派.使用请求 = null; return; }
  } else if (次数 != null) {
    if ((Number(次数) || 0) < 数量) { const 文 = 使用结果文('数量不足', 归属文); 记结果(顶层, '使用结果', 文); 记日志(顶层, '使用', 请求.物品名, 请求量, 待办部位, 文); 消费使用待办(数据, '使用', 请求.物品名, 请求量, 待办部位, 归属键串); 派.使用请求 = null; return; }
  } else {
    // 同名多条聚合（背包 FIFO + 槽位按堆叠数量计；背包+槽位并存时全部计入）
    const 背包数 = 背包持有数量(命中宿主, 请求.物品名);
    const 槽位 = 槽位同名详情(命中宿主, 请求.物品名);
    const 可用数量 = 点用.精确 ? (物品.是否堆叠 ? (Number(物品.物品数量) || 0) : 1) : 背包数 + 槽位持有数量(命中宿主, 请求.物品名);
    if (可用数量 < 数量) { const 文 = 使用结果文('数量不足', 归属文); 记结果(顶层, '使用结果', 文); 记日志(顶层, '使用', 请求.物品名, 请求量, 待办部位, 文); 消费使用待办(数据, '使用', 请求.物品名, 请求量, 待办部位, 归属键串); 派.使用请求 = null; return; }
  }
  // —— 药物目标预校验（零副作用，先于 应用物品效果/扣减）：观察层决定「是否可治疗」，真对象绑定失败＝快照与现状冲突/缺失/歧义 ——
  let 药观察 = null, 药绑定 = null, 药部位原 = null, 药部位 = null, 药适用 = [];
  if (药) {
    药部位原 = 请求.部位 || 药.使用部位 || null;
    药部位 = 药部位原 === '任意' ? '全身' : 药部位原; // 使用部位="任意"=任意部位可用（同全身匹配口径）
    药适用 = Array.isArray(药.适用疾病) ? 药.适用疾病 : [];
    药观察 = 部位药物匹配({ 疾病: 目标疾病集(目标归属) }, 药部位, 药适用);
    if (药观察) {
      药绑定 = 绑定真实疾病(目标归属, 药观察);
      if (药绑定.失败) {
        const 文 = 使用结果文('使用无效（' + 药绑定.失败 + '）', 归属文);
        记结果(顶层, '使用结果', 文);
        记日志(顶层, '使用', 请求.物品名, 请求量, 待办部位, 文);
        派.使用请求 = null;
        return; // 真实状态无法绑定：零扣药、不消费待办（效果也不应用）
      }
    }
  }
  const 未治病症 = 药 && 目标归属.类型 === '主角' && !药观察
    ? 选择用药未治病症(目标归属, 请求.部位, 药部位原 || 药.使用部位, 药适用) : null;
  if (未治病症 && !药实例ID) {
    药实例ID = 铸身份令牌(已占身份集(数据));
    if (!药实例ID) throw new Error('用药未治通知物品身份源不可用');
    物品._实例ID = 药实例ID;
  }
  // 效果作用对象＝治疗目标（同伴只接受 角色.* 标准目标；旧字段 效果状态 与 角色效果状态 由 应用物品效果 自带兼容）
  const 效果宿主 = 目标归属.对象 || 主角;
  const 效果状态键 = 目标归属.类型 === '主角' ? '效果状态' : '角色效果状态';
  应用物品效果(效果宿主, 物品.物品名 || '', 效果列表, 效果状态键, 目标归属.类型 !== '主角');
  if (药) {
    const 剩 = 药次数 - 数量;
    if (剩 <= 0) 移除物品(命中宿主, 请求.物品名, 物品, 找到.位置, 找到.槽位);
    else {
      if (药.使用次数 != null) 药.使用次数 = 剩;
      if (次数 != null) 物品.可使用次数 = 剩;
    }
  } else if (次数 != null) {
    const 剩 = Number(次数) - 数量;
    if (剩 <= 0) 移除物品(命中宿主, 请求.物品名, 物品, 找到.位置, 找到.槽位);
    else 物品.可使用次数 = 剩;
  } else {
    // 效果型消耗：先精确扣减「效果来源条目」（物品即效果来源），余量再走 背包 FIFO + 槽位
    // （未发生遮挡时物品即首个同名条目，扣减分布与按名 FIFO 逐条一致）
    let 剩 = 数量;
    const 选现 = 物品.是否堆叠 ? (Number(物品.物品数量) || 0) : 1;
    const 选取 = Math.min(选现, 剩);
    if (选取 > 0) { 移除物品(命中宿主, 请求.物品名, 物品, 找到.位置, 找到.槽位, 选取); 剩 -= 选取; }
    if (剩 > 0) {
      const 扣 = 背包扣减(命中宿主, 请求.物品名, 剩);
      剩 -= 扣;
      if (剩 > 0) {
        for (const x of 槽位同名详情(命中宿主, 请求.物品名)) { // 背包不足部分从槽位整件/堆叠精确扣
          if (剩 <= 0) break;
          const 现 = x.it.是否堆叠 ? (Number(x.it.物品数量) || 0) : 1;
          const 取 = Math.min(现, 剩);
          if (取 <= 0) continue;
          移除物品(命中宿主, 请求.物品名, x.it, x.位置, x.槽位, 取);
          剩 -= 取;
        }
      }
    }
  }
  // —— 药物疗效判定：部位 + 适用疾病 匹配 → 治疗/缓解；不匹配 → 只消耗不治疗（疾病集合按目标角色：主角=自身；同伴=目击投影同口径）——
  const 日志目标 = 归属文 ? (目标归属.名 + (待办部位 ? '（' + 待办部位 + '）' : '')) : 待办部位;
  if (药) {
    if (药观察) {
      if (药.治疗方式 === '暂时抑制') {
        const 真病 = 药绑定.病;
        抑制疾病(真病);
        同步目击快照(目标归属, 药绑定.键, 药观察);
        记结果(顶层, '使用结果', 使用结果文('成功（暂时抑制）', 归属文));
        记日志(顶层, '使用', 请求.物品名, 数量, 日志目标, '成功（暂时抑制）');
      } else {
        // 实际治疗必须落在目标角色的真疾病对象上（观察层只决定可治疗资格，独立快照不得被当病写入）
        const 真病 = 药绑定.病;
        真病.状态 = '治愈中';
        真病.治愈方式 = '药物治疗';
        应用疾病治疗状态(真病, 效果宿主[效果状态键], 药绑定.键);
        疾病初始化({ [药绑定.键]: 真病 }, 顶层.成就系统?.成就库);
        同步目击快照(目标归属, 药绑定.键, 药观察); // 本次已可见的治疗结果在目击视图/状态栏一致显示（不新增未目击诊断）
        记结果(顶层, '使用结果', 使用结果文('成功', 归属文));
        记日志(顶层, '使用', 请求.物品名, 数量, 日志目标, '成功');
      }
    } else {
      记结果(顶层, '使用结果', 使用结果文('使用无效（' + (药部位原 || '未指定部位') + '无匹配疾病）', 归属文));
      记日志(顶层, '使用', 请求.物品名, 数量, 日志目标, '无效（无匹配疾病）');
    }
  } else {
    记结果(顶层, '使用结果', 使用结果文('成功', 归属文));
    记日志(顶层, '使用', 请求.物品名, 数量, 日志目标, '成功');
  }
  // 使用待办消费兜底：物品已实际消耗的结果（成功/暂时抑制/无效（不匹配仍消耗））→ 扣除对应待办条目，防解析助手漏清空造成循环扣除
  const 已消耗 = 派.使用结果 && 派.使用结果 !== '物品不存在' && 派.使用结果 !== '数量不足' && 派.使用结果 !== '无可生效效果';
  if (未治病症 && 已消耗) {
    const 通知身份 = 记用药未治通知(顶层, 请求.物品名, 未治病症.疾病名, 药实例ID);
    if (!通知身份) throw new Error('用药未治通知事件存储失败');
  }
  if (已消耗) 消费使用待办(数据, '使用', 请求.物品名, 数量, 待办部位, 归属键串);
  派.使用请求 = null;
}
// 药物部位匹配：部位（或全身）上存在 状态=未治愈 且 疾病名/类别 命中 适用疾病 的疾病
function 部位药物匹配(主角, 部位, 适用) {
  if (!部位 || !主角?.疾病) return null;
  const 肢体 = new Set(['左上臂', '右上臂', '左下臂', '右下臂', '左大腿', '右大腿', '左小腿', '右小腿']);
  const 命中 = (目标, 疾病部位) => {
    if (目标 === '全身' || 疾病部位 === '全身') return true;
    if (目标 === '各肢体') return 肢体.has(疾病部位); // "各肢体"= 任一肢体部位命中（总集申报口径；schema 14 部位明细）
    return 目标 === 疾病部位;
  };
  for (const d of Object.values(主角.疾病)) {
    if (!d || !['未治愈', '抑制中'].includes(d.状态)) continue;
    const d部 = String(d.部位 || '');
    if (!命中(部位, d部)) continue; // 指定部位只治该部位（全身病可被任一部位用药命中）
    const 疾病名 = String(d.疾病名 || '');
    if (适用.some(k => 疾病名.includes(String(k)) || String(k).includes(疾病名))) return d;
  }
  return null;
}
const 本轮确认制作 = new WeakMap();
const 本轮明确停工 = new WeakSet();
const 本轮半成品完工 = new WeakMap();

function 叙事制作请求(事件, 键, 请求) {
  if (!请求 || !事件) return false;
  if (事件.叙事制作输入) return 事件.叙事制作输入.some(输入 => 输入.路径.length === 3
    && 输入.路径[0] === '顶层' && 输入.路径[1] === '_派生' && 输入.路径[2] === 键);
  return Array.isArray(事件.动作时点) && !_.isEqual(请求, 事件.旧数据?.顶层?._派生?.[键]);
}

function 取制作半成品(栏, 名) {
  const 匹配 = 栏.filter(it => it?.制作专属 && it.物品名 === 名);
  return { 半成品: 匹配.length === 1 ? 匹配[0] : null, 歧义: 匹配.length > 1 };
}

function 制作推进目标(栏, 延续目标 = null) {
  const 半成品 = 栏.filter(it => it?.制作专属);
  const 可用 = it => !it.制作专属.手动暂停 && !本轮明确停工.has(it);
  if (延续目标 && 半成品.includes(延续目标) && 可用(延续目标)) return 延续目标;
  return 半成品.find(it => it.制作专属.是否在制作 === true && 可用(it)) ?? null;
}

function 制作推进条件(数据, 目标, 轮末 = false) {
  const 状态 = 制作条件状态(数据, 目标.制作专属);
  const 已确认缺口 = 轮末 ? null : 本轮确认制作.get(目标);
  if (!已确认缺口) return 状态;
  const 缺口 = 状态.缺口.filter(因 => !已确认缺口.has(因));
  return { 缺口, 缺火: 状态.缺火 && 缺口.some(因 => 因.startsWith('缺少环境：')) };
}

function 处理制作标记请求(数据, 叙事 = false) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.制作标记请求;
  if (!请求 || typeof 请求 !== 'object') return;
  派.制作标记请求 = null;
  const 回执 = (失败原因 = null) => 记结果(顶层, '制作结果', { 成功: !失败原因, 物品名: 请求.物品名, 失败原因 });
  const 物品栏 = 背包栏(主角);
  const { 半成品, 歧义 } = 取制作半成品(物品栏, 请求.物品名);
  if (!半成品) { 回执(歧义 ? '半成品名称不唯一' : '无半成品'); return; }
  if (typeof 请求.在制作 !== 'boolean') { 回执('制作状态不明确'); return; }
  if (叙事 && 派.制作待办?.物品名 === 请求.物品名) 派.制作待办 = null;
  const 制 = 半成品.制作专属;
  if (请求.在制作) {
    const 其他 = 物品栏.filter(it => it?.制作专属?.是否在制作 === true && it !== 半成品);
    if (!叙事 && 其他.length) { 回执('已有物品在制作'); return; }
    const 工具对应 = 请求.工具对应 ? { ...制.工具对应, ...请求.工具对应 } : 制.工具对应;
    const 缺口 = 制作条件状态(数据, 制, 工具对应).缺口;
    if (!叙事 && 缺口.length) { 回执(缺口[0]); return; }
    if (叙事) {
      本轮确认制作.set(半成品, new Set(缺口));
      for (const it of 其他) {
        it.制作专属.是否在制作 = false;
        本轮确认制作.delete(it);
        本轮明确停工.add(it);
      }
    }
    本轮明确停工.delete(半成品);
    if (工具对应) 制.工具对应 = 工具对应;
    制.是否在制作 = true;
    制.手动暂停 = false;
    const 标签 = asArr(顶层.行动标签);
    if (!标签.includes('制作')) 顶层.行动标签 = [...标签, '制作'];
  } else {
    本轮确认制作.delete(半成品);
    本轮明确停工.add(半成品);
    制.是否在制作 = false;
    if (!叙事) 制.手动暂停 = true;
    if (!物品栏.some(it => it?.制作专属?.是否在制作 === true)) {
      顶层.行动标签 = asArr(顶层.行动标签).filter(tag => tag !== '制作');
    }
  }
  回执();
  记日志(顶层, '制作标记', 请求.物品名, null, null, 请求.在制作 ? '开始' : '暂停');
}
function 规划制作材料(主角, 材料) {
  const 需求 = new Map(), 扣料 = [];
  let 总质量 = 0, 质量缺项 = false;
  for (const 项 of 材料) {
    if (!项?.物品名) return { 失败: '材料不足' };
    const 用重量 = 项.公斤 != null, 值 = Number(用重量 ? 项.公斤 : 项.数量);
    if (!(值 > 0) || !Number.isFinite(值) || !用重量 && !Number.isSafeInteger(值)) return { 失败: '材料不足' };
    if (项.来源 === '环境') {
      if (用重量) 总质量 += 值;
      else 质量缺项 = true;
      continue;
    }
    const 合计 = 需求.get(项.物品名) ?? { 件: 0, 公斤: 0 };
    合计[用重量 ? '公斤' : '件'] += 值;
    需求.set(项.物品名, 合计);
  }
  for (const [名, 合计] of 需求) {
    let 待扣件数 = 合计.件, 待扣重量 = 合计.公斤;
    const 匹配 = [...背包栏(主角).filter(it => it?.物品名 === 名).map(it => ({ it, 位置: '背包', 槽位: null })), ...槽位同名详情(主角, 名)];
    const 库存 = 匹配.filter(({ it }) => it && !it.制作专属).map(位 => {
      const { it } = 位;
      const 件数 = Math.max(0, Math.floor(Number(it.物品数量 ?? 1) || 0));
      const 质量 = Number(it.物品质量);
      return { ...位, 件数, 初始件数: 件数, 单件质量: Number.isFinite(质量) ? Math.max(0, 质量) : 0, 余料质量: 0 };
    });
    for (const 条 of 库存) {
      if (待扣件数 <= 0) break;
      const 数 = Math.min(条.件数, 待扣件数);
      条.件数 -= 数;
      待扣件数 -= 数;
      总质量 += 数 * 条.单件质量;
      if (数 > 0 && 条.单件质量 === 0) 质量缺项 = true;
    }
    for (const 条 of 库存) {
      if (!(待扣重量 > 0)) break;
      if (!(条.单件质量 > 0) || !条.件数) continue;
      const 全重 = 条.件数 * 条.单件质量;
      const 消耗 = Math.min(全重, 待扣重量);
      const 剩余 = 全重 - 消耗;
      const 余件 = 剩余 / 条.单件质量, 近整数 = Math.round(余件);
      const 可整除 = Math.abs(余件 - 近整数) < 1e-10;
      条.件数 = 可整除 ? 近整数 : Math.floor(余件);
      条.余料质量 = 可整除 ? 0 : 剩余 - 条.件数 * 条.单件质量;
      待扣重量 -= 消耗;
      总质量 += 消耗;
    }
    if (待扣件数 > 0 || 待扣重量 > 合计.公斤 * 1e-10) {
      return { 失败: 匹配.some(({ it }) => it?.制作专属) ? '材料不足（在制半成品不可作为材料）' : '材料不足' };
    }
    扣料.push(...库存.filter(条 => 条.件数 !== 条.初始件数 || 条.余料质量 > 0));
  }
  return { 扣料, 总质量, 质量缺项 };
}

function 改余料质量(件, 质量, 单件质量) {
  件.物品质量 = 质量;
  const 比例 = 质量 / 单件质量;
  for (const [组, 键] of [['食物专属', '食物热量'], ['食物专属', '食物水分'], ['燃料专属', '可燃烧时间'], ['纯铜专属', '纯铜克数']]) {
    if (Number.isFinite(件[组]?.[键])) 件[组][键] *= 比例;
  }
}

function 提交制作扣料(数据, 计划) {
  const 主角 = 数据.主角;
  const 分料 = 计划.filter(条 => 条.件数 > 0 && 条.余料质量 > 0);
  const 占集 = 分料.length ? 已占身份集(数据) : null;
  const 新余料 = 分料.map(条 => {
    const 件 = _.cloneDeep(条.it);
    Object.assign(件, { _实例ID: 铸身份令牌(占集), 物品数量: 1, 是否装备: false, 装备槽位: null });
    改余料质量(件, 条.余料质量, 条.单件质量);
    return 件;
  });
  for (const 条 of 计划) {
    const { it, 件数, 余料质量, 单件质量 } = 条;
    if (余料质量 > 0 && 件数 === 0) {
      it.物品数量 = 1;
      改余料质量(it, 余料质量, 单件质量);
    } else if (件数 === 0) {
      if (条.位置 === '背包') 背包移除(主角, it);
      else 移除物品(主角, it.物品名, it, 条.位置, 条.槽位, 条.初始件数);
    } else {
      it.物品数量 = 件数;
    }
  }
  for (const 件 of 新余料) 背包插入(主角, 件, 1);
}

function 处理轮末制作(数据) {
  const 派 = 数据.顶层?._派生;
  if (Number.isFinite(派?.制作请求?.轮末剩余分钟)) {
    if (数据.主角?.生命状态 === '存活' && Number(数据.主角.健康) > 0) 处理制作请求(数据, true);
    else 派.制作请求 = null;
  }
  本轮半成品完工.delete(数据);
  清不满足的制作标记(数据, false, true);
  for (const it of asArr(数据.主角?.背包?.物品栏)) {
    本轮确认制作.delete(it);
    本轮明确停工.delete(it);
  }
  const 标签 = 数据.顶层?.行动标签;
  if (hasTag(标签, '制作') && !asArr(数据.主角?.背包?.物品栏).some(it => it?.制作专属?.是否在制作)) {
    数据.顶层.行动标签 = 标签.filter(tag => tag !== '制作');
  }
}

function 处理制作请求(数据, 轮末 = false) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.制作请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const 轮末制作 = Number.isFinite(请求.轮末剩余分钟);
  if (轮末制作 && !轮末) return;
  const 物品栏 = 背包栏(主角);
  if (请求.操作 === '取消') {
    const { 半成品, 歧义 } = 取制作半成品(物品栏, 请求.目标物品名);
    if (半成品) { 背包移除(主角, 半成品); 记结果(顶层, '制作结果', { 成功: true, 物品名: 请求.目标物品名, 失败原因: null }); 记日志(顶层, '制作取消', 请求.目标物品名, null, null, '成功'); }
    else 记结果(顶层, '制作结果', { 成功: false, 物品名: 请求.目标物品名, 失败原因: 歧义 ? '半成品名称不唯一' : '无进行中制作' });
    派.制作请求 = null;
    return;
  }
  // 未知操作：显式失败出口（schema 未知值走这里）——绝不默认开工（开工=扣材料、生成半成品）
  if (String(请求.操作) !== '开始') {
    记结果(顶层, '制作结果', { 成功: false, 物品名: 请求.目标物品名, 失败原因: '未知操作（应为 开始/取消）' });
    派.制作请求 = null;
    return;
  }
  if (typeof 请求.目标物品名 !== 'string' || !请求.目标物品名.trim()) {
    记结果(顶层, '制作结果', { 成功: false, 物品名: '', 失败原因: '缺少制作目标' });
    派.制作请求 = null;
    return;
  }
  const 已有 = 取制作半成品(物品栏, 请求.目标物品名);
  const 完工 = 本轮半成品完工.get(数据)?.get(请求.目标物品名);
  if (完工 && 轮末制作 && 请求.轮末剩余分钟 === 0 && !已有.半成品 && !已有.歧义 && !请求.材料?.length) {
    const 件 = 完工.独立 && 完工.实例 && 物品栏.find(it => it?._实例ID === 完工.实例);
    if (件 && 请求.目标物品定义) {
      const 定义 = { ...件, ...请求.目标物品定义 };
      Object.assign(件, 生成制作成品(数据, 件.物品名, 定义, 件.物品质量, null, 完工.实例), { 物品数量: 件.物品数量 });
    }
    派.制作请求 = null;
    return true;
  }
  if (轮末制作 && 请求.轮末剩余分钟 === 0 && 已有.半成品) {
    // 完工单只补成品信息。已登记的半成品仍按本轮各段的实际加工进度判定。
    const 件 = 已有.半成品, 制 = 件.制作专属;
    if (请求.目标物品定义) 制.目标物品定义 = { ...制.目标物品定义, ...请求.目标物品定义 };
    if (Number(制.已用时间) >= Number(制.总时间)) 完成已有半成品(数据, 件);
    else {
      件.物品状态 = '半成品';
      记结果(顶层, '制作结果', { 成功: true, 物品名: 件.物品名, 失败原因: null });
    }
    派.制作请求 = null;
    return;
  }
  if (已有.半成品 || 已有.歧义) {
    记结果(顶层, '制作结果', { 成功: false, 物品名: 请求.目标物品名, 失败原因: 已有.歧义 ? '半成品名称不唯一' : '已有同名半成品' });
    派.制作请求 = null;
    return;
  }
  const 已在制作 = 物品栏.some(it => it?.制作专属?.是否在制作 === true);
  const 材料 = 请求.材料 ?? [];
  if (!Array.isArray(材料) || !材料.length && !轮末制作) {
    记结果(顶层, '制作结果', { 成功: false, 物品名: 请求.目标物品名, 失败原因: '材料不足' });
    派.制作请求 = null;
    return;
  }
  const 计划 = 规划制作材料(主角, 材料);
  if (计划.失败) {
    记结果(顶层, '制作结果', { 成功: false, 物品名: 请求.目标物品名, 失败原因: 计划.失败 });
    派.制作请求 = null;
    return;
  }
  const 所需工具 = asArr(请求.所需工具);
  const 工具对应 = 请求.工具对应 ?? (轮末制作 ? {} : undefined);
  const 总时间 = 轮末制作 ? Math.max(0, 请求.轮末剩余分钟) : Math.max(1, Math.round(Number(请求.总时间) || 1));
  提交制作扣料(数据, 计划.扣料);
  const 成品估重 = Number(请求.目标物品定义?.物品质量);
  const 总质量 = (计划.质量缺项 || !材料.length) && Number.isFinite(成品估重)
    ? Math.max(计划.总质量, 成品估重) : 计划.总质量;
  if (轮末制作 && 总时间 === 0) {
    const 成品 = 生成制作成品(数据, 请求.目标物品名, 请求.目标物品定义, 总质量);
    if (!背包插入(主角, 成品, 1)) throw new Error('制作成品入包失败');
    记结果(顶层, '制作结果', { 成功: true, 物品名: 请求.目标物品名, 失败原因: null });
    记日志(顶层, '制作完成', 请求.目标物品名, null, null, '成功');
    派.制作请求 = null;
    return;
  }
  const 条件 = { 所需工具, 工具对应, 所需环境: 请求.所需环境, 所需设施: 请求.所需设施 };
  const 在制作 = !已在制作 && !战斗中判定(顶层) && !hasTag(顶层.行动标签, '睡眠')
    && !hasTag(顶层.行动标签, '休息') && !制作条件状态(数据, 条件).缺口.length;
  const 半ID = 铸身份令牌(已占身份集(数据));
  物品栏.push({
    物品名: 请求.目标物品名,
    物品类型: '材料',
    物品质量: 总质量,
    物品状态: '半成品',
    物品描述: `未完成的${请求.目标物品名}：工具与环境满足时可用碎片时间继续制作`,
    是否堆叠: false,
    _实例ID: 半ID,
    物品数量: 1,
    制作专属: {
      目标物品名: 请求.目标物品名,
      目标物品定义: (typeof 请求.目标物品定义 === 'object' && 请求.目标物品定义) ? 请求.目标物品定义 : {},
      总时间: 总时间,
      已用时间: 0,
      所需工具,
      ...(工具对应 ? { 工具对应 } : {}),
      所需环境: Array.isArray(请求.所需环境) ? 请求.所需环境.slice() : [],
      所需设施: Array.isArray(请求.所需设施) ? 请求.所需设施.slice() : [],
      是否在制作: 在制作,
      手动暂停: false,
    },
  });
  if (在制作 && !hasTag(顶层.行动标签, '制作')) 顶层.行动标签 = asArr(顶层.行动标签).concat('制作');
  记结果(顶层, '制作结果', { 成功: true, 物品名: 请求.目标物品名, 失败原因: null });
  记日志(顶层, '制作开始', 请求.目标物品名, null, null, '成功');
  派.制作请求 = null;
}
function 清不满足的制作标记(数据, 允许停工通知 = false, 轮末 = false) {
  const 顶 = 数据?.顶层, 主 = 数据?.主角;
  if (!顶 || !主) return;
  const 有制作标签 = hasTag(顶.行动标签, '制作');
  const 栏 = asArr(主.背包?.物品栏);
  const 在制品 = 栏.filter(it => it?.制作专属?.是否在制作 === true);
  let 已停工 = false;
  for (const 目标 of 在制品) {
    const 制 = 目标.制作专属;
    const { 缺口: [停因], 缺火 } = 制作推进条件(数据, 目标, 轮末);
    if (!停因) continue;
    if (允许停工通知 && !缺火 && 有制作标签 && !制.手动暂停 && !战斗中判定(顶)
        && !hasTag(顶.行动标签, '睡眠') && !hasTag(顶.行动标签, '休息')
        && (Number(制.已用时间) || 0) < (Number(制.总时间) || 0)) {
      const 账 = 制作状态账(顶, 目标);
      if (账?.已推进 === true && !账.停工) 记制作停工(顶, 主, 目标, 停因, 账);
    }
    制.是否在制作 = false;
    本轮确认制作.delete(目标);
    本轮明确停工.add(目标);
    已停工 = true;
  }
  if (已停工 && 有制作标签 && !在制品.some(it => it.制作专属.是否在制作 === true)) {
    顶.行动标签 = 顶.行动标签.filter(tag => tag !== '制作');
  }
}
function 生成制作成品(数据, 名, 定义, 质量, 占集 = 已占身份集(数据), 原身份 = null) {
  const 成品质量 = Number(定义?.物品质量);
  const 成品 = { 物品类型: '材料', 物品状态: '成品', 物品描述: '', 是否堆叠: false, ...(定义 || {}),
    物品名: 名, 物品数量: 1, 物品质量: Number.isFinite(成品质量) && 成品质量 > 0 ? 成品质量 : Number(质量) || 0 };
  if (!['武器', '弹药', '装备', '服装', '工具', '食物', '药物', '消耗品', '材料', '特殊'].includes(成品.物品类型)) 成品.物品类型 = '材料';
  delete 成品.制作专属;
  if (成品.物品状态 === '半成品') 成品.物品状态 = '成品';
  成品._实例ID = 原身份 || 铸身份令牌(占集) || '';
  return 成品;
}
function 完成已有半成品(数据, 目标, 补记) {
  const { 顶层, 主角 } = 数据;
  const 制 = 目标.制作专属;
  const 名 = 制.目标物品名 || 目标.物品名;
  const 占集 = 已占身份集(数据);
  if (!件身份(目标)) {
    const 半ID = 铸身份令牌(占集);
    if (半ID) 目标._实例ID = 半ID;
  }
  背包移除(主角, 目标);
  const 定义 = { ...制.目标物品定义, ...补记 };
  const 成品 = 生成制作成品(数据, 名, 定义, 目标.物品质量, 占集);
  const 落袋 = 背包插入(主角, 成品, 1);
  if (!落袋) throw new Error('制作成品入包失败');
  记结果(顶层, '制作结果', { 成功: true, 物品名: 名, 失败原因: null });
  记日志(顶层, '制作完成', 名, null, null, '成功');
  if (!本轮半成品完工.has(数据)) 本轮半成品完工.set(数据, new Map());
  本轮半成品完工.get(数据).set(名, { 实例: 落袋._实例ID, 独立: 落袋 === 成品 });
  // 物品转成品/移除后清对应制作状态（不留孤儿账）
  // 真实落袋确认：背包插入 可能按堆叠规则合并进既有条目（返回承载条目）。
  // 只有承载条目就是本次新成品本身（身份一致）才符合已批准的新成品身份门；否则明确不发并回报，不伪造新 ID。
  if (落袋 !== 成品) {
    console.warn("[冷代码] 制作完成产出被合并进既有堆叠条目，未取得新成品身份，按未发处理：" + String(成品._实例ID || ""));
  } else {
    // 真实回执/日志已生成、新成品已落袋并取得稳定身份才发；失败抛错使整副本不提交
    try { 记制作完成通知(顶层, String(目标._实例ID || ""), String(成品._实例ID || ""), 名); }
    catch (error) { console.warn('[冷代码] 制作完成通知登记失败：', error); }
  }
  清制作状态(顶层, 目标);
  if (顶层._派生?.制作待办?.物品名 === 目标.物品名) 顶层._派生.制作待办 = null;
}
function 结算制作(数据, 分钟, 跳跃中 = false, 战斗中 = false, 延续目标 = null) {
  清不满足的制作标记(数据, 分钟 > 0 && !跳跃中 && !战斗中);
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 物品栏 = 背包栏(主角);
  清扫制作状态(顶层, 主角);
  if (跳跃中 || 战斗中 || hasTag(顶层.行动标签, '睡眠')) return;
  const 有制作标签 = hasTag(顶层.行动标签, '制作');
  const 目标 = 制作推进目标(物品栏, 延续目标);
  if (!目标) return;
  if (!本轮确认制作.has(目标) && (!有制作标签 || hasTag(顶层.行动标签, '休息'))) return;
  const 制 = 目标.制作专属;
  制.是否在制作 = true;
  const 账 = 制作状态账(顶层, 目标);
  const 速度 = 1 + Math.max(-100, (效果加成聚合(主角, '主角.制作速度').percent || 0)) / 100; // 封底 -100%（防负速度倒退已用时间）
  const 推进前 = Number(制.已用时间) || 0;
  制.已用时间 = (Number(制.已用时间) || 0) + Math.max(0, (Number(分钟) || 0) * Math.max(0, 速度));
  // 真实进度增加 = 本次实际推进（恢复只以此成立；重算/失败不恢复）
  if (账 && (Number(制.已用时间) || 0) > 推进前) {
    账.已推进 = true;
    账.已用时间 = Number(制.已用时间) || 0;
    账.停工 = ''; // 真实再次推进 → 解除旧停工状态
  }
  if ((Number(制.已用时间) || 0) >= (Number(制.总时间) || 0)) {
    完成已有半成品(数据, 目标);
  }
}
// 充电恢复开机：手机真实充入电量（数值上升且为正）且持有手机 → 自动开机（无手动开关机）。
// 耗尽自动关机由 小手机综合模块.结算手机 承担；此处只做恢复，未持有/无增电/已是开机态一律不动。
function 充电恢复开机(数据, 旧电量, 新电量) {
  const 旧n = Number(旧电量) || 0, 新n = Number(新电量) || 0;
  if (!(新n > 旧n) || !(新n > 0)) return false;
  const 状态 = 数据 && 数据.顶层 && 数据.顶层.小手机 ? 数据.顶层.小手机.设备状态 : null;
  if (!状态 || typeof 状态 !== 'object') return false;
  if (状态.是否持有手机 !== true || 状态.是否开机 === true) return false;
  状态.是否开机 = true;
  return true;
}
// 充电宝批次供电：同一批次内按「选中宝优先 → 池顺序」逐块接续，每块只按自身速率供电，供时时长取「本批次剩余分钟 / 该宝剩余电量÷耗率 / 目标缺口÷入率」三者最小者；
// 目标实际增电与该宝实际扣电由同一时长推得（不凭空增电、不超扣、不超 100%）。返回 { 目标已满, 宝已耗尽, 使用了, 供分钟 }；池内所有宝有效余量为零即判耗尽（含恰好耗尽）。
// 供分钟=本批次实际供电分钟（多块宝接力累加），供 结算手机 只对未供电分钟结算自然耗电。
// 使用了=本批次最后实际供电的那块：结算侧据此把选中身份改成实际在用的那块，实现「选中宝耗尽后按接力规则用其它宝」。
const 固定供电速率 = 2;
function 充电宝速率(宝) {
  return 宝.充电宝专属.输出功率 === '慢充' ? [1, 0.25] : [2, 0.5];
}
function 充电宝供电顺序(池, 首选) {
  const 列表 = (池 || []).filter(it => it?.充电宝专属 && 件身份(it) && 按身份取宝(池, 件身份(it)) === it);
  return (首选 && 列表.includes(首选)) ? [首选, ...列表.filter(x => x !== 首选)] : 列表;
}

function 充电宝批次供电(主角, 目标, 设备, 池, 分钟, 首选) {
  const 上限 = 100;
  const 读目标 = () => 目标 === '手机' ? (Number(主角.电量) || 0) : (Number(设备.电器专属.当前电量) || 0);
  const 写目标 = v => { if (目标 === '手机') 主角.电量 = v; else 设备.电器专属.当前电量 = v; };
  const 顺序 = 充电宝供电顺序(池, 首选);
  let 剩余 = Math.max(0, Number(分钟) || 0);
  let 目标已满 = false, 使用了 = null;
  let 供分钟 = 0; // 本批次实际供电分钟（多块宝接力累加）：供 结算手机 只对未供电分钟结算待机耗电
  while (剩余 > 1e-9) {
    const 缺口 = 上限 - 读目标();
    if (缺口 <= 1e-6) { 目标已满 = true; break; }
    const 宝 = 顺序.find(it => it?.充电宝专属 && (Number(it.充电宝专属.剩余电量) || 0) > 1e-9);
    if (!宝) break; // 池中已无有电充电宝
    const [入率, 耗率] = 充电宝速率(宝);
    const 宝量 = Number(宝.充电宝专属.剩余电量) || 0;
    const 时长 = Math.min(剩余, 宝量 / 耗率, 缺口 / 入率);
    if (!(时长 > 1e-9)) { 宝.充电宝专属.剩余电量 = 0; break; }
    写目标(Math.min(上限, 读目标() + 时长 * 入率));
    宝.充电宝专属.剩余电量 = Math.max(0, 宝量 - 时长 * 耗率);
    if ((Number(宝.充电宝专属.剩余电量) || 0) <= 1e-9) 宝.充电宝专属.剩余电量 = 0;
    使用了 = 宝;
    剩余 -= 时长;
    供分钟 += 时长;
    if (读目标() >= 上限 - 1e-6) { 目标已满 = true; break; }
  }
  // 恰好耗尽也要当轮判停：单次结算结束时池内所有宝的有效余量均为零才算耗尽（仅本批次时间用尽不算）
  const 尚有电 = 顺序.some(it => (Number(it.充电宝专属.剩余电量) || 0) > 1e-9);
  return { 目标已满, 宝已耗尽: !目标已满 && !尚有电, 使用了, 供分钟 };
}
// 结算设备：开启电器按额定功耗扣电（空电自动关闭）+ 充电宝给手机充电（输出功率分级；空则停止）
// 返回 { 手机供电分钟 }：本批次「手机电源已连接」的分钟数（充电宝=实供累加；固定电源/起始满电=整批）。
// 经同一次 结算手机 调用作为第三个参数传递，不落 stat_data、不给解析助手。
function 结算设备(数据, 分钟) {
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 批次分钟 = Math.max(0, Number(分钟) || 0);
  let 手机供电分钟 = 0;
  // 电器耗电：仅装备槽位中的开启设备（背包中未启用）；充电宝：装备槽+背包均可供电（放兜里充电合理）
  (主角?.装备?.装备槽位 || []).forEach(it => {
    if (!it?.电器专属 || it.电器专属.是否开启 !== true) return;
    const 电 = it.电器专属;
    const 功耗 = Number(电.额定功耗) || 0;
    if (功耗 <= 0) return;
    const 原电量 = Number(电.当前电量) || 0;
    电.当前电量 = Math.max(0, 原电量 - 功耗 * (Number(分钟) || 0) / 60);
    if (电.当前电量 <= 0) {
      电.当前电量 = 0;
      电.是否开启 = false;
      if (原电量 > 0 && 数据.顶层) {
        const 名 = String(it.物品名 || '设备');
        const 文 = /手电|头灯|灯/.test(名) ? 名 + '没电熄灭了。' : 名 + '没电停了。';
        同步记剧情通知事实事件(数据.顶层, '设备断电', '注意：' + 文,
          JSON.stringify(['设备断电', 件身份(it)]));
      }
    }
  });
  const 池 = 充电宝池(主角);
  if (主角.充电中) {
    const 顶层 = 数据.顶层 || (数据.顶层 = {});
    const 目标 = 主角.充电目标 || '手机'; // 充电目标：手机=主角.电量；设备=随身内置电池 当前电量
    // 本批次手机充电标记（供 小手机综合模块.结算手机 判断电源已连接）：只在「本批次确实给手机供了电」或「目标=手机且起始已满」时置 true，
    // 并用 手机供电分钟 记录「已连接的分钟数」（充电宝按实供累加、固定电源/起始满电=整批）——手机侧只对未供电分钟放电；
    // 无有效供电（来源缺失/非法、无有电宝、选中宝身份无法找回、目标不存在）保持 false 且供电分钟 0 → 结算手机 照常执行整批自然耗电
    主角._手机本次充电 = false;
    const 设备 = 查充电设备(主角, 目标);
    const 满电 = 目标 === '手机' ? ((Number(主角.电量) || 0) >= 100) : (!!设备 && (Number(设备.电器专属.当前电量) || 0) >= 100);
    if (目标 !== '手机' && !设备) {
      清充电状态(主角); 记日志(顶层, '充电停止', '', null, 目标, '目标不存在'); // 目标已离开随身物品：自动停充
    } else if (满电) {
      清充电状态(主角); 记日志(顶层, '充电完成', '', null, 目标, '成功'); // 已充满：自动停充，不再消耗充电宝电量
      if (目标 === '手机') { 主角._手机本次充电 = true; 手机供电分钟 = 批次分钟; 记史(顶层, '电量', '充电', 主角.电量); } // 起始已满：电源已连接，本批次不开放电（既有语义）
    } else if (String(主角.充电来源 || '') === '固定电源') {
      // 固定电源：只按固定电源规则 +2%/min 结算；不检测、不消耗任何充电宝（背包里有有电宝也不改来源、不扣宝）
      主角._充电宝实例ID = ''; 主角._充电宝基准 = { 指纹: '', 位置: '' };
      const 增 = (Number(分钟) || 0) * 固定供电速率;
      if (目标 === '手机') { 主角._手机本次充电 = true; 手机供电分钟 = 批次分钟; const 旧电量 = Number(主角.电量) || 0; 主角.电量 = Math.min(100, 旧电量 + 增); 记史(顶层, '电量', '充电', 主角.电量); 充电恢复开机(数据, 旧电量, 主角.电量); }
      else 设备.电器专属.当前电量 = Math.min(100, (Number(设备.电器专属.当前电量) || 0) + 增);
      if (Number(目标 === '手机' ? 主角.电量 : 设备.电器专属.当前电量) >= 100) {
        清充电状态(主角);
        记日志(顶层, '充电完成', '', null, 目标, '成功');
      }
    } else if (String(主角.充电来源 || '') === '充电宝') {
      const 所有宝 = 池.filter(it => it?.充电宝专属);
      const 记录ID = String(主角._充电宝实例ID || '').trim();
      let 选中 = 记录ID ? 按身份取宝(池, 记录ID) : null;
      let 身份原因 = '';
      const 有电 = 所有宝.some(it => (Number(it.充电宝专属.剩余电量) || 0) > 1e-9);
      if (!记录ID || !选中) {
        清充电状态(主角); 记日志(顶层, '充电停止', '', null, 目标, 身份原因 || '所选充电宝已不在'); // 身份无法确证：明确停充并清基准，不静默改用别的宝
      } else if (!有电) {
        清充电状态(主角); 记日志(顶层, '充电停止', '', null, 目标, 所有宝.length ? '充电宝耗尽' : '无充电宝且非固定电源（充电来源缺失）');
      } else {
        const 旧电量 = Number(主角.电量) || 0;
        const 供 = 充电宝批次供电(主角, 目标, 设备, 池, 分钟, 选中); // 选中宝优先，耗尽后按池顺序接力；每块宝按自身速率供到「批次余时/该宝余量/目标缺口」最小者
        // 本批次确实供了电：电源已连接，但「已连接」只覆盖实际供电的那几分钟（中途耗尽/接力按实供累加）；
        // 剩下未供电的分钟仍由 结算手机 按原待机率放电（不得整批免放电）
        if (目标 === '手机') {
          const 实供 = clamp(Number(供.供分钟) || 0, 0, 批次分钟);
          const 真增 = (Number(主角.电量) || 0) > 旧电量;
          if (实供 > 0 || 真增) { 主角._手机本次充电 = true; 手机供电分钟 = (实供 > 0) ? 实供 : 批次分钟; }
        }
        if (供.使用了) { const 用ID = 宝身份(池, 供.使用了); if (用ID) 主角._充电宝实例ID = 用ID; 写充电宝基准(主角, 供.使用了); } // 基准随电量变化与所在容器更新
        if (目标 === '手机' && (Number(主角.电量) || 0) > 旧电量) { 记史(顶层, '电量', '充电', 主角.电量); 充电恢复开机(数据, 旧电量, 主角.电量); }
        if (供.目标已满) {
          清充电状态(主角); 记日志(顶层, '充电完成', '', null, 目标, '成功'); // 批次中途充满即停段（不再空耗充电宝余量）
        } else if (供.宝已耗尽) {
          清充电状态(主角); 记日志(顶层, '充电停止', '', null, 目标, '充电宝耗尽'); // 全空才停；还有别的有电宝由下一批次接力
        }
      }
    } else {
      // 来源缺失/非法（含旧档漏写与枚举外值）：不推断来源 → 停充并清身份与基准，零增电零扣宝
      清充电状态(主角);
      记日志(顶层, '充电停止', '', null, 目标, '无充电宝且非固定电源（充电来源缺失）');
    }
  }
  return { 手机供电分钟: clamp(手机供电分钟, 0, 批次分钟) };
}

function 处理生火请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.生火请求;
  if (!请求 || typeof 请求 !== 'object' || Array.isArray(请求)) return; // 新格式为对象（旧数组格式直接忽略）
  if (请求.熄灭 === true) {
    派.生火请求 = null;
    const 在火旁 = !派.篝火地点 || !顶层.地点 || 派.篝火地点 === 顶层.地点;
    if (!在火旁 || !有燃篝火(顶层)) { 记结果(顶层, '生火结果', '这里没有燃烧的篝火'); return; }
    清理篝火(顶层);
    记结果(顶层, '生火结果', '成功');
    记日志(顶层, '生火', '篝火', 0, '熄灭', '成功');
    return;
  }
  const 物品栏 = 背包栏(主角);
  const 火堆 = 派.火堆燃料 || (派.火堆燃料 = []);
  const 附环 = Array.isArray(顶层.附加环境) ? 顶层.附加环境 : (顶层.附加环境 = []);
  const 已在燃 = 附环.some(是结构化篝火) || (派.篝火剩余分钟 || 0) > 0;
  const 刚点火 = !已在燃; // 首次生火（非添柴）：点火时间/篝火地点 只在此记录，添柴不覆盖
  // 1. 校验生火物（每次制作火堆必需；已有篝火在燃时添柴可省略生火物）——只校验不消耗
  const 生火物名 = 请求.生火物 || null;
  let 生火物 = null;
  if (生火物名) {
    // 生火物支持 背包+装备槽+服装槽 全槽；同名多条聚合
    const 找生 = [];
    for (const e of 物品栏) if (e && e.物品名 === 生火物名) 找生.push({ it: e, 位置: '背包', 槽: null });
    for (const x of 槽位同名详情(主角, 生火物名)) 找生.push({ it: x.it, 位置: x.位置, 槽: x.槽位 });
    const 总生 = 找生.reduce((s, e) => s + (e.it.是否堆叠 ? (Number(e.it.物品数量) || 0) : 1), 0);
    if (!总生) { 记结果(顶层, '生火结果', '缺少生火物'); 派.生火请求 = null; return; }
    生火物 = (找生.find(e => e.it.生火物专属) || {}).it || null;
    if (!生火物) { 记结果(顶层, '生火结果', '生火物类型不符'); 派.生火请求 = null; return; }
    const 生火消耗 = Number(生火物.生火物专属?.每次生火消耗数量);
    const 需要 = Number.isFinite(生火消耗) ? 生火消耗 : 1; // 0=无耐久（打火机等可重复使用，仅校验不消耗）
    if (总生 < 需要) { 记结果(顶层, '生火结果', '生火物数量不足'); 派.生火请求 = null; return; }
    请求._生火物条目 = 找生; // 供扣减复用
  } else if (!已在燃) {
    记结果(顶层, '生火结果', '缺少生火物'); // 无火无生火物：无法点火
    派.生火请求 = null;
    return;
  }
  // 2. 核算有效燃料总分钟（不扣物）：同名多条 FIFO 逐条按各自 可燃烧时间 聚合；无有效燃料 → 失败且不消耗任何物品
  let 总分钟 = 0;
  const 燃料投入 = [];
  // ★先按「物品名」聚合申报量：同名多条各自从背包头重扫会把同一件重复计价（实有 3 份、申报 2+2 → 火焰 120 分钟）
  const 燃料需求 = new Map();
  for (const r of (请求.燃料 || [])) {
    if (!r || !r.物品名) continue;
    const 量 = Number(r.数量) || 0;
    if (量 <= 0) continue;
    燃料需求.set(r.物品名, (燃料需求.get(r.物品名) || 0) + 量);
  }
  for (const [需求名, 需求量] of 燃料需求) {
    let 剩 = 需求量;
    const 栏 = 背包栏(主角);
    for (let i = 0; i < 栏.length && 剩 > 0; i++) {
      const it = 栏[i];
      if (!it || it.物品名 !== 需求名) continue;
      if (it.制作专属) continue; // 在制半成品不作为燃料（防把半成品当柴烧掉）
      const 单 = Number(it.燃料专属?.可燃烧时间) || 0;
      if (单 <= 0) continue;
      const 现 = it.是否堆叠 ? (Number(it.物品数量) || 0) : 1;
      const 取 = Math.min(现, 剩);
      if (取 <= 0) continue;
      总分钟 += 取 * 单;
      燃料投入.push({ 物品名: it.物品名, 数量: 取, 单分钟: 单, 质量: Number(it.物品质量) || 0, 引用: it });
      剩 -= 取;
    }
  }
  if (总分钟 <= 0) { 记结果(顶层, '生火结果', '缺少燃料'); 派.生火请求 = null; return; }
  // 3. 固定消耗生火物（有有效燃料才消耗；非堆叠生火物用一次即消耗；同名多条聚合）
  if (生火物) {
    const 生火消耗 = Number(生火物.生火物专属?.每次生火消耗数量);
    const 需要 = Number.isFinite(生火消耗) ? 生火消耗 : 1; // 0=无耐久（不消耗、不清除）
    if (需要 > 0) {
      let 剩扣 = 需要;
      const 条目 = Array.isArray(请求._生火物条目) ? 请求._生火物条目 : [];
      for (const e of 条目) {
        if (剩扣 <= 0) break;
        const 现 = e.it.是否堆叠 ? (Number(e.it.物品数量) || 0) : 1;
        const 取 = Math.min(现, 剩扣);
        if (取 > 0) { 移除物品(主角, 生火物名, e.it, e.位置, e.槽, 取); 剩扣 -= 取; }
      }
      if (剩扣 > 0) 背包扣减(主角, 生火物名, 剩扣); // 兜底
    }
  }
  // 4. 燃料投入（按 可燃烧时间 × 数量 加算并转入火堆，脱离背包不可回收；按 FIFO 同序扣减）
  for (const f of 燃料投入) {
    火堆.push({ 物品名: f.物品名, 数量: f.数量, 可燃烧时间: f.单分钟, 物品质量: f.质量 });
    // ★按引用扣减（与计价同一件）：按名 FIFO 会扣到另一件（计价取有 燃料专属 那件、扣减扣第一件 → 烧掉普通枯柴而火堆记它的分钟数）
    if (f.引用) 移除物品(主角, f.物品名, f.引用, '背包', null, f.数量);
    else 背包扣减(主角, f.物品名, f.数量);
  }
  // 5. 点火：燃烧时间加算（可叠加添柴）+ 附加环境补"篝火"条目（受成就 燃料效率 percent 加成）
  派.篝火剩余分钟 = (派.篝火剩余分钟 || 0) + 总分钟 * (1 + (加成聚合(顶层.成就系统?.成就库, '主角.燃料效率').percent || 0) / 100);
  if (刚点火) { 派.点火时间 = 顶层.时间 || ''; 派.篝火地点 = 顶层.地点 || ''; } // 点火瞬间定格，添柴不改
  if (!附环.some(是结构化篝火)) 附环.push(结构化篝火条目());
  记结果(顶层, '生火结果', '成功');
  记日志(顶层, '生火', 生火物名 || (燃料投入[0]?.物品名 || ''), 燃料投入.reduce((s, x) => s + (Number(x.数量) || 0), 0), '篝火', '成功');
  派.生火请求 = null; // 瞬态请求消费后清空
}
// 状态栏即时操作：装备请求（穿上/卸下服装、装备与口罩；不依赖叙事，冷代码直接结算）
const 服装槽位名 = ['口罩', '帽子', '内衬', '外套', '手套', '裤子', '袜子', '鞋子'];
function 处理装备请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.装备请求;
  if (!请求 || typeof 请求 !== 'object') return;
  const 同伴名 = 装备目标同伴名(请求);
  const 同伴 = 同伴名 ? 同行装备角色(数据, 同伴名) : null;
  if (同伴名 && !同伴) {
    记结果(顶层, '装备结果', '目标不存在');
    派.装备请求 = null;
    return;
  }
  const 持有者 = 同伴 ? 归属持有宿主({ 类型: '角色', 对象: 同伴 }).容器 : (数据.主角 || (数据.主角 = {}));
  if (请求.操作 === '口罩失效') {
    派.装备请求 = null;
    const 口罩 = 取佩戴口罩(同伴 ? 同伴.角色装备 : 数据.主角?.装备);
    const 实例ID = String(请求.实例ID || '').trim();
    if (同伴名 && !asArr(数据.主角?.同行栏).includes(同伴名) || !口罩
      || 口罩.物品名 !== 请求.物品名 || (实例ID && 件身份(口罩) !== 实例ID)) {
      记结果(顶层, '装备结果', '找不到正在佩戴的口罩');
      return;
    }
    if (口罩.口罩专属.暴露防护等级 === '高暴露' && 口罩.口罩专属.口罩可用剩余时长 === null) return;
    口罩.口罩专属.暴露防护等级 = '高暴露';
    口罩.口罩专属.口罩可用剩余时长 = null;
    记结果(顶层, '装备结果', '成功');
    记日志(顶层, '装备', 口罩.物品名, 1, 同伴名 || '口罩', '口罩失去防护');
    return;
  }
  const 记录目标 = 槽 => 同伴名 ? 同伴名 + (槽 ? '·' + 槽 : '') : 槽;
  let 回包原件 = null;
  const 装备回包 = 件 => {
    const 回包 = 背包插入(持有者, 件, 1);
    if (回包 === 件) 回包原件 = 件;
  };
  const 装备 = 持有者.装备 || (持有者.装备 = { 服装槽位: {}, 装备槽位: [] });
  const 服装槽 = 装备.服装槽位 || (装备.服装槽位 = {});
  const 装备槽 = 装备.装备槽位 || (装备.装备槽位 = []);
  // 未命中已知操作（装备/卸下）：写显式结果并消费请求，防前端一直显示上一条结论
  if (String(请求.操作) !== '装备' && String(请求.操作) !== '卸下') {
    记结果(顶层, '装备结果', '未知操作（应为 装备/卸下）');
    派.装备请求 = null;
    return;
  }
  // 带 实例ID 时只按身份唯一定位（装上=背包内；卸下=装备槽/服装槽内），0/多命中与名称不符一律明确失败；
  // 无ID时保持既有语义：装上按 序号 精确命中背包（缺省按名取第一条），卸下沿用原按名首个/指定槽位。
  const 点装族 = 同伴 ? 同行装备选择族(同伴名) : '装备请求';
  const 点装 = 解析点选行(持有者, 点装族, 请求, 背包候选(持有者));
  const 点卸 = 解析点选行(持有者, '装备请求', 请求, 宿主点选候选(持有者).filter(x => x.位置 !== '背包'), null, '', false);
  if (请求.操作 === '装备' && 点装.精确 && 点装.状态 !== '命中') { 记结果(顶层, '装备结果', (点装.状态 === '捕获缺失' || 点装.状态 === '已离开背包') ? '定位已过期' : 引用失败文(点装.状态)); 派.装备请求 = null; return; }
  if (请求.操作 === '卸下' && 点卸.精确 && 点卸.状态 !== '命中') { 记结果(顶层, '装备结果', 引用失败文(点卸.状态)); 派.装备请求 = null; return; }
  const it = 点装.精确 ? 点装.件 : 背包精确取(持有者, 请求.物品名, 请求.序号);
  if (请求.操作 === '装备') {
    if (!it) { 记结果(顶层, '装备结果', '物品不存在'); 派.装备请求 = null; return; }
    const 同名已占用 = 装备槽.some(e => e && e !== it && e.物品名 === it.物品名) || Object.values(服装槽).some(e => e && e !== it && e.物品名 === it.物品名);
    if (同名已占用) { 记结果(顶层, '装备结果', '名称冲突'); 派.装备请求 = null; return; } // 全槽位同名唯一：防同槽替换覆盖背包同名物品/双物品歧义
    const 槽 = it.物品类型 === '武器' && !it.口罩专属 ? '装备' : 请求.槽位 || it.装备槽位 || null;
    if (it.口罩专属) {
      // 口罩=专用服装槽：装备栏不能装备口罩；槽位缺省/填 口罩 均归 服装槽位.口罩
      if (槽 && 槽 !== '口罩') { 记结果(顶层, '装备结果', '口罩需用服装槽'); 派.装备请求 = null; return; }
      const 旧 = 服装槽['口罩'];
      if (旧 && 旧 !== it) { 旧.是否装备 = false; 装备回包(旧); }
      it.是否装备 = true;
      服装槽['口罩'] = it;
      背包移除(持有者, it);
    } else if (it.物品类型 === '服装' && 槽 && 服装槽位名.includes(槽)) {
      const 旧 = 服装槽[槽];
      if (旧 && 旧 !== it) { 旧.是否装备 = false; 装备回包(旧); } // 同槽旧衣回背包（槽位仅一件）
      it.是否装备 = true;
      服装槽[槽] = it;
      背包移除(持有者, it);
    } else if ((it.物品类型 === '装备' || it.物品类型 === '武器' || it.物品类型 === '工具') && 槽 === '装备') {
      it.是否装备 = true;
      if (it.物品类型 === '武器') it.装备槽位 = '装备';
      装备槽.push(it); // 装备槽无数量上限（防具/吊坠/手持物/工具/口罩等）
      背包移除(持有者, it);
    } else { 记结果(顶层, '装备结果', (it.物品类型 === '服装' || it.物品类型 === '装备' || it.物品类型 === '武器' || it.物品类型 === '工具') ? '槽位无效' : '非可装备物品'); 派.装备请求 = null; return; }
    记结果(顶层, '装备结果', '成功');
    记日志(顶层, '装备', 请求.物品名, null, 记录目标(槽 || it.装备槽位 || ''), '成功');
  } else if (请求.操作 === '卸下') {
    const 槽 = 请求.槽位;
    let 找到 = false;
    if (点卸.精确 && 点卸.件) {
      // 带实例ID：卸下就是身份命中的那一件（位置由解析给出，不再按名找首个）
      const 旧 = 点卸.件;
      旧.是否装备 = false;
      装备回包(旧);
      if (点卸.位置 === '服装') delete 服装槽[点卸.槽位];
      else { const i = 装备槽.indexOf(旧); if (i >= 0) 装备槽.splice(i, 1); }
      找到 = true;
    } else if (槽 && 槽 !== '装备' && 服装槽[槽] && 服装槽[槽].物品名 === 请求.物品名) {
      const 旧 = 服装槽[槽];
      旧.是否装备 = false;
      装备回包(旧);
      delete 服装槽[槽];
      找到 = true;
    } else {
      const idx = 装备槽.findIndex(e => e && e.物品名 === 请求.物品名);
      if (idx >= 0) {
        const 旧 = 装备槽[idx];
        旧.是否装备 = false;
        装备回包(旧);
        装备槽.splice(idx, 1);
        找到 = true;
      }
    }
    if (!找到) { 记结果(顶层, '装备结果', '未装备'); 派.装备请求 = null; return; }
    记结果(顶层, '装备结果', '成功');
    记日志(顶层, '卸下', 请求.物品名, null, 记录目标(槽 || ''), '成功');
  }
  if (同伴) {
    同伴.角色背包 = 持有者.背包;
    同伴.角色装备 = 持有者.装备;
    if (回包原件) {
      const 栏 = 背包栏(持有者);
      for (const 冻 of 同轮冻结选择?.values() || []) {
        if (冻.同伴名 === 同伴名 && 栏[冻.序号] === 回包原件) 绑定同行新增装备(冻, 回包原件);
      }
    }
  }
  派.装备请求 = null;
}

// 饮食请求（食用/饮水；扣物品 + 补能量/水分 + 过期/感染者肉致病判定）——食用=叙事确认型（状态栏只写 使用待办，解析助手读上下文合并后转本请求），饮水=纯叙事途径；本函数即时结算
/* 环境进食三条根因——
 ①显式申报 0 被 `|| 默认` 吞掉（零热量/零水分反而回血）；②来源同义词只在 schema 归一，事件桥绕过 schema 时回落背包；
 ③防白吃守卫两侧口径不一（主角侧不看食物专属 → 同名非食物误拦；同伴侧只扫角色背包 → 装备/服装槽与跨持有者可白吃）。
 统一为可复用助手：申报数值（容忍 '200kcal'/'2份' 写法）、来源归一、同名**食物**持有判定（全槽位）。 */
function 取申报数(v, 默 = 0) {
  if (v === null || v === undefined || v === '') return 默;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 默;
  const m = String(v).match(/-?\d+(?:\.\d+)?/);
  const n = m ? Number(m[0]) : NaN;
  return Number.isFinite(n) ? n : 默;
}
// 同名的随身食水先用本人库存。现场另取的同类食水按带来源的名称区分。
function 食水持有人(请求) {
  return String(请求?.持有者 || '').trim() || 请求?.目标角色 || '主角';
}
function 食水成数(件) {
  const 余 = Number(件?.食物专属?.剩余成数);
  return Number.isInteger(余) && 余 > 0 && 余 < 10 ? 余 : 10;
}
function 取食水份数(数量) {
  const n = Number(数量);
  return Number.isFinite(n) && n > 0 ? Math.max(1, Math.round(n * 10)) / 10 : 1;
}
function 本餐取用(数据, 请求, 宿主, 条目, 数量, 转化, 今天) {
  const 精确 = 值 => Math.round(值 * 1e6) / 1e6;
  let 待取 = Math.round(数量 * 10), 实吃 = 0, 得Cal = 0, 得ml = 0, 过期率 = 0, 感染者肉 = false;
  const 效果 = [];
  for (const 行 of 条目) {
    if (待取 <= 0) break;
    const { it: 件, 位置, 槽位 } = 行;
    const 格 = 食水成数(件), 食 = 件.食物专属 || {};
    const 取 = Math.min(本餐可用(行) * 10, 待取);
    if (!(取 > 0)) continue;
    待取 -= 取;
    const 整件 = Math.floor(取 / 10), 零头 = Math.min(格, 取 % 10);
    const 余格 = 零头 > 0 ? 格 - 零头 : 0;
    实吃 += 整件 * 格 + 零头;
    const 余值 = 值 => 精确((Number(值) || 0) * 余格 / 格);
    const 吃下 = 值 => (Number(值) || 0) * (整件 + (零头 ? 1 : 0)) - 余值(值);
    得Cal += 吃下(食.食物热量) * 转化;
    得ml += 吃下(食.食物水分) * 转化;
    过期率 = Math.max(过期率, 食物过期率(件, 今天));
    感染者肉 ||= 是感染者肉名(件.物品名);
    if (格 === 10 && Array.isArray(件.状态效果专属) && 件.状态效果专属.length)
      效果.push({ 名: 件.物品名, 列表: 件.状态效果专属 });
    const 扣整 = 本餐应扣(行, 整件);
    if (扣整) 移除物品(宿主, 件.物品名, 件, 位置, 槽位, 扣整);
    if (!零头) continue;
    const 需扣 = 本餐应扣(行, 1);
    if (!余格) {
      if (需扣) 移除物品(宿主, 件.物品名, 件, 位置, 槽位, 1);
      continue;
    }
    const 栏 = 背包栏(宿主);
    let 余件 = 件;
    const 有原件 = !行.已空 && 宿主点选候选(宿主).some(x => x.it === 件);
    if (!需扣 || (件.是否堆叠 && 件.物品数量 > 1)) {
      余件 = _.cloneDeep(件);
      if (需扣) 件.物品数量 -= 1;
      const 原ID = 件身份(件);
      if (有原件 || !原ID) {
        const 新ID = 铸身份令牌(已占身份集(数据));
        if (有原件 && 新ID) {
          件._实例ID = 新ID;
          const 目击 = 数据.角色?.重要角色?.[食水持有人(请求)]?.角色目击物品;
          const 旧 = asArr(目击).find(v => v.物品名 === 件.物品名 && v.置信度 === '确认' && (!v.实例ID || v.实例ID === 原ID));
          if (!原ID) 余件._实例ID = 铸身份令牌(已占身份集(数据));
          if (旧) {
            旧.实例ID = 件身份(余件);
            旧.数量 = 1;
            目击.push({ ...旧, 实例ID: 新ID, 数量: 件.物品数量 });
          }
        } else 余件._实例ID = 新ID;
      }
      栏.splice(Math.max(0, 栏.indexOf(件)), 0, 余件);
    }
    余件.物品数量 = 1;
    余件.是否堆叠 = false;
    余件._独立堆叠 = true;
    余件.物品质量 = 余值(件.物品质量);
    if (/^(?:未开封|未拆封|密封完好|包装完好|未开启|全新未开封)$/.test(余件.物品状态)) 余件.物品状态 = '已开封';
    const 原期 = 时间基准ms(食.食物保质期);
    const 上限 = 今天 + 3 * 86400000;
    const 期 = Number.isFinite(上限) && (!Number.isFinite(原期) || 原期 > 上限) ? 格式化(上限) : 食.食物保质期;
    余件.食物专属 = { ...食, 食物热量: 余值(食.食物热量), 食物水分: 余值(食.食物水分), 剩余成数: 余格, 食物保质期: 期 };
  }
  return { 实吃: 实吃 / 10, 得Cal: 精确(得Cal), 得ml: 精确(得ml), 过期率, 感染者肉, 效果 };
}
function 本轮食水扣量(旧, 新, 请求组, 已扣 = []) {
  const 人选 = new Map();
  for (const 请求 of 请求组) {
    if (!请求?.物品名 && !请求?.实例ID) continue;
    const 人 = 食水持有人(请求);
    if (!人选.has(人)) 人选.set(人, []);
    人选.get(人).push(请求);
  }
  const 转入 = new Map();
  function 其他容器新增(人, 件, 定义) {
    const 键 = JSON.stringify([人, 定义]);
    if (转入.has(键)) return 键;
    const 计数 = d => {
      let 数 = 0;
      const 收 = it => {
        if (it?.物品名 === 件.物品名 && 物品同定义S(it) === 定义) 数 += Number(it.物品数量 ?? 1) || 0;
      };
      const 查 = (宿主, 本人) => {
        for (const x of 宿主点选候选(宿主)) if (!本人 || x.位置 !== '背包') 收(x.it);
      };
      查(d.主角, 人 === '主角');
      for (const 类 of ['重要角色', '路人角色']) for (const [名, 角] of Object.entries(d.角色?.[类] || {}))
        查({ 背包: 角?.角色背包, 装备: 角?.角色装备 }, 类 === '重要角色' && 人 === 名);
      for (const 点 of asArr(d.顶层?.地图系统?.储藏点)) asArr(点?.物品栏).forEach(收);
      return 数;
    };
    转入.set(键, Math.max(0, 计数(新) - 计数(旧)));
    return 键;
  }
  for (const [人, 餐] of 人选) {
    const 栏 = d => 人 === '主角' ? d?.主角?.背包?.物品栏 : d?.角色?.重要角色?.[人]?.角色背包?.物品栏;
    const 前 = 栏(旧), 后 = 栏(新);
    if (!Array.isArray(前) || !Array.isArray(后)) continue;
    前.forEach((件, 序) => {
      if (!是可食物品(件) || !件.物品名) return;
      const ID = 件身份(件);
      if (!餐.some(r => (!r.物品名 || r.物品名 === 件.物品名) && (!r.实例ID || String(r.实例ID).trim() === ID))) return;
      const 定义 = 物品同定义S(件);
      const 同件 = x => ID ? 件身份(x) === ID : !件身份(x) && 物品同定义S(x) === 定义;
      if (!定义 || 前.filter(同件).length !== 1) return;
      const 现 = 后.filter(同件);
      if (现.length > 1 || (现.length && 物品同定义S(现[0]) !== 定义)) return;
      if (!现.length && (ID ? 已占身份集(新).has(ID) : 后.some(x => 物品同定义S(x) === 定义))) return;
      const 差 = Number(件.物品数量) - (现.length ? Number(现[0].物品数量) : 0);
      if (!Number.isSafeInteger(差) || 差 <= 0 || 差 > Number(件.物品数量)) return;
      const 键 = 其他容器新增(人, 件, 定义), 交出 = Math.min(差, 转入.get(键));
      转入.set(键, 转入.get(键) - 交出);
      if (差 <= 交出) return;
      const 旧记 = 已扣.find(x => x.人 === 人 && x.ID === ID && x.定义 === 定义);
      if (旧记) 旧记.余 += 差 - 交出;
      else 已扣.push({ 人, ID, 定义, 序, 件, 扣后: Number(件.物品数量) - 差, 余: 差 - 交出 });
    });
  }
  return 已扣;
}
function 本餐候选(宿主, 请求, 已扣) {
  const 候选 = 宿主点选候选(宿主);
  for (const 记 of 已扣 || []) {
    if (记.余 <= 0 || 记.人 !== (食水持有人(请求)) || (请求.物品名 && 记.件.物品名 !== 请求.物品名)) continue;
    const 行 = 候选.find(x => x.位置 === '背包' && 件身份(x.it) === 记.ID && 物品同定义S(x.it) === 记.定义);
    if (行) 行.预扣 = 记;
    else 候选.splice(Math.min(记.序, 候选.filter(x => x.位置 === '背包').length), 0, { it: 记.件, 位置: '背包', 预扣: 记, 已空: true });
  }
  return 候选.sort((a, b) => Number(食水成数(b.it) < 10) - Number(食水成数(a.it) < 10));
}
function 本餐可用(行) {
  return (行.预扣?.余 || 0) + (行.已空 ? 0 : 行.it.是否堆叠 ? Number(行.it.物品数量) || 0 : 1);
}
function 本餐应扣(行, 份) {
  const 抵 = Math.min(行.预扣?.余 || 0, 份);
  if (抵) 行.预扣.余 -= 抵;
  return 份 - 抵;
}
function 饮食取自随身(数据, 请求, 同批, 已扣) {
  const 名 = 请求?.物品名;
  if (!名) return false;
  const 人 = 食水持有人(请求);
  const 键 = 同批 && JSON.stringify([人, 名]);
  if (同批?.has(键)) return true;
  const 宿主 = 人 === '主角' ? 数据.主角 : 归属持有宿主({ 类型: '角色', 对象: 数据.角色?.重要角色?.[人] }).容器;
  const 有货 = 本餐候选(宿主, 请求, 已扣).some(({ it }) => it.物品名 === 名 && 是可食物品(it)
    && (!it.是否堆叠 || Number(it.物品数量) > 0));
  if (有货) 同批?.add(键);
  return 有货;
}
function 是环境来源(v) {
  const 首 = Array.isArray(v) ? v[0] : v;
  return /环境|野外|外界|场外|場外|户外|露天|室外|自然/.test(String(首 || ''));
}
function 是可食物品(it) {
  return !!it && !it.制作专属 && (it.物品类型 === '食物' || !!it.食物专属);
}
function 是感染者肉名(名) { const t = String(名 || ''); return /感染|秽行|尸|凶搏/.test(t) && /肉/.test(t); }
/** 桥接口异常保护：跨脚本接口抛错不得中断整轮结算（否则请求残留 + 后续处理器全丢） */
function 安全加成聚合(顶层, 目标) {
  try { return 加成聚合(顶层.成就系统?.成就库, 目标) || {}; } catch (e) { return {}; }
}
function 安全能量上限(顶层, 目标, 基 = 3000) {
  try { return Math.round(应用加成(基, 安全加成聚合(顶层, 目标))); } catch (e) { return 基; }
}
/** 同伴机械基准：与 schema 中 角色能量/角色水分/角色精神 的 prefault 同源（3000/3000/100）。
 * 仅在缺值（undefined/null/非有限数）时返回基准，并回写数据层使全链路单一取值口径——
 * 旧数据里 开局初始化 从不写同伴三维，缺值时若按 0 起算会把进食/睡眠结果算成「0 附近」，前端数值条也显示空。*/
const 同伴机械基准 = { 能量: 3000, 水分: 3000, 精神: 100 };
function 同伴数值(宿主, 键, 回写 = true) {
  const 名 = '角色' + 键;
  const 原 = 宿主 ? 宿主[名] : undefined;
  const 数 = typeof 原 === 'number' || (typeof 原 === 'string' && 原.trim()) ? Number(原) : NaN;
  if (Number.isFinite(数)) return 数;
  const 基准 = 同伴机械基准[键];
  if (回写 && 宿主 && typeof 宿主 === 'object') 宿主[名] = 基准;
  return 基准;
}
/** 成就 饮食转化效率：下限 −100%（不能把进食变成倒扣；与消耗速度 Math.max(-100, …) 同惯例） */
function 饮食转化(顶层) {
  const 率 = Number(安全加成聚合(顶层, '主角.饮食转化效率')?.percent) || 0;
  return 1 + Math.max(-100, 率) / 100;
}
/** 食物致病判定（背包与环境两条路径共用）：过期率 + 感染者肉名模式加算 → 登记疾病并同步 状态.腹 */
function 食物过期率(物品, 今天) {
  const 保质期 = 物品.食物专属?.食物保质期;
  const 剩余天 = 保质期 ? Math.floor((new Date(保质期).getTime() - 今天) / 86400000) : 0;
  if (剩余天 <= -30) return 0.9;
  if (剩余天 <= -8) return 0.6;
  return 剩余天 < 0 ? 0.3 : 0;
}
function 食物致病(顶层, 主角, 吃过期率, 感染者肉, 今天, 同伴 = null) {
  const 病键 = 同伴 ? '角色疾病' : '疾病';
  const 状态键 = 同伴 ? '角色状态' : '状态';
  const 效果键 = 同伴 ? '角色效果状态' : '效果状态';
  let 率 = 吃过期率;
  if (感染者肉) 率 = Math.min(1, 率 + (吃过期率 > 0 ? (吃过期率 >= 0.9 ? 1.0 : (吃过期率 >= 0.6 ? 0.8 : 0.5)) : 0.2));
  if (!(率 > 0) || !(Math.random() < 率)) return;
  const 病名 = Math.random() < 0.5 ? '腹泻' : '食物中毒';
  const 危急度 = 5 + Math.floor(Math.random() * 3); // 危急度 5~7
  const id = `${病名}_${今天}_${Math.floor(Math.random() * 10000)}`;
  const 疾病 = 主角[病键] || (主角[病键] = {});
  if (疾病[id]) return;
  疾病[id] = {
    疾病名: 病名, 获得时间: String(顶层?.时间 ?? ''), 危急度, 获得方式: '外部致病因', 部位: '腹',
    状态: '未治愈', 治愈方式: '药物治疗', 治愈剩余时间: 0,
    描述: `${吃过期率 > 0 ? '过期' : ''}${感染者肉 ? '感染者' : ''}食物致病`,
    健康损失明细: { 触发条件: '持续', 间隔分钟: 30, 每次减少健康值: 1, 作用部位: '腹' },
    状态栏提示: '', _恶化累加: 0,
  };
  应用已定义疾病恶化规则(疾病[id]); // 同名腹泻与自然腹泻走同一 120/1 规则
  const 状态 = 主角[状态键] || (主角[状态键] = {});
  const 列表 = 状态['腹'] || (状态['腹'] = []);
  if (!列表.includes(病名)) 列表.push(病名);
  const 效果 = asArr(主角[效果键]);
  主角[效果键] = 效果;
  确保腹泻水分效果(id, 疾病[id], 效果, 同伴 ? '角色' : '主角', 同伴 ? ['角色', '重要角色', 同伴, '角色疾病', id] : 主角疾病路径(id));
  return { 疾病ID: id, 病名 };
}
function 处理饮食请求(数据, 长时分餐 = false, 已扣 = []) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.饮食请求;
  if (!请求 || typeof 请求 !== 'object') return;
  if (请求.数量 != null && String(请求.数量).trim() !== '' && Number.isFinite(Number(请求.数量)) && Number(请求.数量) <= 0) { 记结果(顶层, '饮食结果', '数量不足'); 派.饮食请求 = null; return; }
  /* 叙事→变量通道：来源=环境 = 不经背包的场外进食/饮水（喝河水/吃大锅饭/野果等）。
 数值由解析助手按叙事申报（单份 热量 kcal / 水分 ml），冷代码钳制并按 饮食转化效率 结算；不扣任何物品、不做过期致病判定。 */
  const 同伴名 = 请求.目标角色 === '主角' ? null : 请求.目标角色 || null;
  const 食用归属键 = 待办归属键({ 目标角色: 同伴名 });
  const 环境 = 是环境来源(请求.来源) && 引用类型判定(请求.实例ID).种类 === '无' && !饮食取自随身(数据, 请求, null, 已扣);
  const 申报份 = 取食水份数(请求.数量);
  const 持有 = 食水持有人(请求);
  const 取用处 = 持有 === '主角' ? 主角 : 归属持有宿主({ 类型: '角色', 对象: 数据.角色?.重要角色?.[持有] }).容器;
  const 环境份 = 长时分餐 ? 申报份 : Math.min(3, 申报份);
  /* 显式 0 必须被尊重（冰/蒸馏水等零热量零水分申报）：只有 缺省/null/空 才取默认值，不用 `||` 吞 0。
 单份上限按现实值：食物 ≤800 kcal、水 −500~500 ml（负值=干燥/高盐食物额外消耗水分），总量仍由 能量/水分上限 收口。 */
  // 单份申报：热量 0~800、水分 −500~500（负值=干燥/高盐食物额外消耗水分；进食按单份收口，不套用一日 3000ml 上限）
  const 环境Cal = 环境 ? clamp(取申报数(请求.热量, 请求.操作 === '饮水' ? 0 : 200), 0, 800) : 0;
  const 环境ml = 环境 ? clamp(取申报数(请求.水分, 请求.操作 === '饮水' ? 250 : 80), -500, 500) : 0;
  const 环境名 = String(请求.物品名 || '') || (请求.操作 === '饮水' ? '水源' : '场外食物');
  // 角色饮食：按实际持有位置扣减并更新其角色能量与水分。
  if (同伴名) {
    const 同伴 = 数据.角色?.重要角色?.[同伴名];
    if (!同伴 || typeof 同伴 !== 'object') { 记结果(顶层, '饮食结果', '目标不存在'); 记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, Number(请求.数量) || 1, 同伴名, '目标不存在'); 派.饮食请求 = null; return; }
    if (环境) {
      const 转化0 = 饮食转化(顶层);
      同伴.角色能量 = clamp(同伴数值(同伴, '能量') + 环境Cal * 环境份 * 转化0, 0, 3000);
      同伴.角色水分 = clamp(同伴数值(同伴, '水分') + 环境ml * 环境份 * 转化0, 0, 3000);
      记史(顶层, '能量', '进食', 同伴.角色能量, 20, 同伴);
      记史(顶层, '水分', '进食', 同伴.角色水分, 20, 同伴);
      记结果(顶层, '饮食结果', '成功');
      if (请求.操作 === '食用') {
        const 新病环 = 食物致病(顶层, 同伴, 0, 是感染者肉名(环境名), 时间基准ms(顶层.时间), 同伴名);
        发食物新病通知(顶层, 数据, 新病环, 同伴名);
      }
      记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 环境名, 环境份, 同伴名, '成功');
      if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 环境份, null, 食用归属键, 请求.实例ID);
      派.饮食请求 = null;
      return;
    }
    const 宿主 = 取用处;
    const 候选 = 本餐候选(宿主, 请求, 已扣);
    const 选中 = 解析点选行(宿主, '饮食请求', 请求, 候选, null, '', false);
    const 请求量 = 申报份;
    const 失败 = 文 => {
      记结果(顶层, '饮食结果', 文);
      记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 请求量, 同伴名, 文);
      if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 请求量, null, 食用归属键, 请求.实例ID);
      派.饮食请求 = null;
    };
    if (选中.精确 && 选中.状态 !== '命中') { 失败(引用失败文(选中.状态)); return; }
    const 同名条目 = 选中.精确
      ? 候选.filter(x => x.it === 选中.件)
      : 候选.filter(x => x.it.物品名 === 请求.物品名);
    if (!同名条目.length) { 失败('物品不存在'); return; }
    const 食条目 = 同名条目.filter(x => 是可食物品(x.it));
    if (!食条目.length) { 失败('非食物类'); return; }
    const 总P = 食条目.reduce((总, 行) => 总 + 本餐可用(行), 0);
    const 取 = Math.max(0, Math.min(请求量, 总P));
    if (取 <= 0) { 失败('数量不足'); return; }
    const 转化 = 饮食转化(顶层);
    const 今天 = 时间基准ms(顶层.时间);
    const { 得Cal, 得ml, 过期率, 感染者肉, 效果: 同伴待入栈, 实吃 } = 本餐取用(数据, 请求, 宿主, 食条目, 取, 转化, 今天);
    for (const x of 同伴待入栈) 应用物品效果(同伴, x.名, x.列表, '角色效果状态', true); // 同伴：主角.* 目标映射为 角色.* 且仅标准目标生效
    同伴.角色能量 = clamp(同伴数值(同伴, '能量') + 得Cal, 0, 3000);
    同伴.角色水分 = clamp(同伴数值(同伴, '水分') + 得ml, 0, 3000);
    记史(顶层, '能量', '进食', 同伴.角色能量, 20, 同伴);
    记史(顶层, '水分', '进食', 同伴.角色水分, 20, 同伴);
    记结果(顶层, '饮食结果', '成功');
    const 新病 = 食物致病(顶层, 同伴, 过期率, 感染者肉, 今天, 同伴名);
    发食物新病通知(顶层, 数据, 新病, 同伴名);
    记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 实吃, 同伴名, '成功');
    if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 取, null, 食用归属键, 请求.实例ID);
    派.饮食请求 = null;
    return;
  }
  /* 环境来源（主角）：不查背包、不扣物品；按申报的 热量/水分 单份值 × 份数 × 饮食转化效率 结算，上限仍由 能量上限/水分上限 收口 */
  if (环境) {
    const 能量上限0 = 安全能量上限(顶层, '主角.能量上限');
    const 水分上限0 = 安全能量上限(顶层, '主角.水分上限');
    const 转化1 = 饮食转化(顶层);
    主角.能量 = clamp((Number(主角.能量) || 0) + 环境Cal * 环境份 * 转化1, 0, 能量上限0);
    主角.水分 = clamp((Number(主角.水分) || 0) + 环境ml * 环境份 * 转化1, 0, 水分上限0);
    记史(顶层, '能量', '进食', 主角.能量);
    记史(顶层, '水分', '进食', 主角.水分);
    /* 来源维度 ≠ 过期维度——环境不做过期致病（环境无保质期概念）
 但「感染者肉」这类**看名字即可判定**的风险不能因改走环境而免检（背包路径同一 20% 基线）。 */
    if (请求.操作 === '食用') {
      const 新病环 = 食物致病(顶层, 主角, 0, 是感染者肉名(环境名), 时间基准ms(顶层.时间));
      发食物新病通知(顶层, 数据, 新病环);
    }
    记结果(顶层, '饮食结果', '成功');
    记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 环境名, 环境份, null, '成功');
    if (请求.操作 === '食用') 登记已结餐次(数据, 环境名, 环境份, 请求.覆盖营养);
    if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 环境份, null, 食用归属键, 请求.实例ID);
    派.饮食请求 = null;
    return;
  }
  const 餐候选 = 本餐候选(取用处, 请求, 已扣);
  const 点食 = 解析点选行(取用处, '饮食请求', 请求, 餐候选, null, '', false);
  if (点食.精确 && 点食.状态 !== '命中') {
    const 文食 = 引用失败文(点食.状态);
    const 量食 = 申报份;
    记结果(顶层, '饮食结果', 文食); 记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 量食, null, 文食);
    if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 量食, null, 请求.实例ID);
    派.饮食请求 = null; return;
  }
  const 同名 = 餐候选.filter(x => 点食.精确 ? x.it === 点食.件 : x.it.物品名 === 请求.物品名);
  const it = 同名[0]?.it;
  const 请求量 = 申报份;
  if (!it) { 记结果(顶层, '饮食结果', '物品不存在'); 记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 请求量, null, '物品不存在'); if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 请求量, null, 食用归属键, 请求.实例ID); 派.饮食请求 = null; return; }
  // 聚合可食条目（背包 FIFO + 装备/服装槽整件；背包+槽位并存时全部计入）——先聚合再判「非食物类」：
  // 同名多条里首个无 食物专属 的条目不得遮挡后面的可食条目（非食物类只按整名判定）
  const 条目 = 同名.filter(x => 是可食物品(x.it));
  if (!条目.length) { 记结果(顶层, '饮食结果', '非食物类'); 记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 请求量, null, '非食物类'); if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 请求量, null, 食用归属键, 请求.实例ID); 派.饮食请求 = null; return; }
  let 总数 = 0;
  for (const x of 条目) 总数 += 本餐可用(x);
  const 数量 = Math.max(0, Math.min(申报份, 总数)); // 数量钳制（现有语义：只有1份点3份→吃1份报成功）
  if (数量 <= 0) { 记结果(顶层, '饮食结果', '数量不足'); 记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 请求量, null, '数量不足'); if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 请求量, null, 食用归属键, 请求.实例ID); 派.饮食请求 = null; return; }
  const 成就库 = 顶层.成就系统?.成就库;
  const 能量上限 = 安全能量上限(顶层, '主角.能量上限');
  const 水分上限 = 安全能量上限(顶层, '主角.水分上限');
  const 转化 = 饮食转化(顶层); // 成就 饮食转化效率：食物热量/水分回收加成（下限 −100%）
  const 今天 = 时间基准ms(顶层.时间);
  const { 得Cal, 得ml, 过期率: 吃过期率, 感染者肉, 效果: 待入栈效果, 实吃 } = 本餐取用(数据, 请求, 取用处, 条目, 数量, 转化, 今天);
  主角.能量 = clamp((主角.能量 || 0) + 得Cal, 0, 能量上限);
  主角.水分 = clamp((主角.水分 || 0) + 得ml, 0, 水分上限);
  记史(顶层, '能量', '进食', 主角.能量);
  记史(顶层, '水分', '进食', 主角.水分);
  for (const x of 待入栈效果) 应用物品效果(主角, x.名, x.列表); // 扣减与入账完成后统一入栈
  // 过期/感染者肉致病判定（环境保护同一条判定路径；冷代码概率判定 → 登记疾病并同步状态，AI 后续叙事化）
  const 新病 = 食物致病(顶层, 主角, 吃过期率, 感染者肉, 今天);
  发食物新病通知(顶层, 数据, 新病);
  记结果(顶层, '饮食结果', '成功');
  记日志(顶层, 请求.操作 === '饮水' ? '饮水' : '食用', 请求.物品名, 实吃, null, '成功');
  if (请求.操作 === '食用') 登记已结餐次(数据, String(it.物品名 || 请求.物品名), 实吃, 请求.覆盖营养);
  // 使用待办消费兜底：食用成功 → 扣除对应待办条目（饮水无待办，不消费）
  if (请求.操作 === '食用') 消费使用待办(数据, '食用', 请求.物品名, 数量, null, 食用归属键, 请求.实例ID);
  派.饮食请求 = null;
}

// 即时请求处理块：使用待办合并 + 全部瞬态请求处理（先于时间结算；分钟=0 的轮次亦执行，请求写完即结算）
/* 单个处理器抛错（含跨脚本接口异常）不得中断整轮——否则该请求残留到下一轮
 且排在后面的处理器全部不执行。逐个隔离，异常只记日志。 */
function 跑处理器(名, f) {
  try { f(); } catch (e) { try { console.warn('[冷代码] ' + 名 + ' 处理异常（已隔离，不影响后续请求）', e); } catch (e2) {} }
}
// ===== 同轮完整顺序（隔离候选）：操作序列 =====
// 输入：顶层._派生.操作序列 = [{ 操作类型: <现有请求键>, 请求: <该家族完整载荷> }, ...]
// 处理：整体结构校验 → 新旧同家族冲突检查 → 按数组顺序串行 装槽/调用处理器/收执/清槽 → 写只读 操作序列结果（覆盖式，只保留最近一笔）
const 操作序列结果键 = 结果键列表.concat(['洗澡结果', '移动结果', '长休结果']);
const 操作序列家族表 = {
  生火请求: 处理生火请求, 装备请求: 处理装备请求, 饮食请求: 处理饮食请求, 洗澡请求: 处理洗澡请求,
  设备开关请求: 处理设备请求, 使用请求: 处理使用请求, 制作请求: 处理制作请求, 制作标记请求: 处理制作标记请求,
  充电请求: 处理充电请求, 丢弃请求: 处理丢弃请求, 拆分请求: 处理拆分请求,
  储藏点请求: 处理储藏点请求, 赠予请求: 处理赠予请求,
};
const 操作序列玩家名 = { 生火请求: '生火', 装备请求: '装备', 饮食请求: '饮食', 充电请求: '充电', 丢弃请求: '丢弃', 拆分请求: '拆分', 储藏点请求: '储藏点', 赠予请求: '赠予', 设备开关请求: '设备', 使用请求: '使用', 洗澡请求: '洗澡', 制作请求: '制作', 制作标记请求: '制作' };
const 操作序列必填 = {
  装备请求: ['物品名'], 使用请求: ['物品名'], 丢弃请求: ['物品名'], 拆分请求: ['物品名'],
  制作请求: ['目标物品名'], 制作标记请求: ['物品名'], 设备开关请求: ['物品名'],
  储藏点请求: ['操作', '储藏点名'],
};
const 是普通对象 = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function 操作序列结构问题(步, i) {
  const 位 = '第' + (i + 1) + '步';
  if (!是普通对象(步)) return [位 + '：不是对象'];
  if (步.已拒绝 === true) {
    const 原因 = Array.isArray(步.原因) ? 步.原因.filter(因 => typeof 因 === 'string' && 因.trim()) : [];
    return 原因.length ? 原因 : [位 + '：内容不完整或格式不符'];
  }
  const 键 = String(步.操作类型 == null ? '' : 步.操作类型).trim();
  const 玩家名 = 操作序列玩家名[键] || '未知操作';
  if (!Object.prototype.hasOwnProperty.call(操作序列家族表, 键)) return [位 + '：无法识别的操作类型'];
  if (!是普通对象(步.请求)) return [位 + '：请求不是对象（' + 键 + '）'];
  const 问题 = [];
  for (const 名 of (操作序列必填[键] || [])) {
    const 值 = 步.请求[名];
    if (typeof 值 !== 'string' || 值.trim() === '') 问题.push(位 + '「' + 玩家名 + '」缺少' + 名);
  }
  if (键 === '赠予请求') {
    const { 交出, 接收 } = 交接方名(步.请求);
    if (!交出 || !接收 || 交出 === 接收) 问题.push(位 + '「赠予」交接双方无效');
  }
  if ((键 === '储藏点请求' || 键 === '赠予请求') && (!Array.isArray(步.请求.物品) || !步.请求.物品.length)) {
    问题.push(位 + '「' + 玩家名 + '」未给出物品清单');
  }
  if (键 === '制作标记请求' && typeof 步.请求.在制作 !== 'boolean') 问题.push(位 + '「制作」的 在制作 不是布尔值');
  return 问题;
}
function 操作序列日志峰值(派) { const L = Array.isArray(派.物品操作日志) ? 派.物品操作日志 : []; let m = 0; for (const x of L) { const n = Number((x && x.序号) || 0); if (n > m) m = n; } return m; }
function 操作序列结果快照(派) { const o = {}; for (const k of 操作序列结果键) o[k] = { 值: 派[k], 号: (派.结果回执ID && 派.结果回执ID[k]) || null }; return o; }
// 步骤身份＝纯函数（聊天 + 末非系统楼 + 顶层时间 + 线号 + 序列内容指纹）+ 步号：同一快照重复读取铸出同一批 ID，不含随机与自增计数
function 操作序列短指纹(对象) {
  let 文 = ''; try { 文 = JSON.stringify(对象 === undefined ? null : 对象) || ''; } catch (e) { return ''; }
  let h = 2166136261 >>> 0; for (let i = 0; i < 文.length; i++) { h ^= 文.charCodeAt(i); h = (h * 16777619) >>> 0; }
  return 文.length.toString(36) + '-' + h.toString(36);
}
// 步骤身份＝纯函数（聊天 + 末非系统楼#滑页 + 该楼 stat_data 短指纹 + 顶层时间 + 线号 + 序列指纹）+ 步号。
// 归属必须「聊天与真实楼页两侧都可证」才允许判重放：任一侧证不出即加 ? 前缀，交回既有路径（不猜、不误判重放）。
// 事件来源定位（只读）：事件第二参数＝平台在应用命令前对「基线楼页」做的深克隆（调用方 vn(目标楼) 的副本）。
// 副本只是 klona，但副本与源同内容——用「逐字内容相等」在宿主楼层里唯一命中，即可证明本次事件读的是哪一楼的哪一页；
// 命中 0 个或多个都不算证明（不猜楼，也不拿「两个标量相等」当来源证据）。
function 操作序列基线楼(ctx, 旧数据) {
  try {
    if (!ctx || !Array.isArray(ctx.chat) || !旧数据 || typeof 旧数据 !== 'object') return null;
    const 文 = JSON.stringify(旧数据); if (!文) return null;
    const 命中 = [];
    for (let i = ctx.chat.length - 1; i >= 0 && i >= ctx.chat.length - 30; i--) {
      const m = ctx.chat[i]; if (!m) continue;
      const 页判 = 规范页号(m); if (!页判.ok) continue;
      const 槽 = (m.variables && !Array.isArray(m.variables)) ? m.variables[String(页判.页)] : null;
      const sd = 槽 && 槽.stat_data;
      if (!sd || typeof sd !== 'object') continue;
      let 现文 = ''; try { 现文 = JSON.stringify(sd) || ''; } catch (e) { continue; }
      if (现文 === 文) 命中.push({ 楼: String(m.mes_id == null ? i : m.mes_id), 页: 页判.页 });
    }
    return 命中.length === 1 ? 命中[0] : null;
  } catch (e) { return null; }
}
// 批次身份 ＝ 归属（聊天 + 平台写入目标楼页＝最后一个非系统楼的当前页）
//          × 来源（事件第二参数按内容唯一定位到的基线楼页）
//          × 序列内容指纹 × 顶层时间 × 线号。
// 两侧都可证才出可信令牌（不带 ? 前缀）；任一侧证不出即加 ? 前缀：不判重放、不伪称只执行一次，
// 并由 处理操作序列 把「来源未证」写进结果（读口会输出该注记），交回既有执行路径。
function 操作序列批次令牌(数据, 序列, 事件) {
  const 顶层 = 数据.顶层 || {}; const 派 = 顶层._派生 || {};
  // 当前线三态：缺状态/显式 null/键缺失 → 初线 1（正常新档仍出可信令牌）；键在但号不可证 → null（不得洗成 1/0，也不得给可信令牌）
  const 线 = 敌证当前线(派.时间线状态); const 线可证 = 线 != null;
  let 聊 = '', 楼 = '', 基线 = '-', 目标可证 = false;
  try {
    const ctx = (typeof getContext === 'function') ? getContext() : null;
    if (ctx) {
      聊 = String((typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : (ctx.chatId || '')) || '');
      const ch = Array.isArray(ctx.chat) ? ctx.chat : [];
      for (let i = ch.length - 1; i >= 0; i--) {
        const m = ch[i]; if (!m || m.is_system === true) continue; // 系统楼不参与归属
        const 页判 = 规范页号(m);
        if (!页判.ok) break;
        楼 = String((m.mes_id == null ? i : m.mes_id)) + '#' + String(页判.页);
        目标可证 = true; break;
      }
      const 基 = 操作序列基线楼(ctx, 事件 && 事件.旧数据);
      if (基) 基线 = 基.楼 + '#' + String(基.页);
    }
  } catch (e) { }
  const 来源可证 = !!(事件 && 事件.有事件 === true && 事件.旧数据 && typeof 事件.旧数据 === 'object');
  const 可证 = !!(聊 && 目标可证 && 来源可证 && 基线 !== '-' && 线可证);
  return (可证 ? '' : '?') + 聊 + '|' + 楼 + '|' + 基线 + '|' + String(顶层.时间 || '') + '|' + (线可证 ? 线 : 'X') + '|' + 操作序列短指纹(序列);
}
// 来源未证注记（如实登记、不伪 PASS）：只对带 ? 前缀的令牌产出，写进 操作序列结果.原因 供叙事读口输出
function 操作序列来源注(令牌, 事件) {
  if (String(令牌 || '').indexOf('?') !== 0) return [];
  if (!事件 || 事件.有事件 !== true) return ['来源未证：本次调用未携带事件前基线，未使用重放判重、不宣称只执行一次'];
  const 旧 = 事件.旧数据;
  if (!旧 || typeof 旧 !== 'object') return ['来源未证：事件前基线不可用，未使用重放判重、不宣称只执行一次'];
  return ['来源未证：事件前基线未能在宿主楼层里唯一对应到某一楼页，未使用重放判重、不宣称只执行一次'];
}
function 处理操作序列(数据, 事件 = null, 分笔 = null) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  // 受控拒绝态（schema 侧结构校验失败的可解析输入态）：明确拒绝、整批零执行、旧槽与其它变量照常
  if (派.操作序列 && !Array.isArray(派.操作序列) && typeof 派.操作序列 === 'object' && 派.操作序列.已拒绝 === true) {
    const 因 = Array.isArray(派.操作序列.原因) ? 派.操作序列.原因.slice(0, 12) : [];
    派.操作序列结果 = { 批次: 操作序列批次令牌(数据, [], 事件), 时间: 顶层.时间 || null, 已反馈: false, 已拒绝: true, 原因: 因.concat(操作序列来源注(操作序列批次令牌(数据, [], 事件), 事件)), 步骤: [] };
    派.操作序列 = [];
    try { console.warn('[冷代码] 操作序列结构校验未通过（整批零执行）：' + 因.slice(0, 6).join('；')); } catch (e) { }
    return true;
  }
  const 序列 = Array.isArray(派.操作序列) ? 派.操作序列 : null;
  if (!序列 || !序列.length) return false;
  const 现令牌 = 分笔?.批次 ?? 操作序列批次令牌(数据, 序列, 事件);
  const 来源注 = 操作序列来源注(现令牌, 事件);
  const 上次 = (派.操作序列结果 && typeof 派.操作序列结果 === 'object') ? 派.操作序列结果 : null;
  // 同一批次重复到达（归属与来源两侧都可证才判）：不重复执行破坏性操作，也不吞掉上一笔的逐步记录——
  // 在原记录上追加「本次未执行」注记（不改 已拒绝、不覆盖 步骤），叙事读口会把注记单独输出。
  if (!分笔 && 上次 && 上次.批次 && String(上次.批次) === String(现令牌) && 现令牌.indexOf('?') < 0) {
    上次.原因 = (Array.isArray(上次.原因) ? 上次.原因 : []).concat(['同一批次的重复到达：本批次已执行过，本次未执行']).slice(-12);
    派.操作序列 = [];
    try { console.warn('[冷代码] 操作序列重复到达（同批次已执行，本次未执行）：' + 现令牌); } catch (e) { }
    return true;
  }
  const 各步问题 = 序列.map(操作序列结构问题);
  const 冲突 = [];
  let 轮末制作 = Number.isFinite(派.制作请求?.轮末剩余分钟) ? 派.制作请求 : null;
  序列.forEach((步, i) => {
    if (各步问题[i].length) return;
    const 键 = String(步.操作类型).trim();
    if (派[键] != null && !(键 === '制作请求' && 轮末制作)) {
      冲突.push('第' + (i + 1) + '步「' + (操作序列玩家名[键] || '未知操作') + '」与同一轮已有的同类请求重复');
    }
  });
  if (冲突.length) {
    const 全部 = 冲突.concat(各步问题.flat());
    派.操作序列结果 = { 批次: 现令牌, 时间: 顶层.时间 || null, 已拒绝: true, 已反馈: false, 原因: 全部.slice(0, 12).concat(来源注), 步骤: [] };
    派.操作序列 = [];

    try { console.warn('[冷代码] 操作序列被拒绝（整笔消费、旧槽保持不动、不双结算）：' + 全部.slice(0, 6).join('；')); } catch (e) { }
    return true;
  }
  const 批次 = 现令牌;
  const 步骤 = [];
  const 同批食水 = 分笔?.食水 ?? new Set();
  序列.forEach((步, i) => {
    const 键 = String(步?.操作类型 ?? '').trim();
    const 序号 = (分笔?.偏移 ?? 0) + i + 1;
    const 身份 = 批次 + '-S' + 序号;
    if (各步问题[i].length) {
      步骤.push({ 身份, 序号, 操作类型: 键, 判定: '失败：' + 各步问题[i].join('；'), 逐项: [], 结果: [], 日志: [], 异常: null });
      return;
    }
    const 前日志 = 操作序列日志峰值(派);
    const 前结果 = 操作序列结果快照(派);
    try { 派.逐项回执 = []; } catch (e) { }
    let 异常 = null, 已完工 = false;
    try {
      // 分餐途中库存耗尽，余下份数仍按原来的来源处理。
      派[键] = 键 === '饮食请求' && 饮食取自随身(数据, 步.请求, 同批食水, 事件?.已扣食水) && 是环境来源(步.请求.来源)
        ? { ...步.请求, 来源: '背包' } : 步.请求;
      if (键 === '制作请求' && Number.isFinite(步.请求?.轮末剩余分钟)) {
        if (轮末制作?.目标物品名 === 步.请求.目标物品名) 轮末制作 = null;
        if (数据.主角?.生命状态 === '存活' && Number(数据.主角.健康) > 0) 已完工 = 处理制作请求(数据, true) === true;
      }
      else if (键 === '制作标记请求') 处理制作标记请求(数据, 叙事制作请求(事件, '操作序列', 序列));
      else if (键 === '饮食请求') 处理饮食请求(数据, !!分笔, 事件?.已扣食水);
      else 操作序列家族表[键](数据);
    } catch (e) { 异常 = String((e && e.message) || e); }
    // 提交期异常会留下前缀修改：按「实际前缀 + 未执行尾部」如实补记逐项（不回滚、不伪称整笔零修改）
    if (异常) { try { 逐项收尾对账(派, 键, 步.请求 && 步.请求.物品, 异常); } catch (e2) { } }
    try {
      if (键 === '制作请求' && 轮末制作) 派[键] = 轮末制作;
      else if (派[键] != null) 派[键] = null;
    } catch (e) { }
    const 后日志 = (Array.isArray(派.物品操作日志) ? 派.物品操作日志 : []).filter(x => Number((x && x.序号) || 0) > 前日志).map(x => ({ 序号: x.序号, 操作: x.操作, 物品名: x.物品名, 数量: x.数量 == null ? null : x.数量, 目标: x.目标 == null ? null : x.目标, 结果: String((x && (x.结果 || x.码)) || '') }));
    const 结果 = [];
    for (const k of 操作序列结果键) {
      const 前 = 前结果[k]; const 后值 = 派[k]; const 后号 = (派.结果回执ID && 派.结果回执ID[k]) || null;
      if (后号 && String(后号) !== String(前.号)) 结果.push({ 键: k, 值: 后值, 回执ID: 后号 });
      else if (JSON.stringify(后值) !== JSON.stringify(前.值) && 结果值非空(后值)) 结果.push({ 键: k, 值: 后值, 回执ID: 后号 });
    }
    let 判定 = 已完工 ? '成功' : '无回执';
    if (异常) 判定 = '异常：' + 异常;
    else if (结果.some(r => typeof r.值 === 'string' ? /成功/.test(r.值) : r.值?.成功 === true)) 判定 = '成功';
    else if (结果.length) 判定 = '非成功：' + 结果.map(r => 结果行文(r.键, r.值).结论 || '失败').join('／');
    else if (后日志.some(l => /成功/.test(String(l.结果)))) 判定 = '成功（日志）';
    else if (后日志.length) 判定 = '非成功（日志）：' + 后日志.map(l => String(l.结果)).join('／');
    else if (!已完工) 判定 = '无回执（该步骤未产生结果或日志）';
    const 逐项 = Array.isArray(派.逐项回执) ? 派.逐项回执.slice() : [];
    try { 派.逐项回执 = []; } catch (e) { }
    if (逐项.length) {
      const 成 = 逐项.filter(x => x.结果 === '成功');
      const 败 = 逐项.filter(x => x.结果 !== '成功');
      判定 = 成.length && !败.length ? '成功' : (成.length ? '部分成功：' + 败.map(x => x.物品名 + '（' + (x.原因 || '失败') + '）').join('、') : '失败：' + 败.map(x => x.物品名 + '（' + (x.原因 || '失败') + '）').join('、'));
    }
    步骤.push({ 身份, 序号, 操作类型: 键, 判定: 判定, 逐项: 逐项, 结果: 结果, 日志: 后日志, 异常: 异常 });
  });
  派.操作序列结果 = { 批次: 批次, 时间: 顶层.时间 || null, 已拒绝: false, 已反馈: false, 原因: 来源注.slice(), 步骤: 步骤 };
  派.操作序列 = [];

  return true;
}
const 长时作息起算毫秒 = 24 * 60 * 60000;
function 睡眠归时(起, 止, 申报, 推演 = true, 整段睡眠 = false) {
  if (!(止 > 起)) return [];
  const 实起 = 时间基准ms(申报?.开始), 实止 = 时间基准ms(申报?.结束);
  const 实报 = 实止 > 实起;
  const 段 = [];
  const 收录 = (开始, 结束, 自动) => {
    const a = Math.max(起, 开始), b = Math.min(止, 结束);
    if (b > a) 段.push({ 开始: a, 结束: b, 自动 });
  };
  if (实报) 收录(实起, 实止, false);
  if (!推演 || 申报?.保持清醒 === true) return 段;
  const 时长 = 止 - 起;
  if (时长 < 长时作息起算毫秒 && (实报 || 整段睡眠)) return 段;
  const 自动额度 = Math.max(0, (时长 - 4 * 3600000) * 2);
  if (!自动额度) return 段;
  const 夜晚 = new Date(起);
  夜晚.setHours(12, 0, 0, 0);
  if (+夜晚 > 起) 夜晚.setDate(夜晚.getDate() - 1);
  while (+夜晚 < 止) {
    const 次日 = new Date(+夜晚);
    次日.setDate(次日.getDate() + 1);
    // 已知实际入睡的夜晚用实际经过。其余夜晚按日历安排，变动可在重算时重现。
    if (!实报 || 实止 <= +夜晚 || 实起 >= +次日) {
      const 指纹 = parseInt(操作序列短指纹(格式化(+夜晚).slice(0, 10)).split('-').at(-1), 36);
      const 入睡偏移 = 指纹 % 61 - 30;
      const 睡眠分钟 = 450 + Math.floor(指纹 / 61) % 61;
      const 开始 = +夜晚 + (10 * 60 + 入睡偏移) * 60000;
      收录(开始, Math.min(开始 + 睡眠分钟 * 60000, Math.max(开始, 起) + 自动额度), true);
    }
    夜晚.setTime(+次日);
  }
  return 段.sort((a, b) => a.开始 - b.开始);
}
function 当前不宜睡眠(顶) {
  const 标签 = 顶?.行动标签;
  return 战斗中判定(顶) || hasTag(标签, '潜行') || hasTag(标签, '奔跑')
    || 顶?.情境标志?.潜行中 === true || 顶?.情境标志?.驻留条件 === '危险';
}
function 取当前睡段(计划, 时刻) { return 计划.find(段 => 段.开始 <= 时刻 && 时刻 < 段.结束); }
function 下一睡眠边界(计划, 时刻) {
  return 计划.flatMap(段 => [段.开始, 段.结束]).find(点 => 点 > 时刻) ?? Infinity;
}
function 归时中点饮食(起, 止, 计划) {
  const 中 = 起 + (止 - 起) / 2;
  const 睡 = 取当前睡段(计划, 中);
  if (!睡) return 中;
  return 睡.结束 < 止 ? 睡.结束 : 睡.开始 > 起 ? 睡.开始 - 1000 : 中;
}
// 长时饮食按申报次序铺在清醒时段，各笔在自己的时段内稳定错开，重算使用同样的时点。
function 长时分笔饮食(序列, 起, 止, 睡眠) {
  if (!(止 - 起 >= 长时作息起算毫秒) || !Array.isArray(序列) || !序列.some(步 => 步?.操作类型 === '饮食请求')) return [];
  // 连续申报的多份食水按比例穿插，其他动作保留在相邻两段饮食之间。
  // 分点数按经过时间控制，超出时合并相邻份数，不截掉总量。
  const 原序列 = 序列;
  const 上限 = Math.ceil((止 - 起) / 10800000);
  const 展开 = [], 餐组 = [];
  let 餐数 = 0;
  const 收餐 = () => {
    餐组.sort((甲, 乙) => 甲.比例 - 乙.比例);
    for (const 项 of 餐组) 展开.push(项.步);
    餐数 += 餐组.length;
    餐组.length = 0;
  };
  for (const 步 of 原序列) {
    if (步?.操作类型 !== '饮食请求') { 收餐(); 展开.push(步); continue; }
    const 份 = Number(步.请求?.数量);
    if (!(份 > 1 && Number.isSafeInteger(份))) { 餐组.push({ 步, 比例: 0.5 }); continue; }
    const 次 = Math.min(上限, 份);
    for (let i = 0; i < 次; i++) {
      const 数量 = Math.floor(份 / 次) + (i < 份 % 次 ? 1 : 0);
      餐组.push({ 步: { ...步, 请求: { ...步.请求, 数量 } }, 比例: (i + 0.5) / 次 });
    }
  }
  收餐();
  序列 = 展开;
  if (序列.length < 2) return [];
  const 清醒 = [];
  let 上一醒点 = 起;
  for (const { 开始, 结束 } of 睡眠) {
    if (开始 > 上一醒点) 清醒.push([上一醒点, 开始]);
    上一醒点 = Math.max(上一醒点, 结束);
  }
  if (止 > 上一醒点) 清醒.push([上一醒点, 止]);
  if (!清醒.length) 清醒.push([起, 止]);
  const 醒着毫秒 = 清醒.reduce((总, [始, 终]) => 总 + 终 - 始, 0);
  const 批 = { 序列, 原序列, 结果: null, 重复: false };
  let 餐号 = 0, 上次 = 起;
  return 序列.map((步, 偏移) => {
    if (步?.操作类型 !== '饮食请求') return { 批, 偏移, ms: 上次 };
    const 指纹 = 操作序列短指纹([起, 止, 餐号, 步]);
    const 份 = 0.25 + parseInt(指纹.split('-').at(-1), 36) / 2 ** 33;
    let 相对时点 = Math.floor(醒着毫秒 / 1000 * (餐号++ + 份) / 餐数) * 1000;
    for (const [始, 终] of 清醒) {
      if (相对时点 < 终 - 始) { 上次 = 始 + 相对时点; return { 批, 偏移, ms: 上次 }; }
      相对时点 -= 终 - 始;
    }
    return { 批, 偏移, ms: 清醒.at(-1)[1] - 1000 };
  });
}
function 签名饮食列表(plan) {
  return asArr(plan?.events).flatMap(({ entry }) => {
    const 键 = entry.路径.join('.');
    if (键 === '顶层._派生.饮食请求') return [entry.值];
    return 键 === '顶层._派生.操作序列' ? asArr(entry.值).filter(x => x?.操作类型 === '饮食请求').map(x => x.请求) : [];
  });
}
function 签名长时分笔饮食(数据, plan, 睡眠) {
  const 起 = 时间基准ms(plan.baseTime), 止 = 时间基准ms(plan.endTime);
  if (止 - 起 < 长时作息起算毫秒) return [];
  const 派 = 数据.顶层._派生;
  const 事件 = plan.events.find(e => e.entry.时刻 === null && e.entry.路径.length === 3 && e.entry.路径[0] === '顶层'
    && e.entry.路径[1] === '_派生' && (e.entry.路径[2] === '饮食请求' ||
      (e.entry.路径[2] === '操作序列' && asArr(e.entry.值).some(步 => 步?.操作类型 === '饮食请求'))));
  const 键 = 事件?.entry.路径[2], 请求 = 派?.[键];
  if (!请求 || !_.isEqual(事件.entry.值, 请求)) return [];
  if (派.饮食请求 && asArr(派.操作序列).some(步 => 步?.操作类型 === '饮食请求')) return [];
  const 分点 = 长时分笔饮食(键 === '操作序列' ? 请求 : [{ 操作类型: 键, 请求 }], 起, 止, 睡眠);
  delete 派[键];
  return 分点.length ? 分点.map(分笔 => ({ time: 格式化(分笔.ms), 分笔 }))
    : [{ time: 格式化(归时中点饮食(起, 止, 睡眠)), 键, 请求 }];
}
function 结算签名餐点(数据, 餐点, 旧数据) {
  const 事件 = { 有事件: true, 旧数据, 已扣食水: 签名食水扣量 };
  if (餐点.分笔) 消费长时分笔饮食(数据, 餐点.分笔, 事件);
  else {
    数据.顶层._派生[餐点.键] = 餐点.请求;
    处理即时请求(数据, 事件, false);
  }
}
function 消费长时分笔饮食(数据, 分点, 事件) {
  const { 批, 偏移 } = 分点;
  const 派 = 数据.顶层._派生;
  if (!偏移) {
    const 批次 = 操作序列批次令牌(数据, 批.原序列, 事件);
    const 上次 = 派.操作序列结果;
    if (上次?.批次 === 批次 && !批次.includes('?')) {
      批.重复 = true;
      上次.原因 = asArr(上次.原因).concat('同一批次的重复到达：本批次已执行过，本次未执行').slice(-12);
      return;
    }
    批.结果 = { 批次, 时间: 数据.顶层.时间, 已拒绝: false, 已反馈: false, 原因: [], 步骤: [] };
  }
  if (批.重复) return;
  派.操作序列 = [批.序列[偏移]];
  处理操作序列(数据, 事件, { 批次: 批.结果.批次, 偏移, 食水: 批.食水 ??= new Set() });
  const 步结果 = 派.操作序列结果;
  批.结果.原因 = [...new Set(批.结果.原因.concat(asArr(步结果?.原因)))].slice(-12);
  批.结果.步骤.push(...asArr(步结果?.步骤));
  派.操作序列结果 = 批.结果;
}

// 同轮选择冻结（仅内存，不落 stat_data、不动 schema）：事件入口先把「按序号选中的件」解析成对象引用，
// 供同一事件内后续的 储藏点存入/赠予 使用——防同轮前置步骤（装备、丢弃、取回）移动下标后把请求落到别的同名件。
// 三态：①捕获到件（引用仍在背包即命中）②捕获时该序号无此件（明确失败，绝不落到别的件）③入口未捕获（含事件中途生成的请求）→ 实时定位。
// 作用域仅本事件：由 处理即时请求 的 finally 恢复外层上下文（异常出口同样清空）；跨等待期不在覆盖范围内。
let 同轮冻结选择 = null;
function 同行装备选择族(名) { return '同行装备' + JSON.stringify(名); }
function 装备目标同伴名(请求) {
  const 名 = typeof 请求?.目标角色 === 'string' ? 请求.目标角色.trim() : '';
  return 名 === '主角' ? '' : 名;
}
function 同行装备角色(数据, 名) {
  const 表 = 数据.角色?.重要角色;
  return 表 && Object.hasOwn(表, 名) ? 表[名] : null;
}
function 同行装备容器(数据, 名) {
  const 角色 = 同行装备角色(数据, 名);
  return [asArr(角色?.角色背包?.物品栏), asArr(角色?.角色装备?.装备槽位), 角色?.角色装备?.服装槽位 || {}];
}
function 同行原件位置(容器, 件) {
  if (!件) return null;
  for (const [组, 栏] of 容器.entries()) {
    const 位 = Object.keys(栏).find(键 => 栏[键] === 件);
    if (位 !== undefined) return { 组, 位 };
  }
  return null;
}
function 绑定同行新增装备(冻, 件) {
  if (!冻.待入包 || 件?.物品名 !== 冻.物品名) return;
  冻.件 = 件;
  冻.待入包 = false;
}
// 副本提交按位置同步。按副本中的原件引用重新绑定，避免删掉前一项后沿用被覆盖的真件引用。
function 跟随同行装备副本(真, 副, 赠予目标 = '') {
  const 栏位 = new Map();
  const 跟随 = [];
  for (const 冻 of 同轮冻结选择?.values() || []) {
    if (!冻.同伴名) continue;
    if (!栏位.has(冻.同伴名)) {
      const 原容器 = 同行装备容器(真, 冻.同伴名);
      栏位.set(冻.同伴名, { 原容器, 副容器: 同行装备容器(副, 冻.同伴名) });
    }
    const { 原容器, 副容器 } = 栏位.get(冻.同伴名);
    const 原位置 = 同行原件位置(原容器, 冻.件);
    const 副件 = 原位置 ? 副容器[原位置.组][原位置.位] : null;
    const 待收 = 冻.待入包 && 冻.同伴名 === 赠予目标 && 冻.序号 >= 原容器[0].length;
    if (副件 || 待收) 跟随.push({ 冻, 副件, 待收 });
  }
  return () => {
    for (const { 冻, 副件, 待收 } of 跟随) {
      const 新容器 = 同行装备容器(真, 冻.同伴名);
      if (副件) {
        const 现位置 = 同行原件位置(同行装备容器(副, 冻.同伴名), 副件);
        冻.件 = 现位置 ? 新容器[现位置.组][现位置.位] : null;
      } else if (待收) 绑定同行新增装备(冻, 新容器[0][冻.序号]);
    }
  };
}
function 冻结同轮选择(数据) {
  const 主角 = (数据 && 数据.主角) || {};
  const 顶层 = (数据 && 数据.顶层) || {};
  const 派 = 顶层._派生 || {};
  // 储藏取回：入口按「储藏点名 + 轮首序号」把该点物品栏里的件绑成对象引用；执行期只认这一份引用，
  // 引用已离开该点即整笔明确失败（绝不按变化后的下标改抓同名的另一件）。按名校验与 FIFO 不变。
  const 收取回 = (请) => {
    if (!请 || typeof 请 !== 'object' || String(请.操作) !== '取回') return;
    const 点名 = String(请.储藏点名 == null ? '' : 请.储藏点名).trim();
    if (!点名) return;
    const 点列 = (顶层.地图系统 && Array.isArray(顶层.地图系统.储藏点)) ? 顶层.地图系统.储藏点 : null;
    const 点 = 点列 ? 点列.find(p => p && String(p.储藏点名 == null ? '' : p.储藏点名).trim() === 点名) : null;
    const 栏 = (点 && Array.isArray(点.物品栏)) ? 点.物品栏 : null;
    for (const r of (Array.isArray(请.物品) ? 请.物品 : [])) {
      if (!r || !r.物品名 || r.序号 === null || r.序号 === undefined) continue;
      const 键 = '储藏取回|' + 点名 + '|' + r.物品名 + '@' + Number(r.序号);
      if (表.has(键)) continue;
      const idx = Number(r.序号);
      const it = (栏 && Number.isInteger(idx) && idx >= 0 && 栏[idx] && 栏[idx].物品名 === r.物品名) ? 栏[idx] : null;
      表.set(键, { 捕获: true, 件: it }); // 捕获时不存在也登记 → 后续明确失败
    }
  };
  const 表 = new Map();
  const 收 = (族, 列表) => {
    for (const r of (Array.isArray(列表) ? 列表 : [])) {
      if (!r || !r.物品名 || r.序号 === null || r.序号 === undefined) continue;
      const 键 = 族 + '|' + r.物品名 + '@' + Number(r.序号);
      if (表.has(键)) continue;
      表.set(键, { 捕获: true, 件: 背包精确取(主角, r.物品名, Number(r.序号)) || null }); // 捕获时不存在也登记 → 后续明确失败
    }
  };
  const 收同行装备 = 请 => {
    const 同伴名 = 装备目标同伴名(请);
    if (!同伴名 || 请?.操作 !== '装备' || !请.物品名 || 请.序号 == null || 引用类型判定(请.实例ID).种类 !== '无') return;
    const 序号 = Number(请.序号);
    if (!Number.isInteger(序号) || 序号 < 0) return;
    const 键 = 同行装备选择族(同伴名) + '|' + 请.物品名 + '@' + 序号;
    if (表.has(键)) return;
    const 件 = asArr(同行装备角色(数据, 同伴名)?.角色背包?.物品栏)[序号];
    const 命中 = 件?.物品名 === 请.物品名;
    表.set(键, { 捕获: true, 件: 命中 ? 件 : null, 同伴名, 序号, 物品名: 请.物品名, 待入包: !命中 });
  };
  收同行装备(派.装备请求);
  const 存 = 派.储藏点请求;
  收('储藏点请求', 存 && String(存.操作) === '存入' ? 存.物品 : null);
  收取回(存);
  const 收交接 = 请 => {
    const 名 = 交接方名(请).交出;
    const 来源 = { 背包: { 物品栏: 交接来源栏(数据, 名) } };
    const 族 = 交接选择族(名);
    for (const r of asArr(请?.物品)) {
      if (!r?.物品名 || r.序号 == null || 引用类型判定(r.实例ID).种类 !== '无') continue;
      const 键 = 族 + '|' + r.物品名 + '@' + Number(r.序号);
      if (!表.has(键)) 表.set(键, { 捕获: true, 件: 背包精确取(来源, r.物品名, Number(r.序号)) || null, 交出方: 名 });
    }
  };
  收交接(派.赠予请求);
  // 同轮完整顺序（操作序列）里的步骤请求同样按序号冻结：序列每一步在执行时才装进 派[键]，
  // 入口此刻读顶层单槽读到的是 null，不在此收拢就会退化成实时下标定位（同轮移位后改抓别件）。
  for (const 步 of (Array.isArray(派.操作序列) ? 派.操作序列 : [])) {
    if (!步 || typeof 步 !== 'object') continue;
    const 键 = String(步.操作类型 == null ? '' : 步.操作类型).trim();
    const 请 = 步.请求;
    if (!请 || typeof 请 !== 'object') continue;
    if (键 === '储藏点请求') { 收('储藏点请求', String(请.操作) === '存入' ? 请.物品 : null); 收取回(请); }
    else if (键 === '赠予请求') 收交接(请);
    else if (键 === '装备请求') 收同行装备(请);
  }
  return 表.size ? 表 : null;
}
// 序号选择解析（两处消费点共用）：命中 / 捕获缺失 / 已离开背包 / 未捕获（实时定位）
function 解析序号选择(主角, 族, 名, 序号) {
  const 冻 = 同轮冻结选择 ? 同轮冻结选择.get(族 + '|' + 名 + '@' + Number(序号)) : null;
  if (冻 && 冻.捕获) {
    if (!冻.件) return { 状态: '捕获缺失', 件: null };
    if (背包栏(主角).indexOf(冻.件) >= 0) return { 状态: '命中', 件: 冻.件 };
    return { 状态: '已离开背包', 件: null };
  }
  return { 状态: '未捕获', 件: 背包精确取(主角, 名, Number(序号)) };
}
// 储藏取回序号解析：命中（引用的件仍在该点物品栏）/ 捕获缺失 / 已离开储藏点 / 未捕获（实时下标）
function 解析取回序号选择(储藏点名, 点栏, 名, 序号) {
  const 表 = 同轮冻结选择;
  if (表) {
    const 键 = '储藏取回|' + String(储藏点名 == null ? '' : 储藏点名).trim() + '|' + 名 + '@' + Number(序号);
    const 冻 = 表.get(键);
    if (冻 && 冻.捕获) {
      if (!冻.件) return { 状态: '捕获缺失', 件: null };
      if (Array.isArray(点栏) && 点栏.indexOf(冻.件) >= 0) return { 状态: '命中', 件: 冻.件 };
      return { 状态: '已离开储藏点', 件: null };
    }
  }
  const it = Array.isArray(点栏) ? 点栏[Number(序号)] : null;
  return { 状态: '未捕获', 件: (it && it.物品名 === 名) ? it : null };
}
function 冷原处理即时请求(数据, 事件 = null, 校验制作 = true) {
  维护铜毒状态(数据);
  const 外层冻结 = 同轮冻结选择; // 重入保护：本函数可经 结算 被嵌套调用，内层出口恢复外层上下文
  同轮冻结选择 = 冻结同轮选择(数据); // 事件入口先冻结按序号的选择（必须在任何会移动下标的步骤之前）
  try {
  // 以下主体缩进保持不变（最小差异）：只看 try/finally 的包围关系
  // 使用待办合并（机械去重：同操作+同物品名+同部位 求和；不结算）
  跑处理器('合并使用待办', () => 合并使用待办(数据));
  处理操作序列(数据, 事件); // 同轮完整顺序：先整体校验+拒绝或串行执行；无序列时空转
  // 生火请求处理（同一事件内加柴立即生效）
  跑处理器('处理生火请求', () => 处理生火请求(数据));
  // 装备/饮食请求（装备=状态栏即时；饮食=叙事确认型经解析助手转请求，立即生效）
  跑处理器('处理装备请求', () => 处理装备请求(数据));
  跑处理器('处理饮食请求', () => 处理饮食请求(数据, false, 事件?.已扣食水));
  跑处理器('处理营养补记', () => 处理营养补记(数据));
  // 洗澡（叙事驱动：健康 +2 / 冷却 12 小时）
  跑处理器('处理洗澡请求', () => 处理洗澡请求(数据));
  // 物品机制扩展：设备开关/换电池、效果物品使用、制作开始/取消/标记（立即生效）
  跑处理器('处理设备请求', () => 处理设备请求(数据));
  跑处理器('处理使用请求', () => 处理使用请求(数据));
  处理创伤救治请求(数据);
  结算已抑制疾病(数据);
  跑处理器('处理制作请求', () => 处理制作请求(数据));
  跑处理器('处理制作标记请求', () => 处理制作标记请求(数据,
    叙事制作请求(事件, '制作标记请求', 数据.顶层?._派生?.制作标记请求)));
  // 状态栏物品栏交互（第一期）：充电标记、丢弃、拆分（立即生效）
  跑处理器('处理充电请求', () => 处理充电请求(数据));
  跑处理器('处理丢弃请求', () => 处理丢弃请求(数据));
  跑处理器('处理拆分请求', () => 处理拆分请求(数据));
  // 状态栏物品栏交互（第三期）：储藏点、赠予（立即生效）
  跑处理器('处理储藏点请求', () => 处理储藏点请求(数据));
  跑处理器('处理赠予请求', () => 处理赠予请求(数据));
  if (校验制作) 清不满足的制作标记(数据);
  } finally {
    同轮冻结选择 = 外层冻结; // 正常结束与处理器抛错都不把本事件的捕获引用带出事件
  }
}

function 普通时间结算(数据, 起点, 分钟, 区间, 事件, 结算段 = 结算) {
  const 顶层 = 数据.顶层, 标签 = 顶层.行动标签, 轮末 = 顶层.时间;
  const 起 = 时间基准ms(起点), 止 = 时间基准ms(轮末);
  const 外部补给 = 事件?.长时补给 ?? (分钟 >= 24 * 60 ? {} : null);
  const 派 = 顶层._派生;
  if (派?.跳跃补给) {
    if (外部补给) Object.assign(外部补给, 跳跃补给许可(派.跳跃补给, !!事件?.剧情移动?.在途 || !!事件?.正在赶路));
    delete 派.跳跃补给;
  }
  const 长时 = 事件?.长时作息 ?? (止 - 起 >= 长时作息起算毫秒);
  const 计划 = 事件?.整轮睡眠 ?? 睡眠归时(起, 止, 区间, !事件?.正在赶路 && !事件?.剧情移动?.在途, hasTag(标签, '睡眠'));
  if (!计划.length || !计划.some(段 => 段.开始 < 止 && 段.结束 > 起)) {
    const 睡 = !计划.length && !长时 && 区间?.保持清醒 !== true && !(时间基准ms(区间?.结束) > 时间基准ms(区间?.开始)) && hasTag(标签, '睡眠');
    return 结算段(数据, 分钟, 睡, false, 事件, 起点, { 外部补给 });
  }
  const 点 = [...new Set([起, 止, ...计划.flatMap(段 => [段.开始, 段.结束])])]
    .filter(时刻 => 时刻 >= 起 && 时刻 <= 止).sort((a, b) => a - b);
  处理即时请求(数据, 事件, false);
  let 清醒标签 = asArr(顶层.行动标签).filter(t => t !== '睡眠');
  let 首段 = true;
  try {
    for (let i = 1; i < 点.length; i++) {
      const 段起 = 点[i - 1], 段止 = 点[i], 睡段 = 取当前睡段(计划, 段起);
      const 睡 = !!睡段 && (!睡段.自动 || !当前不宜睡眠(顶层));
      顶层.时间 = 格式化(段止);
      顶层.行动标签 = 睡 ? 清醒标签.concat('睡眠') : 清醒标签;
      结算段(数据, (段止 - 段起) / 60000, 睡, false, null, 格式化(段起), { 跳过即时: true, 跳过架势: !首段, 外部补给, 推演同行睡眠: 长时 || !!睡段?.自动, 同行作息: 长时 || 睡段?.自动 ? 计划 : null });
      清醒标签 = asArr(顶层.行动标签).filter(t => t !== '睡眠');
      首段 = false;
    }
  } finally {
    顶层.时间 = 轮末;
    顶层.行动标签 = hasTag(标签, '制作') && !hasTag(清醒标签, '制作') ? 标签.filter(t => t !== '制作') : 标签;
  }
}

function 冷原结算(数据, 分钟, 是否睡眠, 跳跃中 = false, 事件 = null, 本段起时 = null, 选项 = null) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 外层自然疾病批次 = 当前自然疾病批次;
  const 时间前态 = 选项 && Object.prototype.hasOwnProperty.call(选项, '时间前态')
    ? 选项.时间前态 : 事件?.旧数据;
  当前自然疾病批次 = null;
  try {
    // 即时请求处理块（先于时间结算，分钟=0 也执行——解析助手写入的请求立即结算，防单对象覆盖/滞留）
    if (!选项?.跳过即时) 处理即时请求(数据, 事件, false);
    清不满足的制作标记(数据, 分钟 > 0 && !是否睡眠 && !跳跃中);
    结算效果状态(数据, 0); // 先结束满足条件的效果；零时间更新也执行
    if (分钟 <= 0) return;
    当前自然疾病批次 = {
      总分钟: Math.max(0, Number(分钟) || 0),
      顶层,
      起始毫秒: 本段起时 !== null ? 时间基准ms(本段起时) : 时间基准ms(顶层.时间) - 分钟 * 60000,
      已过分钟: 0,
      新病剩余分钟: new Map(),
      新病起始分钟: new Map(),
    };
    try {
  const 成就库 = 顶层.成就系统?.成就库;
  const 能量上限 = Math.round(应用加成(3000, 加成聚合(成就库, '主角.能量上限')));
  const 水分上限 = Math.round(应用加成(3000, 加成聚合(成就库, '主角.水分上限')));
  const 旧顶层 = 时间前态?.顶层;
  const 附加环境 = asArr(顶层.附加环境);
  const 有火 = 有燃篝火(顶层);
  const 原有火 = 选项?.轮首有火 === true || 有燃篝火(旧顶层);
  const 本段附加环境 = 有火 ? 附加环境 : [
    ...附加环境.filter(x => !是结构化篝火(x)), ...(原有火 ? [结构化篝火条目()] : []),
  ];
  const 温差段 = 段内温差(数据, 分钟, 本段附加环境);
  当前自然疾病批次.温差段 = 温差段;
  const 战斗中 = 战斗中判定(顶层);
  const 旧战斗中 = 旧顶层 ? 战斗中判定(旧顶层) : 战斗中;
  const 战斗分钟 = 是否睡眠 ? 0 : 分钟 * (Number(旧战斗中) + Number(战斗中)) / 2;
  const 行动消耗系数 = (顶, 战斗) => 是否睡眠 ? 1 : 战斗 ? 3 : hasTag(顶.行动标签, '制作') ? 2 : 1;

  // —— 行动消耗系数：战斗三值（能量/水分/精神）×3；制作 能量/精神 ×2（水分不翻倍）；两者并存时战斗优先；睡眠时不应用（睡眠中不战斗不制作）——
  const 能量系数 = (行动消耗系数(旧顶层 || 顶层, 旧战斗中) + 行动消耗系数(顶层, 战斗中)) / 2;
  const 水分系数 = 1 + 2 * 战斗分钟 / 分钟;
  const 精神系数 = 能量系数;
  const 外部补给 = 选项?.外部补给;
  const 补 = 选项?.补给 ?? 外部补给;
  const 有外部补给 = !外部补给 || 读驻留条件(顶层) === '可补给' && 可安全驻留(顶层);
  const 食物覆盖 = 有外部补给 ? Math.min(分钟, 补?.食物分钟 ?? 0) : 0;
  const 饮水覆盖 = 有外部补给 ? Math.min(分钟, 补?.饮水分钟 ?? 0) : 0;
  const 本段初始资源 = {
    能量: (主角.能量 ?? 3000) + (补?.得Cal ?? 0),
    水分: (主角.水分 ?? 3000) + (补?.得ml ?? 0),
    精神: 主角.精神 ?? 100,
  };

  // 能量与水分在实际睡眠时按基础速率的 60% 消耗。
  const 资源倍率 = 是否睡眠 ? 睡眠资源倍率 : 1;
  const 能量消耗 = 跳跃资源消耗(主角, '主角.能量消耗速度', 分钟, 食物覆盖) * 能量系数 * 资源倍率;
  const 水分消耗 = 跳跃资源消耗(主角, '主角.水分消耗速度', 分钟, 饮水覆盖) * 水分系数 * 资源倍率;
  if (外部补给) {
    外部补给.食物分钟 = Math.max(0, (外部补给.食物分钟 ?? 0) - 食物覆盖);
    外部补给.饮水分钟 = Math.max(0, (外部补给.饮水分钟 ?? 0) - 饮水覆盖);
  }
  主角.能量 = clamp(本段初始资源.能量 - 能量消耗, 0, 能量上限);
  主角.水分 = clamp(本段初始资源.水分 - 水分消耗, 0, 水分上限);
  const 补给余量 = 选项?.补给余量;
  if (补给余量) {
    补给余量.得Cal = Math.max(0, 本段初始资源.能量 - 能量消耗 - 能量上限);
    补给余量.得ml = Math.max(0, 本段初始资源.水分 - 水分消耗 - 水分上限);
  }
  记史(顶层, '能量', '时间消耗', 主角.能量);
  记史(顶层, '水分', '时间消耗', 主角.水分);

  // —— 精神：每 12 分钟 -1（受行动系数 + 消耗速度效果）；睡眠每小时 +10（受成就加成 精神恢复速度；上限受 精神上限 成就——末世情书 +10）——
  const 精神上限 = Math.round(应用加成(100, 加成聚合(成就库, '主角.精神上限')));
  const 精神消耗效果 = 段内效果百分比(主角, '主角.精神消耗速度', 分钟); // 减幅封顶 -100%（防多项叠加变成负消耗=精神回涨）
  const 睡眠精神恢复率 = 是否睡眠
    ? 应用加成(10, 加成聚合(成就库, '主角.精神恢复速度')) * (1 + 段内效果百分比(主角, '主角.精神恢复速度', 分钟) / 100)
    : 0;
  if (!是否睡眠) {
    主角.精神 = clamp((主角.精神 ?? 100) - (分钟 / 12) * 精神系数 * (1 + 精神消耗效果 / 100), 0, 精神上限);
    记史(顶层, '精神', '时间消耗', 主角.精神);
  }

  const 已确认制作 = asArr(主角.背包?.物品栏).some(it => it?.制作专属?.是否在制作 === true && 本轮确认制作.has(it));
  const 能制作 = (顶, 战斗, 已确认 = false) => !跳跃中 && !是否睡眠 && !战斗
    && (已确认 || hasTag(顶.行动标签, '制作') && !hasTag(顶.行动标签, '休息'));
  const 现可制作 = 能制作(顶层, 战斗中, 已确认制作);
  const 原可制作 = 旧顶层 ? 能制作(旧顶层, 旧战斗中, 已确认制作) : 现可制作;
  const 制作分钟 = 分钟 * (Number(现可制作) + Number(原可制作)) / 2;
  if (制作分钟 > 0) {
    const 栏 = asArr(主角.背包?.物品栏).filter(it => it?.制作专属);
    let 延续目标 = null;
    if (原可制作 && !现可制作) {
      const 前栏 = asArr(时间前态?.主角?.背包?.物品栏).filter(it => it?.制作专属);
      const 前目标 = 制作推进目标(前栏);
      const 前身份 = 件身份(前目标);
      const 同件 = 前身份 ? 栏.filter(it => 件身份(it) === 前身份) : [];
      if (同件.length === 1 && !制作推进条件(数据, 同件[0]).缺口.length) 延续目标 = 同件[0];
    }
    const 制作目标 = 制作推进目标(栏, 延续目标);
    let 可用分钟 = 制作分钟;
    if (制作目标 && 有火) {
      const 无火环境 = 附加环境.filter(x => !是结构化篝火(x));
      const 无火 = { ...数据, 顶层: { ...顶层, 附加环境: 无火环境 } };
      if (!制作推进条件(数据, 制作目标).缺口.length && 制作推进条件(无火, 制作目标).缺口.length) {
        const 从后半开始 = !原可制作 ? 分钟 / 2 : 0;
        可用分钟 = Math.min(制作分钟, Math.max(0, Number(顶层._派生?.篝火剩余分钟) - 从后半开始));
      }
    }
    if (可用分钟 > 0) {
      if (现可制作) 结算制作(数据, 可用分钟);
      else if (延续目标) {
        const 现标签 = 顶层.行动标签;
        顶层.行动标签 = 旧顶层.行动标签;
        try { 结算制作(数据, 可用分钟, false, false, 延续目标); }
        finally { 顶层.行动标签 = 现标签; }
      }
    }
  }

  // —— 电器设备耗电 + 充电宝/固定电源充电（充电中时）——充电宝/设备相关保留在本脚本——
  const 设备结算 = 结算设备(数据, 分钟);
  // —— 手机电量：放电（-1%/h，待机耗电减免/电量下限成就加成）与耗尽自动关机由「小手机综合模块」承担（独立第六脚本，经全局接口调用）——
  // 第三个参数＝本批次手机实际供电分钟（充电宝中途耗尽/接力按实供累加）：手机侧只对未供电分钟结算待机耗电
  const 桥结算手机 = 取共享接口('结算手机');
  if (typeof 桥结算手机 === 'function') {
    const 手机原状态 = 顶层.小手机?.设备状态;
    const 手机持有且开机 = 手机原状态?.是否持有手机 === true && 手机原状态.是否开机 === true;
    桥结算手机.call(globalThis, 数据, 分钟, 设备结算 && 设备结算.手机供电分钟);
    if (手机持有且开机 && 顶层.小手机?.设备状态?.是否开机 === false && Number(主角.电量) === 0) {
      同步记剧情通知事实事件(顶层, '设备断电', '注意：手机没电关机了。', '手机断电');
    }
  }
  else if (!globalThis.__小手机缺告警__) { globalThis.__小手机缺告警__ = true; console.warn('[冷代码] 小手机综合模块未加载：手机电量放电/自动关机未结算'); }

  // —— 篝火燃烧倒计时：附加环境含"篝火"且剩余>0 → 每分钟递减；归零自动移除"篝火"并清空火堆燃料（燃料耗尽，重量释放）——
  const 派火 = 顶层._派生 || (顶层._派生 = {});
  const 附环 = Array.isArray(顶层.附加环境) ? 顶层.附加环境 : [];
  if (附环.some(是结构化篝火)) {
    if ((派火.篝火剩余分钟 || 0) > 0) {
      派火.篝火剩余分钟 = Math.max(0, (派火.篝火剩余分钟 || 0) - 分钟);
      if (派火.篝火剩余分钟 <= 0) {
        清理篝火(顶层); // 燃料燃尽：火堆记录清空，重量随消耗释放
        同步记剧情通知事实事件(顶层, '篝火熄灭', '注意：篝火已经熄灭。', '篝火熄灭');
      }
    } else {
      清理篝火(顶层); // 无燃料的火立即熄灭（燃料已消耗不可回收）
    }
  } else if ((派火.火堆燃料?.length) || (派火.篝火剩余分钟 || 0) > 0) {
    清理篝火(顶层); // 火被手动移除/熄灭（含陈旧剩余残留自愈）：燃料损失不可回收（重量随消耗释放）
  }

  if (!选项?.跳过架势 && !冷取样驱动 && !冷跳跃段驱动) 结算架势(数据, 分钟);

  // —— 健康累计缺失时长（检测→累加→扣血→清零；清零时未满 X 分钟部分舍去；每累计满 60 分钟 -1（能量/水分）、每累计满 120 分钟 -1（精神）、每累计满 10 分钟 -1（寒冷）、每累计满 5 分钟 -1（冻伤））——
  const 缺失 = 主角.健康累计缺失时长 || (主角.健康累计缺失时长 = {});
  缺失.能量为0 = Number(缺失.能量为0) || 0;
  缺失.水分为0 = Number(缺失.水分为0) || 0;
  缺失.精神为0 = Number(缺失.精神为0) || 0;
  缺失.寒冷 = Number(缺失.寒冷) || 0;
  缺失.自然发病累计健康损失 = Math.max(0, Number(缺失.自然发病累计健康损失) || 0);
  // 物品效果禁止与健康值相关（健康=整体免疫，不受物品影响）；健康扣减仅由机制/成就（健康恢复速度）驱动
  const 扣主角健康 = (n, 标记死亡 = true, 因素 = '缺失侵蚀', 事件分钟 = null) => {
    const 请求 = Number(n);
    const 前健康 = 有效健康(主角.健康, 主角.疾病);
    if (!(请求 > 0) || !Number.isFinite(前健康)) return 0;
    if (!(前健康 > 0)) {
      if (标记死亡) 记缓慢死亡(数据);
      return 0;
    }
    const 目标健康 = clamp(前健康 - 请求, 0, 100);
    const 实际 = Math.max(0, 前健康 - 目标健康);
    if (!(实际 > 0)) return 0;
    主角.健康 = 目标健康;
    记史(顶层, '健康', 因素, 主角.健康, 40, null, 前健康, 结算记史时刻(顶层, 事件分钟));
    if (当前自然疾病批次 && 事件分钟 !== null) 当前自然疾病批次.已过分钟 = 事件分钟;
    if (目标健康 > 0) 累计自然发病(数据, 实际);
    if (标记死亡 && (主角.健康 ?? 0) <= 0) 记缓慢死亡(数据);
    return 实际;
  };
  const 同行 = new Set(asArr(主角.同行栏));
  const 空气感染起时 = new Map();
  if (暴露结算(顶层)) {
    const 环序 = { 清朗: 0, 灰霾: 1, 暗雾: 2, 瘴流: 3 };
    const 级序 = { 高暴露: 0, 中暴露: 1, 低暴露: 2, 无暴露: 3 };
    const 段起毫秒 = 当前自然疾病批次.起始毫秒;
    const 污染后态 = 选项?.污染后态 ?? 已知节点污染转场(旧顶层, 顶层, 段起毫秒, 段起毫秒 + 分钟 * 60000);
    const 段环境 = 顶层.环境感染度 || '清朗';
    const 当前环境 = 环境污染度门控(顶层) ? '清朗' : 污染后态?.环境 || 段环境;
    const 旧环境 = 污染后态?.原环境 || 旧顶层?.环境感染度 || 段环境;
    if (!(当前环境 in 环序)) 环境异常告警(当前环境);
    const 当前污染 = (环序[当前环境] ?? 0) > 0, 旧污染 = (环序[旧环境] ?? 0) > 0;
    const 环境 = 旧污染 && !当前污染 ? 旧环境 : 当前环境;
    const 转场 = 当前污染 !== 旧污染;
    let 环境分钟 = 转场 ? 分钟 / 2 : 分钟;
    let 暴露起点 = 转场 && 当前污染 ? 分钟 - 环境分钟 : 0;
    if (污染后态 && 转场) {
      const 段起 = 当前自然疾病批次.起始毫秒;
      const 中点 = (污染后态.起点 + 污染后态.终点) / 2;
      const 有效起 = 当前污染 ? Math.max(段起, 中点) : 段起;
      const 有效止 = 当前污染 ? 段起 + 分钟 * 60000 : Math.min(段起 + 分钟 * 60000, 中点);
      环境分钟 = Math.max(0, (有效止 - 有效起) / 60000);
      暴露起点 = Math.max(0, (有效起 - 段起) / 60000);
    }
    // 只计算污染开始后的实际区间。地点转场仍以各段自己的起止为准。
    const 期初 = Math.max(0, (空气传播起点 - 段起毫秒) / 60000);
    if (期初 > 0) {
      const 原止 = 当前污染 ? 分钟 : 暴露起点 + 环境分钟;
      暴露起点 = 转场 && 当前污染 && !污染后态 ? 期初 : Math.max(暴露起点, 期初);
      环境分钟 = Math.max(0, 原止 - 暴露起点);
    }
    const 防护分钟 = 环境 === '清朗' ? 0 : 环境分钟;
    const 取口罩 = 取佩戴口罩;
    const 离场口罩防护 = 污染后态?.离场口罩防护;
    const 推进暴露 = (暴露, 感染, 等级, 旧等级, 装备, 角色 = null) => {
      if (!暴露) return;
      const 口罩项 = 离场口罩防护 && 取口罩(装备);
      const 口罩 = typeof 口罩项 === 'object' && 口罩项;
      const 防护 = 取口罩(装备)?.口罩专属?.暴露防护等级 === '高暴露' ? (级序[等级] ?? 0)
        : Math.max(级序[等级] ?? 0, 级序[旧等级] ?? 0, (口罩 && 离场口罩防护.get(口罩)) || 0);
      if (口罩) 离场口罩防护.set(口罩, 防护);
      const 原时长 = Math.max(0, Number(暴露.累计暴露时长) || 0);
      const 不足 = 防护 < (环序[环境] ?? 0);
      if (不足) 暴露.累计暴露时长 = 原时长 + 环境分钟;
      else if (环境 === '清朗' || 防护 === 级序.无暴露) 暴露.累计暴露时长 = Math.max(0, 原时长 - 环境分钟);
      if (!感染 || 感染.是否感染 || 环境分钟 <= 0 || 暴露.累计暴露时长 < 60) return;
      const 跨阈值 = 原时长 >= 60 ? 0 : 暴露起点 + Math.max(0, 60 - 原时长);
      const 门槛偏移 = Math.max(0, (空气传播起点 - 当前自然疾病批次.起始毫秒) / 60000);
      const 感染偏移 = Math.min(分钟, Math.max(跨阈值, Number.isFinite(门槛偏移) ? 门槛偏移 : 0));
      const 时刻 = 结算记史时刻(顶层, 感染偏移);
      if (感染度门槛({ 当前难度: 顶层.当前难度, 时间: 时刻 })) 空气感染起时.set(角色 || 主角, 感染偏移);
    };
    推进暴露(主角.暴露度, 主角.感染倒计时, 算暴露等级最终(顶层, 主角.装备),
      时间前态?.主角 ? 算暴露等级最终(旧顶层 || 顶层, 时间前态.主角.装备) : undefined, 主角.装备);
    Object.entries(数据.角色?.重要角色 || {}).forEach(([角色名, 角色]) => {
      if (!同行.has(角色名) || !角色) return;
      const 旧角色 = 时间前态?.角色?.重要角色?.[角色名];
      推进暴露(角色.角色暴露度, 角色.角色感染倒计时, 算暴露等级(角色.角色装备),
        旧角色 ? 算暴露等级(旧角色.角色装备) : undefined, 角色.角色装备, 角色);
    });
    // 重要角色口罩耐久（同主角规则：佩戴每分钟 -1，耗尽降为中暴露，口罩不消失）——完善重要角色使其与主角一致；路人角色彻底不机械结算（暴露度/口罩耐久均由 AI 维护）
    Object.entries(数据.角色?.重要角色 || {}).forEach(([角色名, 角色]) => {
      // 口罩单罩（算暴露等级 一致）：服装槽口罩优先；无则装备槽旧数据唯一
      if (!同行.has(角色名)) return;
      const 角罩 = 取口罩(角色?.角色装备);
      const 角罩们 = 角罩 ? [角罩] : [];
      角罩们.forEach(item => {
        if (item?.口罩专属 && item.口罩专属.口罩可用剩余时长 != null) {
          const 原时长 = Number(item.口罩专属.口罩可用剩余时长);
          const 原防护 = item.口罩专属.暴露防护等级;
          item.口罩专属.口罩可用剩余时长 = Math.max(0, 原时长 - 防护分钟);
          if (item.口罩专属.口罩可用剩余时长 <= 0) {
            item.口罩专属.口罩可用剩余时长 = null;
            item.口罩专属.暴露防护等级 = '中暴露';
            const 现在需要防护 = 级序.中暴露 < (环序[当前环境] ?? 0);
            if (原时长 > 0 && Number.isFinite(原时长) && ['低暴露', '无暴露'].includes(原防护)
                && 现在需要防护 && asArr(主角.同行栏).includes(角色名)
                && 角色.角色感染倒计时?.是否感染 !== true && !空气感染起时.has(角色)) {
              同步记剧情通知事实事件(顶层, '同伴口罩耗尽',
                '注意：' + 角色名 + '的口罩已经挡不住这里的污染，需要更换。',
                JSON.stringify(['同伴口罩耗尽', 角色名, 件身份(item)]));
            }
          }
        }
      });
    });
    // 低/无暴露口罩耐久：佩戴每分钟 -1，耗尽降为中暴露（布条遮掩状态，口罩不消失）
    // 口罩单罩（算暴露等级 一致）：服装槽口罩优先；无则装备槽旧数据唯一
    const 罩 = 取口罩(主角.装备);
    const 罩们 = 罩 ? [罩] : [];
    罩们.forEach(item => {
      if (item?.口罩专属 && item.口罩专属.口罩可用剩余时长 != null) {
        const 原时长 = Number(item.口罩专属.口罩可用剩余时长);
        const 原防护 = item.口罩专属.暴露防护等级;
        const 扣后 = Math.max(0, (item.口罩专属.口罩可用剩余时长 ?? 0) - 防护分钟);
        item.口罩专属.口罩可用剩余时长 = 扣后 > 0 ? 扣后 : null;
        if (item.口罩专属.口罩可用剩余时长 === null) item.口罩专属.暴露防护等级 = '中暴露';
        if (扣后 <= 0 && Number.isFinite(原时长) && 原时长 > 0 && ['低暴露', '无暴露'].includes(原防护)) {
          // 耗尽与通知均在当前结算副本内，按耗尽后的实际防护判断表象。
          // 事件失败 → 本段抛错拒绝副本提交（口罩保持原值、可重试），不静默忽略 null 当成功。
          const 身份 = 记口罩耗尽事实(顶层, 数据, 主角, item);
          if (!身份) throw new Error('口罩耗尽通知事件存储失败');
        }
      }
    });
  }
  const 其余健康损失 = new Map();
  const 执行健康损失 = (角色, 感染, 分钟, 执行) => {
    if (!空气感染起时.has(角色) && !人类感染生效(感染, 顶层)) return 执行();
    const 队列 = 其余健康损失.get(角色) || [];
    队列.push({ 分钟, 执行 });
    其余健康损失.set(角色, 队列);
  };
  const 缺失扣除队列 = [];
  const 按周期扣健康 = (字段, 周期, 因素, 缺失分钟 = 分钟, 起点分钟 = 0, 余额 = 缺失, 队列 = 缺失扣除队列) => {
    const 旧累计 = Math.max(0, Number(余额[字段]) || 0);
    const 总累计 = 旧累计 + Math.max(0, 缺失分钟);
    const 次数 = Math.floor(总累计 / 周期);
    if (次数 > 0) {
      const 首次分钟 = 起点分钟 + Math.max(1, 周期 - (旧累计 % 周期));
      for (let i = 0; i < 次数; i++) {
        队列.push({ 分钟: Math.min(当前自然疾病批次.总分钟, 首次分钟 + i * 周期), 因素 });
      }
    }
    余额[字段] = 总累计 - 次数 * 周期;
  };
  const 结算本段归零 = (资源, 字段, 周期, 速率, 覆盖 = 0, 初始 = 本段初始资源, 余额 = 缺失, 队列 = 缺失扣除队列) => {
    const 初值 = Math.max(0, Number(初始[资源]) || 0);
    const 归零前 = 初值 > 0 ? (速率 > 0 ? Math.min(分钟, 覆盖 + 初值 / 速率) : 分钟) : 覆盖;
    if (初值 > 0 || 覆盖 > 0) 余额[字段] = 0;
    按周期扣健康(字段, 周期, '缺失侵蚀', Math.max(0, 分钟 - 归零前), 归零前, 余额, 队列);
  };
  const 睡或休 = 是否睡眠 || hasTag(顶层.行动标签, '休息') || hasTag(顶层.行动标签, '睡眠');
  if ((主角.能量 ?? 0) <= 0) 结算本段归零('能量', '能量为0', 60, 能量消耗 / (分钟 - 食物覆盖 || 1), 食物覆盖); else 缺失.能量为0 = 0;
  if ((主角.水分 ?? 0) <= 0) 结算本段归零('水分', '水分为0', 60, 水分消耗 / (分钟 - 饮水覆盖 || 1), 饮水覆盖); else 缺失.水分为0 = 0;
  if ((主角.精神 ?? 0) <= 0) 结算本段归零('精神', '精神为0', 120, 精神系数 * (1 + 精神消耗效果 / 100) / 12);
  else if (睡或休 && (主角.精神 ?? 0) > 0) 缺失.精神为0 = 0;
  for (const [起, 止, 温差] of 温差段) {
    if (温差 > 0) 缺失.寒冷 = 0;
    else if (温差 >= -3) 按周期扣健康('寒冷', 10, '缺失侵蚀', 止 - 起, 起);
  }
  // 温差 < -3：不累计寒冷通道，走"冻伤"分部位疾病恶化（每累计满 5 分钟 -1）
  // 多项缺失按实际触发时刻共同结算；同刻保留通道顺序，余额与时间不能倒置。
  缺失扣除队列.sort((a, b) => a.分钟 - b.分钟);
  for (const 扣 of 缺失扣除队列) {
    执行健康损失(主角, 主角.感染倒计时, 扣.分钟, () => 扣主角健康(1, true, 扣.因素, 扣.分钟));
  }

  const 同伴段内倍率 = new Map(Object.values(数据.角色?.重要角色 || {}).map(角色 => [角色,
    Object.fromEntries(['能量消耗速度', '水分消耗速度', '精神消耗速度', '精神恢复速度']
      .map(目标 => [目标, 段内效果百分比(角色, '角色.' + 目标, 分钟)]))]));
  const 扣角色健康 = (角色, n, 实际分钟, 因素) => {
    if (!(n > 0)) return;
    执行健康损失(角色, 角色.角色感染倒计时, 实际分钟, () => {
      if (角色.角色生命状态 !== '存活') return;
      const 前 = 有效健康(角色.角色健康 ?? 100, 角色.角色疾病);
      角色.角色健康 = clamp(前 - n, 0, 100);
      记史(顶层, '健康', 因素, 角色.角色健康, 20, 角色, 前, 结算记史时刻(顶层, 实际分钟));
      if (角色.角色健康 <= 0) 角色.角色生命状态 = '死亡';
    });
  };
  const 同伴睡眠恢复 = new Map();
  // 同行使用主角的活动倍率，睡眠只结算本人明确经过的时长。
  const 角色系数 = 水分系数;
  const 本段同行名单 = new Set(asArr(主角.同行栏));
  for (const [角色名, 角色] of Object.entries(数据.角色?.重要角色 || {})) {
    if (!角色 || (角色.角色生命状态 != null && 角色.角色生命状态 !== '存活')) continue;
    const 可随行休息 = 是否睡眠 && 选项?.推演同行睡眠 && 本段同行名单.has(角色名) && !当前不宜睡眠(顶层);
    const 实睡 = 同行实际睡眠分钟(数据, 角色名, 分钟, 可随行休息, 选项?.同行作息, 本段起时);
    if (!本段同行名单.has(角色名) && 实睡 <= 0) continue;
    const 倍率 = 同伴段内倍率.get(角色);
    const 是同行 = 本段同行名单.has(角色名);
    const 清醒 = 是同行 ? Math.max(0, 分钟 - 实睡) : 0;
    const 计耗分钟 = 清醒 * 角色系数 + 实睡 * 睡眠资源倍率;
    // 公共供给按本段起点起算；随身食水仍由每个人的饮食请求处理。
    const 个人消耗 = 覆盖 => 分钟 > 0 ? 计耗分钟 * Math.max(0, 分钟 - 覆盖) / 分钟 : 0;

    const 初始 = { 能量: 同伴数值(角色, '能量', false), 水分: 同伴数值(角色, '水分', false), 精神: 同伴数值(角色, '精神', false) };
    const 回复 = 实睡 / 60 * 10 * (1 + (倍率?.精神恢复速度 ?? 0) / 100);
    const 精神损耗 = 清醒 / 12 * 角色系数 * (1 + (倍率?.精神消耗速度 ?? 0) / 100);
    if (是同行) {
      const 余额 = 角色._派生?.健康累计缺失时长 || {};
      const 队列 = [];
      const 结算消耗 = (键, 覆盖, 消耗, 上限) => {
        const 字段 = 键 + '为0';
        const 现值 = clamp(初始[键] - 消耗, 0, 上限);
        if (现值 > 0) 余额[字段] = 0;
        else 结算本段归零(键, 字段, 键 === '精神' ? 120 : 60, 消耗 / (分钟 - 覆盖 || 1), 覆盖, 初始, 余额, 队列);
        return 现值;
      };
      角色.角色能量 = 结算消耗('能量', 食物覆盖, 个人消耗(食物覆盖) * 2 * (1 + (倍率?.能量消耗速度 ?? 0) / 100), 3000);
      角色.角色水分 = 结算消耗('水分', 饮水覆盖, 个人消耗(饮水覆盖) * 2 * (1 + (倍率?.水分消耗速度 ?? 0) / 100), 3000);
      记史(顶层, '能量', '时间消耗', 角色.角色能量, 20, 角色);
      记史(顶层, '水分', '时间消耗', 角色.角色水分, 20, 角色);
      结算消耗('精神', 0, 精神损耗, 100);
      if (回复 > 0) 余额.精神为0 = 0;
      if (Object.values(余额).some(x => x > 0)) (角色._派生 ||= {}).健康累计缺失时长 = 余额;
      else if (角色._派生) delete 角色._派生.健康累计缺失时长;
      for (const 扣 of 队列.sort((a, b) => a.分钟 - b.分钟)) 扣角色健康(角色, 1, 扣.分钟, 扣.因素);
    }
    if (实睡 > 0) 同伴睡眠恢复.set(角色, { 实睡, 回复, 精神损耗, 是同行 });
    else {
      角色.角色精神 = clamp(初始.精神 - 精神损耗, 0, 100);
      记史(顶层, '精神', '时间消耗', 角色.角色精神, 20, 角色);
    }
  }
  // —— 疾病：治愈剩余递减 / 恶化扣减 / 归零删除 + 状态同步（主角 + 重要角色 + 路人角色）——
  const 主角疾病 = 主角.疾病;
  if (主角疾病) {
    // 疾病恶化本身也可能跨过自然发病阈值；新病必须在同一批次按出生时刻消费剩余分钟，
    // 否则整批结算与按段结算会出现不同的治愈倒计时/恶化终态。
    const 已结算主角疾病 = new Set();
    const 待结算主角疾病 = Object.keys(主角疾病);
    while (待结算主角疾病.length) {
      const 键 = 待结算主角疾病.shift();
      if (已结算主角疾病.has(键)) continue;
      已结算主角疾病.add(键);
      const 新病剩余分钟 = 当前自然疾病批次?.新病剩余分钟;
      const 新病起始分钟 = 当前自然疾病批次?.新病起始分钟;
      const 是本批新病 = 新病剩余分钟?.has(键) === true;
      const 本病分钟 = 是本批新病 ? 新病剩余分钟.get(键) : 分钟;
      const 本病起始分钟 = 是本批新病 ? (新病起始分钟.get(键) || 0) : 0;
      const 记录主角疾病事件 = 事件分钟 => {
        if (!当前自然疾病批次) return;
        const 偏移 = Number.isFinite(Number(事件分钟)) ? Math.max(0, Number(事件分钟)) : 0;
        当前自然疾病批次.已过分钟 = Math.min(当前自然疾病批次.总分钟, 本病起始分钟 + 偏移);
      };
      结算疾病条目(主角疾病, 键, 主角疾病[键], 主角.状态, 数据, 本病分钟, n => {
        const 实际分钟 = 当前自然疾病批次.已过分钟;
        执行健康损失(主角, 主角.感染倒计时, 实际分钟, () => 扣主角健康(n, true, '疾病恶化', 实际分钟));
      }, 主角.效果状态, 记录主角疾病事件,
        疾病温差区间(温差段, 本病起始分钟, 本病分钟), 当前自然疾病批次.起始毫秒 + 本病起始分钟 * 60000);
      Object.keys(主角疾病).forEach(新键 => { if (!已结算主角疾病.has(新键) && !待结算主角疾病.includes(新键)) 待结算主角疾病.push(新键); });
    }
  }
  ['重要角色', '路人角色'].forEach(类 => Object.entries(数据.角色?.[类] || {}).forEach(([角色名, 角色]) => {
    if (!角色?.角色疾病) return;
    const 角色温差 = 类 === '重要角色' && 同行.has(角色名)
      ? 算温差({ 顶层, 主角: { 装备: 角色.角色装备, 效果状态: 角色.角色效果状态 } }, 本段附加环境)
      : null;
    let 疾病事件分钟 = 0;
    const 扣 = n => 扣角色健康(角色, n, 疾病事件分钟, '疾病恶化');
    const 痊愈 = {};
    Object.keys(角色.角色疾病).forEach(键 => {
      const 病 = 角色.角色疾病[键];
      结算疾病条目(角色.角色疾病, 键, 病, 角色.角色状态, 数据, 分钟, 扣, 角色.角色效果状态, m => { 疾病事件分钟 = m; }, 角色温差, 当前自然疾病批次.起始毫秒);
      if (!Object.prototype.hasOwnProperty.call(角色.角色疾病, 键)) 痊愈[键] = 病;
    });
    同步已知疾病(角色, 痊愈);
  }));

  // 敌人病伤只沿用已申报的病程；不新建敌人健康/营养，不把病伤记录转成命中或死亡结论。
  ['人类敌人', '感染者敌人'].forEach(类 => Object.values(数据.敌人?.[类] || {}).forEach(敌 => {
    if (!敌?.敌人疾病) return;
    Object.keys(敌.敌人疾病).forEach(键 => {
      结算疾病条目(敌.敌人疾病, 键, 敌.敌人疾病[键], 敌.敌人状态, 数据, 分钟, () => {}, null, null, 疾病温差区间(温差段, 0, 分钟), 当前自然疾病批次.起始毫秒);
    });
  }));

  结算感染(数据, 分钟, 扣主角健康, 其余健康损失, 空气感染起时);
  if (是否睡眠 && 主角.生命状态 === '存活' && (主角.健康 ?? 0) > 0) {
    主角.精神 = clamp((主角.精神 ?? 100) + (分钟 / 60) * 睡眠精神恢复率, 0, 精神上限);
    记史(顶层, '精神', '睡眠恢复', 主角.精神);
  }

  // —— 睡眠恢复健康：每睡 1 小时 +2（温差/水分/能量/营养均正常；上限 = 最严重危急度×10；健康 91~100 时危急度 10 疾病不阻止恢复）——
  // 原 Math.max 取最大危急度=最轻疾病（多病并存时上限偏松，与「最严重者锁死」矛盾）→ 改 Math.min
  if (是否睡眠) {
    const 上限 = 健康恢复上限(主角); // 危急度缺失按 10（=不锁，防脏数据锁死）
    清理饮食窗口(主角, 顶层);

    const 营养正常 = ['充沛', '正常'].includes(算营养状态(主角.饮食?.最近三天饮食));
    const 温暖分钟 = 温差段.reduce((累计, [起, 止, 温差]) => 累计 + (温差 > 0 ? 止 - 起 : 0), 0);
    if (主角.生命状态 === '存活' && (主角.健康 ?? 0) > 0 && (主角.水分 ?? 0) > 0 && (主角.能量 ?? 0) > 0 && 温暖分钟 > 0 && 营养正常 && 主角.健康 < 上限) {
      const 恢复 = 应用加成(2, 加成聚合(成就库, '主角.健康恢复速度')); // 物品效果禁止与健康值相关；仅成就（基础8角）可影响健康恢复速度
      主角.健康 = clamp((主角.健康 ?? 0) + (温暖分钟 / 60) * 恢复, 0, 上限);
      记史(顶层, '健康', '睡眠恢复', 主角.健康);
    }
  }

  for (const [角色, { 实睡, 回复, 精神损耗, 是同行 }] of 同伴睡眠恢复) {
    if (角色.角色生命状态 !== '存活' || (角色.角色健康 ?? 100) <= 0) continue;
    角色.角色精神 = clamp(同伴数值(角色, '精神') + 回复 - 精神损耗, 0, 100);
    记史(顶层, '精神', '睡眠恢复', 角色.角色精神, 20, 角色);
    if (!是同行 || !(角色.角色水分 > 0 && 角色.角色能量 > 0)) continue;
    const 上限 = 健康恢复上限({ 疾病: 角色.角色疾病 });
    if (!(角色.角色健康 < 上限)) continue;
    const 本人 = { 装备: 角色.角色装备, 效果状态: 角色.角色效果状态, 疾病: 角色.角色疾病 };
    const 温暖分钟 = 段内温差({ 顶层, 主角: 本人 }, 实睡, 本段附加环境)
      .reduce((累计, [起, 止, 温差]) => 累计 + (温差 > 0 ? 止 - 起 : 0), 0);
    if (!(温暖分钟 > 0)) continue;
    const 前 = 角色.角色健康;
    角色.角色健康 = clamp(前 + 温暖分钟 / 60 * 2, 0, 上限);
    记史(顶层, '健康', '睡眠恢复', 角色.角色健康, 20, 角色, 前);
  }

  // —— 技能冷却（灾殃专属：按实际战斗经过时长递减；非战斗不递减）——
  if (战斗分钟 > 0) {
    const 本段起 = 当前自然疾病批次.起始毫秒;
    const [战斗起, 战斗止] = 灾殃战斗时段(本段起, 本段起 + 分钟 * 60000, 旧战斗中, 战斗中) ?? [NaN, NaN];
    Object.entries(数据.敌人?.感染者敌人 || {}).forEach(([id, e]) => {
      if (!e?.技能冷却) return;
      const 档 = 数据.敌人?.['灾殃与尸山血海档案']?.[id];
      if (战斗中 && 档?.技能冷却 && Object.keys(档.技能冷却).length) {
        const 上次 = 时间基准ms(档.上次记录时间);
        if (Number.isFinite(上次) && 战斗起 >= 上次 && 战斗起 - 上次 <= 60000) {
          const 已有新发动 = 技能 => {
            const 现 = 时间基准ms(e.技能使用记录?.[技能]), 原 = 时间基准ms(档.技能使用记录?.[技能]);
            return Number.isFinite(现) && (Number.isFinite(原) ? 现 > 原 : 现 >= 战斗起);
          };
          for (const [技能, 剩余] of Object.entries(档.技能冷却)) {
            if (!已有新发动(技能)) e.技能冷却[技能] = 剩余;
          }
          for (const [技能, 发动] of Object.entries(档.技能使用记录 || {})) {
            if (!已有新发动(技能)) (e.技能使用记录 ||= {})[技能] = 发动;
          }
        }
        delete 档.技能冷却;
        delete 档.技能使用记录;
      }
      Object.keys(e.技能冷却).forEach(k => {
        const 发动 = 时间基准ms(e.技能使用记录?.[k]);
        const 经过秒 = Number.isFinite(发动) && Number.isFinite(战斗止)
          ? Math.min(战斗分钟 * 60, Math.max(0, (战斗止 - 发动) / 1000)) : 战斗分钟 * 60;
        e.技能冷却[k] = Math.max(0, (Number(e.技能冷却[k]) || 0) - 经过秒);
        // 技能使用记录（"距上次使用"数据源）由解析助手发动技能时填报（冷代码不自动检测——
        // 冷却中递减与"归零后再次发动"在结算窗口内无法可靠区分，自动检测会漏记/误记；冷代码只维护转档/继承/恢复同步）
      });
    });
  }
  if (!战斗中) {
    Object.entries(数据.敌人?.感染者敌人 || {}).forEach(([id, e]) => {
      const 有冷 = e?.技能冷却 && Object.keys(e.技能冷却).length;
      const 有录 = e?.技能使用记录 && Object.keys(e.技能使用记录).length;
      if (!有冷 && !有录) return;
      const 档 = 数据.敌人?.['灾殃与尸山血海档案']?.[id];
      if (档) {
        if (有冷) 档.技能冷却 = { ...e.技能冷却 };
        if (有录) 档.技能使用记录 = { ...e.技能使用记录 };
        档.上次记录时间 = 顶层.时间; // 脱战记入档案
      }
    });
  }

  结算铜毒(数据, 分钟, 当前自然疾病批次.起始毫秒, 时间前态);

  // —— 灾殃恢复：档案"恢复中"且非战斗时每分钟累计休息 +1；满完全恢复阈值（480）完全恢复 ——
  Object.entries(数据.敌人?.['灾殃与尸山血海档案'] || {}).forEach(([id, 档]) => {
    if (!档 || 档.敌人类型 !== '灾殃') return;
    const 此时休息 = !战斗中 && 档.当前状态 === '恢复中';
    const 前档 = 时间前态?.敌人?.['灾殃与尸山血海档案']?.[id];
    const 原本休息 = 前档 ? !旧战斗中 && 前档.当前状态 === '恢复中' : 此时休息;
    const 休息分钟 = 分钟 * (Number(原本休息) + Number(此时休息)) / 2;
    if (休息分钟 > 0) {
      档.累计休息时间 = (档.累计休息时间 || 0) + 休息分钟;
      if (档.累计休息时间 >= (档.完全恢复阈值 || 480)) {
        档.整体状态 = '完整';
        档.累计休息时间 = 0;
        档.技能冷却 = {};
        档.技能使用记录 = {}; // 完全恢复：冷却与使用记录一并重置
        if (此时休息) 档.当前状态 = '休眠'; // 完全恢复后退出恢复中（否则 恢复中 恒真→每 480 分钟无限重复"完全恢复"，UI 档签永远显示 恢复中）
        const 实体 = 数据.敌人?.感染者敌人?.[id];
        if (实体) { 实体.技能使用记录 = {}; 实体.技能冷却 = {}; if (实体.敌人状态) 实体.敌人状态.整体状态 = '完整'; } // 完全恢复：排出所有铜制物 + 冷却/记录同步清零 + 实体伤势复原
      }
    }
  });

  // —— 物品机制：效果状态计时（归零移除）——
  结算效果状态(数据, 分钟);
  清不满足的制作标记(数据, 分钟 > 0 && !跳跃中 && !战斗中);
    } finally {
      当前自然疾病批次 = 外层自然疾病批次;
    }
  } finally {
    当前自然疾病批次 = 外层自然疾病批次;
  }
}

// ============================================================
// 食物消耗优先级（默认）：稳定来源/庇护所 > 临期 > 长保质期 > 感染者肉 > 短过期 1~7 天 > 长过期 7 天以上
// ============================================================

function 营养类别列表(值) {
  return [...new Set((Array.isArray(值) ? 值 : []).filter(x => ['蛋白质', '碳水', '脂肪', '维生素', '水分'].includes(x)))];
}
function 饮食日期(时间) {
  const 毫秒 = 时间基准ms(时间);
  return Number.isFinite(毫秒) ? 格式化(毫秒).slice(0, 10) : '';
}
function 清理饮食窗口(主角, 顶层) {
  const 最近 = 主角?.饮食?.最近三天饮食, 当日 = 饮食日期(顶层?.时间);
  if (!最近 || typeof 最近 !== 'object' || !当日) return;
  for (const 日期 of Object.keys(最近)) {
    const 差 = (Date.parse(当日 + 'T00:00:00Z') - Date.parse(日期 + 'T00:00:00Z')) / 86400000;
    if (!Number.isFinite(差) || 差 < 0 || 差 >= 5) delete 最近[日期];
  }
}
function 餐次仍有效(餐次, 顶层) {
  const 线 = 顶层?._派生?.时间线状态?.当前序号;
  if (!Number.isSafeInteger(线) || 线 < 1 || 餐次?.时间线序号 !== 线) return false;
  const 当日 = 饮食日期(顶层.时间), 餐日 = 饮食日期(餐次.发生时间);
  if (!当日 || !餐日 || 时间基准ms(餐次.发生时间) > 时间基准ms(顶层.时间)) return false;
  const 天差 = (Date.parse(当日 + 'T00:00:00Z') - Date.parse(餐日 + 'T00:00:00Z')) / 86400000;
  return 天差 >= 0 && 天差 < 5 && typeof 餐次.餐次ID === 'string' && 餐次.餐次ID !== '' && typeof 餐次.食物名 === 'string' && 餐次.食物名 !== '' && 餐次.数量 > 0;
}
function 清理已结餐次(顶层) {
  const 派 = 顶层?._派生;
  if (!派 || !Array.isArray(派.已结餐次)) return;
  派.已结餐次 = 派.已结餐次.filter(x => 餐次仍有效(x, 顶层));
}
function 补近期饮食(主角, 顶层, 名列表, 覆盖 = [], 发生时间 = 顶层?.时间) {
  const 键 = 饮食日期(发生时间);
  if (!键 || !Array.isArray(名列表) || !名列表.some(x => typeof x === 'string' && x)) return;
  清理饮食窗口(主角, 顶层);
  主角.饮食 = 主角.饮食 || {};
  const 最近 = 主角.饮食.最近三天饮食 || (主角.饮食.最近三天饮食 = {});
  const 天 = 最近[键] || (最近[键] = { 摄入食物: [], 覆盖营养: [] });
  if (!Array.isArray(天.摄入食物)) 天.摄入食物 = [];
  if (!Array.isArray(天.覆盖营养)) 天.覆盖营养 = [];
  for (const 名 of 名列表) if (typeof 名 === 'string' && 名 && !天.摄入食物.includes(名)) 天.摄入食物.push(名);
  for (const 类 of 营养类别列表(覆盖)) if (!天.覆盖营养.includes(类)) 天.覆盖营养.push(类);
}
function 登记已结餐次(数据, 食物名, 数量, 覆盖) {
  if (!(数量 > 0) || typeof 食物名 !== 'string' || !食物名) return;
  const 顶层 = 数据.顶层, 主角 = 数据.主角;
  if (!顶层 || !主角 || !饮食日期(顶层.时间)) return;
  const 营养 = 营养类别列表(覆盖);
  补近期饮食(主角, 顶层, [食物名], 营养);
  const 派 = 顶层._派生 || (顶层._派生 = {});
  清理已结餐次(顶层);
  const 线 = 派.时间线状态?.当前序号;
  if (!Number.isSafeInteger(线) || 线 < 1) return;
  const 列表 = Array.isArray(派.已结餐次) ? 派.已结餐次 : (派.已结餐次 = []);
  let 令牌 = '';
  for (let 次 = 0; 次 < 4; 次++) {
    const 候选 = 随机身份令牌();
    if (!候选) break;
    if (!列表.some(x => x.餐次ID === '餐' + 线 + '-' + 候选)) { 令牌 = 候选; break; }
  }
  if (!令牌) return;
  列表.push({ 餐次ID: '餐' + 线 + '-' + 令牌, 时间线序号: 线, 发生时间: 顶层.时间, 食物名, 数量, 覆盖营养: 营养, 待补营养: 覆盖 === undefined });
}
function 处理营养补记(数据) {
  const 顶层 = 数据?.顶层, 派 = 顶层?._派生;
  if (!派) return;
  清理已结餐次(顶层);
  const 申报 = 派.营养补记申报;
  if (!Array.isArray(申报) || !申报.length) return;
  const 副本 = 克隆(数据);
  const 副派 = 副本.顶层._派生;
  for (const 项 of 申报) {
    if (!项 || typeof 项 !== 'object') continue;
    const 命中 = (副派.已结餐次 || []).filter(x => x.餐次ID === 项.餐次ID);
    if (命中.length !== 1) continue;
    const 餐 = 命中[0], 覆盖 = 营养类别列表(项.覆盖营养);
    if (!餐次仍有效(餐, 副本.顶层) || 餐.发生时间 !== 项.发生时间 || 餐.食物名 !== 项.食物名 || !覆盖.length) continue;
    餐.覆盖营养 = 营养类别列表([...(餐.覆盖营养 || []), ...覆盖]);
    餐.待补营养 = false;
    补近期饮食(副本.主角, 副本.顶层, [餐.食物名], 餐.覆盖营养, 餐.发生时间);
  }
  副派.营养补记申报 = [];
  就地同步(数据, 副本);
}
const 洗澡冷却分钟 = 720; // 12 小时：每洗一次健康 +2，冷却内不重复结算
const 洗澡健康恢复 = 2;
// 健康恢复上限 = 最严重未治愈/治愈中疾病危急度 × 10（睡眠恢复与洗澡恢复共用；健康 91~100 时危急度 10 的疾病不阻止恢复）
function 健康恢复上限(主角) {
  let 上限 = 100;
  Object.values(主角?.疾病 || {}).forEach(d => { if (d && ['未治愈', '治愈中', '抑制中'].includes(d.状态)) 上限 = Math.min(上限, (Number(d.危急度) || 10) * 10); });
  return 上限;
}
function 有效健康(健康, 疾病) {
  return Math.min(Number(健康), 健康恢复上限({ 疾病 }));
}
// 物品 状态效果专属 → 宿主的 效果状态 / 角色效果状态（防叠=同来源+同目标+同类型只刷新时长，不叠加数值）
// 食用与使用共用：食物型效果物品（如咖啡）走饮食请求，非食物效果物品走使用请求
// 同伴：物品效果目标写作「主角.X」时映射为「角色.X」，且仅当该目标属同伴标准目标才入栈（同伴没有的字段不加成）
const 同伴标准目标 = ['角色.能量消耗速度', '角色.水分消耗速度', '角色.精神消耗速度', '角色.精神恢复速度'];
function 应用物品效果(宿主, 来源名, 效果列表, 状态键 = '效果状态', 同伴 = false) {
  const 效果状态 = 宿主[状态键] || (宿主[状态键] = []);
  const 源 = String(来源名 || '');
  asArr(效果列表).forEach((e, i) => {
    if (!e || typeof e !== 'object' || !e.目标变量) return;
    let 目标 = String(e.目标变量);
    if (同伴) { 目标 = 目标.startsWith('主角.') ? '角色.' + 目标.slice(3) : 目标; if (!同伴标准目标.includes(目标)) return; }
    const 类型 = e.类型 || 'percent';
    const 时长 = 效果有时长(e, '持续时间') ? Number(e.持续时间) : null;
    const 条件 = 效果结束条件有效(e.结束条件) ? JSON.parse(JSON.stringify(e.结束条件)) : null;
    if (时长 === null && !条件) { console.warn('[冷代码] 物品效果缺少有效期限：' + 源); return; }
    const 同名 = 效果状态.find(x => x && x.来源 === 源 && x.目标变量 === 目标 && x.类型 === 类型);
    if (同名) { 同名.剩余分钟 = 时长 === null ? null : Math.max(效果有时长(同名) ? Number(同名.剩余分钟) : 0, 时长); 同名.结束条件 = 条件; return; }
    效果状态.push({
      效果ID: 源 + '_' + Date.now() + '_' + i + '_' + Math.floor(冷记录随机() * 1e6),
      效果名称: 源 || '效果',
      目标变量: 目标,
      数值: Number(e.数值) || 0,
      类型: 类型,
      部位: '全身',
      剩余分钟: 时长,
      结束条件: 条件,
      来源: 源,
    });
  });
}

// 洗澡请求（叙事驱动）：正文完成一次洗澡 → 健康 +2；冷却 12 小时（冷代码维护 顶层._派生.最后洗澡时间）
function 处理洗澡请求(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.洗澡请求;
  if (!请求 || typeof 请求 !== 'object') return;
  if (主角.生命状态 !== '存活' || !(Number(主角.健康) > 0)) {
    记无日志结果(顶层, '洗澡结果', '身体已无法行动');
    派.洗澡请求 = null;
    return;
  }
  const 耗时0 = 时间基准ms(顶层.时间);
  const 耗时 = Number.isFinite(耗时0) ? 耗时0 : Date.now();
  const 上次0 = 时间基准ms(派.最后洗澡时间);
  const 上次 = Number.isFinite(上次0) ? 上次0 : null;
 记无日志结果(顶层, '洗澡结果', ''); // 结果属瞬态：每次请求重新判定，防旧结果滞留
  const 剩余 = 上次 == null ? 0 : Math.max(0, Math.ceil(洗澡冷却分钟 - (耗时 - 上次) / 60000));
  const 上限 = 健康恢复上限(主角);
  if (剩余 > 0) { 记无日志结果(顶层, '洗澡结果', '冷却中'); 派.洗澡请求 = null; return; }
  if ((Number(主角.健康) || 0) >= 上限) { 记无日志结果(顶层, '洗澡结果', '健康已满'); 派.洗澡请求 = null; return; }
  if (战斗中判定(顶层) || hasTag(顶层.行动标签, '睡眠') || hasTag(顶层.行动标签, '休息')) { 记无日志结果(顶层, '洗澡结果', '忙碌中'); 派.洗澡请求 = null; return; }
  主角.健康 = clamp((Number(主角.健康) || 0) + 洗澡健康恢复, 0, 上限);
  派.最后洗澡时间 = 格式化(耗时); // 归一化写入（与 顶层.时间 同格式；时间串写法不规范时可被 Date.parse 解析）
  记无日志结果(顶层, '洗澡结果', '成功');
  记史(顶层, '健康', '洗澡', 主角.健康);
  派.洗澡请求 = null;
}

function 读驻留条件(顶层) {
  const 情境 = 顶层?.情境标志;
  return 情境?.驻留条件 ?? '危险';
}
function 可安全驻留(顶层) {
  return ['可歇脚', '可补给'].includes(读驻留条件(顶层)) && !战斗中判定(顶层);
}
function 跳跃补给许可(申报, 不可用 = false) {
  const 许可分钟 = 值 => !不可用
    && Number.isFinite(值) && 值 > 0 ? 值 : 0;
  return { 食物分钟: 许可分钟(申报?.食物分钟), 饮水分钟: 许可分钟(申报?.饮水分钟) };
}
function 跳跃资源消耗(主角, 目标, 分钟, 覆盖 = 0) {
  const 消耗至 = 时长 => 时长 > 0 ? 时长 * 2 * (1 + 段内效果百分比(主角, 目标, 时长) / 100) : 0;
  return Math.max(0, 消耗至(分钟) - 消耗至(覆盖));
}


// 身体变化只切分结算时段，分点之后仍按实际结果继续。
function 跳跃身体分点(数据, 分钟, 睡眠, 补给, 起时) {
  const 主 = 数据.主角, 顶 = 数据.顶层;
  const 战斗 = !睡眠 && 战斗中判定(顶);
  const 行动 = 战斗 ? 3 : !睡眠 && hasTag(顶.行动标签, '制作') ? 2 : 1;
  const 资源基础 = 睡眠 ? 2 * 睡眠资源倍率 : 2;
  let 下一点 = 分钟;
  for (const [资源, 周期, 覆盖, 供量, 基础] of [
    ['能量', 60, 补给?.食物分钟, 补给?.得Cal, 资源基础 * 行动],
    ['水分', 60, 补给?.饮水分钟, 补给?.得ml, 资源基础 * (战斗 ? 3 : 1)],
    ['精神', 120, 0, 0, 睡眠 ? 0 : 行动 / 12],
  ]) {
    if (资源 === '精神' && 睡眠) continue;
    const 初值 = Math.max(0, Number(主[资源] ?? (资源 === '精神' ? 100 : 3000))) + (供量 || 0);
    const 速率 = 基础 * (1 + 段内效果百分比(主, '主角.' + 资源 + '消耗速度', 分钟) / 100);
    const 已缺 = 初值 > 0 || 覆盖 > 0 ? 0 : (Number(主.健康累计缺失时长?.[资源 + '为0']) || 0);
    const 待损血 = (覆盖 || 0) + (初值 > 0 ? (速率 > 0 ? 初值 / 速率 : Infinity) : 0)
      + Math.max(1, 周期 - 已缺 % 周期);
    下一点 = Math.min(下一点, 待损血);
  }
  const 感染 = 主.感染倒计时;
  if (感染?.是否感染 === true && (感染.感染来源 === '创伤' || 顶.当前难度 !== '天灾')) {
    const 起 = 时间基准ms(起时), 健康 = 有效健康(主.健康 ?? 100, 主.疾病);
    if (Number.isFinite(起) && Number.isFinite(健康)) {
      const 偏移 = Math.max(0, (人类感染起点(感染, 起) - 起) / 60000);
      下一点 = Math.min(下一点, 偏移 + Math.max(1 / 60, 健康));
    }
  }
  return Math.min(分钟, Math.ceil(下一点 * 60 - 1e-8) / 60);
}



// ============================================================
// 可安全跳跃至与限制因素（跳跃请求中维护；写回 顶层.跳跃时间 并镜像 _派生）
// ============================================================
const 场景污染预估说明 = '按当前场景与口罩防护估算暴露到达感染阈值的时刻';
function 场景污染时限(数据, 现在) {
  const 顶 = 数据.顶层, 主 = 数据.主角 || {};
  if (!感染度门槛(顶) || 环境污染度门控(顶)) return null;
  const 环序 = { 清朗: 0, 灰霾: 1, 暗雾: 2, 瘴流: 3 };
  const 级序 = { 高暴露: 0, 中暴露: 1, 低暴露: 2, 无暴露: 3 };
  const 需求 = 环序[顶.环境感染度];
  if (!需求) return null;
  const 时限 = (装备, 暴露, 感染, 等级, 耗尽后) => {
    if (!感染 || 感染.是否感染 === true || !暴露) return Infinity;
    const 耐久 = Number(取佩戴口罩(装备)?.口罩专属?.口罩可用剩余时长) || 0;
    if (级序[等级] >= 需求 && (!(耐久 > 0) || 级序[耗尽后] >= 需求)) return Infinity;
    const 现有暴露 = 等级 === '无暴露' ? Math.max(0, Number(暴露.累计暴露时长) - 耐久) : Number(暴露.累计暴露时长);
    return (级序[等级] >= 需求 ? 耐久 : 0) + Math.max(0, 60 - (现有暴露 || 0));
  };
  const 主耐受 = 加成聚合(顶.成就系统?.成就库, '主角.殃尘暴露耐受');
  let 剩余 = 时限(主.装备, 主.暴露度, 主.感染倒计时, 算暴露等级最终(顶, 主.装备), 提升暴露等级('中暴露', 主耐受));
  for (const 名 of asArr(主.同行栏)) {
    const 同伴 = 同行装备角色(数据, 名);
    if (!同伴 || ['死亡', '感染转化'].includes(同伴.角色生命状态)) continue;
    剩余 = Math.min(剩余, 时限(同伴.角色装备, 同伴.角色暴露度, 同伴.角色感染倒计时, 算暴露等级(同伴.角色装备), '中暴露'));
  }
  return Number.isFinite(剩余) ? { 因素: '环境威胁', 预计安全至: addMin(现在, 剩余), 说明: 场景污染预估说明 } : null;
}

function 预计主角健康耗尽(数据, now) {
  const { 顶层, 主角 } = 数据;
  const 数 = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  let 速率 = 0;
  if (数(主角.能量) <= 0) 速率 += 1 / 60;
  if (数(主角.水分) <= 0) 速率 += 1 / 60;
  if (数(主角.精神) <= 0) 速率 += 1 / 120;
  const 温差v = 算温差(数据);
  if (温差v >= -3 && 温差v < 0) 速率 += 1 / 10;
  if (人类感染生效(主角.感染倒计时, 顶层)) 速率 += 1;
  Object.values(主角.疾病 || {}).forEach(d => {
    if (d && d.状态 === '未治愈' && d.健康损失明细 && 恶化触发(d.健康损失明细.触发条件, 数据) && d.健康损失明细.间隔分钟 > 0)
      速率 += 疾病每次健康损失(d.健康损失明细) / d.健康损失明细.间隔分钟;
  });
  return 速率 > 0 ? addMin(now, 有效健康(数(主角.健康), 主角.疾病) / 速率) : null;
}

function 可安全跳跃至计算(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  // 非对象（null/字符串/数组）一律重置为对象：schema 还原前的脏数据不得让写入静默失败
  const 跳跃 = (顶层.跳跃时间 && typeof 顶层.跳跃时间 === 'object' && !Array.isArray(顶层.跳跃时间)) ? 顶层.跳跃时间 : (顶层.跳跃时间 = {});
  const 派 = (顶层._派生 && typeof 顶层._派生 === 'object' && !Array.isArray(顶层._派生)) ? 顶层._派生 : (顶层._派生 = {});
  // 时间基准：Date 解析失败时按数字正则提取（兼容"2025年9月5日 10:00"等写法）；仍失败则不计算（防 NaN 时刻）
  const now = 时间基准ms(顶层.时间);
  if (!Number.isFinite(now)) return;
  // 数值净化：非有限值（NaN/null 字符串等）一律按 0 计——宁可保守低估安全窗口，也不产出 NaN 时刻
  const 数 = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  // 消耗速度效果（percent，正=加速）：预估与实际结算同口径（跳跃期间无战斗/制作标签）
  const 能量消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.能量消耗速度').percent || 0));
  const 水分消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.水分消耗速度').percent || 0));
  const 精神消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.精神消耗速度').percent || 0));
  // 能量安全 = 当前时间 + 当前能量÷(2×能效)分钟 + 60 分钟（饥饿缓冲）；能效下限 0.02 防 -100% 减免除零（预估保守偏早，无害）
  const 能量安全 = addMin(now, (数(主角.能量) / (2 * Math.max(0.02, 1 + 能量消耗效果 / 100))) + 60);
  // 水分安全 = 当前时间 + 当前水分÷(2×水效)分钟 + 60 分钟（缺水缓冲）
  const 水分安全 = addMin(now, (数(主角.水分) / (2 * Math.max(0.02, 1 + 水分消耗效果 / 100))) + 60);
  // 精神安全 = 当前时间 + 当前精神×12÷精效分钟 + 120 分钟（恍惚缓冲）
  const 精神安全 = addMin(now, (数(主角.精神) * 12 / Math.max(0.02, 1 + 精神消耗效果 / 100)) + 120);
  const 健康安全 = 预计主角健康耗尽(数据, now);
  const 条目 = [
    { 因素: '能量饥饿', 预计安全至: 能量安全, 说明: `若未进食，预计此时开始因饥饿损失健康` },
    { 因素: '水分缺失', 预计安全至: 水分安全, 说明: `若未饮水，预计此时开始因缺水损失健康` },
    { 因素: '精神恍惚', 预计安全至: 精神安全, 说明: `若未休息，预计此时开始因疲劳损失健康` },
  ];
  if (健康安全) 条目.push({ 因素: '健康风险', 预计安全至: 健康安全, 说明: '按当前恶化/感染速率推算的健康归零时刻' });
  // 环境威胁 / 事件打断因素由 AI 判定提供（并入排序）
  asArr(跳跃.限制因素列表).forEach(e => {
    if (e && e.预计安全至 && e.说明 !== 场景污染预估说明 && (e.因素 === '环境威胁' || e.因素 === '事件打断')) 条目.push({ 因素: e.因素, 预计安全至: e.预计安全至, 说明: e.说明 || '' });
  });
  const 污染时限 = 场景污染时限(数据, now);
  if (污染时限) 条目.push(污染时限);
  条目.sort((a, b) => new Date(a.预计安全至) - new Date(b.预计安全至));
  跳跃.可安全跳跃至 = 条目.length ? 条目[0].预计安全至 : null;
  跳跃.限制因素列表 = 条目;
  跳跃.最小限制因素 = 条目.length ? `${条目[0].因素}（${条目[0].预计安全至}）` : '';
  // 镜像到 _派生 供前端/状态栏（_ 前缀字段 AI 只读）
  派.可安全跳跃至 = 跳跃.可安全跳跃至;
  派.限制因素 = 条目;
  派.最小限制因素 = 跳跃.最小限制因素;
}

// --- 跳跃时间整块瞬态重置（任何结算完成/打断/死亡回归后立即重置）---
// 任一跳跃终态清理本次补给许可。
function 清跳跃终态(派) {
  派.可安全跳跃至 = null; 派.限制因素 = []; 派.最小限制因素 = '';
  delete 派.跳跃补给;
}
function 重置跳跃(跳跃) {
  跳跃.跳跃状态 = '未跳跃';
  跳跃.目标时间 = null;
  跳跃.跳跃前时间 = null;
  跳跃.跳跃打断原因 = null;
  跳跃.可安全跳跃至 = null;
  跳跃.限制因素列表 = [];
  跳跃.最小限制因素 = '';
  跳跃.跳跃前位置快照 = {};
  跳跃.跳跃分钟数 = 0;
}

// ============================================================
// 时间跳跃结算（一天以内严格分钟；按实际停点、作息和已申报食水分段；完成后整块瞬态重置）
// ============================================================
async function 写卡保存确认(选) {
  const 失败 = 原因 => ({ confirmed: false, layer: 'server-readback', reason: 原因 });
  const 深副本 = 值 => JSON.parse(JSON.stringify(值));
  const 规范串 = 值 => {
    if (Array.isArray(值)) return '[' + 值.map(规范串).join(',') + ']';
    if (值 && typeof 值 === 'object') return '{' + Object.keys(值).sort().map(键 => JSON.stringify(键) + ':' + 规范串(值[键])).join(',') + '}';
    return JSON.stringify(值);
  };
  const 文本 = 值 => 值 == null ? '' : String(值);
  let 锁表, 锁键, 令牌;
  try {
    if (!选 || typeof 选.取上下文 !== 'function' || typeof 选.仍有效 !== 'function' || !选.仍有效()) return 失败('保存归属不可证');
    const ctx = 选.取上下文();
    const 根 = 选.根窗口;
    if (!根 || !ctx || !Array.isArray(ctx.chat) || !ctx.chat.length || !ctx.chatMetadata || typeof ctx.getRequestHeaders !== 'function') return 失败('保存接口或聊天记录缺失');
    const 文件 = 文本(ctx.chatId), 聊天ID = 文本(ctx.getCurrentChatId?.());
    const 群 = ctx.groupId != null && 文本(ctx.groupId) !== '';
    const 原群ID = 文本(ctx.groupId);
    const 群ID = 群 ? 原群ID : '';
    const 角色ID = 文本(ctx.characterId);
    const 头像 = 群 ? '' : 文本(ctx.characters?.[ctx.characterId]?.avatar);
    if (!文件 || !聊天ID || (!群 && !头像)) return 失败('保存目标缺失');
    const 锁名 = '__写卡保存确认锁表';
    const 原锁表 = 根[锁名];
    if (原锁表 != null && (typeof 原锁表 !== 'object' || Array.isArray(原锁表))) return 失败('保存锁形状无效');
    锁表 = 原锁表 || (根[锁名] = Object.create(null));
    锁键 = JSON.stringify([群 ? 'group' : 'character', 群ID || 头像, 文件]);
    if (锁表[锁键]) return 失败('同聊天保存正在进行');
    令牌 = {};
    锁表[锁键] = 令牌;
    const 聊天 = ctx.chat;
    const 楼引用 = 聊天.map(楼 => ({ 楼, 页: 楼?.swipe_id ?? 0, 变量: 楼?.variables, 变量页: 楼?.variables?.[楼?.swipe_id ?? 0] }));
    const 当前记录 = 现 => 深副本([{ chat_metadata: 现.chatMetadata, user_name: 'unused', character_name: 'unused' }, ...现.chat]);
    const 基线 = 当前记录(ctx), 基线串 = 规范串(基线);
    const 仍成立 = () => {
      try {
        if (!选.仍有效() || 锁表[锁键] !== 令牌) return false;
        const 现 = 选.取上下文();
        if (!现 || 现.chat !== 聊天 || 文本(现.chatId) !== 文件 || 文本(现.getCurrentChatId?.()) !== 聊天ID || 文本(现.characterId) !== 角色ID || 文本(现.groupId) !== 原群ID) return false;
        if (!群 && 文本(现.characters?.[现.characterId]?.avatar) !== 头像) return false;
        if (现.chat.length !== 楼引用.length) return false;
        for (let i = 0; i < 楼引用.length; i++) {
          const 原 = 楼引用[i], 楼 = 现.chat[i];
          if (楼 !== 原.楼 || (楼?.swipe_id ?? 0) !== 原.页 || 楼?.variables !== 原.变量 || 楼?.variables?.[原.页] !== 原.变量页) return false;
        }
        return 规范串(当前记录(现)) === 基线串;
      } catch { return false; }
    };
    const 记录 = 深副本(基线);
    if (选.准备 != null) {
      if (typeof 选.准备 !== 'function') return 失败('准备接口无效');
      const 返回 = 选.准备(记录);
      if (返回 && typeof 返回.then === 'function') return 失败('准备必须同步完成');
    }
    const 期望 = 深副本(记录), 期望串 = 规范串(期望);
    if (期望.length !== 基线.length || !期望[0]?.chat_metadata) return 失败('待保存记录形状无效');
    if (!仍成立()) return 失败('准备期间保存归属变化');
    const 网络 = 选.网络 || (typeof 根.fetch === 'function' ? 根.fetch.bind(根) : null);
    if (typeof 网络 !== 'function') return 失败('网络接口缺失');
    const 请求 = 群 ? { id: 文件, chat: 期望, force: false } : { avatar_url: 头像, file_name: 文件, ch_name: 文本(ctx.characters?.[ctx.characterId]?.name), chat: 期望, force: false };
    const 读请求 = 群 ? { id: 文件 } : { avatar_url: 头像, file_name: 文件 };
    const 请求头 = ctx.getRequestHeaders();
    if (!仍成立()) return 失败('保存发送前归属变化');
    let 保存异常 = false, 保存拒绝 = false;
    try {
      const 存 = await 网络(群 ? '/api/chats/group/save' : '/api/chats/save', { method: 'POST', cache: 'no-store', headers: 请求头, body: JSON.stringify(请求) });
      if (!仍成立()) return 失败('保存等待期间归属变化');
      保存拒绝 = !存?.ok;
    } catch { 保存异常 = true; }
    if (!仍成立()) return 失败('保存返回后归属变化');
    const 读 = await 网络(群 ? '/api/chats/group/get' : '/api/chats/get', { method: 'POST', cache: 'no-store', headers: ctx.getRequestHeaders(), body: JSON.stringify(读请求) });
    if (!仍成立()) return 失败('读回等待期间归属变化');
    if (!读?.ok) return 失败('服务器读回失败');
    const 实际 = await 读.json();
    if (!仍成立()) return 失败('读回解析期间归属变化');
    if (!Array.isArray(实际) || 规范串(深副本(实际)) !== 期望串) return 失败(保存拒绝 || 保存异常 ? '保存未确认且服务器内容未匹配' : '服务器内容与本笔整批不一致');
    if (选.提交 != null) {
      if (typeof 选.提交 !== 'function') return 失败('提交接口无效');
      const 返回 = 选.提交(深副本(期望));
      if (返回 && typeof 返回.then === 'function') return 失败('提交必须同步完成');
    }
    return { confirmed: true, layer: 'server-readback', reason: null, records: 期望 };
  } catch { return 失败('保存确认异常'); }
  finally { if (锁表 && 令牌 && 锁表[锁键] === 令牌) delete 锁表[锁键]; }
}

function 检查点根窗口() {
  try { return window.top || window.parent || window; } catch { return window; }
}
function 检查点兼容锁() {
  const 根 = 检查点根窗口();
  return 根.__写卡检查点兼容锁 || (根.__写卡检查点兼容锁 = new WeakMap());
}
function 检查点在途() {
  try { return 检查点兼容锁().has(getContext()?.chat); } catch { return true; }
}
function 检查点同步叶(真, 副) {
  if (_.isEqual(真, 副)) return 真;
  if (Array.isArray(副) && Array.isArray(真)) {
    真.length = 副.length;
    for (let i = 0; i < 副.length; i++) 真[i] = 检查点同步叶(真[i], 副[i]);
    return 真;
  }
  if (副 && typeof 副 === 'object' && !Array.isArray(副) && 真 && typeof 真 === 'object' && !Array.isArray(真)) {
    for (const k of Object.keys(真)) if (!(k in 副) || 副[k] === undefined) delete 真[k];
    for (const k of Object.keys(副)) if (副[k] !== undefined) 真[k] = 检查点同步叶(真[k], 副[k]);
    return 真;
  }
  return _.cloneDeep(副);
}
function 检查点捕获(变量, 旧变量) {
  const ctx = getContext(), chat = ctx?.chat, id = ctx?.getCurrentChatId?.();
  if (!id || !Array.isArray(chat)) return null;
  const 匹配 = (判) => chat.flatMap((楼, 楼号) => {
    const 页 = 楼?.swipe_id ?? 0, 值 = 楼?.variables?.[页];
    return 值 && 判(值) ? [{ 楼, 楼号, 页, 值 }] : [];
  });
  let 项 = 匹配(v => v === 变量 || v.stat_data === 变量?.stat_data);
  if (!项.length) 项 = 匹配(v => _.isEqual(v, 变量));
  if (!项.length && 旧变量) 项 = 匹配(v => _.isEqual(v, 旧变量));
  if (项.length !== 1) return null;
  const { 楼, 楼号, 页, 值 } = 项[0];
  const 槽 = ctx.chatMetadata?.死亡回归存档, 快照 = 槽?.快照;
  if (!槽 || !快照) return null;
  const 仍有效 = () => {
    const 现 = getContext();
    return 脚本在任() && 现?.getCurrentChatId?.() === id && 现.chat === chat
      && 现.chatMetadata?.死亡回归存档 === 槽 && 槽.快照 === 快照
      && chat[楼号] === 楼 && (楼.swipe_id ?? 0) === 页 && 楼.variables?.[页] === 值;
  };
  return { chat, id, 楼, 楼号, 页, 值, 槽, 快照, 仍有效 };
}
async function 检查点事务(变量, 数据, 选项 = {}) {
  const 目标 = 选项.目标 || 检查点捕获(变量);
  const 拒 = (原因, 取消 = false) => ({ 成功: false, 原因, 取消, 待重试: true });
  if (!目标 || !目标.仍有效() || 选项.来源在任?.() === false) return 拒('检查点目标不可唯一确认', true);
  const 锁 = 检查点兼容锁(), chat = 目标.chat;
  if (锁.has(chat)) return 拒('同聊天检查点在途', true);
  const 令 = {}, 数据串 = JSON.stringify(数据), 变量串 = JSON.stringify(变量), 槽串 = JSON.stringify(目标.槽);
  const 仍有效 = () => 脚本在任() && 目标.仍有效() && 选项.来源在任?.() !== false
    && JSON.stringify(数据) === 数据串 && JSON.stringify(变量) === 变量串 && JSON.stringify(目标.槽) === 槽串;
  const n = 目标.槽.计数;
  if (!Number.isSafeInteger(n) || n < 0 || n >= Number.MAX_SAFE_INTEGER) return 拒('档号不可证');
  const 档号 = n + 1, 档键 = '档' + 档号;
  if (Object.hasOwn(目标.快照, 档键)) return 拒('目标档号已占用');
  const 待数据 = _.cloneDeep(数据), 顶 = 待数据.顶层, 回 = 顶.死亡回归系统;
  const 待槽 = _.cloneDeep(目标.槽), 派 = 顶._派生 || (顶._派生 = {});
  let 队 = 回.检查点队列 || [];
  if (选项.长休 && 回.连续死亡窗口截止时间) {
    const 激活 = Math.min(CHECKPOINT_CAPACITY - 1, Math.max(0, Number(回.当前激活存档下标) || 0));
    for (let i = 0; i < 激活; i++) if (队[i]?.存档楼层号 != null) delete 待槽.快照['档' + 队[i].存档楼层号];
    队 = 队.slice(激活);
    回.连续死亡窗口截止时间 = null;
  }
  派.长休完成 = false;
  派.连续安全睡眠 = { 分钟: 0, 末次时间: null };
  const 快 = _.cloneDeep(待数据);
  待槽.快照[档键] = 快;
  待槽.计数 = 档号;
  const 摘要 = typeof 提取场景摘要 === 'function' ? 提取场景摘要(顶, 待数据.主角 || {}) : '';
  const 新档 = { 检查点时间: 顶.时间 || '', 存档楼层号: 档号,
    剧情阶段标记: 派.剧情阶段 || '', 地点: 顶.地点 || '', 场景摘要: 摘要, 备注: '' };
  回.检查点队列 = Array.from({ length: CHECKPOINT_CAPACITY }, (_, i) => i === 0 ? 新档 : (队[i - 1] ?? null));
  回.最后写入检查点时间 = 顶.时间 || '';
  回.当前激活存档下标 = 0;
  for (const 档 of 队.slice(CHECKPOINT_CAPACITY - 1)) if (档?.存档楼层号 != null) delete 待槽.快照['档' + 档.存档楼层号];
  待槽.死亡次数 = Number(待数据.主角?.死亡次数) || 0;
  待槽.连续死亡窗口截止时间 = 回.连续死亡窗口截止时间 || null;
  待槽.当前激活存档下标 = 0;
  if (选项.长休) {
    const 写 = 取共享接口('写长休结果');
    if (typeof 写 !== 'function') return 拒('长休回执桥缺失');
    写(顶, '成功（长休完成）');
  }
  const 待变量 = _.cloneDeep(变量); 待变量.stat_data = 待数据;
  let 已提交 = false;
  锁.set(chat, 令);
  try {
    const 果 = await 写卡保存确认({ 取上下文: () => getContext(), 仍有效, 根窗口: 检查点根窗口(),
      准备: records => {
        if (!仍有效()) throw Error('准备时归属失效');
        records[0].chat_metadata.死亡回归存档 = _.cloneDeep(待槽);
        records[目标.楼号 + 1].variables[目标.页] = _.cloneDeep(待变量);
      },
      提交: () => {
        if (!仍有效()) throw Error('提交时归属失效');
        检查点同步叶(目标.槽, 待槽);
        检查点同步叶(目标.值, 待变量);
        if (变量 !== 目标.值) 检查点同步叶(变量, 待变量);
        // 数据可能是冷结算副本；保持该副本的根对象身份。
        if (数据 !== 变量.stat_data) 检查点同步叶(数据, 待数据);
        已提交 = true;
      }
    });
    if (果?.confirmed !== true || 果?.layer !== 'server-readback' || !已提交) return 拒(果?.reason || '整批保存未确认', !仍有效());
    return { 成功: true, 楼层号: 档号, 检查点时间: 顶.时间 || '', 已提交: true };
  } catch (e) {
    console.warn('[检查点] 保存未确认：' + String(e?.message || e));
    return 拒(String(e?.message || e), !仍有效());
  } finally { if (锁.get(chat) === 令) 锁.delete(chat); }
}

async function 冷原跳跃结算(数据, 目标 = 检查点捕获(当前变量?.stat_data === 数据 ? 当前变量 : {stat_data:数据}), 变量 = 当前变量?.stat_data === 数据 ? 当前变量 : 目标?.值) {
  if (检查点在途()) return {成功:false,取消:true,待重试:true};
  const 原串 = JSON.stringify(数据), 副本 = _.cloneDeep(数据);
  const 果 = await 跳跃结算副本(副本, 目标, 变量);
  if (果?.待重试 || 果?.取消) return 果;
  if (目标 && !目标.仍有效()) return {取消:true};
  if (!果?.已提交 && JSON.stringify(数据) !== 原串) return {取消:true};
  就地同步(数据, 副本);
  return 果;
}
function 跳时原因转述(原因) {
  const 因 = String(原因 || '');
  return /当前时间或目标时间不可解析/.test(因) ? '当前时间或目标时间无效'
    : /目标时间不在当前时间之后/.test(因) ? '目标时间已经到达或过去'
    : /收网时刻/.test(因) ? '当前情势使原定过程无法继续' : 因;
}
function 记跳时剧情通知(数据, 事实, 阶段, 原因 = '') {
  const 顶层 = 数据.顶层, 派 = 顶层._派生 || {};
  if (事实.行军 || 数据.主角?.生命状态 !== '存活') return null;
  const 冷 = String(派.跳跃寒冷提醒 || '');
  const 因 = String(原因 || '');
  const 原因文 = 跳时原因转述(因);
  const 结果 = 阶段 === '未能开始' ? `这段过程未能开始，当前仍是${顶层.时间 || 事实.开始}`
    : `实际从${事实.开始}经过至${顶层.时间}${阶段 === '打断' ? '，过程提前停下' : ''}`;
  const 正文 = 因 === 跳时已经到点
    ? '这段时间从' + 事实.开始 + '经过至' + 顶层.时间 + '。简述实际经过，必须停在眼前的变化处。' + (冷 ? '这段时间里需要注意保暖。' : '')
    : '《注意！！！' + 结果 + (原因文 ? '，原因是' + 原因文 : '') + '。' + (冷 ? '这段时间里需要注意保暖。' : '') + '请结合人物所知描写这次经过，只写到实际结束的时刻。》';
  const 身份 = 记剧情通知事件(顶层, '时间跳跃', 正文,
    JSON.stringify([事实.开始, 事实.目标, String(顶层.时间 || ''), 阶段, 因, 冷]));
  if (!身份) throw new Error('时间跳跃通知事件存储失败');
  return 身份;
}
function 本次跳时通知待发(顶层) {
  const a = 剧情通知归属(顶层);
  if (!a) return false;
  const 派 = 顶层._派生 || {};
  return 剧情通知仓(顶层).事件.filter(e => e && e.来源已证 === true && e.已交付 !== true && e.聊天 === a.聊天 && e.线 === a.线).some(e => {
    if (e.类型 !== '时间跳跃' || e.源楼 !== a.楼 || e.源页 !== a.页) return false;
    try {
      const f = JSON.parse(e.事实键);
      return Array.isArray(f) && f[2] === String(顶层.时间 || '') && f[4] === String(派.跳跃打断原因 || '') && f[5] === String(派.跳跃寒冷提醒 || '');
    } catch { return false; }
  });
}
function 跳跃段补给(许可, 分钟) {
  return { 食物分钟: Math.min(分钟, 许可.食物分钟), 饮水分钟: Math.min(分钟, 许可.饮水分钟) };
}

async function 跳跃结算副本(数据, 目标, 变量) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 跳跃 = 顶层.跳跃时间;
  if (!跳跃 || 跳跃.跳跃状态 === '未跳跃') return;
  if (['已执行', '被打断'].includes(跳跃.跳跃状态)) { 重置跳跃(跳跃); return; }
  const 本楼许可 = 派.跳跃补给;
  delete 派.跳跃补给;
  const 主角 = 数据.主角 || (数据.主角 = {});

  const 跳时叙事事实 = { 开始: String(顶层.时间 || ''), 目标: String(跳跃.目标时间 || ''), 行军: 冷取样目标?.有赶路 === true };
  // 跳跃分钟数：一律以权威时钟 顶层.时间 为起点重算（★单一来源）
  //   起点若取 AI 可写、且会跨楼持久的 跳跃前时间：第 N 楼只写"请求中"、第 N+1 楼才补 目标时间 时，
  //   起点会停在过期值上 → 分钟数被算成 (目标 - 过期起点)，能量/水分/精神按数倍扣；
  //   目标时间 落在过期起点之前时还会把 顶层.时间 写成过去时刻（靠收尾的时间单调防御钳回，消耗却已多扣）。
  // 起点与终点用同一解析（时间基准ms）：两端任一不可解析 → 立刻失败出口。
  //   ★旧写法两端各用一套解析（分钟数走 new Date、起点校验走 时间基准ms）→「起点不可解析」出口恒不可达，
  //    跳跃永久卡在"请求中"（跳跃分钟数 = NaN），期间路径移动与 派生 刷新全部停摆。
  const 起 = 时间基准ms(顶层.时间);
  const 止 = 跳跃.目标时间 ? 时间基准ms(跳跃.目标时间) : NaN;
  if (跳跃.目标时间 && (!Number.isFinite(起) || !Number.isFinite(止))) {
    清跳跃终态(派);
    派.跳跃打断原因 = '当前时间或目标时间不可解析，跳跃无效';
    重置跳跃(跳跃);
    记跳时剧情通知(数据, 跳时叙事事实, '未能开始', 派.跳跃打断原因);
    return;
  }
  if (跳跃.目标时间 && Number.isFinite(起) && Number.isFinite(止)) 跳跃.跳跃分钟数 = (止 - 起) / 60000;
  const 目标分钟 = Number(跳跃.跳跃分钟数) || 0;
  // 目标时间缺失：合法中间态 —— 维持"请求中"（可安全跳跃至/限制因素已维护，供前端展示与 AI 决策）
  if (!跳跃.目标时间 && 目标分钟 <= 0) { 可安全跳跃至计算(数据); return; }
  // 目标时间不在未来（跨楼残留 / 逆序申报 / 每轮时钟推进后过期）：跳跃无效，整块重置并给打断原因
  //   ★不再回写 顶层.时间：AI 残留字段不得让权威时钟倒退；★零分钟同样给出口（旧写法静默 return → 永久卡"请求中"）
  if (跳跃.目标时间 && 目标分钟 <= 0) {
    清跳跃终态(派);
    派.跳跃打断原因 = '目标时间不在当前时间之后，跳跃无效';
    重置跳跃(跳跃);
    记跳时剧情通知(数据, 跳时叙事事实, '未能开始', 派.跳跃打断原因);
    return;
  }
  // 跳跃期间不战斗不制作：临时剥离相关标签（防标签残留令跳跃消耗按 ×3/×2 结算），结算完成后恢复。
  //   ★剥离点必须在全部早退之后（无状态/未跳跃/缺目标/目标无效/时间不可解析都直接 return，不得吞标签）；
  //     剥离点到恢复点之间不得出现 return（当前为 0 处）——否则该出口会吞掉标签。
  const 变化 = 冷取样目标?.驻留变更;
  const 变化时刻 = 时间基准ms(变化?.time);
  const 后态 = 变化?.entry?.值;
  // 先用轮首处境，跨过已知变化时刻后再使用新的驻留条件。同一份供应只扣一次。
  const 可供 = 跳跃补给许可(本楼许可, 冷取样目标?.有赶路 === true || 战斗中判定(顶层));
  const 空供 = { 食物分钟: 0, 饮水分钟: 0 };
  const 本段许可 = 时刻 => {
    if (时刻 >= 变化时刻 && 后态 && 顶层.情境标志) 顶层.情境标志.驻留条件 = 后态;
    return 读驻留条件(顶层) === '可补给' && 可安全驻留(顶层) ? 可供 : 空供;
  };
  const 至变更 = 时刻 => 变化时刻 > 时刻 ? (变化时刻 - 时刻) / 60000 : Infinity;
  const 标签备份 = 顶层.行动标签;
  const 在途 = 冷取样目标?.有赶路 === true;
  const 睡眠申报 = 派.本轮睡眠;
  const 跳时睡眠 = 睡眠归时(起, 起 + 目标分钟 * 60000, 睡眠申报, !在途, hasTag(标签备份, '睡眠'));

  const 仍有在制品 = () => asArr(主角.背包?.物品栏).some(x => x?.制作专属?.是否在制作 === true);
  const 原在制作 = hasTag(标签备份, '制作') && 仍有在制品();
  顶层.行动标签 = Array.isArray(标签备份) ? 标签备份.filter(t => t !== '战斗' && t !== '制作') : 标签备份;

  // 只约束尚未发生的跳时，不改写已经叙述的时间、等效步行分钟或玩家输入。
  const 剧情点 = 跳时叙事事实.行军 || 在途 ? null : 最近跳时剧情点(数据, 起);
  const 安全限 = 剧情点 ? (剧情点.时刻 - 起) / 60000 : 决战重围收网分钟(数据, 起);
  const 截断说明 = 剧情点 && !剧情点.重围 ? 跳时已经到点 : '推进到收网时刻（三灾殃包围网形成），过程停在此处';
  const 本次分钟 = Math.min(目标分钟, 安全限);
  const 多天 = 本次分钟 >= 24 * 60;
  const 死亡说明 = '本段发生死亡';
  let 完成 = true, 打断原因 = null, 已结 = 0;
  if (多天) {
    const 全程最多 = 本次分钟;
    while (已结 < 全程最多 && 完成) {
      const 时刻 = 起 + Math.round(已结 * 60) * 1000;
      const 睡段 = 取当前睡段(跳时睡眠, 时刻);
      const 许可 = 本段许可(时刻);
      const 睡眠中 = !!睡段 && (!睡段.自动 || !当前不宜睡眠({ ...顶层, 行动标签: 标签备份 }));
      const 下一段 = Math.min(至变更(时刻), (下一睡眠边界(跳时睡眠, 时刻) - 时刻) / 60000);
      const 请求 = Math.min(全程最多 - 已结, 下一段);
      // 以本段实际起点判断保质期、餐次和昼夜天气。
      const 段起时 = 格式化(起 + Math.round(已结 * 60) * 1000);
      顶层.时间 = 段起时;
      const 段行 = 天气基准索引.get(段起时.slice(0, 10));
      结算效果状态(数据, 0);
      const 分钟 = 请求, 补给 = 跳跃段补给(许可, 分钟);
      if (分钟 > 0) {
        await 结算(数据, 分钟, 睡眠中, true, null, 段起时, { 补给, 睡段, 推演同行睡眠: !在途, 同行作息: 跳时睡眠 }, () => {
          if (段行) { 顶层.天气 = 段行[2]; 顶层.气温 = 段行[睡眠中 ? 5 : 4]; }
        });
        已结 = Math.round((已结 + 分钟) * 60) / 60;
        许可.食物分钟 = Math.max(0, 许可.食物分钟 - 补给.食物分钟);
        许可.饮水分钟 = Math.max(0, 许可.饮水分钟 - 补给.饮水分钟);
      }
      if (主角.生命状态 !== '存活') { 完成 = false; 打断原因 = 死亡说明; }
    }
    if (完成 && 安全限 < 目标分钟) { 完成 = false; 打断原因 = 截断说明; }
  } else {
    const 实际 = 本次分钟;
    // 跨日短跳跃：按天气基准表设定目标日基准天气/气温（同日内保持 AI 已设值不动；夜间近最低温、白天近最高温）
    const 目标日期 = 格式化(起 + 实际 * 60000).slice(0, 10);
    if (目标日期 !== 格式化(起).slice(0, 10)) {
      const 目标行 = 天气基准索引.get(目标日期);
      if (目标行) {
        顶层.天气 = 目标行[2];
        const h = new Date(起 + 实际 * 60000).getHours();
        顶层.气温 = (h >= 18 || h < 6) ? 目标行[5] : 目标行[4];
      }
    }
    while (已结 < 实际 && 主角.生命状态 === '存活') {
      const 时刻 = 起 + Math.round(已结 * 60) * 1000;
      const 睡段 = 取当前睡段(跳时睡眠, 时刻);
      const 许可 = 本段许可(时刻);
      const 有外部补给 = 许可.食物分钟 > 0 || 许可.饮水分钟 > 0;
      const 按行动睡眠 = !跳时睡眠.length && 睡眠申报?.保持清醒 !== true && !(时间基准ms(睡眠申报?.结束) > 时间基准ms(睡眠申报?.开始));
      const 睡眠中 = !!睡段 || 按行动睡眠 && hasTag(标签备份, '睡眠');
      const 分钟 = Math.min(实际 - 已结, 至变更(时刻), (下一睡眠边界(跳时睡眠, 时刻) - 时刻) / 60000);
      const 补给 = 有外部补给 ? 跳跃段补给(许可, 分钟) : null;
      await 结算(数据, 分钟, 睡眠中, false, null, 格式化(时刻), { 补给, 睡段, 按行动睡眠, 推演同行睡眠: !在途 && (目标分钟 >= 1440 || !!睡段?.自动), 同行作息: 跳时睡眠 });
      已结 = Math.round((已结 + 分钟) * 60) / 60;
      if (补给) {
        许可.食物分钟 -= 补给.食物分钟;
        许可.饮水分钟 -= 补给.饮水分钟;
      }
    }
    if (主角.生命状态 !== '存活' || 实际 < 目标分钟) {
      完成 = false;
      打断原因 = 主角.生命状态 !== '存活' ? 死亡说明 : 截断说明;
    }
  }
  // 时间推进至已结算时刻（打断时推进至打断发生时刻；已发生消耗按实际经过时间正常结算，未执行部分作废）
  顶层.时间 = 格式化(起 + 已结 * 60000);
  本段许可(时间基准ms(顶层.时间));
  顶层._上次结算时间 = 顶层.时间; // 防止后续时间批量结算重复扣减
  // 瞬态整块重置（结算完成或被任何方式打断后立即重置，AI 不得以残留字段推断当前时间）
  const 原因 = 打断原因;
  顶层.行动标签 = 原在制作 && !仍有在制品() ? 标签备份.filter(t => t !== '制作') : 标签备份;
  清不满足的制作标记(数据);
  重置跳跃(跳跃);
  // 镜像清空：跳跃结束/打断后 可安全跳跃至/限制因素/最小限制因素 一并清空，防残留污染后续 AI 判断
  清跳跃终态(派);
  delete 派.本轮睡眠;
  if (!完成) 派.跳跃打断原因 = 原因;
  else if (剧情点 && !剧情点.重围 && 时间基准ms(顶层.时间) === 剧情点.时刻) 派.跳跃打断原因 = 跳时已经到点; // 打断原因镜像到 _派生（瞬态块已清空，供 AI 叙事引用）
  // 燃料与温度考量：跳跃跨时段时篝火已按燃烧时间逐段结算（火可能燃尽熄灭）；温差 < 0 → 写寒冷提醒（侧面提醒，不强制终止跳跃）
  const 附环 = Array.isArray(顶层.附加环境) ? 顶层.附加环境 : [];
  const 温差提醒 = 算温差(数据);
  派.跳跃寒冷提醒 = 温差提醒 < 0
    ? `温差 ${温差提醒}°C 低于 0：跳跃期间寒冷${附环.some(是结构化篝火) ? `，篝火按燃烧时间消耗（剩余 ${派.篝火剩余分钟 || 0} 分钟）` : '，无篝火保暖'}，注意添柴与保暖`
    : '';
  记跳时剧情通知(数据, 跳时叙事事实, 完成 ? '完成' : 已结 > 0 ? '打断' : '未能开始', 派.跳跃打断原因 || 原因);
}

// ============================================================
// 检查点生成（多天跳跃终点调用）：插入队列下标 0，末尾溢出档释放
// 死亡回归的完整处理（长休检查点/初始化/快照恢复/机械结算）由独立脚本"死亡回归存读档脚本"承担
// 本脚本仅保留此处供跳跃结算触发的检查点写入；快照存储经全局接口"写入/释放存档楼层"完成。
// ============================================================
// 接口点（由"死亡回归存读档脚本"定义到全局）：
// 写入存档楼层(变量, 快照) → 返回新楼层号（快照存入持久存储）
// 读取存档楼层(变量, 楼层号) → 返回该楼层快照
// 释放存档楼层(变量, 楼层号) → 删除该楼层快照
// ★孪生实现：_死亡回归存读档.js 的 检查点生成（长休完成）同语义——改本函数必须同时改那一处
//（两处共用字段契约：新档写入时同步更新 死亡回归系统.最后写入检查点时间，供存档弹窗判据）
// 检查点写入失败的口径：一律不推进 队列 / 最后写入检查点时间 / 存档回执，只留一条带原因的告警（不吞异常、不降级出假档）
function 检查点写入失败(原因) {
  try { console.warn('[冷代码] 检查点未提交：' + 原因 + '（队列、最后写入检查点时间、存档弹窗均不推进）'); } catch (e) { /* 忽略 */ }
  return { 成功: false, 原因: String(原因 == null ? '' : 原因) }; // 孪生实现共用返回契约（长休侧据此给失败回执）
}
function 简述值(v) {
  try { return (v && typeof v === 'object') ? Object.prototype.toString.call(v) : String(v); } catch (e) { return '(不可描述)'; }
}
// ========== 队列重整原语（窗口关闭与长休更新共用）：丢弃未来线并释放楼层存档、前移、下标归 0 ==========
// 与"死亡回归存读档脚本"的队列重整同语义；释放经全局接口（存读档脚本定义），接口缺失/无事件变量时静默跳过（防存储泄漏）
function 队列重整(回归) {
  if (!回归) return;
  const 激活 = clamp(Number(回归.当前激活存档下标) || 0, 0, CHECKPOINT_CAPACITY - 1);
  const 队列 = 回归.检查点队列 || [];
  for (let i = 0; i < 激活; i++) {
    const 槽 = 队列[i];
    const 桥释放槽 = 取共享接口('释放存档楼层');
    if (槽?.存档楼层号 != null && typeof 桥释放槽 === 'function' && 当前变量 && !冷取样驱动 && !冷取样目标) 桥释放槽.call(globalThis, 当前变量, 槽.存档楼层号);
  }
  const 保留 = Array.from({ length: CHECKPOINT_CAPACITY }, (_, i) => 队列[激活 + i] ?? null);
  回归.检查点队列 = 保留;
  回归.当前激活存档下标 = 0;
}
// 窗口状态检查（优先级最高，任何判死/长休/跳跃/跨窗口结算前执行）：窗口过期则关闭+队列重整
function 窗口状态检查(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 回归 = 顶层.死亡回归系统;
  if (!回归) return;
  const 截止 = 回归.连续死亡窗口截止时间;
  if (!截止) return;
  const 死时 = 回归.本次死亡记录?.死亡时间;
  const 本次死亡 = ['死亡', '感染转化'].includes(数据.主角?.生命状态)
    && 死时 !== 顶层._派生?.时间线状态?.上次死亡时间 && Number.isFinite(Date.parse(死时));
  if (new Date(本次死亡 ? 死时 : 顶层.时间) > new Date(截止)) {
    回归.连续死亡窗口截止时间 = null;
    队列重整(回归);
  }
}

// --- 生理周期推进（仅女：随游戏内日期推进每天 +1，满 28 归 1；主角 + 重要角色）---
// 女性判定兼容档案写法（"女"/"女性"/"少女外貌"…）：莉耶芙档案性别="少女外貌"，旧判定 === '女' 恒假 → 周期永不初始化；
// 含男性词（男/少年/先生/哥）一律判非女，防"女装少年"类描述误判
const 男性词 = ['男', '少年', '先生', '哥'];
function 角色是女(角色) {
  const 性别 = String(角色?.人物档案?.性别 ?? 角色?.性别 ?? '');
  return 性别.includes('女') && !男性词.some(词 => 性别.includes(词));
}
function 推进生理周期(数据, 旧数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  if (!顶层.时间 || !有效时间(顶层.时间)) return;
  const 今天 = 日期串(顶层.时间);
  const 上次 = 顶层._上次结算日期;
  const 过天 = Math.floor((Date.parse(今天) - Date.parse(上次)) / 86400000);
  if (过天 > 0) {
    const 推进 = 周 => {
      if (!周 || typeof 周 !== 'object' || Array.isArray(周)) return;
      const 天 = clamp(Math.trunc(Number(周.周期第几天) || 1), 1, 28);
      周.周期第几天 = (天 - 1 + 过天) % 28 + 1;
    };
    if (主角.性别 === '女' && 主角.生理周期) { 推进(主角.生理周期); 记史(顶层, '周期', '时间推进', 主角.生理周期.周期第几天); }
    Object.values(数据.角色?.重要角色 || {}).forEach(角色 => { if (角色?.生理周期) { 推进(角色.生理周期); 记史(顶层, '周期', '时间推进', 角色.生理周期.周期第几天, 20, 角色); } });
  }
  // 主角周期：仅女角色持有（schema 不再兜底假周期）；非女一律清空，防旧档/基线残留
  if (主角.性别 === '女') { if (!主角.生理周期) 主角.生理周期 = { 周期第几天: 1 }; }
  else if (主角.生理周期) { 主角.生理周期 = null; }
  // 周期缺失补位（重要角色）：①上一楼已有周期 → 原样沿用（基线覆盖/整块重建时周期天数不得重新随机，防周期条乱跳）；
  // ②确实初登场（上一楼也没有）且为女性 → 随机取 1~28 初始化（本事件不推进，避免首次出现即跳一天）
  const 旧重 = 旧数据?.角色?.重要角色 || {};
  Object.entries(数据.角色?.重要角色 || {}).forEach(([名, 角色]) => {
    if (!角色 || typeof 角色 !== 'object' || 角色.生理周期) return;
    const 旧周期 = 旧重?.[名]?.生理周期;
    if (旧周期 && typeof 旧周期 === 'object') { 角色.生理周期 = _.cloneDeep(旧周期); return; }
    if (角色是女(角色)) 角色.生理周期 = { 周期第几天: 1 + Math.floor(冷记录随机() * 28) };
  });
  顶层._上次结算日期 = 今天;
}

// --- 羁绊 1 级校验（机械校验）：初始强制冰点戒备；仅"关键抉择"可变更；单次关键事件最多 1 级升降 ---
const 羁绊序 = ['冰点戒备', '浅层契约', '稳态可靠', '深厚战友', '绝对托付'];
function 羁绊校验(数据, 旧数据) {
  if (!旧数据) return; // 首次加载无旧快照，不做回退
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 允许变更 = 顶层.关键决策 === '关键抉择';
  ['重要角色', '路人角色'].forEach(类 => {
    const 库 = 数据.角色?.[类];
    const 旧库 = 旧数据.角色?.[类];
    if (!库 || !旧库) return;
    // 开局同伴在锁定期内：羁绊由 叙事锁开局档 定稿（置于本校验之前），此处整条跳过——
    // 否则「旧值存在且与新值不同 → 回退旧值」会把锁值改回旧值（含旧值=冰点戒备的降级形态）。
    const 锁定中 = 叙事锁生效();
    Object.entries(库).forEach(([名, 角色]) => {
      if (!角色 || !角色.角色羁绊) return;
      if (锁定中 && 开局同伴名单.includes(名)) return;
      const 旧值 = 旧库[名]?.角色羁绊;
      const 新值 = 角色.角色羁绊;
      if (!旧值) {
        // 初始状态：陌生人初遇锁定为"冰点戒备"。
        // 开局同伴（精确键 ∈ 开局同伴名单）：锁定期内由 叙事锁开局档 定稿（此处不再改写）；
        // 锁定期外同样不强制降级——旧值缺失（基线覆盖/旧档未记）不等于"陌生人初遇"，非默认值即视为可信。
        const 是开局同伴 = 开局同伴名单.includes(名);
        if (叙事锁生效() && 是开局同伴) return;
        if (新值 !== '冰点戒备' && !是开局同伴) 角色.角色羁绊 = '冰点戒备';
        return;
      }
      if (旧值 === 新值) return;
      if (!允许变更) {
        // 开局同伴且旧档把羁绊记成"未初始化"默认值（冰点戒备）时，不拿这个默认值覆盖当前值：
        // 锁定期结束后（楼序 ≥ 10）若此处仍回退旧值，会把锁定期内定稿的开局信任等级又降回去。
        if (开局同伴名单.includes(名) && 旧值 === '冰点戒备' && 新值 !== '冰点戒备') return;
        角色.角色羁绊 = 旧值; return; // 平常互动不改变羁绊，仅关键抉择可触发
      }
      const i0 = 羁绊序.indexOf(旧值), i1 = 羁绊序.indexOf(新值);
      if (i0 < 0 || i1 < 0) return;
      if (Math.abs(i1 - i0) > 1) 角色.角色羁绊 = 羁绊序[i1 > i0 ? i0 + 1 : i0 - 1]; // 单次关键事件只能 1 级升降，禁止连跳 2 级
    });
  });
}

// ============================================================
// 路径系统 · 路径移动结算
// 处理 _派生.移动请求：
// 安全区整条路线 → 校验通过后写 地图系统.移动状态（赶路标记，不立即推进时间）
// 危险区相邻路段 → 校验通过后按路段时间直接推进（复用跳跃结算链路，可被打断）
// 到达结算（移动状态剩余归零）在 VARIABLE_UPDATE_ENDED 的"路径推进结算"步骤执行
// ============================================================
// 高负重判定：负重超过负重上限（成就加成后）→ 赶路所需时间 ×1.5（路程进度按 ÷1.5 折算）
function 高负重(数据) {
  const 顶层 = 数据.顶层 || {};
  const 负重 = 算负重(数据.主角?.背包, 顶层._派生?.火堆燃料, 数据.主角?.装备);
  const 上限 = Math.round(应用加成(20, 加成聚合(顶层.成就系统?.成就库, '主角.负重上限')));
  return 负重 > 上限;
}

// ============ 规划路线（状态栏完整节点链）：逐段权威校验 + 危险段前停下 + 逐段确认 ============
// 契约：冷代码只用自己的路网重算每段道路/分钟/风险；不信任请求携带的总分钟；任何校验失败→清请求、不移动、不写假成功。
function 危险区域(区域) { return 区域 === '暗雾区' || 区域 === '瘴流区'; }
function isMapClearPeriod(time,difficulty){
 if(time && typeof time==='object' && '时间' in time){difficulty=time.当前难度;time=time.时间;}
 const m=String(time??'').trim().match(/^(\d{4})(?:-(\d{1,2})-(\d{1,2})|年(\d{1,2})月(\d{1,2})日)(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/u);
 if(!m)return false;const year=Number(m[1]),month=Number(m[2]??m[4]),day=Number(m[3]??m[5]),date=new Date(Date.UTC(year,month-1,day));
 if(m[6]!==undefined&&(Number(m[6])>23||Number(m[7])>59||Number(m[8]??0)>59))return false;
 if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return false;
 const dayKey=year*10000+month*100+day;
 return difficulty==='天灾'?dayKey<20250908:dayKey<20250907||dayKey===20250907&&Number(m[6]??0)<9;
}
function 规划链校验(链, 时间) {
  const 段 = [];
  const 见过 = new Set();
  for (let i = 0; i < 链.length; i++) {
    const n = 路网节点(链[i]);
    if (!n) return { 错误: '规划链第 ' + (i + 1) + ' 个节点 ' + 链[i] + ' 不在路网节点表' };
    if (见过.has(链[i])) return { 错误: '规划链存在重复节点：' + 链[i] };
    见过.add(链[i]);
    if (i >= 链.length - 1) break;
    const e = 查找路段(链[i], 链[i + 1]);
    if (!e) return { 错误: '规划链第 ' + (i + 1) + ' 段（' + 链[i] + ' → ' + 链[i + 1] + '）没有道路' };
    const 危 = !isMapClearPeriod(时间) && (!!(e.风险 && String(e.风险).trim()) || 危险区域((路网节点(链[i]) || {}).区域) || 危险区域((路网节点(链[i + 1]) || {}).区域));
    段.push({ 起: 链[i], 止: 链[i + 1], 路段ID: e.路段ID, 时间: Number(e.时间) || 0, 风险: e.风险 || '', 危险: 危 });
  }
  if (!段.length) return { 错误: '规划链至少需要两个节点' };
  return { 段: 段, 总时间: 段.reduce((s, x) => s + x.时间, 0) };
}
// 把校验过的链落成：安全前缀 移动状态（到首个危险段起点停下）+ 权威剩余规划（含待确认段）
function 落规划链(顶层, 地图系统, 链, 段, 行军模式, 终点ID, 系数) {
  const 名 = (id) => (路网节点(id) || {}).名称 || id;
  const 危起 = 段.findIndex(x => x.危险);
  const 截止 = 危起 < 0 ? 段.length : 危起; // 安全前缀段数；危起=0 → 不建腿，原地待确认
  地图系统.剩余规划 = null;
  地图系统.移动状态 = null;
  if (截止 > 0) {
    const 前缀 = 段.slice(0, 截止);
    const 停靠 = 前缀[前缀.length - 1].止;
    const 各段 = 前缀.map(x => x.时间 * 系数);
    const 总 = 各段.reduce((s, x) => s + x, 0);
    地图系统.移动状态 = {
      路线ID: null,
      路线名: '规划路线：' + 名(链[0]) + ' → ' + 名(停靠) + (危起 >= 0 ? '（前方危险路段待确认）' : ''),
      目标节点ID: 停靠, 目标节点名: 名(停靠),
      途经节点链: [链[0]].concat(前缀.map(x => x.止)),
      各段时间: 各段, 总时间: 总, 剩余分钟: 总,
      开始时间: 顶层.时间 || '',
      行军模式: 行军模式,
    };
  }
  const 余链 = 危起 < 0 ? [] : [链[截止]].concat(链.slice(截止 + 1));
  if (余链.length >= 2) {
    const 待 = 段[危起];
    地图系统.剩余规划 = {
      节点链: 余链, 行军模式: 行军模式, 终点节点ID: 终点ID,
      待确认段: { 起点: 待.起, 终点: 待.止, 路段ID: 待.路段ID },
      失效原因: '',
    };
  }
  return { 停靠: 截止 > 0 ? 地图系统.移动状态.目标节点ID : null, 危险: 危起 >= 0 ? 段[危起] : null };
}
// 剩余规划的权威失效检查（每轮、先于请求处理）：位置漂移 / 路段消失 → 置失效态
function 规划失效检查(顶层, 地图系统) {
  const 余 = 地图系统 && 地图系统.剩余规划;
  if (!余 || 余.失效原因) return;
  const 标失效 = (原因) => { 余.失效原因 = 原因; 本轮规划失效 = 规划失效归属(); };
  const 链 = Array.isArray(余.节点链) ? 余.节点链 : [];
  if (链.length < 2) return 标失效('剩余规划不完整，需重新规划');
  // 合法接续点：赶路中＝当前行程的目标节点（尚未到达也算合法）；未赶路＝当前节点。
  // 旁路改变位置（当前行程起点与所在位置不符）仍然失效。
  const 在途移 = 地图系统.移动状态;
  const 在途 = !!(在途移 && Array.isArray(在途移.途经节点链) && 在途移.途经节点链.length >= 2 && Number(在途移.剩余分钟) > 0);
  if (在途 && String(在途移.途经节点链[0]) !== String(地图系统.当前节点ID)) return 标失效('位置已变化（当前行程与所在位置不符），原规划失效，需重新规划');
  const 应起点 = 在途 ? String(在途移.目标节点ID || '') : String(地图系统.当前节点ID || '');
  if (String(链[0]) !== 应起点) return 标失效('位置已变化，原规划失效，需重新规划');
  const e = 查找路段(链[0], 链[1]);
  if (!e) return 标失效('原规划的路段已不存在，需重新规划');
  余.待确认段 = { 起点: 链[0], 终点: 链[1], 路段ID: e.路段ID };
  余.终点节点ID = 链[链.length - 1];
}
const 移动票据注入ID = '移动请求票据';
function 移动现上下文() {
  try { return window.top.SillyTavern.getContext(); } catch { return null; }
}
function 移动线号(派) {
  const n = 派?.时间线状态 == null ? 1 : 派.时间线状态.当前序号;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function 移动代次(派) {
  const n = 派?.移动取消代次 ?? 0;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function 行军取消身份(顶, 预备段 = false) {
  const m = 顶?.地图系统?.移动状态, p = 顶?._派生, a = p?.$自动路线;
  if (!m || !m.开始时间 || !m.目标节点ID) return '';
  const 路线 = [移动线号(p), 移动代次(p), p?.移动最近消费ID || '', m.开始时间, m.路线ID,
    m.途经节点链, m.各段时间, m.总时间, m.目标节点ID, m.行军模式];
  return JSON.stringify(预备段 ? 路线 : [...路线, a?.id || '', a?.generation ?? null]);
}
function 读签名行军控制(顶) {
  const c = 顶?._派生?.$行军控制, 身份 = 行军取消身份(顶, true);
  return 身份 && c?.行程 === 身份 && c.聊天 === capturedContext.chatId && c.线 === 移动线号(顶._派生)
    && Number.isFinite(c.已走分钟) && c.已走分钟 >= 0 ? c : null;
}
function 关闭签名行军本段(顶) {
  const c = 读签名行军控制(顶), 本 = c?.本段;
  if (!本 || 本.已结算 || 本.行程 !== c.行程) return;
  const [起, 止, 时] = [本.起, 本.止, 顶.时间].map(时间基准ms);
  if (![起, 止, 时].every(Number.isFinite) || 时 < 起 || 止 < 起) return;
  if (时 < 止) { 本.止 = 顶.时间; 本.分钟 = (时 - 起) / 60000; }
  本.已结算 = true;
}
function 读实际行军分钟(顶, 移动) {
  return Math.max(0, (Number(移动.总时间) || 0) - (Number(移动.剩余分钟) || 0));
}

function 本轮步行路线(数据) {
  const 顶 = 数据?.顶层, 地图 = 顶?.地图系统;
  if (!地图) return null;
  const 移 = 地图.移动状态, 余 = 地图.剩余规划, 待办 = 顶._派生?.路线待办;
  const 自动 = 顶._派生?.$自动路线;
  const 模式 = 移?.行军模式 ?? 余?.行军模式 ?? 待办?.行军模式 ?? '常行军';
  const 系数 = 自动?.overloadFactor ?? (高负重(数据) ? 1.5 : 1);
  const 链 = 移?.途经节点链?.length >= 2 ? [...移.途经节点链] : [地图.当前节点ID];
  const 各段 = 移?.途经节点链?.length >= 2 ? [...asArr(移.各段时间)] : [];
  let 待办链 = null;
  if (!移 && !余 && 待办?.请求ID && 移动许可匹配(顶, 待办)) {
    const 路段 = 路网路段(待办.路线ID);
    const 另一端 = 路段?.起点 === 地图.当前节点ID ? 路段.终点 : 路段?.终点 === 地图.当前节点ID ? 路段.起点 : null;
    待办链 = 待办.规划节点链?.length >= 2 ? 待办.规划节点链 : 另一端 ? [地图.当前节点ID, 另一端] : null;
  }
  const 尾 = 余?.节点链 ?? 待办链;
  if (尾?.[0] === 链.at(-1)) for (let i = 1; i < 尾.length; i++) {
    const 路段 = 查找路段(尾[i - 1], 尾[i]);
    if (!(Number(路段?.时间) > 0)) return null;
    链.push(尾[i]); 各段.push(Number(路段.时间) * 系数);
  }
  if (!各段.length || 各段.length + 1 !== 链.length || !链.includes(地图.当前节点ID)
    || 链.some(id => !路网节点(id)) || 各段.some(n => !Number.isFinite(n) || n <= 0)) return null;
  const 已走 = Math.max(0, Number(移?.总时间) - Number(移?.剩余分钟)) || 0;
  return { 链, 各段, 模式, 已走, 待办: 待办链 ? 待办 : null };
}

function 步行路线参照(行程, 时间, 解析用 = false) {
  if (!行程) return '';
  const { 链, 各段, 已走, 模式 } = 行程;
  const 名 = id => 解析用 ? (路网节点(id)?.名称 ?? id) + '（' + id + '）' : (路网节点(id)?.名称 || '途中');
  const 分 = n => Number(n.toFixed(2));
  let 累计 = 0;
  const 路段 = 各段.map((分钟, i) => {
    累计 += 分钟;
    const 剩余 = Math.min(分钟, Math.max(0, 累计 - 已走));
    const 进度 = 剩余 === 0 ? '，已走完' : (剩余 < 分钟 ? '，本段还剩' + 分(剩余) + '分钟' : '');
    return `${名(链[i])} → ${名(链[i + 1])}，步行${分(分钟)}分钟${进度}`;
  });
  return [`轮首${时间}，${模式}，各段时长均为步行参考。按步行计已走${分(已走)}分钟，还剩${分(Math.max(0, 累计 - 已走))}分钟。`, ...路段].join('\n');
}

function 剧情步行申报分钟(请求, 行程) {
  if (请求.等效步行分钟 != null) return Number(请求.等效步行分钟);
  if (!行程 || !请求.终点节点ID) return null;
  let 累计 = 0;
  for (let i = 0; i < 行程.各段.length; i++) {
    累计 += 行程.各段[i];
    if (行程.链[i + 1] === 请求.终点节点ID && 累计 > 行程.已走) return 累计 - 行程.已走;
  }
  return null;
}

function 读剧情移动结算(数据, 请求, 前态, 取消) {
  const 地图 = 数据.顶层.地图系统;
  if (!地图 || 数据.主角?.生命状态 !== '存活') return null;
  const 当前行程 = 本轮步行路线(数据);
  const 行程 = 当前行程 ?? (取消 ? 本轮步行路线(前态) : null);
  const 申报 = 剧情步行申报分钟(请求, 行程);
  if (申报 == null) {
    const 到 = 请求.路线ID === '本轮步行' ? null : 路网节点(请求.终点节点ID);
    return (!取消 && 当前行程) || !到 || 到.节点ID === 地图.当前节点ID ? null : { 到 };
  }
  if (!行程 || !Number.isFinite(申报) || 申报 <= 0) return null;
  const 总 = 行程.各段.reduce((sum, 分钟) => sum + 分钟, 0);
  const 合计 = Math.min(总, 行程.已走 + 申报);
  return 合计 > 行程.已走 ? { 行程, 总, 合计 } : null;
}

function 结算剧情移动(数据, 请求, 前态, 取消 = false) {
  const 顶 = 数据.顶层, 地图 = 顶.地图系统, 派 = 顶._派生;
  派.移动请求 = null;
  const 可结算 = 读剧情移动结算(数据, 请求, 前态, 取消);
  if (!可结算) return;
  const 现地 = 地图.当前节点ID;
  const 场景 = 顶.地点 && 顶.地点 !== 前态?.顶层?.地点 ? 顶.地点 : '';
  const { 到, 行程, 总, 合计 } = 可结算;
  if (到) {
    if (取消) {
      地图.剩余规划 = null;
      派.$自动路线 = null;
      派.$行军控制 = null;
      派.移动许可 = null;
      派.路线待办 = null;
      if (派.$剧情通知) 派.$剧情通知.行军 = null;
    }
    地图.当前节点ID = 到.节点ID;
    顶.地点 = 场景 || 到.名称;
    同步环境感染度(顶, true);
    本轮腿到达 = true;
    return;
  }
  const { 链, 各段, 模式, 已走, 待办 } = 行程;
  let 已达 = 0, 已过时长 = 0;
  for (const 分钟 of 各段) {
    if (已过时长 + 分钟 > 合计 + 1e-8) break;
    已过时长 += 分钟; 已达++;
  }
  const 终点 = 链.at(-1), 节点 = 链[已达], 名 = id => 路网节点(id)?.名称 ?? id;
  const 到达 = 已达 === 各段.length;
  const 仍在途中 = !到达 && 合计 > 已过时长 + 1e-8;
  const 原移动 = 地图.移动状态 ?? 前态?.顶层?.地图系统?.移动状态;
  地图.当前节点ID = 节点;
  顶.地点 = 场景 || (仍在途中 ? 名(节点) + '至' + 名(链[已达 + 1]) + '途中' : 名(节点));
  if (现地 !== 节点) 同步环境感染度(顶, true);
  地图.剩余规划 = null;
  地图.移动状态 = 到达 || 取消 ? null : {
    路线ID: 各段.length === 1 ? 原移动?.路线ID ?? 查找路段(链[0], 链[1])?.路段ID ?? null : null,
    路线名: 名(链[0]) + ' → ' + 名(终点), 目标节点ID: 终点, 目标节点名: 名(终点),
    途经节点链: 链, 各段时间: 各段, 总时间: 总, 剩余分钟: Math.max(0, 总 - 合计),
    开始时间: 原移动?.开始时间 || 前态?.顶层?.时间 || 顶.时间, 行军模式: 模式, $确认后接续: false,
  };
  if (待办) {
    派.移动最近消费ID = 待办.请求ID;
    派.移动许可 = null;
    派.路线待办 = null;
  }
  派.$行军控制 = null;
  if (派.$剧情通知) 派.$剧情通知.行军 = null;
  const 自动 = 派.$自动路线;
  if (自动) {
    const 边 = 仍在途中 ? 查找路段(节点, 链[已达 + 1]) : null;
    自动.edge = 边 ? { edgeId: 边.路段ID, from: 节点, to: 链[已达 + 1],
      walkedMinutes: 合计 - 已过时长, remainingMinutes: 已过时长 + 各段[已达] - 合计 } : null;
    自动.lastTraversal = 链.slice(1, 已达 + 1).filter((_, i) => 各段.slice(0, i + 1).reduce((a,b) => a+b, 0) > 已走);
    自动.status = 到达 ? 'arrived' : 取消 ? 'cancelled' : 'active';
    自动.legStartedAt = 地图.移动状态?.开始时间 || '';
    自动.legMinutes = 地图.移动状态?.总时间 || 0;
    if (到达 || 取消) 自动.pendingDirection = '';
  }
  if (现地 !== 节点) {
    const 真实分钟 = Math.max(0, minutesBetween(顶.时间, 前态?.顶层?.时间)) || 0;
    记无日志结果(顶, '移动结果', { 成功: true, 到达节点ID: 节点, 到达节点名: 名(节点),
      实际耗时: 真实分钟, 失败原因: null, 未达终点: !到达 });
    本轮腿到达 = true;
  }
}


function 清行军取消状态(数据) {
  const 顶 = 数据.顶层, p = 顶._派生 || (顶._派生 = {}), 代 = 移动代次(p);
  if (代 === null || !Number.isSafeInteger(代 + 1)) throw Error('行军取消代次不可分配');
  p.移动取消代次 = 代 + 1; p.移动许可 = null; p.移动请求 = null; p.路线待办 = null;
  p.移动状态 = null; p.$行军控制 = null;
  p.$自动路线 = null; p.$地图待处理 = null; p.地图目标选择 = null;
  if (顶.地图系统) { 顶.地图系统.移动状态 = null; 顶.地图系统.剩余规划 = null; }
  if (顶.跳跃时间) 重置跳跃(顶.跳跃时间);
  清跳跃终态(p);
  if (p.$剧情通知) p.$剧情通知.行军 = null;
}
function 移动几何(x) {
  return JSON.stringify([x?.路线ID || null, x?.终点节点ID || null, x?.移动分钟 ?? null, x?.规划节点链 ?? [], x?.行军模式 || '常行军']);
}
function 移动拒绝后保留权威(顶) {
  // 解析副本最后仍可能被 MVU 写回：拒绝请求的同时保留最新已提交的身份/取消/行程，不能把旧副本再写成下一轮权威。
  try {
    const ctx = 移动现上下文(), 聊 = 生成前归属(ctx).聊天, mv = 取Mvu对象();
    for (let i = ctx.chat.length - 1; i >= 0; i--) {
      const m = ctx.chat[i], 页 = 规范页号(m);
      if (m?.is_system === true) continue;
      if (!页.ok) return;
      const v = mv.getMvuData({ type: 'message', message_id: i });
      const 再ctx = 移动现上下文(), 再页 = 规范页号(再ctx?.chat?.[i]);
      if (再ctx?.chat?.[i] !== m || !再页.ok || 再页.页 !== 页.页 || 生成前归属(再ctx).聊天 !== 聊) return;
      if (!v?.stat_data?.顶层 || v.schema === undefined) continue;
      const 真 = v.stat_data.顶层, p = 真._派生 || {}, 派 = 顶._派生;
      派.移动许可 = _.cloneDeep(p.移动许可 ?? null);
      派.移动取消代次 = 移动代次(p) ?? 0;
      派.移动最近消费ID = p.移动最近消费ID ?? '';
      派.路线待办 = _.cloneDeep(p.路线待办 ?? null);
      派.移动状态 = _.cloneDeep(p.移动状态 ?? null);
      if (顶.地图系统) {
        顶.地图系统.移动状态 = _.cloneDeep(真.地图系统?.移动状态 ?? null);
        顶.地图系统.剩余规划 = _.cloneDeep(真.地图系统?.剩余规划 ?? null);
      }
      return;
    }
  } catch (e) { console.warn('[冷代码] 拒绝移动后权威状态复核失败', e); }
}
function 移动许可匹配(顶, 请求, 签发检查 = false) {
  const p = 顶?._派生, a = p?.移动许可;
  const ctx = 移动现上下文(), 聊 = 生成前归属(ctx).聊天;
  if (!a || !请求 || !聊 || a.聊天id !== 聊 || a.时间线序号 !== 移动线号(p) ||
      移动代次(p) === null || a.取消代次 !== 移动代次(p) ||
      typeof 请求.请求ID !== 'string' || !请求.请求ID || 请求.请求ID !== a.请求ID ||
      请求.取消代次 !== a.取消代次 || a.起点节点ID !== 顶?.地图系统?.当前节点ID) return false;
  // 正在解析的副本也必须核对签发页：取消已写回签发页时，不接受取消前复制出来的许可。
  const m = ctx?.chat?.[a.签发楼号], 页 = 规范页号(m);
  let 原 = null;
  if (页.ok && 页.页 === a.签发页号) {
    try { 原 = 取Mvu对象()?.getMvuData({ type: 'message', message_id: a.签发楼号 })?.stat_data?.顶层?._派生; }
    catch { return false; }
    const 再ctx = 移动现上下文(), 再页 = 规范页号(再ctx?.chat?.[a.签发楼号]);
    if (再ctx?.chat?.[a.签发楼号] !== m || !再页.ok || 再页.页 !== a.签发页号 || 生成前归属(再ctx).聊天 !== 聊) return false;
  }
  if (!原 || 原.移动取消代次 !== a.取消代次 || 原.移动许可?.请求ID !== a.请求ID) return false;
  if (!签发检查) {
    // 消费时核当前最新已提交的游戏态，防取消已在后继楼生效而解析仍持有签发页旧副本。
    // 不聚合历史最大代次或吊销集合：整楼回滚后最新态的许可/取消照常恢复。
    const mv = 取Mvu对象();
    let 最新 = null;
    try {
      for (let i = ctx.chat.length - 1; i >= a.签发楼号; i--) {
        const 消息 = ctx.chat[i], 页号 = 规范页号(消息);
        if (消息?.is_system === true) continue;
        if (!页号.ok) return false;
        const v = mv.getMvuData({ type: 'message', message_id: i });
        const 再ctx = 移动现上下文(), 再页 = 规范页号(再ctx?.chat?.[i]);
        if (再ctx?.chat?.[i] !== 消息 || !再页.ok || 再页.页 !== 页号.页 || 生成前归属(再ctx).聊天 !== 聊) return false;
        if (v?.stat_data?.顶层 && v.schema !== undefined) { 最新 = v.stat_data.顶层._派生; break; }
      }
    } catch { return false; }
    if (!最新 || 移动代次(最新) !== a.取消代次 || 移动线号(最新) !== a.时间线序号 ||
        最新.移动最近消费ID === a.请求ID || (最新.移动许可 && 最新.移动许可.请求ID !== a.请求ID)) return false;
  }
  return a.来源 === '叙事' || (a.来源 === '地图' && 移动几何(请求) === 移动几何(a.几何));
}
function 移动捕获(楼号, 快照归属) {
  const ctx = 移动现上下文(), 归 = 生成前归属(ctx);
  if (!归.聊天 || !Array.isArray(ctx?.chat)) return null;
  if (快照归属 != null) {
    if (快照归属.聊天ID !== 归.聊天 || !Number.isSafeInteger(快照归属.楼号) || 快照归属.楼号 < 0 ||
        !Number.isSafeInteger(快照归属.滑页) || 快照归属.滑页 < 0) return null;
    if (楼号 !== 'latest' && 楼号 !== 快照归属.楼号) return null;
    楼号 = 快照归属.楼号;
  } else if (楼号 === 'latest') {
    楼号 = ctx.chat.findLastIndex(m => m && m.is_system !== true);
  }
  if (!Number.isSafeInteger(楼号) || 楼号 < 0) return null;
  const m = ctx.chat[楼号], 页 = 规范页号(m);
  if (!m || m.is_system === true || !页.ok || (快照归属 != null && 页.页 !== 快照归属.滑页)) return null;
  return { 聊天: 归.聊天, 元数据: ctx.chatMetadata, 楼号, 消息: m, 页号: 页.页 };
}
function 移动仍在(归) {
  const ctx = 移动现上下文(), 页 = 规范页号(ctx?.chat?.[归?.楼号]);
  return !!(归 && 脚本在任() && 生成前归属(ctx).聊天 === 归.聊天 && ctx?.chatMetadata === 归.元数据 &&
    ctx?.chat?.[归.楼号] === 归.消息 && 页.ok && 页.页 === 归.页号);
}
function 移动串行(归, run) {
  const html = window.top?.document?.documentElement;
  if (!html || !归) return Promise.resolve(null);
  // 父页只保存排队 Promise；许可/取消/消费全部在游戏状态，不存跨回滚吊销。
  const 表 = html.__移动状态队列 || (html.__移动状态队列 = new Map());
  const 前 = 表.get(归.聊天) || Promise.resolve();
  const 本 = 前.catch(() => {}).then(() => 移动仍在(归) ? run() : null);
  表.set(归.聊天, 本);
  return 本.finally(() => { if (表.get(归.聊天) === 本) 表.delete(归.聊天); });
}
async function 移动状态事务(动作, 楼号, 路线, 预期ID, 生成仍在, 快照归属) {
  const 归 = 移动捕获(楼号, 快照归属);
  if (!归) return null;
  楼号 = 归.楼号;
  return 移动串行(归, async () => {
    const mv = 取Mvu对象();
    if (!mv || typeof mv.getMvuData !== 'function' || typeof mv.replaceMvuData !== 'function') return null;
    const 现 = mv.getMvuData({ type: 'message', message_id: 楼号 });
    if (!移动仍在(归) || !现?.stat_data?.顶层) return null;
    const 指纹 = JSON.stringify(现);
    const v = _.cloneDeep(现), 顶 = v.stat_data.顶层, p = 顶._派生 || (顶._派生 = {});
    const 代 = 移动代次(p), 线 = 移动线号(p);
    if (代 === null || 线 === null) return null;
    if (动作 === '取消') {
      if (!Number.isSafeInteger(代 + 1)) return null;
      p.移动取消代次 = 代 + 1; p.移动许可 = null;
      p.路线待办 = null; p.移动请求 = null; p.移动状态 = null;
      if (顶.地图系统) { 顶.地图系统.移动状态 = null; 顶.地图系统.剩余规划 = null; }
    } else if (动作 === '撤票') {
      if (!预期ID || p.移动许可?.请求ID !== 预期ID) return null;
      p.移动许可 = null;
    } else if (动作 === '地图' || 动作 === '叙事') {
      if (动作 === '叙事') {
        if (!生成仍在?.()) return null;
        if (p.路线待办) {
          // 旧无 ID 待办不得被生成事件悄悄升级；有效地图许可保持原身份。
          return 移动许可匹配(顶, p.路线待办, true) ? { 许可: p.移动许可, 归, 保留: true } : null;
        }
        if (顶.地图系统?.移动状态 || p.移动请求) return null;
      }
      const 起 = 顶.地图系统?.当前节点ID;
      if (typeof 起 !== 'string' || !起 || !globalThis.crypto?.randomUUID) return null;
      const id = globalThis.crypto.randomUUID();
      p.移动取消代次 = 代;
      p.移动许可 = { 请求ID: id, 取消代次: 代, 聊天id: 归.聊天, 时间线序号: 线,
        来源: 动作, 起点节点ID: 起, 签发楼号: 楼号, 签发页号: 归.页号,
        几何: 动作 === '地图' ? { 路线ID: 路线?.路线ID || null, 终点节点ID: 路线?.终点节点ID || null,
          移动分钟: 路线?.移动分钟 ?? null, 规划节点链: 路线?.规划节点链 || [], 行军模式: 路线?.行军模式 || '常行军' } : null };
      if (动作 === '地图') {
        if (!路线 || (!路线.路线ID && !路线.终点节点ID)) return null;
        p.路线待办 = { ...路线, 请求ID: id, 取消代次: 代 };
        p.移动请求 = null;
      }
    } else return null;
    if (!移动仍在(归) || (生成仍在 && !生成仍在()) ||
        JSON.stringify(mv.getMvuData({ type: 'message', message_id: 楼号 })) !== 指纹) return null;
    const sourceOwner = window.top?.document?.documentElement?.__deathReturnLedgerOwners?.active;
    if (动作 === '叙事' && sourceOwner?.alive?.() === true && 归.消息?.extra?.deathReturnPrompt?.uid) {
      // Signed input only; state source and its old revision stay untouched.
      const sourceId = _.cloneDeep(归.消息.extra.deathReturnPrompt);
      const ledger = 移动现上下文()?.chatMetadata?.deathReturnLedger;
      const sourceRecord = ledger?.records?.find(r => r.uid === sourceId.uid);
      if (归.消息.is_user !== true || 归.消息.is_system === true || 楼号 !== 移动现上下文().chat.length - 1
          || ledger?.frontierUid !== sourceId.uid || sourceRecord?.kind !== 'input' || sourceRecord.retirement
          || sourceRecord.revision !== sourceId.revision || sourceRecord.stateRevision !== ledger.currentState?.stateRevision
          || typeof sourceOwner.transaction !== 'function') return null;
      const baseline = JSON.stringify(ledger.currentState), signature = JSON.stringify(sourceId);
      const sameOwner = () => 移动仍在(归) && (!生成仍在 || 生成仍在())
        && window.top?.document?.documentElement?.__deathReturnLedgerOwners?.active === sourceOwner && sourceOwner.alive();
      const committed = await sourceOwner.transaction(tx => {
        const row = tx.records[楼号 + 1], record = tx.ledger.records.find(r => r.uid === sourceId.uid);
        if (!sameOwner() || JSON.stringify(tx.ledger.currentState) !== baseline || tx.ledger.frontierUid !== sourceId.uid
            || JSON.stringify(row?.extra?.deathReturnPrompt) !== signature || !row?.is_user || row.is_system
            || record?.kind !== 'input' || record.retirement || record.stateRevision !== tx.ledger.currentState.stateRevision
            || JSON.stringify(row.variables?.[归.页号]) !== 指纹) throw Error('march-signed-input-preparation-source-changed');
        row.variables[归.页号] = _.cloneDeep(v);
        return { kind: 'march-signed-input-permit-preparation', sourceUid: sourceId.uid, permitId: p.移动许可?.请求ID };
      }, { operationStill: sameOwner });
      if (committed?.ok !== true || committed.confirmed !== true || committed.layer !== 'server-readback' || !sameOwner()) return null;
    } else await mv.replaceMvuData(v, { type: 'message', message_id: 楼号 });
    if (!移动仍在(归)) return null;
    const 回 = mv.getMvuData({ type: 'message', message_id: 楼号 });
    const 回派 = 回?.stat_data?.顶层?._派生;
    if (回派?.移动取消代次 !== p.移动取消代次 ||
        JSON.stringify(回派?.移动许可 ?? null) !== JSON.stringify(p.移动许可 ?? null)) return null;
    if (动作 === '取消') {
      try { if (typeof uninjectPrompts === 'function') uninjectPrompts([移动票据注入ID, 待办注入ID]); }
      catch (e) { console.warn('[冷代码] 取消后提示撤销失败', e); }
    }
    return { 许可: 回派.移动许可, 归, 保留: false };
  });
}
async function 生成前移动票据(type, 干跑, 基线, 本代) {
  if (干跑 === true || ![undefined, '', 'normal', 'regenerate', 'swipe', 'continue'].includes(type)) return null;
  const ctx = 移动现上下文();
  // continue 的 MVU 仍从目标 AI 楼之前取基线；票据不能只写在将被更新的目标楼。
  if (type === 'continue' && ctx?.chat?.at(-1)?.is_user !== true) 基线 = 选生成基线楼(ctx, 'regenerate', false);
  if (!基线 || (['regenerate', 'swipe', 'continue'].includes(type) && ctx?.chat?.at(-1)?.is_user !== true &&
      基线.楼号 >= ctx.chat.length - 1)) return null;
  const 在 = () => 脚本在任() && 生成代次 === 本代;
  // This legacy producer has no owner preparation capability. Never rewrite a
  // signed authoritative AI state or a prefix already locked by AI continue.
  // Existing signed-user recovery remains handled by the late native capture.
  const 原页 = 取Mvu对象()?.getMvuData({ type: 'message', message_id: 基线.楼号 });
  const 原顶 = 原页?.stat_data?.顶层, 原派 = 原顶?._派生;
  const 原楼 = ctx?.chat?.[基线.楼号], 末楼 = ctx?.chat?.at(-1);
  const ledger = ctx?.chatMetadata?.deathReturnLedger;
  const activeOwner = window.top?.document?.documentElement?.__deathReturnLedgerOwners?.active;
  const 会新签 = !原派?.路线待办 && !原顶?.地图系统?.移动状态 && !原派?.移动请求
    && typeof 原顶?.地图系统?.当前节点ID === 'string' && !!原顶.地图系统.当前节点ID;
  const 改权威源 = 原楼?.is_user !== true && 原楼?.is_system !== true
    && !!原楼?.extra?.deathReturnPrompt?.uid && ledger?.currentState?.sourceUid === 原楼.extra.deathReturnPrompt.uid;
  const 改续写前缀 = type === 'continue' && 末楼?.is_user !== true && 末楼?.is_system !== true
    && !!末楼?.extra?.deathReturnPrompt?.uid && 基线.楼号 < ctx.chat.length - 1;
  if (会新签 && activeOwner?.alive?.() === true && (改权威源 || 改续写前缀)) {
    const code = 'MARCH_NARRATIVE_OWNER_PREPARATION_REQUIRED';
    console.warn('[冷代码] ' + code + '：仅拒绝本次移动票据生产，不改已签源/续写前缀');
    return { ok: false, code, ticketIssued: false, stateWritten: false, sourceIndex: 基线.楼号 };
  }
  let 票 = null;
  try {
    票 = await 移动状态事务('叙事', 基线.楼号, null, null, 在);
    const 顶 = 取Mvu对象()?.getMvuData({ type: 'message', message_id: 基线.楼号 })?.stat_data?.顶层;
    const 请求 = 票 ? { ...票.许可?.几何, 请求ID: 票.许可?.请求ID, 取消代次: 票.许可?.取消代次 } : null;
    if (!票 || !在() || !移动仍在(票.归) || !移动许可匹配(顶, 请求, true)) {
      if (票 && !票.保留) await 移动状态事务('撤票', 基线.楼号, null, 票.许可?.请求ID);
      return null;
    }
    if (typeof injectPrompts !== 'function') throw Error('注入接口不可用');
    const a = 票.许可;
    injectPrompts([{ id: 移动票据注入ID, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
      filter: () => { try { return 在() && 移动仍在(票.归) && 移动许可匹配(取Mvu对象()?.getMvuData({type:'message',message_id:基线.楼号})?.stat_data?.顶层, 请求, true); } catch { return false; } },
      content: '【本轮移动票据】请求ID=' + a.请求ID + '；取消代次=' + a.取消代次 + '。仅在本轮实际叙述新的出发时，变量解析助手把这两项原样回抄到移动请求；不得自造或复用旧票据。' +
        (a.来源 === '地图' ? '路线几何逐项回抄当前路线待办。' : '目标与路线按本轮玩家行动及已有地图规则申报。') }],
      { once: false });
    return 票;
  } catch (e) {
    if (票) {
      try { await 移动状态事务('撤票', 基线.楼号, null, 票.许可?.请求ID); }
      catch (e2) { console.warn('[冷代码] 生成失败撤票未确认', e2); }
    }
    console.warn('[冷代码] 生成前移动票据失败', e);
    return null;
  }
}

async function 冷原路径移动结算(数据, 目标 = 检查点捕获(当前变量?.stat_data === 数据 ? 当前变量 : {stat_data:数据}), 变量 = 当前变量?.stat_data === 数据 ? 当前变量 : 目标?.值) {
  if (检查点在途()) return {取消:true};
  const 原串=JSON.stringify(数据), 副本=_.cloneDeep(数据);
  const 原行程 = 副本.顶层?.地图系统?.移动状态, 请求 = 副本.顶层?._派生?.移动请求;
  const 果=await 路径移动副本(副本, 目标, 变量);
  if (果?.取消 || 果?.待重试 || (目标 && !目标.仍有效()) || JSON.stringify(数据)!==原串) return 果 || {取消:true};
  const 新行程 = 副本.顶层?.地图系统?.移动状态;
  const 本轮步行 = 新行程 && 新行程 !== 原行程 && 请求?.请求ID
    && 副本.顶层._派生.移动最近消费ID === 请求.请求ID && Number(请求.等效步行分钟) > 0
    && Number.isFinite(Number(请求.等效步行分钟));
  if (本轮步行) {
    const 地图 = 副本.顶层.地图系统, 后续 = 请求.规划节点链?.length ? 地图.剩余规划 : null;
    地图.剩余规划 = null;
    结算剧情移动(副本, 请求, 数据);
    地图.剩余规划 = 后续;
  }
  就地同步(数据, 副本);
  return 果;
}
async function 路径移动副本(数据, 目标, 变量) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 请求 = 派.移动请求;
  if (coldStoryMovementReport(请求)) return;
  // 每轮权威失效检查（位置漂移/路段消失）——先于早退与请求处理，禁止从旧起点自动续程
  if (顶层.地图系统) 规划失效检查(顶层, 顶层.地图系统);
  if (!请求 || (!请求.路线ID && !请求.终点节点ID)) return; // 预定义路线/路段（路线ID）或 自由移动（终点节点ID）
  if (!移动许可匹配(顶层, 请求)) {
    移动拒绝后保留权威(顶层);
    派.移动请求 = null;
    记无日志结果(顶层, '移动结果', { 成功: false, 到达节点ID: null, 到达节点名: null, 实际耗时: 0, 失败原因: '移动票据已失效或缺失，请重新提出移动' });
    return;
  }
  派.移动最近消费ID = 请求.请求ID;
  派.移动许可 = null;
  派.路线待办 = null;
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 地图系统 = 顶层.地图系统 || (顶层.地图系统 = {});
  const 当前节点ID = 地图系统.当前节点ID;

  // —— 校验：生命状态 / 起点 = 当前节点 / 路线或路段存在 ——
  const 写结果 = (成功, 到达节点ID, 到达节点名, 实际耗时, 失败原因, 通过路段) => {
    const 果 = { 成功, 到达节点ID: 到达节点ID || null, 到达节点名: 到达节点名 || null, 实际耗时: 实际耗时 || 0, 失败原因: 失败原因 || null };
    if (通过路段) 果.通过路段 = 通过路段; // 仅逐段确认通过危险段时带：与最终抵达/停靠可区分（其余路径对象形状不变）
    记无日志结果(顶层, '移动结果', 果);
  };
  const 无法行动 = (() => {
    const 标签 = Array.isArray(顶层.行动标签) ? 顶层.行动标签 : [];
    if (标签.includes('战斗') || 顶层.情境标志?.战斗中 === true) return '战斗中无法移动';
    if (标签.includes('睡眠') || 标签.includes('休息')) return '睡眠/休息中无法移动';
    const 状态 = Array.isArray(主角.状态?.全身) ? 主角.状态.全身 : [];
    if (状态.includes('力竭') || 状态.includes('束缚') || 状态.includes('昏迷')) return '行动受限（力竭/束缚/昏迷）无法移动';
    return '';
  })();
  if (无法行动) { 写结果(false, null, null, 0, 无法行动); 派.移动请求 = null; return; }
  if (主角.生命状态 !== '存活') { 写结果(false, null, null, 0, '生命状态非存活，无法移动'); 派.移动请求 = null; return; }
  if (请求.路线ID && 请求.终点节点ID) { 写结果(false, null, null, 0, '路线ID 与 终点节点ID 互斥，请二选一'); 派.移动请求 = null; return; }
  const 路线 = 路网路线(请求.路线ID);
  const 路段 = 路网路段(请求.路线ID);
  if (!路线 && !路段 && !请求.终点节点ID) { 写结果(false, null, null, 0, `路线 ${请求.路线ID} 不存在`); 派.移动请求 = null; return; } // 自由移动（终点节点ID）不走此校验
// —— 规划路线（携带完整节点链）：逐段权威校验 → 安全前缀 + 危险段前停下 / 逐段确认 ——
  const 规划链 = (Array.isArray(请求.规划节点链) ? 请求.规划节点链 : []).map(x => String(x == null ? '' : x).trim()).filter(Boolean);
  if (规划链.length) {
    if (请求.路线ID) { 写结果(false, null, null, 0, '路线ID 与 规划节点链 互斥，请二选一'); 派.移动请求 = null; return; }
    if (规划链[0] !== 当前节点ID) { 写结果(false, null, null, 0, '规划起点 ' + 规划链[0] + ' 与当前节点不符'); 派.移动请求 = null; return; }
    const 校 = 规划链校验(规划链, 顶层);
    if (校.错误) { 写结果(false, null, null, 0, 校.错误); 派.移动请求 = null; return; }
    const 链终点 = 规划链[规划链.length - 1];
    if (请求.终点节点ID && 请求.终点节点ID !== 链终点) { 写结果(false, null, null, 0, '规划终点与请求终点不符'); 派.移动请求 = null; return; }
    const 请求分钟 = Number(请求.移动分钟);
    if (Number.isFinite(请求分钟) && 请求分钟 > 0 && 请求分钟 !== 校.总时间) {
      写结果(false, null, null, 0, '规划已过期：请求 ' + 请求分钟 + ' 分钟与权威路网 ' + 校.总时间 + ' 分钟不符，请重新规划');
      派.移动请求 = null; return;
    }
    const 行军模式 = 请求.行军模式 || '常行军';
    const 系数 = 高负重(数据) ? 1.5 : 1; // 高负重：建立各段行程时一次性折算（总时间=各段和）
    const 危起 = 校.段.findIndex(x => x.危险);
    const 余规划 = 地图系统.剩余规划;
    const 是确认 = !!(危起 === 0 && 余规划 && !余规划.失效原因 && Array.isArray(余规划.节点链)
      && 余规划.节点链.length === 规划链.length && 余规划.节点链.every((x, i) => x === 规划链[i]));
    if (危起 === 0 && !是确认) {
      // 首段即危险且尚未确认：只保存剩余链，原地待确认，不推进时间
      落规划链(顶层, 地图系统, 规划链, 校.段, 行军模式, 链终点, 系数);
      const 待0 = 校.段[0];
      派.移动请求 = null;
      写结果(false, null, null, 0, '前方为危险路段（' + ((路网节点(待0.起) || {}).名称 || 待0.起) + ' → ' + ((路网节点(待0.止) || {}).名称 || 待0.止) + (待0.风险 ? '｜' + 待0.风险 : '') + '），需在起点确认后逐段通过');
      return;
    }
    if (危起 === 0 && 是确认) {
      if (规划链.length > 2 && Number(请求.等效步行分钟) > 0 && Number.isFinite(Number(请求.等效步行分钟))
        && (!顶层.跳跃时间?.跳跃状态 || 顶层.跳跃时间.跳跃状态 === '未跳跃')) {
        const 已确认 = [{ ...校.段[0], 危险: false }, ...校.段.slice(1)];
        落规划链(顶层, 地图系统, 规划链, 已确认, 行军模式, 链终点, 系数);
        派.移动请求 = null; 派.跳跃打断原因 = null;
        return;
      }
      const 待 = 校.段[0], 本段分钟 = 待.时间 * 系数;
      地图系统.移动状态 = { 路线ID: 待.路段ID, 路线名: (路网节点(待.起)?.名称 || 待.起) + ' → ' + (路网节点(待.止)?.名称 || 待.止),
        目标节点ID: 待.止, 目标节点名: 路网节点(待.止)?.名称 || 待.止, 途经节点链: [待.起, 待.止],
        各段时间: [本段分钟], 总时间: 本段分钟, 剩余分钟: 本段分钟, 开始时间: 顶层.时间, 行军模式, $确认后接续: false };
      地图系统.剩余规划 = 规划链.length > 2 ? { ...余规划, 节点链: 规划链.slice(1), 待确认段: null } : null;
      派.移动请求 = null;
      return;
    }
    // 全程安全 或 前方有危险段：安全前缀建立行程，到危险段起点停下（危险段逐段确认）
    落规划链(顶层, 地图系统, 规划链, 校.段, 行军模式, 链终点, 系数);
    派.移动请求 = null;
    return;
  }


  // —— 安全区整条路线：写移动状态（标记赶路，不推进时间）——
  if (路线) {
    if (路线.起点 !== 当前节点ID) { 写结果(false, null, null, 0, '路线起点与当前节点不符'); 派.移动请求 = null; return; }
    if (!路网节点(路线.终点)) { 写结果(false, null, null, 0, `路线终点 ${路线.终点} 不在路网节点表`); 派.移动请求 = null; return; }
    const 超重系数 = 高负重(数据) ? 1.5 : 1; // 高负重赶路：创建时一次性折算总时间/各段时间（剩余分钟=实际剩余分钟，推进直接扣减）
    地图系统.移动状态 = {
      路线ID: 路线.路线ID, 路线名: 路线.路线名,
      目标节点ID: 路线.终点, 目标节点名: 路网节点(路线.终点)?.名称 || 路线.终点,
      途经节点链: [...(路线.途经节点 || [])], 各段时间: (路线.各段时间 || []).map(t => (Number(t) || 0) * 超重系数),
      总时间: ((Number(路线.总时间) || 0) * 超重系数), 剩余分钟: ((Number(路线.总时间) || 0) * 超重系数),
      开始时间: 顶层.时间 || '',
      行军模式: 请求.行军模式 || '常行军', // 常行军（白天赶路晚睡12h）/ 急行军（24h 持续推进）
    };
    派.移动请求 = null;
    return;
  }

  // —— 自由移动（AI 合理范围内自行推进，如交通工具渡河/抄近路）——
  // 请求格式：{ 终点节点ID, 移动分钟, 行军模式? }（无 路线ID）；起点恒为当前节点
  // 约束：终点必须是地图节点；单次不超过 12 小时（合理范围上限，超出拆分或走路线）
  if (!请求.路线ID && 请求.终点节点ID) {
    if (主角.生命状态 !== '存活') { 写结果(false, null, null, 0, '生命状态非存活，无法移动'); 派.移动请求 = null; return; }
    const 终点 = 路网节点(请求.终点节点ID);
    if (!终点) { 写结果(false, null, null, 0, `终点 ${请求.终点节点ID} 不在路网上——自由移动起终点必须是地图节点`); 派.移动请求 = null; return; }
    if (终点.节点ID === 当前节点ID) { 写结果(false, null, null, 0, '起点与终点相同'); 派.移动请求 = null; return; }
    const 分钟数 = Number(请求.移动分钟) || 0;
    if (!(分钟数 > 0)) { 写结果(false, null, null, 0, '缺少有效的移动时间（移动分钟）'); 派.移动请求 = null; return; }
    if (分钟数 > 720) { 写结果(false, null, null, 0, '单次自由移动超过 12 小时合理上限——请拆分或选择路线'); 派.移动请求 = null; return; }
    const 跳跃 = 顶层.跳跃时间;
    if (跳跃 && 跳跃.跳跃状态 !== '未跳跃') { 写结果(false, null, null, 0, '已有跳跃进行中，无法移动'); 派.移动请求 = null; return; }
    const 超重系数 = 高负重(数据) ? 1.5 : 1; // 高负重赶路：创建时一次性折算（剩余分钟=实际剩余分钟）
    地图系统.移动状态 = {
      路线ID: null, 路线名: `自由移动：${(路网节点(当前节点ID)?.名称 || 当前节点ID)} → ${终点.名称}`,
      目标节点ID: 终点.节点ID, 目标节点名: 终点.名称,
      途经节点链: [当前节点ID, 终点.节点ID], 各段时间: [分钟数 * 超重系数],
      总时间: 分钟数 * 超重系数, 剩余分钟: 分钟数 * 超重系数,
      开始时间: 顶层.时间 || '',
      行军模式: 请求.行军模式 || '常行军',
    };
    派.移动请求 = null;
    return;
  }

  if (路段) {
    const 另一端 = 路段.起点 === 当前节点ID ? 路段.终点 : 路段.终点 === 当前节点ID ? 路段.起点 : null;
    if (!另一端) { 写结果(false, null, null, 0, '路段与当前节点不邻接'); 派.移动请求 = null; return; }
    const 分钟 = Number(路段.时间) * (高负重(数据) ? 1.5 : 1);
    地图系统.移动状态 = { 路线ID: 路段.路段ID, 路线名: (路网节点(当前节点ID)?.名称 || 当前节点ID) + ' → ' + (路网节点(另一端)?.名称 || 另一端),
      目标节点ID: 另一端, 目标节点名: 路网节点(另一端)?.名称 || 另一端, 途经节点链: [当前节点ID, 另一端],
      各段时间: [分钟], 总时间: 分钟, 剩余分钟: 分钟, 开始时间: 顶层.时间, 行军模式: 请求.行军模式 || '常行军', $确认后接续: false };
    派.移动请求 = null;
  }
}

// 路径推进结算（VARIABLE_UPDATE_ENDED 中、跳跃结算之后执行）：
// 移动状态存在时按时长扣减剩余：常行军按白天时长（晚上 18:00-次日06:00 原地休息不扣减）
// 急行军按全天 24h 持续推进（不睡觉），归零 → 结算到达（更新当前节点ID/顶层.地点/清移动状态/写移动结果）
// --- 成就激活判据（与「成就系统」模块同口径：激活时间只写月日，锚定时间线起点年、到点长期生效、跨年不重新锁上；
//     排序按 月*100+日）---
// 该模块缺席（桥未就位/未加载）时由本文件兜底，优先用模块经桥暴露的判据，退而用同口径本地实现。
function 引导已激活(a, 当前时间) {
  if (!a?.激活时间) return false;
  const m = String(a.激活时间).match(/(\d+)月(\d+)日/);
  if (!m) return true; // 非「月日」形态（历史数据/异常值）按已激活处理：与成就系统一致，不静默锁死清单
  const 目标 = new Date(2025, +m[1] - 1, +m[2]).getTime();
  const t = new Date(String(当前时间 || '')).getTime();
  return Number.isFinite(t) ? t >= 目标 : false;
}
function 月日序(条) {
  const m = String(条?.激活时间 || '').match(/(\d+)月(\d+)日/);
  return m ? (+m[1]) * 100 + (+m[2]) : Number.POSITIVE_INFINITY;
}

// ============================================================
// 派生计算（全部写入 顶层._派生，AI 不维护；含前端可读镜像）
// ============================================================
function 派生(数据) {
  清不满足的制作标记(数据);
  结算效果状态(数据, 0); // 只裁剪结束条件，不重复扣时间
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 派 = 顶层._派生 || (顶层._派生 = {});
  const 成就库 = 顶层.成就系统?.成就库;

  // 服装保暖值回填（附录公式）：已装备服装缺保暖值时按质量计算一次并固化（小型 ≤4、大型 ≤6，全套最高由叠加自然受限）
  Object.entries(主角.装备?.服装槽位 || {}).forEach(([槽, item]) => {
    if (!item || (Number(item.物品质量) || 0) <= 0) return;
    item.服装专属 = item.服装专属 || { 保暖值: 0 };
    if (!(Number(item.服装专属.保暖值) > 0)) item.服装专属.保暖值 = 算保暖值(Number(item.物品质量), 槽);
  });

  派.温差 = 算温差(数据);
  派.剧情阶段 = 算剧情阶段(顶层.时间);
  // 今日天气基准（按 顶层.时间 日期查内嵌天气基准表；表外日期 null → AI 按通用规则生成天气；日期未变跳过重建）
  const 今日日期 = String(顶层.时间 || '').slice(0, 10);
  if ((派.今日天气基准?.日期 || null) !== 今日日期) {
    const 今日天气行 = 天气基准索引.get(今日日期);
    派.今日天气基准 = 今日天气行
      ? { 日期: 今日天气行[0], 星期: 今日天气行[1], 主天气: 今日天气行[2], 附加天气: 今日天气行[3], 最高温: 今日天气行[4], 最低温: 今日天气行[5] }
      : null;
  }
  // 气温钳制：AI 写的气温必须在 今日天气基准 最高/最低 之间（越界→钳制，AI 应按基准范围生成）
  const 天气基准 = 派.今日天气基准;
  if (天气基准 && Number.isFinite(Number(顶层.气温))) {
    const 低 = Number(天气基准.最低温), 高 = Number(天气基准.最高温), 原 = Number(顶层.气温);
    if (原 < 低 || 原 > 高) {
      const 新 = Math.min(高, Math.max(低, 原));
      顶层.气温 = 新;
    }
  }
  同步环境感染度(顶层);
  // 跳跃前位置快照的环境感染度：该值不再由 AI 维护，此处补全缺失/非法项（快照用于打断回退）
  const 跳跃块 = 顶层.跳跃时间;
  if (跳跃块 && typeof 跳跃块 === 'object' && 跳跃块.跳跃前位置快照 && typeof 跳跃块.跳跃前位置快照 === 'object'
    && !环境枚举.includes(String(跳跃块.跳跃前位置快照.环境感染度 == null ? '' : 跳跃块.跳跃前位置快照.环境感染度))) {
    跳跃块.跳跃前位置快照.环境感染度 = 顶层.环境感染度 || '清朗';
  }
  派.健康区间 = 算健康区间(主角.健康);
  派.精神区间 = 算精神区间(主角.精神);
  派.生理周期阶段 = 主角.性别 === '女' && 主角.生理周期 ? 算生理周期阶段(主角.生理周期.周期第几天) : null;
  清理饮食窗口(主角, 顶层);
  派.营养状态 = 算营养状态(主角.饮食?.最近三天饮食);
  if (主角.饮食 && typeof 主角.饮食 === 'object') 主角.饮食.营养状态 = 派.营养状态; // 与 派.营养状态 同源：健康页按 主角.饮食.营养状态 展示（该字段唯一写入端）

  // 上限（能量/水分/负重 = 基础 + 成就加成）
  派.能量上限 = Math.round(应用加成(3000, 加成聚合(成就库, '主角.能量上限')));
  派.水分上限 = Math.round(应用加成(3000, 加成聚合(成就库, '主角.水分上限')));
  派.精神上限 = Math.round(应用加成(100, 加成聚合(成就库, '主角.精神上限'))); // 成就 精神上限：末世情书 +10（schema 已声明）
  派.负重上限 = Math.round(应用加成(20, 加成聚合(成就库, '主角.负重上限')));
  背包零数量清理(主角);
  派.负重 = 算负重(主角.背包, 派.火堆燃料, 主角.装备);
  ['重要角色', '路人角色'].forEach(类 => Object.values(数据.角色?.[类] || {}).forEach(角色 => {
    if (!角色 || typeof 角色 !== 'object') return;
    const 角色派 = 角色._派生 || (角色._派生 = {});
    const 上限 = Number(角色派.负重上限);
    if (!Number.isFinite(上限) || 上限 <= 0) 角色派.负重上限 = 20;
    背包零数量清理({ 背包: 角色.角色背包 });
    角色派.负重 = 算负重(角色.角色背包, null, 角色.角色装备);
  }));
  const 超重 = Math.max(0, 派.负重 - 派.负重上限);
  派.超重惩罚 = 超重 > 0 ? Math.ceil(超重) : 0; // 每超过负重上限 1kg 减 1 架势，不足 1kg 按 1kg 计

  // 疾病架势惩罚合计
  let 疾病惩罚 = 0;
  Object.values(主角.疾病 || {}).forEach(d => { const 危急度 = 读疾病危急度(d); if (d && 危急度 !== null) 疾病惩罚 += 10 - 危急度; });
  派.疾病架势惩罚合计 = 疾病惩罚;

  // 架势上限 = max(基础8 + 成就加成(架势上限) - 超重惩罚 - 疾病惩罚合计 + 生理周期修正, 0)
  let 周期修正 = 0;
  if (主角.性别 === '女') {
    if (派.生理周期阶段 === '月经期') 周期修正 = -2;
    else if (派.生理周期阶段 === '排卵期') 周期修正 = 2;
  }
  派.生理周期修正 = 周期修正;
  let 架势上限 = Math.max(0, Math.round(应用加成(8, 加成聚合(成就库, '主角.架势上限')) - 派.超重惩罚 - 疾病惩罚 + 周期修正));
  const 力竭豁免 = (效果加成聚合(主角, '主角.力竭豁免').add || 0) > 0; // 物品效果：肾上腺素等（力竭仍可行动）
  if (主角.体力 === '力竭' && !力竭豁免) 架势上限 = 0; // 力竭：架势上限强制 0（力竭豁免时按正常上限）
  派.架势上限 = 架势上限;
  // ★开局置满：开局确认后首次派生把 当前架势 拉到上限；此后只由 结算 按轮变化（不自动回满）
  if (顶层.开局配置?.是否已开始 === true && 派.开局架势已置满 !== true) {
    主角.当前架势 = 架势上限;
    派.开局架势已置满 = true;
    记史(顶层, '架势', '开局置满', 架势上限);
  }
  // ★置满补正：开局那一刻上限被压到 0（力竭/疾病/超重/生理周期）时置满=0，闩锁随即消耗 → 架势永久停在 0。
  //   自愈条件极窄：已开局 + 闩锁已置 + 上限>0 + 当前架势=0 + 架势从未被消耗（数值历史无「架势」非置满条目）。
  else if (顶层.开局配置?.是否已开始 === true && 派.开局架势已置满 === true && 架势上限 > 0 && (Number(主角.当前架势) || 0) === 0
    && !(Array.isArray(派.数值历史) && 派.数值历史.some(h => h && h.对象 === '架势' && h.因素 !== '开局置满' && h.因素 !== '开局置满(补)'))) {
    主角.当前架势 = 架势上限;
    记史(顶层, '架势', '开局置满(补)', 架势上限);
  }
  // 二次裁定：禁止"未战斗立即回满"——架势由 结算 按轮恢复（战斗内外皆然）；此处只做上限下压。
  if (主角.当前架势 != null && (Number(主角.当前架势) || 0) > 架势上限) 主角.当前架势 = 架势上限;

  /* 架势恢复口径（结算内实现）：恢复=休息 +2/轮，战斗内外一致；
 时间统一按实际行动时长推进；战斗中另有 运动 −1/次行动 与 受击冲击折算（有加有减）
 非战斗只有自动恢复、不再衰减（无运动扣、无冲击扣，且脱战不把残值与冲击带入下一场）。 */
  // 可安全推进时间：未进行跳跃时也随派生刷新一次（状态栏/主叙事随时可读可安全窗口；跳跃请求中由 跳跃结算 维护，跳跃结束/打断后由 重置跳跃 清空）
  try {
    // 未跳跃时每轮随派生刷新可安全推进窗口（请求中由 跳跃结算 维护，跳跃结束由 重置跳跃 清空）
    if (顶层.跳跃时间?.跳跃状态 !== '请求中') 可安全跳跃至计算(数据);
  } catch (e) { console.warn('[冷代码] 可安全跳跃至计算失败：' + (e && e.message || e)); }
  // 响度（冷代码派生，AI 可覆盖）：若 AI 已显式设置响度则保留，否则按行动派生（受成就 环境响度修正 + 物品效果 响度修正，无声封顶）
  const 响度修正 = (加成聚合(成就库, '主角.环境响度修正').add || 0) + (效果加成聚合(主角, '主角.环境响度修正').add || 0);
  if (!主角.响度 || 主角.响度 === '') 主角.响度 = 算响度(顶层, 响度修正);
  派.响度 = 主角.响度 || 算响度(顶层, 响度修正);

  // 物品效果加成聚合（主角.效果状态 → 目标变量聚合；未知目标仅展示/叙事）
  const 效果聚合 = {};
  asArr(主角.效果状态).forEach(e => {
    if (!效果期限有效(e) || !e.目标变量) return;
    const o = 效果聚合[e.目标变量] || (效果聚合[e.目标变量] = { add: 0, percent: 0 });
    const 数值 = Number(e.数值) || 0;
    if (e.类型 === 'add') o.add += 数值;
    else if (e.类型 === 'subtract') o.add -= 数值;
    else if (e.类型 === 'percent') o.percent += 数值;
  });
  派.效果加成聚合 = 效果聚合;
  // 遮蔽状态派生（装备槽/服装槽中 遮蔽专属）
  派.遮蔽状态 = 算遮蔽状态(主角);
  // 光源可用派生：AI 维护值（情境标志.光源可用，由 AI 每轮维护）或 开启的照明设备（手电筒/头灯 等）→ true
  // 只写 _派生.光源可用，不改写 情境标志.光源可用：若冷代码把该 AI 字段永久置 true，AI 之后写 false 也无法清除
  const 时段 = 算当前时段(顶层.时间);
  派.光源可用 = 照明设备开启(主角) || 时段 === '上半天' || 时段 === '下半天' || 顶层.情境标志?.光源可用 === true; // 白天同样视为可用光源

  // 暴露等级＝已佩戴口罩的防护等级（无口罩=高暴露）+ 成就「亡命之徒无路可退」豁免叠加（唯一豁免来源，见 算暴露等级最终）；
  // 环境不改变等级，随剧情推进的只有 顶层.环境感染度。
  // 仅天灾恒安全值（无暴露、累计清零、超时 false）；浩劫/厄难照常派生；暴露超时另按感染度门槛。
  if (暴露结算(顶层)) {
    派.暴露等级 = 算暴露等级最终(顶层, 主角.装备);
    // 暴露超时=感染申报信号：与 暴露结算 同口径（污染开始前/天灾 不置 true）
    派.暴露超时 = 感染度门槛(顶层) && (主角.暴露度?.累计暴露时长 || 0) >= 60;
    if (主角.暴露度) 主角.暴露度.等级 = 派.暴露等级; // 同步存储字段供状态栏读取
  } else {
    派.暴露等级 = '无暴露';
    派.暴露超时 = false;
    if (主角.暴露度) { 主角.暴露度.等级 = '无暴露'; 主角.暴露度.累计暴露时长 = 0; }
  }

  const 原因 = [];
  for (const [键, 名] of [['能量', '饥饿'], ['水分', '缺水'], ['精神', '精神耗尽']]) {
    if (主角[键] === 0) 原因.push(名);
  }
  if (派.温差 >= -3 && 派.温差 <= 0) 原因.push('寒冷');
  派.健康缺失原因 = 原因;

  // 有明确原因的结算已经记史。这里补开局起点，以及本轮其余途径造成的实际变化。
  if (顶层.开局配置?.是否已开始 && 顶层.时间) {
    const 记录现值 = (人, 同伴) => {
      const 宿主 = 同伴 ? 人 : null, 窗口 = 同伴 ? 20 : 40;
      const 写 = (键, 值, 原因) => {
        if (typeof 值 === 'number' && Number.isFinite(值)) 记史(顶层, 键, 原因, 值, 窗口, 宿主);
      };
      for (const 键 of ['健康', '能量', '水分', '精神']) 写(键, 人[同伴 ? '角色' + 键 : 键], '结算时的' + 键);
      const 档 = ['体能充沛', '轻度疲劳', '中度疲劳', '严重疲劳', '力竭'].indexOf(人[同伴 ? '角色体力' : '体力']);
      if (档 >= 0) 写('体力', 档, '体力状态');
      if (!同伴) {
        写('健康恢复上限', 健康恢复上限(人), '恢复上限');
        写('电量', 人.电量, '结算时的电量');
      }
      if (人.生理周期 && (同伴 || 人.性别 === '女')) 写('周期', 人.生理周期.周期第几天, '生理周期');
    };
    记录现值(主角, false);
    for (const 人 of Object.values(数据.角色?.重要角色 || {})) if (人) 记录现值(人, true);
  }

  // 情境标志派生（战斗中 AI 可显式覆盖为 true；其余以行动标签为据）
  const 标签 = 顶层.行动标签 || [];
  派.战斗中 = hasTag(标签, '战斗') || 顶层.情境标志?.战斗中 === true;
  const 潜行态 = String(顶层.潜行与索敌状态?.当前潜行状态 ?? '').trim();
  派.潜行中 = 潜行态 ? (潜行态 === '正常潜行' || 潜行态 === '高度隐蔽') : hasTag(标签, '潜行');
  派.可安全长休 = 可安全驻留(顶层) && (hasTag(标签, '休息') || hasTag(标签, '睡眠'));
  if (顶层.情境标志) {
    顶层.情境标志.战斗中 = 派.战斗中;
    顶层.情境标志.潜行中 = 派.潜行中;
    顶层.情境标志.可安全长休 = 派.可安全长休;
  }

  // —— 敌人存在感派生（状态栏默认页判定）：人类敌人（存活/感染转化）任一 或 感染者敌人任一；感染者敌人无生命状态字段，存在即算 ——
  // 感染转化与战斗页主列表口径一致（主列表仅存活/感染转化——转化仍为当前威胁，计入存在感与敌人数）
  派.存在敌人 = Object.values(数据.敌人?.人类敌人 || {}).some(e => e && (e.敌人生命状态 === '存活' || e.敌人生命状态 === '感染转化'))
    || Object.keys(数据.敌人?.感染者敌人 || {}).length > 0;
  // 敌人数（存活敌军计数：人类存活+感染转化 + 感染者全部；0 ⟺ 存在敌人=false 同口径）
  派.敌人数 = Object.values(数据.敌人?.人类敌人 || {}).filter(e => e && (e.敌人生命状态 === '存活' || e.敌人生命状态 === '感染转化')).length
    + Object.keys(数据.敌人?.感染者敌人 || {}).length;
  // —— 默认页（默认打开健康页；仅存在敌人时默认页改为战斗页）——
  派.默认页 = 派.存在敌人 ? '战斗' : '健康';

  // —— 潜行感知派生（012/013/014 三难度阈值表后台比对；仅供解析助手/AI 参考，状态栏只显示距离，范围/通道/可锁定不得展示——防剧透）——
  const 敌人距离表 = [];
  const 威胁方位表 = []; // 与 敌人距离表 同序：{距, 向}——向='' 表示未确定（26 立体方向，已规范）
  const 索敌距离 = Number(顶层.潜行与索敌状态?.最近感染者距离); // 潜行叙事维护的环境最近感染者距离（无敌人实体时的距离源）
  if (Number.isFinite(索敌距离) && 索敌距离 > 0) { 敌人距离表.push(索敌距离); 威胁方位表.push({ 距: 索敌距离, 向: 规范方向(顶层.潜行与索敌状态?.最近感染者方向) }); }
  Object.values(数据.敌人?.人类敌人 || {}).forEach(e => { if (e && e.敌人生命状态 === '存活' && Number(e.敌人距离) > 0) { const 距 = Number(e.敌人距离); 敌人距离表.push(距); 威胁方位表.push({ 距, 向: 规范方向(e.敌人方向) }); } });
  Object.entries(数据.敌人?.感染者敌人 || {}).forEach(([id, e]) => {
    if (!e) return;
    const 距 = Number(e.敌人距离) || 0;
    if (距 > 0) { 敌人距离表.push(距); 威胁方位表.push({ 距, 向: 规范方向(e.敌人方向) }); }
  });
  派.最近敌人距离 = 敌人距离表.length ? Math.min(...敌人距离表) : null;
  /* 最近威胁方位：与 最近敌人距离 同源取最小值那一条（无该条/未确定 → null）；状态栏「最近威胁」徽章展示 */
  const 最近威胁条 = 派.最近敌人距离 === null ? null : 威胁方位表.find(t => t.距 === 派.最近敌人距离);
  派.最近敌人方向 = 最近威胁条 && 最近威胁条.向 ? 最近威胁条.向 : null;

  // —— 技能冷却已过派生（「距上次使用技能经过了多久」，秒；前端换算分钟；剩余冷却不展示——防剧透）——
  const 冷却已过 = {};
  Object.entries(数据.敌人?.感染者敌人 || {}).forEach(([id, e]) => {
    const 录 = e?.技能使用记录 || {};
    const 有 = Object.entries(录).filter(([, t]) => t && new Date(t).getTime() > 0);
    if (!有.length) return;
    const 表 = {};
    有.forEach(([k, t]) => {
      const ms = new Date(顶层.时间).getTime() - new Date(t).getTime();
      if (Number.isFinite(ms) && ms >= 0) 表[k] = Math.floor(ms / 1000);
    });
    if (Object.keys(表).length) 冷却已过[id] = 表;
  });
  派.技能冷却已过 = 冷却已过;

  // —— 灾殃技能范围派生（内置表 + 天气动态修正；仅供解析助手/AI 参考——范围数值/距内判定不进入状态栏与叙事正文，防剧透）——
  派.灾殃技能范围 = 算灾殃技能范围(数据);

  // 环境因素中的环境音取最大级别
  派.环境音基准 = 结构化环境音基准(顶层.附加环境);
  if (顶层.潜行与索敌状态) {
    const 听觉 = 顶层.潜行与索敌状态.听觉状态 ||= {};
    听觉.当前响度 = 派.响度;
    听觉.环境音 = 顶层.环境音 || 派.环境音基准 || "无声";
  }

  // 成就派生（拆分后由独立「成就系统模块」单点维护：聚合/已解锁/未解锁/状态栏；
  // 全局缺失时兜底旧 stat_data 逻辑——仅用于测试/降级）
  const 桥成就同步派生 = 取共享接口('成就同步派生');
  if (typeof 桥成就同步派生 === 'function') {
    桥成就同步派生.call(globalThis, 数据);
  } else {
    const 聚合 = {};
    Object.values(成就库 || {}).forEach(a => {
      if (!a || !a.是否解锁 || !a.加成效果) return;
      const 列表 = Array.isArray(a.加成效果) ? a.加成效果 : [a.加成效果];
      列表.forEach(e => {
        if (!e || !e.目标变量) return;
        const o = 聚合[e.目标变量] || (聚合[e.目标变量] = { 加: 0, 百分比: 0, 乘: [], 除: [] });
        const 数值 = Number(e.数值) || 0;
        if (e.类型 === 'add') o.加 += 数值;
        else if (e.类型 === 'subtract') o.加 -= 数值;
        else if (e.类型 === 'percent') o.百分比 += 数值;
        else if (e.类型 === 'multiply') o.乘.push(数值);
        else if (e.类型 === 'divide') o.除.push(数值);
      });
    });
    派.加成聚合 = 聚合;
    派.已解锁成就列表 = Object.entries(成就库 || {}).filter(([, a]) => a?.是否解锁).sort((a, b) => String(a[1]?.解锁时间 || '').localeCompare(String(b[1]?.解锁时间 || ''))).map(([id]) => id);
    // 桥缺席也必须产出与成就系统同口径的清单：激活时间只写月日，完整时间串直接与「月日」硬比会恒判未激活（'2025-…' < '9月3日'）。
    const 桥激活 = 取共享接口('已到激活时间');
    const 激活判据 = typeof 桥激活 === 'function' ? 桥激活 : 引导已激活;
    派.未解锁成就列表 = Object.keys(成就库 || {}).filter(id => { const a = 成就库[id]; if (a?.是否解锁) return false; if (a?.成就类型 === '引导成就' && !激活判据(a, 顶层.时间)) return false; return true; }).sort();
    派.状态栏成就列表 = Object.entries(成就库 || {}).filter(([, a]) => a?.成就类型 === '引导成就' && !a.是否解锁 && 激活判据(a, 顶层.时间)).sort((a, b) => 月日序(a[1]) - 月日序(b[1])).map(([id]) => id);
  }

  if (顶层.地图系统) 顶层.地图系统.是否开放 = 主角.地图 === true;

  派.当前时段 = 算当前时段(顶层.时间);
  // 时段边界：急行军 = 每 6 小时一段（一天 4 段，24h 推进）；常行军 = 一天 3 段（上半天/下半天/晚上）
  派.下一时段边界 = 顶层.地图系统?.移动状态?.行军模式 === '急行军'
    ? 算6小时边界(顶层.时间)
    : 算下一时段边界(顶层.时间);
  const 移动 = 顶层.地图系统?.移动状态 || null;
  if (移动 && 移动.开始时间 && 顶层.时间) {
    移动.剩余分钟 = Math.max(0, (Number(移动.总时间) || 0) - 读实际行军分钟(顶层, 移动));
  }
  派.移动状态 = 移动;

  delete 派.移动路线情报;

  清理已结餐次(顶层);
  // ===== 绝望童话事件·决战重围（首次十小时；回归后保留首次包围死亡时刻）=====
  const 童话 = 顶层.童话事件;
  if (童话?.阶段 === '决战' && !童话.决战重围基准 && !童话.决战重围死亡锚 && Number.isFinite(时间基准ms(顶层.时间))) 童话.决战重围基准 = 顶层.时间;
  if (童话?.阶段 === '决战' && 顶层.时间 && 决战重围现线(派) !== null) {
    const 基准 = 决战重围周期基准(顶层);
    const 周期 = JSON.stringify([决战重围现线(派), 基准]);
    const 认领 = 剧情通知仓(顶层).决战重围;
    if (认领?.周期 !== 周期) {
      派.决战重围已消费 = false;
      派.决战重围待触发 = false;
    }
    if (决战重围到点(顶层) && !派.决战重围已消费) {
      派.决战重围待触发 = true;
      if (认领?.周期 !== 周期 || !认领?.认领) 记决战重围事件(顶层, 顶层.地点);
    }
  } else 派.决战重围待触发 = false;

  写入前容器保证(顶层);
}

/* 写入前容器保证：解析助手对「尚不存在的父级」做 insert 时，MVU 的按命令回写会因键集比较而整条失配，
   该现象不成对出现（不是单条命令被拒，而是整层更新一起丢失），且 schema 的 prefault 只在解析结果里补出默认值、
   不写回存档。故这里保证「解析助手可写的容器」在写入前必定存在（缺则补 []）：
   叙事回执/主角目击记录 走 insert …/- 追加，父级缺失时整条 append 无法落地。
   只补缺失、不覆盖既有值（真实清空态永不被复活）。 */
function 写入前容器保证(顶层) {
  try {
    const 派 = 顶层 && 顶层._派生;
    if (!派 || typeof 派 !== 'object') return;
    const 可写容器 = ['叙事回执', '主角目击记录'];
    for (const 键 of 可写容器) {
      if (派[键] === undefined || 派[键] === null) 派[键] = [];
    }
  } catch (e) { /* 容器保证失败不阻断派生 */ }
}

// --- 临时状态自动同步（饥饿/缺水/寒冷/月经期/排卵期；AI 不手动维护这些派生条目）---
function 同步饥渴状态(全身, 能量, 水分) {
  for (const [名称, 数值] of [['饥饿', 能量], ['缺水', 水分]]) {
    const 下标 = 全身.indexOf(名称);
    const 应有 = 数值 <= 0;
    if (应有 && 下标 < 0) 全身.push(名称);
    if (!应有 && 下标 >= 0) 全身.splice(下标, 1);
  }
}

function 同步生命终态(数据, 旧数据 = null) {
  记缓慢死亡(数据);
  const 主角 = 数据.主角;
  const 当前同行 = asArr(主角?.同行栏);
  if (!主角 || !数据.顶层) return;
  const 角色表 = 数据.角色?.重要角色 || {};
  const 离队 = new Set();
  for (const 名 of new Set([...当前同行, ...asArr(旧数据?.主角?.同行栏)])) {
    const 角色 = 角色表[名];
    if (!角色) continue;
    if (角色.角色生命状态 === '存活' && Number.isFinite(角色.角色健康) && 角色.角色健康 <= 0) 角色.角色生命状态 = '死亡';
    const 终态 = 角色.角色生命状态;
    if (终态 !== '死亡' && 终态 !== '感染转化') continue;
    离队.add(名);
    const 旧终态 = 旧数据?.角色?.重要角色?.[名]?.角色生命状态;
    if (旧终态 === 终态 && !当前同行.includes(名)) continue;
    const 名称 = 剧情字段文本(名);
    const 正文 = 终态 === '感染转化'
      ? `《注意！！！${名称}已因灰缕症转化，已经离开同行队伍。正文必须承接转化后现场的变化；后续只能以转化后的状态出现，不能继续以原本的身份同行、交谈或参与照料。》`
      : `《注意！！！${名称}已经死亡，已经离开同行队伍。正文必须承接现场能察觉的死亡结果和在场人物的反应。此后${名称}不能再同行、说话或行动；如正文已写过死亡经过，直接从当下接续。》`;
    记剧情通知事件(数据.顶层, '同行终态', 正文, JSON.stringify(['同行终态', 名, 终态]));
  }
  if (离队.size) 主角.同行栏 = 当前同行.filter(名 => !离队.has(名));
}

function 同步状态(数据, 旧数据 = null) {
  同步生命终态(数据, 旧数据);
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 状态 = asObj(主角.状态); 主角.状态 = 状态;
  const 全身 = 状态.全身 || (状态.全身 = []);
  const 有 = s => 全身.includes(s);
  const 增 = s => { if (!有(s)) 全身.push(s); };
  const 删 = s => { const i = 全身.indexOf(s); if (i >= 0) 全身.splice(i, 1); };
  同步饥渴状态(全身, 主角.能量 ?? 0, 主角.水分 ?? 0);
  const 温差v = 算温差(数据);
  if (温差v >= -3 && 温差v <= 0) 增('寒冷'); else 删('寒冷'); // 温差 0~-3 附加寒冷（温差=0 亦算）；温差 < -3 走冻伤疾病
  if (主角.性别 === '女' && 主角.生理周期) {
    const 阶段 = 算生理周期阶段(主角.生理周期.周期第几天);
    if (阶段 === '月经期') 增('月经期'); else 删('月经期');
    if (阶段 === '排卵期') 增('排卵期'); else 删('排卵期');
  }
  // 体力↔枯竭联动：能量/水分/精神任一归零 → 体力置"力竭"（单向，恢复由叙事判定
  // 防"能量枯竭却体能充沛"的自相矛盾；力竭的机械后果=架势上限 0，与 主角.体力 既有口径一致）
  if (((主角.能量 ?? 0) <= 0 || (主角.水分 ?? 0) <= 0 || (主角.精神 ?? 0) <= 0)) 主角.体力 = '力竭';
  const 同行 = new Set(asArr(主角.同行栏));
  for (const [角色名, 角色] of Object.entries(数据.角色?.重要角色 || {})) {
    if (!同行.has(角色名) || !角色 || (角色.角色生命状态 != null && 角色.角色生命状态 !== '存活')) continue;
    const 能量 = 同伴数值(角色, '能量', false);
    const 水分 = 同伴数值(角色, '水分', false);
    const 精神 = 同伴数值(角色, '精神', false);
    const 角色状态 = asObj(角色.角色状态);
    const 角色全身 = asArr(角色状态.全身);
    同步饥渴状态(角色全身, 能量, 水分);
    角色状态.全身 = 角色全身;
    角色.角色状态 = 角色状态;
    if (能量 <= 0 || 水分 <= 0 || 精神 <= 0) 角色.角色体力 = '力竭';
  }
}

// 供「小手机综合模块」（独立第六脚本）复用的全局接口（记史=数值历史；记日志=物品操作日志）
globalThis.记史 = 记史;
globalThis.记日志 = 记日志;

// ============================================================
// 挂载：每次 MVU 变量更新结束后结算（事件处理器直接修改 variables）
// ============================================================
// ---- 跨脚本桥接（TH 各脚本独立 iframe、globalThis 不共享：提供方登记 + 实例令牌判活）----
const 桥接成功 = {};
let 桥接重试轮 = 0;
/* TH 的 waitGlobalInitialized **只 resolve()、返回 void**（见 function/global.ts），不能靠它的返回值取接口；
 initializeGlobal 把接口写在顶页，且卸载时无人清理 —— 顶页残留的旧函数（悬垂）不能证明提供方还在。
 跨脚本接口一律经 取共享接口 现取：提供方装载时在父页 <html> 的登记表写一条带本实例令牌的记录，
 读取方按该令牌比对该脚本候选表里「最后一个未销毁候选」判活 —— 提供方退场/销毁即判缺席（悬垂函数不冒充），
 重新装载即取到新实例的函数。真实宿主页（能读到顶页 <html>，含顶页不可读的保守判定）内只认登记：
 无登记即判缺席，不回退读任何全局；只有取不到顶页文档的受控环境（node 桩）才允许帧内显式注入与旧式全局链。 */
function 桥表() {
  try {
    const 书 = 热重载书;
    let 表 = 书['桥'];
    if (!表 || typeof 表 !== 'object') 表 = 书['桥'] = {};
    return 表;
  } catch (e) { return null; }
}
function 桥提供方在任(记) {
  try {
    if (!记 || !记.令牌 || !记.键) return false;
    const 表 = 热重载书[记.键 + '__候选'];
    if (!Array.isArray(表)) return false;
    for (let i = 表.length - 1; i >= 0; i--) {
      const 条 = 表[i];
      if (!条 || 条.已销毁) continue;
      return 条.令牌 === 记.令牌;
    }
  } catch (e) { /* 忽略 */ }
  return false;
}
function 桥记录(名) {
  try { const 表 = 桥表(); return (表 && 表[名]) || null; } catch (e) { return null; }
}
// 登记法取用（真实宿主页唯一通道）：无登记 → 缺席；有登记 → 令牌须是该脚本候选表里「最后一个未销毁候选」。
function 桥按登记取(名) {
  const 记 = 桥记录(名);
  if (!记) return null;
  return 桥提供方在任(记) ? (记.值 === undefined ? null : 记.值) : null;
}
// 真实宿主页判定（fail-closed）：能读到顶页 <html> → 真实宿主；
// 顶页不可读（跨域/沙箱）或读取抛错时无法证明是受控桩，同样按真实宿主对待——只认登记，绝不回退读全局。
function 有真实宿主页() {
  try {
    const 顶 = (typeof window !== 'undefined') ? window.top : null;
    if (顶 && 顶.document && 顶.document.documentElement) return true;
    return false;
  } catch (e) { return true; }
}
// 帧内显式注入：只认「自有数据属性」（非 accessor）——仅受控环境（node 桩）使用，真实宿主页内不走此路。
function 桥显式注入(名) {
  try {
    const d = Object.getOwnPropertyDescriptor(globalThis, 名);
    if (d && !d.get && !d.set) return { 有: true, 值: d.value };
  } catch (e) { /* 忽略 */ }
  return { 有: false };
}
function 冷原取共享接口(名) {
  if (有真实宿主页()) return 桥按登记取(名);
  // —— 以下分支只在受控环境（取不到顶页文档，如 node 桩）生效 ——
  const 注 = 桥显式注入(名);
  if (注.有) return 注.值 === undefined ? null : 注.值;
  const 记 = 桥记录(名);
  if (记) return 桥提供方在任(记) ? (记.值 === undefined ? null : 记.值) : null;
  const 候选 = [];
  try { 候选.push(globalThis); } catch (e) { /* 无 */ }
  try { if (typeof window !== 'undefined' && window.top) 候选.push(window.top); } catch (e) { /* 跨域 */ }
  try { if (typeof window !== 'undefined' && window.parent) 候选.push(window.parent); } catch (e) { /* 跨域 */ }
  for (const w of 候选) {
    try { if (w && w[名] != null) return w[名]; } catch (e) { /* 未就绪 */ }
  }
  return null;
}
async function 桥接全局(名s, 超时ms = 2500) {
  const 需 = 名s.filter(名 => !桥接成功[名]);
  if (!需.length) return;
  await Promise.all(需.map(async 名 => {
    try {
      if (取共享接口(名) != null) { 桥接成功[名] = true; return; }
      if (typeof waitGlobalInitialized === 'function') {
        await Promise.race([
          Promise.resolve(waitGlobalInitialized(名)).catch(() => {}),
          new Promise(res => setTimeout(res, 超时ms)),
        ]);
      }
      if (取共享接口(名) != null) 桥接成功[名] = true;
    } catch (e) { /* 接口缺失：调用点已有 typeof 兜底 */ }
  }));
  const 缺 = 名s.filter(名 => !桥接成功[名]);
  if (缺.length && 桥接重试轮 < 6) {
    桥接重试轮 += 1;
    setTimeout(() => { if (!脚本在任()) return; try { 桥接全局(缺, 800); } catch (e) {} }, 5000);
  }
}
/* ★Mvu 属「对象类全局」：TH 的函数桥（取共享接口/桥接全局）只接受函数，对象永远桥不过来，
   故本脚本 iframe 内 typeof Mvu === 'undefined'。受影响处＝查完整开局楼 的 Mvu 守卫与 直读楼层数据 的 Mvu 兜底：
   前者会让 开局态补投影（难度/路线/性别/同行栏/重要角色/背包装备回填）整块静默失效，后者会让回退取数失效。
   对策＝单独把 Mvu 对象挂到 globalThis（与 取共享接口 同一思路，只是对象不走函数桥），带轮次上限重试。 */
function 取Mvu对象() {
  try { if (typeof globalThis.Mvu !== 'undefined' && globalThis.Mvu && typeof globalThis.Mvu.getMvuData === 'function') return globalThis.Mvu; } catch (e) { /* 无 */ }
  const 候选 = [];
  try { if (typeof window !== 'undefined' && window.top) 候选.push(window.top); } catch (e) { /* 跨域 */ }
  try { if (typeof window !== 'undefined' && window.parent) 候选.push(window.parent); } catch (e) { /* 跨域 */ }
  for (const w of 候选) { try { const m = w && w.Mvu; if (m && typeof m.getMvuData === 'function') return m; } catch (e) { /* 未就绪 */ } }
  return null;
}
let Mvu桥接轮 = 0;
function 桥接Mvu() {
  try {
    if (typeof globalThis.Mvu !== 'undefined' && globalThis.Mvu && typeof globalThis.Mvu.getMvuData === 'function') return true;
    const m = 取Mvu对象();
    if (m) { globalThis.Mvu = m; return true; }
  } catch (e) { /* 忽略 */ }
  if (Mvu桥接轮 < 8) { Mvu桥接轮 += 1; setTimeout(() => { if (!脚本在任()) return; try { 桥接Mvu(); } catch (e) {} }, 800); }
  return false;
}
// 每实例桥登记（名→值）：本实例恢复为在任时，据此把自己的接口重新写成可消费登记。
// 桥表对每个接口只存一条记录，新实例装载会覆盖旧记录；新实例销毁后旧实例虽复位在任，桥记录仍指向已销毁的新实例，消费方现取即判缺席。
const 我的桥登记 = [];
function 记我的桥(名, 值) { try { const i = 我的桥登记.findIndex(x => x.名 === 名); if (i >= 0) 我的桥登记[i].值 = 值; else 我的桥登记.push({ 名, 值 }); } catch (e) { /* 忽略 */ } }
function 复位桥登记() {
  try {
    const 表 = 桥表(); if (!表) return 0;
    let 改 = 0;
    for (const r of 我的桥登记) {
      const 旧 = 表[r.名];
      if (旧 && 旧.令牌 === 本实例令牌) continue;
      表[r.名] = { 令牌: 本实例令牌, 键: 热重载键名, 值: r.值, 时刻: Date.now() };
      改 += 1;
    }
    return 改;
  } catch (e) { return 0; }
}
// 入口守卫：在任判定 + 桥登记自校（全接口一致，不只票据键）。
function 在任并复位() {
  const 在 = 脚本在任();
  if (!在) return false;
  try {
    const 表 = 桥表();
    if (表) {
      for (const r of 我的桥登记) {
        const 旧条 = 表[r.名];
        if (!旧条 || 旧条.令牌 !== 本实例令牌) { 复位桥登记(); break; }
      }
    }
  } catch (e) { /* 忽略 */ }
  return true;
}
function 桥注册(名, 值) {
  try { 记我的桥(名, 值); } catch (e) { /* 忽略 */ }
  try {
    const 表 = 桥表();
    if (表) 表[名] = { 令牌: 本实例令牌, 键: 热重载键名, 值: 值, 时刻: Date.now() };
  } catch (e) { /* 忽略 */ }
  try { if (typeof initializeGlobal === 'function') initializeGlobal(名, 值); } catch { /* 旧环境 */ }
}
// ---- 跨脚本共享注册 ----
桥注册('记史', 记史);
桥注册('记日志', 记日志);
桥注册('重算派生', 派生);
桥注册('冷代码绑定取样请求', 冷代码绑定取样请求);
桥注册('冷代码自然段记录', 冷代码自然段记录);
桥注册('冷代码版本', 6); // 内容版本：仅用于运行期自检（页面顶层 window.top.冷代码版本；读不到=运行的是旧版脚本）
  桥注册('临时状态软标记', 临时状态软标记); // 现场块脚本写 主角.状态.全身 时保留这些派生条目的唯一来源
桥注册('可安全跳跃至计算', 可安全跳跃至计算); // 状态栏在"快照里该字段缺失"时现场补算（只作用于快照副本，不落盘）
// 状态栏直结通道：装备/设备开关/充电/丢弃 = 不依赖叙事的机械操作，状态栏提交后由本脚本立即结算
桥注册('处理装备请求', 处理装备请求);
桥注册('处理设备请求', 处理设备请求);
桥注册('处理充电请求', 处理充电请求);
桥注册('处理丢弃请求', 处理丢弃请求);
桥注册('处理制作请求', 处理制作请求); // 「取消制作」直结：状态栏就地结算（未导入本脚本时该键回落旧通道，不改动任何数据）
桥注册('算暴露等级', 算暴露等级);
桥注册('算暴露等级最终', 算暴露等级最终); // 状态栏/注入脚本统一取此函数（内含成就豁免），禁止各自重算
桥注册('加成聚合', 加成聚合);
桥注册('写长休结果', 写长休结果); // 存读档脚本：长休失败/成功回执（身份与写回顺序与冷代码同事件同步段）
桥注册('移动状态事务', 移动状态事务);
桥注册('节点情报', 节点情报); // 主叙事快照：当前节点名/描述（路网内嵌本脚本，外部读不到）
桥注册('相邻节点情报', 相邻节点情报); // 主叙事快照：当前节点可直达的节点名
桥注册('敌证据铸造状态', () => 敌证据铸造状态); // 手机侧判「本轮铸造阶段是否完成」的现取接口（内存票据 + 登记令牌判活）

// ============================================================
// 开局态补投影：MVU 每条新消息会被 [initvar]/schema 基线覆盖
// 导致 主角.同行栏、重要角色（羁绊/人设摘要/人物档案/校服装备/背包/目击）、顶层.环境感染度 丢失/回默认。
// 本函数在每次变量更新时，从最近“完整开局楼”（已开局+同行栏非空+重要角色非空）把静态信息补回当前数据：
// 只在当前为空/默认（基线样）时覆盖，绝不覆盖动态值（健康/能量/状态/效果/疾病/感染等）。
let 完整开局缓存 = null;
let 最近手机状态缓存 = null; // 流式输出未持有修复：按「聊天 + 时间线序号」缓存最近一次"真实楼层"手机状态（早期完整开局楼可能尚未持有手机，不能当权威；★必须带时间线维度，否则死亡回归后会拿死前旧值回填）
function 当前聊天ID() {
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    return (ctx && ctx.chatId) || '';
  } catch { return ''; }
}
// 完整开局楼判据（已开局 + 同行栏非空 + 重要角色非空）：扫楼与缓存重校验共用同一口径
function 是完整开局数据(sd) {
  if (!sd || typeof sd !== 'object') return false;
  const 顶 = sd.顶层 || {}, 主 = sd.主角 || {}, 角 = sd.角色 || {};
  return 顶.开局配置?.是否已开始 === true && Array.isArray(主.同行栏) && 主.同行栏.length > 0
    && !!(角.重要角色 && Object.keys(角.重要角色).length > 0);
}
// 开局配置指印（只读小对象）：开局被「重新选择开局」换掉后指印必变 → 缓存必须作废
function 开局指印(sd) {
  try { return JSON.stringify(sd?.顶层?.开局配置 ?? null); } catch (e) { return null; }
}
// 直读某楼变量表（零克隆）：优先 chat 数组（MVU 同一份内存数据，0 楼前端有十几万字符，走接口克隆会拖慢每轮）
function 直读楼层数据(ctx, 楼) {
  try {
    const m = (ctx && Array.isArray(ctx.chat) && typeof 楼 === 'number' && 楼 >= 0 && 楼 < ctx.chat.length) ? ctx.chat[楼] : null;
    if (m) {
      const 页 = Number(m.swipe_id) || 0;
      const v = Array.isArray(m.variables) ? m.variables[页]
        : (m.variables && typeof m.variables === 'object' ? (m.variables[页] ?? m.variables) : null);
      if (v && v.stat_data && typeof v.stat_data === 'object') return v.stat_data;
    }
  } catch (e) { /* 回退 Mvu */ }
  try {
    const m = (typeof Mvu !== 'undefined' && Mvu && typeof Mvu.getMvuData === 'function') ? Mvu : 取Mvu对象();
    if (m && typeof m.getMvuData === 'function') return m.getMvuData({ type: 'message', message_id: 楼 })?.stat_data ?? null;
  } catch (e) { /* 无 Mvu：交给调用方判定 */ }
  return null;
}
function 查完整开局楼() {
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const cid = (ctx && ctx.chatId) || '';
    const 层数 = (ctx && Array.isArray(ctx.chat)) ? ctx.chat.length : 0;
    if (完整开局缓存 && 完整开局缓存.cid === cid) {
      // 重roll 修复：缓存复用前重校验原楼层——楼层仍在 + 仍是完整开局楼 + 开局配置指印未变。
      // 开局前端「重新选择开局」会把 0 楼回退为基线（是否已开始=false）再按新选择重新展开：只校验"仍是完整开局楼"
      // 不够（同一个楼会再次变成完整开局楼），必须比对开局配置指印，否则旧开局态（当前难度/开局路线/性别/同行栏/重要角色）
      // 会被持续投影到新开局上（换难度/换线后每轮被改回旧值）。
      const sd = 直读楼层数据(ctx, 完整开局缓存.楼层);
      // 返回并刷新「刚读到的对象」：直读楼层数据 是零克隆直读，而 TH replaceVariables 会整块替换 chat[i].variables[swipe]，
      // 缓存里的旧引用会游离（该楼被整块写回后仍投影写入前的旧值）。
      if (是完整开局数据(sd) && 开局指印(sd) === 完整开局缓存.指印) { 完整开局缓存 = { cid, 楼层: 完整开局缓存.楼层, 指印: 完整开局缓存.指印, sd }; return sd; }
      完整开局缓存 = null; // 原楼已失效（被回退/删除/换开局）：作废缓存，重新扫描
    }
    /* 此处原先以「Mvu 缺失」为整体早退条件，而本函数扫描走 直读楼层数据 的 chat 直读路径、并不需要 Mvu：
       早退会让 开局态补投影（难度/路线/同行栏/重要角色/背包装备回填）在无对象桥的 iframe 内静默失效。 */
    // 权威优先（重roll ）：0 楼前端是「开局配置」的写入楼（开局初始化在此展开）——合格就直接采用。
    // 否则扫描从最新往回，在"重选开局但旧开场白楼删除失败/残留"时会先撞上旧开局楼，把旧难度/路线/性别/同伴投影回来。
    const 零楼 = 直读楼层数据(ctx, 0);
    if (是完整开局数据(零楼)) {
      完整开局缓存 = { cid, 楼层: 0, 指印: 开局指印(零楼), sd: 零楼 };
      return 零楼;
    }
    for (let i = -2; i >= -200; i--) {
      try {
        const 正 = 层数 > 0 ? 层数 + i : i;
        if (层数 > 0 && 正 < 0) break; // 越过聊天范围即停（原「越界抛错即 break」同语义）
        // 扫描走 直读楼层数据（chat 数组零克隆）：Mvu.getMvuData 会 klona 整楼变量
        // 千层聊天的一次失效重扫可能产生 MB 级克隆（ -B6）
        const sd = 直读楼层数据(ctx, 正);
        if (!sd) continue;
        if (是完整开局数据(sd)) {
          完整开局缓存 = { cid, 楼层: 正, 指印: 开局指印(sd), sd };
          return sd;
        }
      } catch (e) { break; }
    }
  } catch (e) {}
  return null;
}
const 深空 = function(v) {
  if (v == null) return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v !== 'object') return String(v).trim() === '';
  const vals = Object.values(v);
  if (vals.length === 0) return true;
  return vals.every(x => 深空(x));
};
const 克隆 = v => JSON.parse(JSON.stringify(v));
/* —— 时间批结算事务（先在副本上算，成功才一次提交）——
   动机：结算时钟与全部结算分段就地写，遇到中段异常会留下「前半段已扣、后半段丢失」的半成品；
   灾殃技能波及的去重游标只在函数末尾提交 → 中段抛错后下一轮会把同一发技能重复施加。
   做法：事务从写时钟前开始——克隆整份数据，时钟与全部结算只作用于副本；无异常才一次提交回真身。
   提交＝就地深同步：真身四根（顶层/主角/角色/敌人）与其嵌套容器保持对象/数组身份（同事件后续步骤与其它监听器持有的引用继续有效）；
   副本里没有的键在真身中删除（结算会删疾病条目/技能阻拦记录），值为 undefined 同样按删除处理（防 undefined 进 schema）。
   事务窗口内唯一跨脚本调用＝结算手机（只写传入数据 + 经 记史 写传入顶层 → 随副本丢弃）；其余为 console.warn 与一次性告警闩，可重复且无业务影响。 */
function 就地同步(真, 副) {
  if (Array.isArray(副)) {
    if (!Array.isArray(真)) return 副;
    真.length = 副.length;
    for (let i = 0; i < 副.length; i++) 真[i] = 就地同步(真[i], 副[i]);
    return 真;
  }
  if (副 && typeof 副 === 'object') {
    if (!真 || typeof 真 !== 'object' || Array.isArray(真)) return 副;
    for (const k of Object.keys(真)) if (!(k in 副) || 副[k] === undefined) delete 真[k];
    for (const k of Object.keys(副)) { if (副[k] === undefined) continue; 真[k] = 就地同步(真[k], 副[k]); }
    return 真;
  }
  return 副;
}
let 最近结算异常 = null;
function 记结算异常(阶段, 时间, e) {
  最近结算异常 = { 时间: String(时间 == null ? '' : 时间), 阶段: String(阶段 || ''), 错误: String((e && e.message) || e), 时刻: Date.now() };
  try { console.warn('[冷代码] 时间批结算异常（本轮未提交，真实数据未改动）：阶段=' + 阶段 + ' 时间=' + 时间 + ' 错误=' + ((e && e.message) || e)); } catch (e2) { /* 忽略 */ }
}
function 读最近结算异常() { return 最近结算异常 ? { ...最近结算异常 } : null; }
// 基线样判定：当前楼几乎为 [initvar]+schema 默认（背包/装备空、资源=默认、无运行痕迹）
// → 视为 MagVarUpdate 基线覆盖产物，允许从 旧数据(old_variables)/完整开局楼 恢复动态态；真实楼层绝不命中。
function 基线样(数据) {
  const 主 = (数据 && 数据.主角) || {};
  const 包空 = !Array.isArray(主.背包?.物品栏) || 主.背包.物品栏.length === 0;
  // 只要「装备槽位为空」即可，服装槽位不再要求全空——
  //   开局自带 4 件默认服装（附赠基础服装），要求整个 装备 深空会与目标场景「被基线覆盖的新楼」互斥，
  //   使 近真兜底/持久对象回填/手机状态流式修复 整块恒不执行（真机 6 条基线楼 装空=false）。
  //   过恢复风险由两点兜住：①未展开（楼层已展开===true 的真实楼直接排除）②各回填点自身「只填空」。
  const 装空 = !(Array.isArray(主.装备?.装备槽位) ? 主.装备.装备槽位.length : 主.装备?.装备槽位);
  const 资源默认 = (Number(主.能量) || 0) === 3000 && (Number(主.水分) || 0) === 3000 && (Number(主.健康) || 0) === 100 && (Number(主.精神) || 0) === 100;
  const 无痕 = 深空(主.疾病) && 深空(主.状态) && 深空(主.效果状态) && !主.感染倒计时?.是否感染 && (Number(主.当前架势) || 0) === 0;
  // 真实死亡/已回归楼层（生命状态=死亡、死亡次数>0）绝不能被误判为基线样（否则整层恢复会把死亡覆盖回存活、阻断死亡回归）
  const 身份默认 = (主.生命状态 === undefined || 主.生命状态 === '存活') && ((Number(主.死亡次数) || 0) === 0);
  // 经冷代码处理过的真实楼层带 _派生.楼层已展开=true，与"MagVarUpdate 基线覆盖产物"区分；
  // 否则真实但"清空态"楼层会被误判为基线，被旧/开档复活（主动清空永不持久）
  const 未展开 = (数据?.顶层?._派生?.楼层已展开 === true);
  return 包空 && 装空 && 资源默认 && 无痕 && 身份默认 && !未展开;
}
// 开局同伴名单（A 线云雀 / B 线莉耶芙）：叙事锁与羁绊豁免共用同一口径
const 开局同伴名单 = ['云雀', '莉耶芙'];
const 开局叙事锁层数 = 10; // 开局后前 10 个叙事楼层内，开局同伴的档案被视为开局态
// 承载楼判据（与 开局前端注入脚本 已是前端 / 楼层.ts 是前端楼 / _小手机.js 是承载楼 四处同源）：
//   ①标记页：剥围栏、空白、注释后与 承载标记页 逐字相等；②载荷页：含本卡载荷指纹（id="开局前端"）且具备围栏与 body。
// 只认「围栏 + body」会把叙事里的完整 HTML 示例楼误当承载楼 → 当前叙事楼层 偏小、开局档案锁多锁几层。
const 承载标记页 = '<html><body><!--开局前端--></body></html>';
const 承载载荷指纹 = 'id="开局前端"';
function 承载归一(t) {
  return String(t == null ? '' : t)
    .replace(new RegExp(String.fromCharCode(96) + '{3}[a-zA-Z]*', 'g'), '')
    .replace(/\s+/g, '')
    .toLowerCase();
}
function 承载剥注释(t) { return String(t == null ? '' : t).replace(/<!--[\s\S]*?-->/g, ''); }
function 是承载标记页(t) {
  if (typeof t !== 'string' || t.length > 400) return false;
  return 承载归一(承载剥注释(t)) === 承载归一(承载剥注释(承载标记页));
}
function 是承载楼(m) {
  try {
    if (!m || typeof m.mes !== 'string') return false;
    const s = m.mes;
    if (是承载标记页(s)) return true;
    return s.includes(String.fromCharCode(96, 96, 96, 104, 116, 109, 108))
      && s.includes('<body')
      && s.includes('</body>')
      && s.includes(承载载荷指纹);
  } catch (e) { return false; }
}
// 当前叙事楼层序号（0 基）：只数玩家/AI 叙事楼（排除系统楼、函数楼、前端承载楼）
function 当前叙事楼层() {
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const 聊 = ctx && Array.isArray(ctx.chat) ? ctx.chat : null;
    if (!聊 || !聊.length) return -1;
    let 序 = -1;
    for (const m of 聊) {
      if (!m || typeof m.mes !== 'string' || !m.mes.trim()) continue;
      if (m.is_system === true) continue;
      if (是承载楼(m)) continue;
      if (m.extra && m.extra.开局开场白 === true) continue;
      序 += 1;
    }
    return 序;
  } catch (e) { return -1; }
}
function 叙事锁生效() {
  const 序 = 当前叙事楼层();
  return 序 >= 0 && 序 < 开局叙事锁层数;
}
// 从 顶层.开局配置 直取开局档案 + 羁绊（开局初始化写入的权威开局信息；不依赖楼层扫描）
function 开局配置取档(数据, 名单) {
  const 出 = {};
  try {
    const 配 = 数据?.顶层?.开局配置;
    if (!配 || typeof 配 !== 'object') return 出;
    // 路线取值：开局配置.路线 优先；部分存档只写了 顶层.开局路线（开局初始化投影的目标字段）
    const 线 = String(配.路线 || 数据?.顶层?.开局路线 || '');
    const 名 = 线 === '血浓于水' ? '云雀' : (线 === '怨嗟童话' ? '莉耶芙' : '');
    if (!名 || !名单.includes(名)) return 出;
    出[名] = {
      角色羁绊: '绝对托付', // 开局初始化对 A/B 线同伴均写入该值（开局即最高信任）
      人物档案: 克隆(A线同伴档案(线)),
    };
  } catch (e) { /* 取不到则交给旧档 */ }
  return 出;
}
// 开局同伴的人物档案（与 开局初始化 附赠同伴档案 同源；开局初始化尚未跑时不写档案，由它随后写入）
function A线同伴档案(线) {
  if (线 === '血浓于水') {
    return {
      称呼: '云雀', 性别: '女', 年龄: '17岁', 身份与所属: '龙乃中学高三学生',
      与主角关系: '{{user}}亲妹妹', 整体印象: '棕色齐肩碎发的运动系少女', 体型体态: '运动型，大腿修长',
      着装装扮: '校服：白衬衫/棕马甲/藏青裙/白袜；便服简约', 标志性细节与生理特征: '犬齿明显；耳敏感；深度睡眠难醒',
      出身与灾前人生: '幸福家庭；14岁车祸父母双亡', 灾后经历: '与主角同班备考高三',
      关键人生节点: ['12岁：性启蒙', '14岁：家庭巨变', '15岁：黄谣与留级', '17岁：同班备考高三'],
      与主角相识与共同经历: '从小一起长大；主角为护她留级同班', 当前行动目标: '与主角一起备考高三', 社交关系: '校内名人；曾独来独往',
    };
  }
  return {
    称呼: '莉耶芙', 性别: '少女外貌', 年龄: '外表十几岁少女', 身份与所属: '妖精', 与主角关系: '随行妖精同伴',
    整体印象: '绿色蝉翼兔女郎小妖精，约水瓶高', 体型体态: '约20~25厘米，掌上尺寸', 着装装扮: '纯绿兔女郎连体衣',
    标志性细节与生理特征: '绿瞳尖耳；绿发呆毛；两对蝉翼', 出身与灾前人生: '', 灾后经历: '', 关键人生节点: [],
    与主角相识与共同经历: '末日后随行主角身边', 当前行动目标: '', 社交关系: '仅主角可见可触',
  };
}
// 叙事锁：开局同伴（云雀/莉耶芙）在开局后前 10 个叙事楼层内，角色羁绊与人物档案一律取开局档，
// 防止解析助手把"绝对托付"改写回默认的"冰点戒备"、或把预置档案写成残缺版本。
function 叙事锁开局档(数据, 旧数据, 未展开楼层) {
  if (!叙事锁生效()) return;
  // 与 补投影开局态 同一门控：真实楼层（本楼已被冷代码处理过）上的"叙事有意清空"绝不复活
  // （同伴离队、档案交接、目击清空）——锁只在未展开楼层履职。
  if (未展开楼层 === false) return;
  const 角库 = 数据?.角色?.重要角色;
  if (!角库 || typeof 角库 !== 'object') return;
  // ★开局档取值不依赖"扫描完整开局楼"（该扫描在部分聊天形态下取不到：0 楼无 variables / 缓存归属其它聊天）：
  //   ①旧数据是已展开的真实档 → 以旧档为准（含叙事更新）；
  //   ②否则读 顶层.开局配置（开局初始化在同一份数据里写入的权威开局信息）。
  const 旧已展开 = !!(旧数据 && 旧数据?.顶层?._派生?.楼层已展开 === true);
  const 旧库 = (旧数据 && !基线样(旧数据) && 旧数据?.角色?.重要角色) || null;
  const 开配档 = 开局配置取档(数据, 开局同伴名单);
  for (const 名 of 开局同伴名单) {
    const 旧档 = 旧已展开 && 旧库 ? 旧库[名] : null;
    const 开档 = 开配档[名] || (旧库 ? 旧库[名] : null);
    // 条目缺失或形状损坏（null/字符串/数组）时按归档形状重建，保证锁定能落地
    let 项 = 角库[名];
    if (!项 || typeof 项 !== 'object' || Array.isArray(项)) {
      if (!旧档 && !开档) continue; // 该线没有这个同伴（B 线无云雀 / A 线无莉耶芙）
      项 = 角库[名] = {};
    }
    // 羁绊源：沿用本文件既有口径——「冰点戒备」视为未初始化（基线覆盖/旧档未记）→ 回落到开局档
    const 羁绊源 = (旧档 && 旧档.角色羁绊 && 旧档.角色羁绊 !== '冰点戒备') ? 旧档
      : ((开档 && 开档.角色羁绊) ? 开档 : 旧档);
    if (羁绊源 && 羁绊源.角色羁绊) 项.角色羁绊 = 羁绊源.角色羁绊;
    // 档案源独立判空（不与羁绊源耦合：旧档有羁绊但档案空时仍须回落到开局档档案）
    const 旧档案 = 旧档 ? 旧档.人物档案 : null;
    const 开档案 = 开档 ? 开档.人物档案 : null;
    const 合法档案 = v => !!v && typeof v === 'object' && !Array.isArray(v) && !深空(v);
    const 档案源 = 合法档案(开档案) ? 开档案
      : (合法档案(旧档案) ? 旧档案 : null);
    if (档案源) 项.人物档案 = 克隆(档案源);
  }
}
let 本轮目击被补投影回填 = false; // 轮首复位；补投影整份回填目击数组时置位（该数组存量不得染当前线）
function 补投影开局态(数据, 旧数据) {
  // 不再以“当前楼 开局配置.是否已开始”为早退条件（该字段本身会被基线覆盖清空）；
  // 改为以“是否找到完整开局楼”判定；未开局=无完整楼=不投影。
  const 开 = 查完整开局楼();
  if (!开) return;
  const 开顶 = 开.顶层 || {}, 开主 = 开.主角 || {}, 开角 = 开.角色 || {};
  const 顶 = 数据.顶层 || (数据.顶层 = {});
  const 主 = 数据.主角 || (数据.主角 = {});
  const 旧 = (旧数据 && typeof 旧数据 === 'object') ? 旧数据 : null;
  const 旧可用 = !!(旧 && !基线样(旧)); // old_variables 也可能是另一条基线楼，基线样时禁止作为回填源
  const 旧顶 = (旧可用 && 旧.顶层) || {}, 旧主 = (旧可用 && 旧.主角) || {}, 旧角 = (旧可用 && 旧.角色) || {};
  // ---- 不可变开局态：始终以完整开局楼为准（难度/路线/性别/开配 为开局锁定，不随叙事变） ----
  if (开顶.当前难度 !== undefined) 顶.当前难度 = 开顶.当前难度;
  if (开顶.开局路线 !== undefined) 顶.开局路线 = 开顶.开局路线;
  if (开顶.开局配置 && 深空(顶.开局配置)) 顶.开局配置 = 克隆(开顶.开局配置);
  if (开主.性别 && 主.性别 !== 开主.性别) 主.性别 = 开主.性别;
  // 环境感染度：缺/默认清朗 且（地点缺或与开局一致）才覆盖；
  // 旧值恢复必须同时满足"地点未变/地点缺失"——从暗雾区迁入清朗区后解析助手新写 清朗 不得被旧值回写成暗雾
  const 旧环 = 旧顶?.环境感染度;
  const 已报场景污染 = 环境枚举.includes(顶.环境感染度) && 旧环 !== undefined && 顶.环境感染度 !== 旧环;
  const 方位 = 顶.地点, 旧方位 = 旧顶?.地点, 开方位 = 开顶?.地点;
  // 「未展开楼层」＝ 本楼尚未被冷代码处理过（基线覆盖产物 / 新楼首轮）；真实楼层带 _派生.楼层已展开=true。
  // 只有未展开楼层允许从 旧档/开局档 回填——真实楼层（含叙事有意清空：同伴离队、同伴背包交接、目击清空）绝不复活。
  const 未展开 = (数据?.顶层?._派生?.楼层已展开 === true) ? false : true;
  // 环境类回填同样只限未展开楼层：污染生效后污染度不再被强制清朗，解析助手按区域/天气把环境改善到「清朗」是合法更新，
  // 若只用「现值==默认清朗」当判据，会把真实改善静默回写成旧值（同一地点永远无法变清朗）。
  if (!已报场景污染 && 未展开 && 顶.环境感染度 === '清朗' && 旧环 && 旧环 !== '清朗' && (!方位 || 方位 === 旧方位 || 方位 === 开方位)) 顶.环境感染度 = 旧环;
  else if (!已报场景污染 && 未展开 && 开顶.环境感染度 && (!顶.环境感染度 || (顶.环境感染度 === '清朗' && (!顶.地点 || 顶.地点 === 开顶.地点)))) 顶.环境感染度 = 开顶.环境感染度;
  // 同行栏：未展开且当前空才覆盖
  if (未展开 && (!Array.isArray(主.同行栏) || 主.同行栏.length === 0) && Array.isArray(开主.同行栏) && 开主.同行栏.length > 0) 主.同行栏 = 克隆(开主.同行栏);
  // ---- 重要角色：静态字段级补齐（只补空/基线样，不覆盖动态值） ----
  const 基角库 = (数据.角色 || (数据.角色 = {})).重要角色 || (数据.角色.重要角色 = {});
  const 开角库 = 开角.重要角色 || {};
  const 旧角库 = 旧角.重要角色 || {};
  const 名集 = Array.from(new Set([...Object.keys(开角库), ...Object.keys(旧角库)]));
  名集.forEach(名 => {
    if (!未展开) return; // 真实楼层：只在空值处补齐的静态回填也不做（防有意清空被复活）
    const 开档 = 旧角库[名] || 开角库[名]; // 静态字段以最近真实楼层(旧档)优先，开局档兜底
    if (!开档 || typeof 开档 !== 'object') return;
    const 基档 = 基角库[名] || (基角库[名] = {});
    const 样 = 深空(基档.人物档案) && 深空(基档.角色人设摘要) && 深空(基档.角色装备);
    const 旧档 = 旧角库[名];
    const 羁绊源 = (旧档?.角色羁绊 && 旧档.角色羁绊 !== '冰点戒备') ? 旧档 : ((开档.角色羁绊 && 开档.角色羁绊 !== '冰点戒备') ? 开档 : null);
    if (样 && 羁绊源?.角色羁绊 && String(基档.角色羁绊 ?? '') === '冰点戒备') 基档.角色羁绊 = 羁绊源.角色羁绊;
    ['角色人设摘要', '人物档案', '角色装备', '角色背包', '角色目击物品', '角色状态目击', '角色心情'].forEach(键 => {
      const 值 = (旧档 && 旧档[键] !== undefined && !深空(旧档[键])) ? 旧档[键] : 开档[键];
      if (值 == null) return;
      if (深空(基档[键]) && !深空(值)) 基档[键] = 克隆(值);
    });
  });
  // 背包/装备/敌人 及 重要角色动态字段 增加字段级兜底——
  // 不依赖整楼基线样：当前为空/默认且 旧(真实楼)/开局楼 非空才补；
  // 仅"未展开楼层"（_派生.楼层已展开!==true）才补——真实楼层（含有意清空态）绝不复活
  const 兜 = (目标, 源, 键) => { if (源 && 源[键] !== undefined && !深空(源[键]) && 深空(目标[键])) 目标[键] = 克隆(源[键]); };
  if (未展开 && 深空(主.背包)) { 兜(主, 旧主, '背包'); if (深空(主.背包)) 兜(主, 开主, '背包'); }
  if (未展开 && 深空(主.装备)) { 兜(主, 旧主, '装备'); if (深空(主.装备)) 兜(主, 开主, '装备'); }
  if (未展开 && 深空(数据.敌人)) { if (旧 && !深空(旧.敌人)) 数据.敌人 = 克隆(旧.敌人); else if (开.敌人 && !深空(开.敌人)) 数据.敌人 = 克隆(开.敌人); }
  if (未展开) {
    const 动键 = ['角色生命状态', '角色能量', '角色水分', '角色健康', '角色精神', '角色疾病', '角色感染倒计时', '角色状态', '角色暴露度', '角色体力', '角色心情', '生理周期', '角色效果状态', '羁绊变更日志', '_派生'];
    名集.forEach(名 => {
      const 基档 = 基角库[名] || (基角库[名] = {});
      const 旧档F = 旧角库[名], 开档F = 开角库[名];
      动键.forEach(键 => {
        if (深空(基档[键])) {
          if (旧档F && !深空(旧档F[键])) 基档[键] = 克隆(旧档F[键]);
          else if (开档F && !深空(开档F[键])) 基档[键] = 克隆(开档F[键]);
        }
      });
    });
  }
  // ---- 持久对象空态回填（回填调用已移入“基线样门控”内——防弃置手机/关闭地图/回归完成等有意清空被旧值复活；此处仅定义判空与源选择）----
  const 小手机默认 = 值 => !值 || 深空(值) || ((!值.设备状态 || (值.设备状态.是否持有手机 === false && 值.设备状态.是否开机 === false)) && 深空(值.拍照相册) && 深空(值.废土日志) && 深空(值.求生指北) && 深空(值.同行档案) && 深空(值.天气预报));
  const 回归默认 = 值 => !值 || 深空(值) || ((Array.isArray(值.检查点队列) ? 值.检查点队列.every(x => !x) : true) && (Number(值.当前激活存档下标) || 0) === 0 && !值.本次死亡记录);
  const 地图默认 = 值 => !值 || 深空(值) || (值.当前节点ID == null && (Array.isArray(值.储藏点) ? !值.储藏点.length : true) && !值.移动状态 && (Array.isArray(值.标记位置列表) ? !值.标记位置列表.length : true));
  const 回填对象 = (键, 判空) => {
    const 源 = (旧顶 && !判空(旧顶[键])) ? 旧顶 : ((开顶 && !判空(开顶[键])) ? 开顶 : null);
    if (源 && 判空(顶[键])) 顶[键] = 克隆(源[键]);
  };
  // 流式输出未持有修复（底层）：完整开局楼可能"开局未持有手机"
  // 不能用它覆盖后续楼层；改用"最近一次真实楼层已知手机状态"按聊天缓存。
  // 基线样新楼(流式输出被 MagVarUpdate 覆盖)才覆盖；真实楼层只更新缓存、绝不覆盖真实值。
  {
    const cid = 当前聊天ID();
    const 设 = 数据?.顶层?.小手机?.设备状态;
    // 时间线维度：序号未知（0，如流式基线楼 _派生 被清）时保守放行原行为；序号已知且与缓存不同 = 已换时间线 → 不回填
    const 号 = Number(顶?._派生?.时间线状态?.当前序号) || Number(旧顶?._派生?.时间线状态?.当前序号) || Number(开顶?._派生?.时间线状态?.当前序号) || 0;
    const 缓号 = Number(最近手机状态缓存?.序号) || 0;
    if (基线样(数据)) {
      if ((!设 || (设.是否持有手机 === false && 设.是否开机 === false)) && 最近手机状态缓存 && 最近手机状态缓存.cid === cid && (号 === 0 || 号 === 缓号)) {
        顶.小手机 ||= {};
        顶.小手机.设备状态 = 克隆(最近手机状态缓存.状态);
      }
    } else if (设 && typeof 设 === 'object' && typeof 设.是否持有手机 === 'boolean') {
      最近手机状态缓存 = { cid, 序号: 号, 状态: 克隆(设) };
    }
  }
  // ---- 基线样楼层：整层动态态从 旧数据(上一真实楼) 恢复，回退 完整开局楼（不覆盖真实楼层） ----
  if (!基线样(数据)) return;
  // 持久对象（小手机/地图系统/死亡回归系统）回填移入基线样门控内——
  // 防止“弃置手机/关闭地图/回归完成”等有意清空被旧值复活；真实楼层绝不覆盖。
  回填对象('地图系统', 地图默认);
  回填对象('小手机', 小手机默认);
  回填对象('死亡回归系统', 回归默认);
  const 抄 = (目标, 源, 键) => { if (源 && 源[键] !== undefined && !深空(源[键])) 目标[键] = 克隆(源[键]); };
  // 回填只在基线空背包进行：当前楼已有物品时以当前楼为准，不能把旧楼/开局楼再追加一遍。
  const 合并背包 = (目标, 源) => {
    if (Array.isArray(目标?.物品栏) && 目标.物品栏.length > 0) return 目标;
    return 源 && Array.isArray(源.物品栏) ? 克隆(源) : (目标 || { 物品栏: [] });
  };
  // 主角动态资源（含背包/装备/地图等开局投影态）
  ['背包', '装备', '地图', '生命状态', '死亡次数', '电量', '充电中', '充电目标', '充电来源', '_充电宝实例ID', '_充电宝基准', '能量', '水分', '饮食', '健康', '健康累计缺失时长', '疾病', '感染倒计时', '精神', '体力', '当前架势', '冲击', '状态', '暴露度', '响度', '生理周期', '效果状态'].forEach(键 => {
    const 源 = (旧主 && !深空(旧主[键])) ? 旧主 : 开主;
    if (键 === '背包') { 主.背包 = 合并背包(主.背包 || { 物品栏: [] }, 源?.背包); return; }
    抄(主, 源, 键);
  });
  // 顶层运行态
  ['时间', '天气', '气温', '地点', '附加环境', '环境音', '行动标签', '关键决策', '情境标志', '潜行与索敌状态', '童话事件', '跳跃时间'].forEach(键 => {
    const 源 = (旧顶 && !深空(旧顶[键])) ? 旧顶 : 开顶;
    抄(顶, 源, 键);
  });
  // _派生 持久/运行态
  const 派 = 顶._派生 || (顶._派生 = {});
  const 旧派 = 旧顶._派生 || {}, 开派 = 开顶._派生 || {};
  ['数值历史', '物品操作日志', '日志游标', '日志序号', '主角目击记录', '火堆燃料', '篝火剩余分钟', '点火时间', '篝火地点', '回归记忆提示', '时间线状态', '回归标记楼层索引', '移动状态', '今日天气基准', '效果加成聚合', '遮蔽状态', '光源可用', '已知信息摘要', '移动结果', '饮食结果', '使用结果', '装备结果', '生火结果', '制作结果', '设备状态结果', '储藏点结果', '赠予结果', '丢弃结果', '拆分结果', '充电结果', '结果回执ID', '使用待办', '生火待办', '路线待办', '储藏点待办', '赠予待办', '制作待办'].forEach(键 => {
    const 源 = (旧派 && !深空(旧派[键])) ? 旧派 : 开派;
    const 前值 = 派[键];
    抄(派, 源, 键);
    // 目击数组被整份回填（来自旧档或完整开局楼）＝存量记录，本楼标记阶段不得把它们当本轮新追加
    if (键 === '主角目击记录' && 派[键] !== 前值) 本轮目击被补投影回填 = true;
  });
  // 身份与取消属于同一游戏快照；空许可/代次 0 同样必须按旧楼恢复，不能跳过空值或从开局补造。
  for (const 键 of ['移动许可', '移动取消代次', '移动最近消费ID']) {
    if (Object.prototype.hasOwnProperty.call(旧派, 键)) 派[键] = 克隆(旧派[键]);
  }
  // 敌人（整表战斗态）与 路人角色（档案/装备/背包）
  if (深空(数据.敌人) && 旧 && 旧.敌人 && !深空(旧.敌人)) 数据.敌人 = 克隆(旧.敌人);
  else if (深空(数据.敌人) && 开.敌人 && !深空(开.敌人)) 数据.敌人 = 克隆(开.敌人);
  if (数据.角色) {
    if (深空(数据.角色.路人角色) && 旧角.路人角色 && !深空(旧角.路人角色)) 数据.角色.路人角色 = 克隆(旧角.路人角色);
    else if (深空(数据.角色.路人角色) && 开角.路人角色 && !深空(开角.路人角色)) 数据.角色.路人角色 = 克隆(开角.路人角色);
  }
  // 重要角色动态字段（基线样楼层才恢复）
  const 动态键 = ['角色生命状态', '角色能量', '角色水分', '角色健康', '角色精神', '角色疾病', '角色感染倒计时', '角色状态', '角色暴露度', '角色体力', '角色心情', '生理周期', '角色效果状态', '羁绊变更日志', '_派生'];
  名集.forEach(名 => {
    const 基档 = 基角库[名] || (基角库[名] = {});
    const 源档 = (旧角库[名] && !深空(旧角库[名])) ? 旧角库[名] : (开角库[名] || {});
    动态键.forEach(键 => { if (深空(基档[键]) && !深空(源档[键])) 基档[键] = 克隆(源档[键]); });
  });
}

// 「已到激活时间」用于成就系统缺席时的兜底分支：桥在时优先用模块判据，保证两处口径同源
void 桥接全局(['成就聚合', '应用成就加成', '结算手机', '成就同步派生', '已到激活时间', '写入存档楼层', '读取存档楼层', '释放存档楼层', '提取场景摘要', '同步会话持久块']);
void 桥接Mvu(); // ★对象类全局单独补挂：函数桥不接受对象，不补则 Mvu 分支与开局态补投影整体失效
try { console.info('[冷代码] 桥接自检：' + JSON.stringify(Object.keys(桥接成功).filter(k => 桥接成功[k])) + '｜Mvu=' + (typeof globalThis.Mvu !== 'undefined' && globalThis.Mvu ? 'object' : 'missing')); } catch (e) {}

/* waitGlobalInitialized('Mvu') 在部分环境永不 resolve（TH 桥握手失败， 2.5s 超时仍无返回）
 → 原本 await 卡在注册之前，主处理器从未挂载（冷代码/存读档/小手机/成就/开局/世界书开关 全链路静默失效）。
 改为限时等待（1.5s）+ 事件名兜底（Mvu 缺失时直接用 MVU 官方事件字符串）。 */
// ============================================================
// 主角目击记录的脚本归属标记（证据ID / 证据时间线序号 / 证据记录时刻）
// 解析助手只写业务六项（对象/名称/值/时间/来源/置信度），这三个标记由脚本唯一维护：变量结构里它们是只读路径，
// 元素改写与整块数组写回都会被剥离（数组含只读叶时整块写回还须按只读身份一一对应），伪造标记不落库。
// 归属判定＝与本楼命令之前的基线做多重集身份核对（不看下标、不按名称猜来源）：
//   · 先全局按「基线里存在的证据ID」认领——业务字段（对象/名称/时间/值）怎么改都不换身份与来源线
//   · 认领不到 ID 的记录再做无 ID 多重集匹配：同键同内容优先，其后同键任意一份（内容被改写）
//   · 仍匹配不上时，若基线里还有没被认领的存量、或基线缺失/非数组、或本楼目击数组被补投影整份回填，
//     则无法证明是本轮新追加 → 归未知（只给稳定身份，不标当前线、不写记录时刻）
//   · 基线每份都已认领（含空基线）且扣不到配额 → 本轮真实追加：标当前线号与本轮权威结算时刻
// 身份＝线号-内容指纹-本轮记录时刻-当前楼页身份-占用序号，脚本造且持久、无随机成分；
// 分配前先预占全部继承身份，再逐个取未被占用的序号（重放同一事件复现同一身份，不重铸已存身份）。
// 调用点在本楼时间单调钳制之后：记录时刻取该轮真正权威结算时刻（不是模型写入后、钳制之前的临时值）。
// ============================================================
function 目击记录字段(记录, 键) { return String((记录 && 记录[键] == null) ? '' : 记录[键]).trim(); }
function 目击内容指纹(记录) { return ['对象', '名称', '值', '时间', '来源', '置信度'].map(键 => 目击记录字段(记录, 键)).join('\u0001'); }
function 目击匹配键(记录) { return ['对象', '名称', '时间'].map(键 => 目击记录字段(记录, 键)).join('\u0001'); }
function 目击短指纹(串) {
  let 哈希 = 0x811c9dc5;
  for (let i = 0; i < 串.length; i++) { 哈希 ^= 串.charCodeAt(i); 哈希 = Math.imul(哈希, 0x01000193) >>> 0; }
  return 哈希.toString(36);
}
// 读线号：只认「可安全区分」的非负整数——number 或纯数字串；0 合法且可区分。
// boolean/空串/容器/小数/负数/超精度（Number.isSafeInteger 之外，如 1e30）/NaN/Infinity 一律＝未知（null）。
// 禁止用 Number 强转假证出号（Number(true)===1、Number('')===0、Number([])===0）；与手机 读线号、死亡回归 合法线号 同口径。
function 目击读线(值) {
  let n = null;
  if (typeof 值 === 'number') n = 值;
  else if (typeof 值 === 'string') { const s = 值.trim(); if (!/^\d+$/.test(s)) return null; n = Number(s); }
  else return null;
  return (Number.isSafeInteger(n) && n >= 0) ? n : null;
}
// 目击归属用的当前线号（三态，不得混同）：时间线状态整体缺失或显式 null ⇒ 初线 1（与变量结构缺省同口径）；
// 状态在 ⇒ 键缺失按 schema 默认 1；键在但号不可证（含显式 当前序号:null）⇒ null 未知，**绝不回退 1**
// （回退会把「不可证当前线」洗成初线，保留下来的初线目击会被下游当成当前事实）。
function 目击当前线(派) {
  const 状 = (派 && typeof 派 === 'object') ? 派.时间线状态 : null;
  if (状 == null) return 1;
  if (typeof 状 !== 'object' || Array.isArray(状)) return null;
  if (!Object.prototype.hasOwnProperty.call(状, '当前序号')) return 1;
  return 目击读线(状.当前序号);
}
function 目击现标记(记录) {
  return {
    ID: 目击记录字段(记录, '证据ID'),
    线: 目击读线(记录 ? 记录.证据时间线序号 : null),
    时刻: 目击记录字段(记录, '证据记录时刻'),
  };
}
function 目击写标记(记录, 标记) {
  if (标记.ID) 记录.证据ID = 标记.ID; else delete 记录.证据ID;
  记录.证据时间线序号 = (标记.线 == null) ? null : 标记.线;
  if (标记.时刻) 记录.证据记录时刻 = 标记.时刻; else delete 记录.证据记录时刻;
}
// 继承基线那份标记：ID 一律取基线（附带伪标记不得覆盖）；线号与时刻基线有值才覆盖，否则保留现值（不擦）
function 目击继承标记(记录, 基标) {
  记录.证据ID = 基标.ID;
  if (基标.线 != null) 记录.证据时间线序号 = 基标.线;
  else if (!('证据时间线序号' in 记录)) 记录.证据时间线序号 = null;
  if (基标.时刻) 记录.证据记录时刻 = 基标.时刻;
}
// 当前楼页身份＝最后一个非 system 楼的楼号 + 该楼滑动页（与「跨楼时间单调防御」同一取法：直读 SillyTavern.getContext().chat）
function 目击楼页身份() {
  try {
    const ctx = (typeof SillyTavern !== 'undefined' && SillyTavern && SillyTavern.getContext) ? SillyTavern.getContext() : null;
    if (!ctx || !Array.isArray(ctx.chat)) return '';
    let 末 = -1;
    for (let k = ctx.chat.length - 1; k >= 0; k--) { const m = ctx.chat[k]; if (m && !m.is_system) { 末 = k; break; } }
    if (末 < 0) return '';
    const 页原 = Number(ctx.chat[末].swipe_id ?? 0);
    return 末 + '#' + (Number.isInteger(页原) && 页原 >= 0 ? 页原 : 0);
  } catch (e) { return ''; }
}
// 造稳定身份：在预占集合里逐个取未被占用的序号（避免与既有身份或同批新身份冲突）
function 目击造身份(线段, 记录, 时刻, 楼页, 已占) {
  const 线 = (typeof 线段 === 'number' && Number.isFinite(线段)) ? String(线段) : 'X';
  const 短 = 目击短指纹(目击内容指纹(记录) + '\u0001' + String(时刻 || '') + '\u0001' + String(楼页 || '') + '\u0001' + 线);
  let 序 = 1;
  let 候选 = 'Z' + 线 + '-' + 短 + '-' + 序;
  while (已占 && 已占.has(候选)) { 序 += 1; 候选 = 'Z' + 线 + '-' + 短 + '-' + 序; }
  if (已占) 已占.add(候选);
  return 候选;
}
function 标记主角目击记录(数据, 旧数据) {
  try {
    const 顶层 = 数据 && 数据.顶层;
    const 派 = 顶层 && 顶层._派生;
    const 新 = (派 && Array.isArray(派.主角目击记录)) ? 派.主角目击记录 : null;
    if (!新 || !新.length) return;
    let 可用 = 0;
    新.forEach(记录 => { if (记录 && typeof 记录 === 'object' && !Array.isArray(记录)) 可用 += 1; });
    if (!可用) return;
    const 旧派 = 旧数据 && 旧数据.顶层 && 旧数据.顶层._派生;
    const 基线 = (旧派 && Array.isArray(旧派.主角目击记录)) ? 旧派.主角目击记录 : null; // null＝无可靠基线（缺失/非数组）
    const 线号 = 目击当前线(派); // 三态：时间线状态整体缺失/显式 null ⇒ 初线 1；状态在但号不可证（含显式 null）⇒ null（未知，不伪造 1）；首次回归的线号由死亡脚本分配，本脚本不推断
    const 时刻 = (顶层.时间 == null) ? '' : String(顶层.时间).trim(); // 脚本侧权威结算时刻（时间钳制之后）
    const 楼页 = 目击楼页身份();
    const 槽们 = (基线 || []).map(记录 => ({ 键: 目击匹配键(记录), 指纹: 目击内容指纹(记录), 标记: 目击现标记(记录), 用: false }));
    const 按键 = new Map();
    槽们.forEach(槽 => { if (!按键.has(槽.键)) 按键.set(槽.键, []); 按键.get(槽.键).push(槽); });
    const 归属 = new Array(新.length).fill(null); // { 继承 } / null＝待判定
    // ① 全局按基线 ID 认领：业务字段可改，身份不可改
    for (let i = 0; i < 新.length; i++) {
      const 记录 = 新[i];
      if (!记录 || typeof 记录 !== 'object' || Array.isArray(记录)) continue;
      const ID = 目击现标记(记录).ID;
      if (!ID) continue;
      const 命中 = 槽们.find(槽 => !槽.用 && 槽.标记.ID === ID);
      if (命中) { 命中.用 = true; 归属[i] = { 继承: 命中.标记 }; }
    }
    // ② 无 ID 多重集匹配：先同键同内容，再同键任意一份
    const 组内 = 记录 => (按键.get(目击匹配键(记录)) || []);
    for (const 按内容 of [true, false]) {
      for (let i = 0; i < 新.length; i++) {
        const 记录 = 新[i];
        if (!记录 || typeof 记录 !== 'object' || Array.isArray(记录) || 归属[i]) continue;
        const 指纹 = 目击内容指纹(记录);
        const 命中 = 按内容 ? 组内(记录).find(槽 => !槽.用 && 槽.指纹 === 指纹) : 组内(记录).find(槽 => !槽.用);
        if (命中) { 命中.用 = true; 归属[i] = { 继承: 命中.标记 }; }
      }
    }
    // ③ 剩余：能证明新增才标当前线，否则归未知
    const 未认领 = 槽们.filter(槽 => !槽.用).length;
    const 可证新增 = !!基线 && !本轮目击被补投影回填 && 未认领 === 0;
    // 预占：全部继承身份 + 归未知但已带标记的现存身份
    const 已占 = new Set();
    for (let i = 0; i < 新.length; i++) {
      const 记录 = 新[i];
      if (!记录 || typeof 记录 !== 'object' || Array.isArray(记录)) continue;
      const 定 = 归属[i];
      if (定 && 定.继承.ID) 已占.add(定.继承.ID);
      else if (!定) { const 现 = 目击现标记(记录); if (现.ID) 已占.add(现.ID); }
    }
    for (let i = 0; i < 新.length; i++) {
      const 记录 = 新[i];
      if (!记录 || typeof 记录 !== 'object' || Array.isArray(记录)) continue;
      const 定 = 归属[i];
      if (定) {
        // 既有记录：基线那份有标记就继承（不擦不改），没有标记则只补稳定身份
        if (定.继承.ID) 目击继承标记(记录, 定.继承);
        else if (!目击现标记(记录).ID) 目击写标记(记录, { ID: 目击造身份(null, 记录, 时刻, 楼页, 已占), 线: null, 时刻: '' });
      } else if (可证新增) {
        // 本轮真实追加：标当前线号与权威结算时刻（附带伪标记一律重造，不作来源）
        目击写标记(记录, { ID: 目击造身份(线号, 记录, 时刻, 楼页, 已占), 线: 线号, 时刻 });
      } else if (!目击现标记(记录).ID) {
        // 无从证明新增：只给稳定身份；已有标记视为脚本持久身份，原样保留
        目击写标记(记录, { ID: 目击造身份(null, 记录, 时刻, 楼页, 已占), 线: null, 时刻: '' });
      }
    }
  } catch (e) { console.warn('[冷代码] 目击记录标记异常：' + ((e && e.message) || e)); }
}
// 敌人遭遇证据（脚本唯一维护）：本轮可证的「新入战场实体」与「权威死亡转变」两类事件。
// 铸造只在主处理器末端（敌人证据铸造阶段）发生：现场补丁已落进载荷、时间钳制与战场结算已完成，事实/写入时刻＝钳后权威时刻。
// 只采信 old/new 与已核聊天、已核楼页、时间线、钳后时刻共同证明的事件：旧表存在不产生事件；old 不可用、
// 未知/异线、旧侧可证为基线覆盖产物、归属（聊天/楼页）读不到时一律不采信（记 敌人遭遇证据未采纳 供诊断）；
// 模型申报（存活状态/已离场/战斗中）不参与判定。超字段上限的地点/名称不裁断：整值写入证据，由消费端按上限整字段拒绝。
// 记录形态 { 事件ID, 聊天, 楼页, 敌ID, 敌人名称, 类型:'遭遇'|'死亡', 时间线序号, 事实时刻, 地点, 写入时刻 }；
// 身份＝已核聊天+已核楼页+敌ID+类型+事实时刻+线号，事件ID 无随机成分：同事件重放复现同一身份，同刻另一有效楼页＝另一轮真实遭遇。
function 敌表归一(表) {
  const 出 = {};
  if (Array.isArray(表)) { 表.forEach((v, i) => { if (v && typeof v === 'object') 出[String(v.敌人ID || v.ID || i)] = v; }); return 出; }
  if (表 && typeof 表 === 'object') for (const [k, v] of Object.entries(表)) { if (v && typeof v === 'object') 出[String(k)] = v; }
  return 出;
}
function 敌生命(敌) { return String((敌 && 敌.敌人生命状态) || '').trim(); }
function 记敌人证据未采纳(派, 原因) {
  try { 派.敌人遭遇证据未采纳 = { 原因: String(原因).slice(0, 60), 时间: String(派?.时间 || '').slice(0, 30) }; } catch (e) { }
}
// 线号可证（与目击证据线号、手机 读线号、死亡回归 合法线号 统一口径）：显式 0 是有效线号；
// 只认 number 的安全非负整数 或 **纯数字串**（trim 后 /^\d+$/）——布尔/空串/容器/小数/负数/超精度(1e30)/
// 十六进制与指数写法(0x1、1e0)/全角数字一律未知（安全整数闸防 +1 后不可区分，不折算 0）。
function 敌证线号(值) {
  let n = null;
  if (typeof 值 === 'number') n = 值;
  else if (typeof 值 === 'string') { const s = 值.trim(); if (!/^\d+$/.test(s)) return null; n = Number(s); }
  else return null; // Number(true)===1、Number([])===0：布尔/容器不得冒充有效线
  return (Number.isSafeInteger(n) && n >= 0) ? n : null;
}
// 当前线号三态（敌情/票据/敌档口径，与手机 目击线号、死亡回归 死亡读线三态 同一判据）：
//   状态整体缺失或显式 null → 初线 1（正常新档：两侧都是 1 ⇒ 同线判定可正常工作）；
//   普通对象但缺 当前序号 键 → 1（schema 默认值）；键在但号不可证（含显式 null）→ null（未知：不虚造票据/不误判同线）；
//   非法状态形状（字符串/数字/布尔/数组等）→ null（不当初线）。
function 敌证当前线(状) {
  if (状 === null || 状 === undefined) return 1;
  if (typeof 状 !== 'object' || Array.isArray(状)) return null;
  if (!Object.prototype.hasOwnProperty.call(状, '当前序号')) return 1;
  return 敌证线号(状.当前序号);
}
// 时刻可证（严格日期回验）：先按字段取值，再用同一组字段重建并逐字段回验。
// Date.parse 会把 2025-02-30 规范到 3 月，此类越界时刻不得当作可核证据（回验不过＝不可证，宁缺）。
function 敌证时刻(串) {
  const s = String(串 == null ? '' : 串).trim();
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
  if (!m) return null;
  const 年 = Number(m[1]), 月 = Number(m[2]), 日 = Number(m[3]), 时 = Number(m[4] || 0), 分 = Number(m[5] || 0), 秒 = Number(m[6] || 0);
  if (月 < 1 || 月 > 12 || 日 < 1 || 日 > 31 || 时 > 23 || 分 > 59 || 秒 > 59) return null;
  const d = new Date(年, 月 - 1, 日, 时, 分, 秒);
  const t = d.getTime();
  if (!Number.isFinite(t)) return null;
  if (d.getFullYear() !== 年 || d.getMonth() !== 月 - 1 || d.getDate() !== 日 || d.getHours() !== 时 || d.getMinutes() !== 分 || d.getSeconds() !== 秒) return null;
  return t;
}
// 事件身份 = 已核聊天 + 已核楼页 + 敌ID + 类型 + 事实时刻 + 线号；任一项证不出即不铸（缺归属不虚铸确定事件）。
// 同一事件重放（同聊天/同楼页/同敌/同类型/同时刻/同线）＝同一身份，被去重挡下；
// 同敌同刻但另一有效楼页（重roll 出另一楼页、另一楼）＝另一轮真实遭遇，另铸一条，不合并。
function 敌证据键(聊天, 楼页, 敌ID, 类型, 时刻, 线) { return [聊天, 楼页, 敌ID, 类型, 时刻, String(线)].join('\u0001'); }
// 存量记录的身份键（旧格式记录缺 聊天/楼页 时键不同于新格式：既不会被去重命中，也会最先被裁）
function 敌证据存键(x) { return 敌证据键(String((x && x.聊天) || ''), String((x && x.楼页) || ''), String((x && x.敌ID) || ''), String((x && x.类型) || ''), String((x && x.事实时刻) || ''), 敌证线号(x && x.时间线序号)); }
// 本轮归属（已核）：聊天标识。读不到/为空＝不可证，不铸事件也不刷新。
function 敌证聊天() {
  try {
    const ctx = (typeof SillyTavern !== 'undefined' && SillyTavern && SillyTavern.getContext) ? SillyTavern.getContext() : null;
    if (!ctx) return '';
    const id = (typeof ctx.getCurrentChatId === 'function') ? ctx.getCurrentChatId() : ((ctx.chatId === undefined) ? null : ctx.chatId);
    return (id === null || id === undefined) ? '' : String(id).trim();
  } catch (e) { return ''; }
}
// 铸造完成票据（内存态、随实例存续；手机侧经桥现取，用于判「本轮铸造阶段是否完成」）
let 敌证据铸造状态 = null;
function 标记敌人遭遇证据(数据, 旧数据) {
  try {
    const 顶 = 数据 && 数据.顶层; const 派 = 顶 && 顶._派生;
    if (!派 || typeof 派 !== 'object') return;
    const 新表 = 敌表归一(数据?.敌人?.人类敌人);
    if (!Object.keys(新表).length) { if (派.敌人遭遇证据未采纳) delete 派.敌人遭遇证据未采纳; return; }
    const 线 = 敌证当前线(派.时间线状态);
    const 旧顶 = (旧数据 && typeof 旧数据 === 'object') ? 旧数据.顶层 : null;
    const 旧派 = 旧顶 && 旧顶._派生;
    const 旧线 = 敌证当前线(旧派 ? 旧派.时间线状态 : null);
    if (!旧数据 || !旧顶 || !旧派) return 记敌人证据未采纳(派, '无宿主上一楼变量：本轮新增不可证');
    if (基线样(旧数据)) return 记敌人证据未采纳(派, '上一楼可证为基线覆盖产物：不采用表差');
    if (线 === null || 旧线 === null || 线 !== 旧线) return 记敌人证据未采纳(派, '两侧时间线号不可证或不同线：不采用表差');
    const 旧表原始 = (旧数据.敌人 && typeof 旧数据.敌人 === 'object') ? 旧数据.敌人.人类敌人 : null;
    if (!旧表原始 || typeof 旧表原始 !== 'object' || Array.isArray(旧表原始)) return 记敌人证据未采纳(派, '旧敌表缺失或非对象：不可当作可靠空表');
    const 旧表 = 敌表归一(旧表原始);
    const 时刻 = String(顶.时间 == null ? '' : 顶.时间).trim();
    if (!时刻 || 敌证时刻(时刻) === null) return 记敌人证据未采纳(派, '本轮事实时刻缺失、不可解析或越界：不铸事件');
    const 楼页 = 目击楼页身份();
    const 聊天 = 敌证聊天();
    if (!聊天 || !楼页) return 记敌人证据未采纳(派, '本轮归属不可证（聊天/楼页）：不铸确定事件');
    const 地点 = String(顶.地点 == null ? '' : 顶.地点).trim(); // 不裁断：超字段上限的整值由消费端整字段拒绝并保留原值（不用截断建立事实）
    const 事件 = [];
    for (const [id, 敌] of Object.entries(新表)) {
      const 旧敌 = 旧表[id];
      if (!旧敌) { 事件.push({ 敌ID: id, 敌人名称: String(敌.敌人名称 || '').trim(), 类型: '遭遇' }); continue; }
      const 旧活 = 敌生命(旧敌);
      if (旧活 && 旧活 !== '死亡' && 敌生命(敌) === '死亡') 事件.push({ 敌ID: id, 敌人名称: String(敌.敌人名称 || 旧敌.敌人名称 || '').trim(), 类型: '死亡' });   // 只认可证的旧非死亡→新死亡转变
    }
    const 存 = Array.isArray(派.敌人遭遇证据) ? 派.敌人遭遇证据.filter(x => x && typeof x === 'object') : [];
    const 省略旧 = (派.敌人遭遇证据省略 && typeof 派.敌人遭遇证据省略 === 'object') ? 派.敌人遭遇证据省略 : null;
    const 已裁 = new Set((省略旧 && Array.isArray(省略旧.已裁指纹) ? 省略旧.已裁指纹 : []).map(String));
    const 已占 = new Set(存.map(x => String(x.事件ID || '')).filter(Boolean));
    const 本批 = new Set();
    let 新增 = 0;
    for (const e of 事件) {
      const 键 = 敌证据键(聊天, 楼页, e.敌ID, e.类型, 时刻, 线);
      if (本批.has(键)) continue;
      本批.add(键);
      if (已裁.has(键)) continue;   // 历史裁剪后重放：不新铸、也不重复记省略
      if (存.some(x => 敌证据存键(x) === 键)) continue;
      let 序 = 1;
      const 短 = 目击短指纹([聊天, 楼页, e.敌ID, e.类型, 时刻, String(线)].join('\u0001'));
      let ID = 'E' + 线 + '-' + 短 + '-' + 序;
      while (已占.has(ID)) { 序 += 1; ID = 'E' + 线 + '-' + 短 + '-' + 序; }
      已占.add(ID);
      存.push({ 事件ID: ID, 聊天: 聊天, 楼页: 楼页, 敌ID: e.敌ID, 敌人名称: e.敌人名称, 类型: e.类型, 时间线序号: 线, 事实时刻: 时刻, 地点: 地点, 写入时刻: 时刻 });
      新增 += 1;
    }
    if (新增) {
      // 容量：只裁历史（非本批事件）；本批新证据一律先可消费（全是本批时允许超上限，宁超不丢本轮新证）
      const 上限 = 300;   // 非玩法实体上限，只是历史保留窗口
      while (存.length > 上限) {
        const 剪 = 存.findIndex(x => !本批.has(敌证据存键(x)));
        if (剪 < 0) break;
        const 裁 = 存.splice(剪, 1)[0];
        const 键 = 敌证据存键(裁);
        if (!已裁.has(键)) {
          已裁.add(键);
          const 省 = (派.敌人遭遇证据省略 && typeof 派.敌人遭遇证据省略 === 'object') ? 派.敌人遭遇证据省略 : (派.敌人遭遇证据省略 = {});
          省.累计 = Number(省.累计 || 0) + 1;
          省.最近 = String(裁.事实时刻 || 省.最近 || '');
          const 列 = Array.isArray(省.已裁指纹) ? 省.已裁指纹 : (省.已裁指纹 = []);
          列.push(键);
          if (列.length > 200) 列.splice(0, 列.length - 200);
        }
      }
      派.敌人遭遇证据 = 存;
      delete 派.敌人遭遇证据未采纳;
    } else if (!存.length) 派.敌人遭遇证据 = 存;
  } catch (e) { console.warn('[冷代码] 敌人遭遇证据异常：' + ((e && e.message) || e)); }
}
// 敌表铸造指纹（与 _小手机.js 敌表指纹 同算法）：只盖铸造差异所依赖的字段（敌ID 集合 + 敌人名称 + 敌人生命状态）。
// 用途＝证明「当前敌表仍是该轮铸造时的敌表」：新更新改了敌表而尚未铸造时指纹必然不匹配。
function 敌表指纹(数据) {
  try {
    const 表 = 敌表归一(数据?.敌人?.人类敌人);
    const 段 = Object.keys(表).sort().map((id) => [id, String(表[id]?.敌人名称 || ''), String(表[id]?.敌人生命状态 || '')].join('\u0002'));
    return 段.length ? 目击短指纹(段.join('\u0001')) : '空';
  } catch (e) { return ''; }
}
// 实例短号（本实例令牌的短指纹）：票据与数据标记都带它 ⇒ 热替换后旧标记/旧票据不能靠轮次撞号复用。
function 实例短号() { return 目击短指纹(String(本实例令牌 || '')); }
// 证据输入签名（与 _小手机.js 证据输入签名 同算法）：覆盖消费端真正读取的全部证据输入——
//   敌表（id/名称/生命状态）、主角目击记录（对象/名称/值/时间/来源/置信度/证据ID/线号/记录时刻）、
//   敌人遭遇证据（含 聊天/楼页/线 归属）、当前线号与权威时刻。不含玩家只读的错误回执类字段，也不含本标记自身（不递归）。
//   输出是短指纹（存储不增加 token 量级）；输入本身有界（目击记录有滚动上限、台账 300 上限）。
function 证据输入签名(数据) {
  try {
    const 派 = (数据 && 数据.顶层 && 数据.顶层._派生) || {};
    const 段 = ['E\u0002' + 敌表指纹(数据)];
    段.push('L\u0002' + String(敌证当前线(派.时间线状态)));
    段.push('T\u0002' + String(数据 && 数据.顶层 && 数据.顶层.时间 != null ? 数据.顶层.时间 : '').trim());
    for (const x of (Array.isArray(派.主角目击记录) ? 派.主角目击记录 : [])) {
      if (!x || typeof x !== 'object') { 段.push('W\u0002-'); continue; }
      段.push('W\u0002' + [x.对象, x.名称, x.值, x.时间, x.来源, x.置信度, x.证据ID, x.证据时间线序号, x.证据记录时刻].map((v) => String(v == null ? '' : v)).join('\u0003'));
    }
    for (const x of (Array.isArray(派.敌人遭遇证据) ? 派.敌人遭遇证据 : [])) {
      if (!x || typeof x !== 'object') { 段.push('D\u0002-'); continue; }
      段.push('D\u0002' + [x.事件ID, x.聊天, x.楼页, x.敌ID, x.类型, x.时间线序号, x.事实时刻, x.地点, x.写入时刻].map((v) => String(v == null ? '' : v)).join('\u0003'));
    }
    return 目击短指纹(段.join('\u0001')) || '空';
  } catch (e) { return ''; }
}
// 每轮开始（主处理器入口即调用）：把上一轮的铸造票据标成「进行中」并推进轮次，开始身份供诊断。
// 数据侧的「已铸」标记由铸造阶段写入；本轮未完成前不写标记（手机侧因此不消费证据）。
function 敌证据轮开始(数据) {
  try {
    const 顶 = 数据 && 数据.顶层;
    const 派 = 顶 && 顶._派生;
    if (!派 || typeof 派 !== 'object') return;
    const 身份 = { 聊天: 敌证聊天(), 楼页: 目击楼页身份(), 线: 敌证当前线(派.时间线状态), 时刻: String(顶.时间 == null ? '' : 顶.时间).trim() };
    敌证据铸造状态 = {
      轮次: (敌证据铸造状态 && Number(敌证据铸造状态.轮次) || 0) + 1,
      阶段: '进行中', 聊天: 身份.聊天, 楼页: 身份.楼页, 线: 身份.线, 时刻: 身份.时刻,
      结果: '', 敌表指纹: '', 实例: 实例短号(), 证据签名: '', 开始: 身份,
    };
  } catch (e) { /* 票据失败不影响主链路 */ }
}
// 铸造阶段（唯一铸造点，位于冷主处理器末端：现场补丁、时间钳制、战场结算之后）。
// 阶段完成与否与「是否铸出事件」分开记：票据只证「本轮已走过铸造阶段」及其身份（已核聊天/楼页/线号/钳后时刻）。
// 手机侧经桥 敌证据铸造状态 现取本票据判阶段；票据是内存态，随实例存续，不落盘、不进 schema。
function 敌人证据铸造阶段(数据, 旧数据) {
  let 票 = null;
  let 前 = 0, 后 = 0;
  try {
    const 顶 = 数据 && 数据.顶层;
    const 派0 = 顶 && 顶._派生;
    if (派0 && typeof 派0 === 'object') {
      票 = { 聊天: 敌证聊天(), 楼页: 目击楼页身份(), 线: 敌证当前线(派0.时间线状态), 时刻: String(顶.时间 == null ? '' : 顶.时间).trim() };
      前 = Array.isArray(派0.敌人遭遇证据) ? 派0.敌人遭遇证据.length : 0;
    }
    try { 标记敌人遭遇证据(数据, 旧数据); } catch (e) { console.warn('[冷代码] 敌人遭遇证据铸造异常：' + ((e && e.message) || e)); }
    const 派1 = 数据 && 数据.顶层 && 数据.顶层._派生;
    if (派1 && typeof 派1 === 'object') 后 = Array.isArray(派1.敌人遭遇证据) ? 派1.敌人遭遇证据.length : 0;
  } catch (e) { console.warn('[冷代码] 敌人遭遇证据阶段异常：' + ((e && e.message) || e)); }
  try {
    const 派2 = 数据 && 数据.顶层 && 数据.顶层._派生;
    const 轮 = (敌证据铸造状态 && Number(敌证据铸造状态.轮次) || 0) + (敌证据铸造状态 ? 0 : 1);
    const 指纹 = 敌表指纹(数据);
    const 签名 = 证据输入签名(数据);   // 铸造完成后的证据输入快照（含目击记录与台账；不含档案/回执/本标记）
    const 实例 = 实例短号();
    // 数据侧标记＝「本数据已走过这一轮铸造阶段」的唯一证明（随数据持久化，klona 快照同样有效）
    if (派2 && typeof 派2 === 'object') {
      if (票 && 票.聊天 && 票.楼页) 派2.敌人证据铸造轮 = { 轮次: 轮, 聊天: 票.聊天, 楼页: 票.楼页, 线: 票.线, 时刻: 票.时刻, 敌表指纹: 指纹, 实例: 实例, 证据签名: 签名 };
      else delete 派2.敌人证据铸造轮; // 归属不可证：不写标记（手机侧不当已铸）
    }
    敌证据铸造状态 = {
      轮次: 轮, 阶段: '已完成',
      聊天: 票 ? 票.聊天 : '', 楼页: 票 ? 票.楼页 : '', 线: 票 ? 票.线 : null, 时刻: 票 ? 票.时刻 : '',
      结果: (派2 && 派2.敌人遭遇证据未采纳) ? '未采纳' : (后 > 前 ? '已铸' : '无新事件'),
      敌表指纹: 指纹, 实例: 实例, 证据签名: 签名,
      开始: (敌证据铸造状态 && 敌证据铸造状态.开始) || null,
    };
  } catch (e) { /* 票据失败不影响已铸结果 */ }
}
// 时间下界（跨楼单调）：本轮 顶层.时间 的允许最小值，同时服务轮首钳制与收尾兜底（单一判据）。
// 来源：①事件第二参数＝上一真实楼变量（平台按当前楼之前最后一个同时具备 stat_data 与 schema 的楼层取变量，
//   脚本插入的回归标记楼（is_system，携恢复态且带 楼层已展开）也在其内，死亡回归后的恢复态因此天然成为新基准）；
//   该来源可证为 [initvar]+schema 基线覆盖产物（基线样）时不再作时间依据——基线时间不是当前世界线的事实。
// ②事件源缺失或可证为基线覆盖时回落宿主上一楼，候选必须**正向证明**同一时间线：两侧 时间线状态.当前序号 都是
//   正整数且相等（缺失/null/0/非整数一律不可放行）；最近恢复标记只作额外位置限制，不足以单独证明同线。
//   基线覆盖分支还要求候选是已处理权威楼（_派生.楼层已展开===true）且比基线时间更新；证不出则下界空（保守不钳制）。
// 回归轮不设下界（时间回退是设计行为）；取不到下界返回空串（fail-open）。
// 时间下界候选线号：保持既有「必须正整数（0 不接宿主下界）」限制，只收严取值口径——
// 只认 number 的安全整数 或 纯数字串；0/负/小数/超精度/0x1/1e0/布尔/容器一律 null（不接宿主下界）。
const 正线号 = (v) => { const n = 敌证线号(v); return (n != null && n > 0) ? n : null; };
// 宿主上一楼＝本轮之前最近一个非 system 楼：守 swipe、守最近恢复标记；只读，不写。
function 宿主上楼层() {
  try {
    const ctx = (typeof SillyTavern !== "undefined" && SillyTavern && SillyTavern.getContext) ? SillyTavern.getContext() : null;
    if (!ctx || !Array.isArray(ctx.chat)) return null;
    let 末 = -1, 前 = -1, 标 = -1;
    for (let k = ctx.chat.length - 1; k >= 0; k--) {
      const m = ctx.chat[k]; if (!m) continue;
      if (标 < 0 && m.extra && m.extra.回归存档点 === true) 标 = k; // 最近一次恢复标记：其后的楼层才可能属当前线
      if (!m.is_system) { if (末 < 0) 末 = k; else if (前 < 0) 前 = k; } // 从末尾回溯：第一个非 system 楼＝末，其前一个＝前
    }
    if (前 < 0 || (标 >= 0 && 前 <= 标)) return null; // 候选跨过最近恢复标记（或本聊天无前楼）→ 不可用
    const mv = ctx.chat[前].variables;
    // 重roll页字段＝swipe_id（消息对象没有 swipe；TH variables.ts 同样按 variables[swipe_id ?? 0] 取变量）；缺值/非法时退回第 0 页（保持旧行为）
    const 前一页原 = Number(ctx.chat[前].swipe_id ?? 0);
    const 前一页 = Number.isInteger(前一页原) && 前一页原 >= 0 ? 前一页原 : 0;
    const sv = mv && mv[String(前一页)];
    const 候选顶 = sv && sv.stat_data && sv.stat_data.顶层;
    const 时 = String((候选顶 && 候选顶.时间) || "");
    if (!时) return null;
    const 候选派 = (候选顶 && 候选顶._派生) || null;
    return { 时, 线: 正线号(候选派 ? 候选派.时间线状态?.当前序号 : null), 已处理: !!(候选派 && 候选派.楼层已展开 === true) };
  } catch (e) { return null; }
}
function 时间下界(数据, 旧数据, 顶) {
  const 回归 = (Number(数据?.主角?.死亡次数 || 0) > Number(旧数据?.主角?.死亡次数 || 0)) || 顶?.死亡回归系统?.回归中 === true;
  if (回归) return { 下界: "", 来源: "", 回归: true };
  const 旧顶 = (旧数据 && typeof 旧数据 === "object") ? 旧数据.顶层 : null;
  const 事件时 = String((旧顶 && 旧顶.时间) || "");
  // 宿主读楼（只读、守 swipe 与最近恢复标记）只在兜底分支才现取：事件源可证已处理时零额外扫描
  const 宿读取 = () => {
    const 宿 = 宿主上楼层();
    const 当前线 = 正线号(数据?.顶层?._派生?.时间线状态?.当前序号);
    return { 宿, 同线已证: !!(宿 && 宿.线 !== null && 当前线 !== null && 宿.线 === 当前线) };
  };
  if (事件时) {
    // 可证已处理动态态（非基线覆盖产物）＝第一依据：宿主旧死亡线更晚也不上钳（不读宿主）
    if (!基线样(旧数据)) return { 下界: 事件时, 来源: "事件前变量（上一真实楼）", 回归: false };
    // 事件源可证为基线覆盖：只有「可证同线的已处理权威楼」且比基线时间更新时才改用它的时间
    const { 宿, 同线已证 } = 宿读取();
    if (同线已证 && 宿.已处理 && minutesBetween(宿.时, 事件时) > 0) return { 下界: 宿.时, 来源: "宿主已处理同线楼（晚于基线）", 回归: false };
    return { 下界: "", 来源: "", 回归: false };
  }
  const { 宿, 同线已证 } = 宿读取();
  if (同线已证) return { 下界: 宿.时, 来源: "宿主上一楼（同线已证）", 回归: false };
  return { 下界: "", 来源: "", 回归: false };
}
/* ---------- 登场人物卡片身份补铸（脚本拥有、确定性；模型通道补写的卡与旧卡在此获得稳定身份） ---------- */
/** 脚本铸造的卡片身份形（与 现场变量解析 同形）：C 现场建立 / B 脚本补铸 ＝ <字母><线号|X>F<楼号|X>P<页号>N<序号> */
const 卡片身份形 = /^[CB](?:[0-9]+|X)H(?:[0-9a-z]{1,8}|X)F(?:[0-9]+|X)P(?:[0-9]+|X)N[0-9]{1,4}$/;
const 卡片名归一 = v => String(v == null ? '' : v).replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, '').trim();
/** 非负整数（数值/纯数字串）：空串、null、布尔、容器、负数、小数、非数字串、超精度/溢出（非安全整数）一律 null
 *  （未知；不得当成 0，也不得把 0x1/1e0/全角 之类当数字）。与 敌证线号 同一口径，仅额外要求 >0 由调用方判定。 */
function 卡片非负整数(v) {
  let n = null;
  if (typeof v === 'number') n = v;
  else if (typeof v === 'string') { const t = v.trim(); if (!/^\d+$/.test(t)) return null; n = Number(t); }
  else return null;
  return (Number.isSafeInteger(n) && n >= 0) ? n : null;
}
/** 聊天短哈希（已核聊天的确定性指纹；不可证时 'X'） */
function 卡片聊天哈希(聊天) {
  const s = String(聊天 == null ? '' : 聊天).trim();
  if (!s) return 'X';
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(-6);
}
/** 已核聊天标识：ctx.getCurrentChatId() 优先，其次 ctx.chatId；都取不到 → ''（坐标记 X，不猜） */
function 卡片聊天标识() {
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const a = (ctx && typeof ctx.getCurrentChatId === 'function') ? ctx.getCurrentChatId() : null;
    const b = (ctx && ctx.chatId != null && String(ctx.chatId) !== '') ? ctx.chatId : null;
    const id = (a != null && String(a) !== '') ? a : b;
    return id == null ? '' : String(id);
  } catch (e) { return ''; }
}
/** 数据当前线号（目击归属口径，三态；与现场解析 目击线、手机 目击线号、死亡回归 同一判据，不得用事务口径的 0 回退）：
 *  ① 数据/派生不可得 → 1（首线兼容：与 schema 时间线状态 缺省同口径）；② 时间线状态整体缺失或显式 null → 1；
 *  ③ 普通对象但缺 当前序号 键 → 1（schema 默认值）；④ 键在但号不可证（含显式 null/布尔/空串/小数/负数/超精度）→ null；
 *  ⑤ 非法状态形状（字符串/数字/布尔/数组）→ null —— 形状非法**不当初线**，不知道线就不假造已证线。 */
function 卡片目击线(数据) {
  try {
    const 派生 = 数据 && 数据.顶层 && 数据.顶层._派生;
    if (!派生 || typeof 派生 !== 'object') return 1;
    return 敌证当前线(派生.时间线状态);
  } catch (e) { return null; }
}
/** 补铸坐标＝最后一个非 system 楼与它的滑动页（读不到记 X／0，不猜） */
/** 补铸坐标＝已核聊天哈希 ＋ 最后一个非 system 楼与它的滑动页（页号缺省才是合法 0；非法/读不到记 X） */
function 卡片坐标() {
  const 聊天 = 卡片聊天哈希(卡片聊天标识());
  let 楼 = 'X', 页 = 'X';
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const chat = (ctx && Array.isArray(ctx.chat)) ? ctx.chat : null;
    if (chat) {
      let 末 = -1;
      for (let i = chat.length - 1; i >= 0; i--) { const m = chat[i]; if (m && m.is_system !== true) { 末 = i; break; } }
      if (末 >= 0) {
        楼 = String(末);
        const m = chat[末];
        const 原 = m ? m.swipe_id : undefined;
        const 页v = (原 === undefined || 原 === null) ? 0 : 卡片非负整数(原);
        页 = (页v == null) ? 'X' : String(页v);
      }
    }
  } catch (e) { /* 读不到：记 X */ }
  return { 聊天: 聊天, 楼: 楼, 页: 页 };
}
/** 身份预占：本批卡数组里已有的脚本身份 ＋ 相遇表已用键（被裁掉的身份不得复用给另一个人） */
function 卡片已用身份(数据) {
  const 用 = new Set();
  try {
    const 卡们 = (数据 && 数据.角色 && Array.isArray(数据.角色.登场人物卡片)) ? 数据.角色.登场人物卡片 : [];
    for (const 卡 of 卡们) { const 身 = String((卡 && 卡._身份) || '').trim(); if (卡片身份形.test(身)) 用.add(身); }
  } catch (e) { /* 忽略 */ }
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const 块 = ctx && ctx.chatMetadata ? ctx.chatMetadata['现场块状态'] : null;
    const 表 = 块 ? 块.相遇 : null;
    if (表 && typeof 表 === 'object') for (const k of Object.keys(表)) { const s = String(k).trim(); if (卡片身份形.test(s)) 用.add(s); }
  } catch (e) { /* 忽略 */ }
  return 用;
}
/** 补铸：给缺身份的卡片补脚本身份。可证新增（旧数组可读且同名未标识条目已扣完配额）＝按当前线＋本楼页坐标铸；
 *  证明不了新增（旧数组缺失/仍有同名未标识存量/无识别名）＝只铸「未知归属」身份（线号 X、坐标 X），不把相遇染成当前线。
 *  幂等：已有合法身份一律不动；不得按数组下标把旧身份贴给新卡（本函数从不下标配对）。 */
/** 卡片自身内容签名（去脚本身份；用于多重集佐证「可证新增」） */
function 卡片签名(卡) {
  const 出 = {};
  for (const k of Object.keys(卡 || {}).sort()) { if (k === '_身份') continue; 出[k] = 卡[k]; }
  try { return JSON.stringify(出); } catch (e) { return ''; }
}
/** 补铸：给缺身份的卡片补脚本身份。
 *  可证新增＝旧数组可读 ∧ 旧数组全部已带身份 ∧ 该卡完整内容签名在旧数组多重集里已无剩余配额（已带身份的新卡优先扣配额）；
 *  其余（旧数组缺失 / 旧数组仍有未标识卡 / 签名在旧数组中仍有存量）＝只铸「未知归属」身份（线号 X、坐标 X），不冒充当前线。
 *  幂等：已有合法身份一律不动；从不按下标配对；序号上限 9999，耗尽时告警并留待下一轮（不静默弃卡）。 */
function 补铸卡片身份(数据, 旧数据) {
  try {
    const 角 = 数据 && 数据.角色;
    if (!角 || typeof 角 !== 'object') return 0;
    const 卡们 = Array.isArray(角.登场人物卡片) ? 角.登场人物卡片 : null;
    if (!卡们 || !卡们.length) return 0;
    const 已用 = 卡片已用身份(数据);
    const 旧表 = new Map();
    let 旧可读 = false, 旧全带身份 = true;
    const 旧卡们 = (旧数据 && 旧数据.角色) ? 旧数据.角色.登场人物卡片 : null;
    if (Array.isArray(旧卡们)) {
      旧可读 = true;
      for (const 卡 of 旧卡们) {
        if (!卡 || typeof 卡 !== 'object') continue;
        if (!卡片身份形.test(String(卡._身份 || '').trim())) 旧全带身份 = false;
        const s = 卡片签名(卡);
        if (!s) continue;
        旧表.set(s, (旧表.get(s) || 0) + 1);
      }
    }
    const 扣 = (s) => { const n = 旧表.get(s) || 0; if (n > 0) { 旧表.set(s, n - 1); return true; } return false; };
    for (const 卡 of 卡们) {
      if (!卡 || typeof 卡 !== 'object') continue;
      if (!卡片身份形.test(String(卡._身份 || '').trim())) continue;
      扣(卡片签名(卡));
    }
    const 现线 = 卡片目击线(数据);
    const 坐标 = 卡片坐标();
    let 铸 = 0, 未知 = 0, 耗尽 = 0;
    for (const 卡 of 卡们) {
      if (!卡 || typeof 卡 !== 'object') continue;
      if (卡片身份形.test(String(卡._身份 || '').trim())) continue;
      const 签名 = 卡片签名(卡);
      const 有存量 = 签名 ? 扣(签名) : false;
      const 可证新增 = 旧可读 && 旧全带身份 && !有存量 && !!签名;
      const 线 = 可证新增 ? 现线 : 'X';
      const 楼 = 可证新增 ? 坐标.楼 : 'X';
      const 页 = 可证新增 ? 坐标.页 : 'X';
      const 聊 = 可证新增 ? 坐标.聊天 : 'X';
      let 身 = '';
      for (let n = 1; n <= 9999; n++) {
        const 试 = 'B' + ((线 == null) ? 'X' : String(线)) + 'H' + 聊 + 'F' + 楼 + 'P' + 页 + 'N' + String(n);
        if (!已用.has(试)) { 身 = 试; break; }
      }
      if (!身) { 耗尽++; try { console.warn('[冷代码] 卡片身份补铸号段耗尽（9999/坐标），本卡保留无身份待下一轮：' + (卡片名归一(卡.NPC识别名) || '(空名)')); } catch (e) { } continue; }
      已用.add(身);
      卡._身份 = 身;
      铸++;
      if (!可证新增) 未知++;
    }
    if (铸) { try { console.log('[冷代码] 卡片身份补铸 ' + 铸 + ' 张（其中未知归属 ' + 未知 + ' 张' + (耗尽 ? '，号段耗尽 ' + 耗尽 + ' 张' : '') + '）'); } catch (e) { } }
    return 铸;
  } catch (e) { try { console.warn('[冷代码] 卡片身份补铸异常：' + ((e && e.message) || e)); } catch (e2) { } return 0; }
}
eventOn((typeof Mvu !== 'undefined' && Mvu && Mvu.events && Mvu.events.VARIABLE_UPDATE_ENDED) || 'mag_variable_update_ended', async (variables, old_variables) => {
  if (检查点在途()) return;
  const 续体目标 = 检查点捕获(variables, old_variables);
  if (!在任并复位()) return; // 热重载：旧实例已退场（复位在任时同步复位本实例桥登记）
  const 数据 = _.get(variables, 'stat_data');
  if (!数据 || typeof 数据 !== 'object') return; // 原始类型守卫：非对象直接退出，防 asObj 赋值抛异常吞掉整轮
  冷记录开始(数据);
  当前变量 = variables; // 供"检查点生成"调用死亡回归存读档脚本的全局存储接口
  const 旧数据 = _.get(old_variables, 'stat_data');
  本轮半成品完工.delete(数据);
  // 事件来源上下文：第二参数＝命令应用前的深克隆（平台读取的基线楼页内容）。这是「本序列由本次事件带来」的唯一可捕获证据，
  // 供 处理操作序列 定位基线楼并判重放（不再靠 顶层.时间@地点 两个标量相等放行）。
  const 冷计划 = 冷记录请求?.binding;
  const 餐派 = 数据.顶层?._派生;
  签名食水扣量 = 本轮食水扣量(旧数据, 数据, [餐派?.饮食请求, ...asArr(餐派?.操作序列).filter(x => x?.操作类型 === '饮食请求').map(x => x.请求),
    ...签名饮食列表(冷计划)]);
  const 事件上下文 = { 有事件: true, 已扣食水: 签名食水扣量, 旧数据: (旧数据 && typeof 旧数据 === 'object') ? 旧数据 : null,
    叙事制作输入: 冷计划?.events.filter(e => e.time === 冷计划.baseTime).map(e => e.entry) };

  // 0-负-0. 类型白名单清洗（事件桥绕过 schema 直写畸形原始类型时防御）
  // 必须先规整、再抓引用：规整会把畸形根换成新对象，若先抓引用，后续仍读坏值
  //（时间批量结算 / 跨楼时间单调防御 / 待办注入 会整段静默跳过，本清洗形同虚设）
  数据.顶层 = asObj(数据.顶层);
  数据.主角 = asObj(数据.主角);
  数据.角色 = asObj(数据.角色);
  数据.敌人 = asObj(数据.敌人);
  数据.物品 = asObj(数据.物品);
  const 顶层 = 数据.顶层;
  const 主角 = 数据.主角;
  const 顶N = 数据.顶层, 主N = 数据.主角, 角N = 数据.角色, 敌N = 数据.敌人;
  const 轮首时间 = String(顶层.时间 || ''); // 时间单调防御基准（结算只允许前进）
  顶N.行动标签 = asArr(顶N.行动标签);
  顶N.附加环境 = asArr(顶N.附加环境);
  顶N.小手机 = asObj(顶N.小手机);
  顶N.地图系统 = asObj(顶N.地图系统);
  顶N.死亡回归系统 = asObj(顶N.死亡回归系统);
  // 时间下界钳制（必须早于一切时间消费方：跳跃/路径结算、时间批量结算、即时请求、目击记录时刻标注）——
  // 模型把时间写早且宿主上一楼不可读时，改由事件前变量的旧时间兜底；钳制只改 顶层.时间，结算时钟由时间批结算按钳后时间写。
  try {
    const 下早 = 时间下界(数据, 旧数据, 顶N);
    if (顶N.时间 && 下早.下界 && minutesBetween(顶N.时间, 下早.下界) < 0) {
      console.warn('[冷代码] 时间回退已钳制（' + 下早.来源 + '）：' + 下早.下界 + ' ← ' + 顶N.时间);
      顶N.时间 = 下早.下界;
    }
  } catch (e) { console.warn('[冷代码] 时间下界钳制异常：' + ((e && e.message) || e)); }
  顶N.童话事件 = asObj(顶N.童话事件);
  顶N.情境标志 = asObj(顶N.情境标志);
  顶N.跳跃时间 = asObj(顶N.跳跃时间);
  if (顶N.跳跃时间) 顶N.跳跃时间.限制因素列表 = asArr(顶N.跳跃时间.限制因素列表);
  顶N._派生 = asObj(顶N._派生);
  敌证据轮开始(数据); // 铸造阶段身份：本轮开始即推进票据轮次并标「进行中」（本轮未完成前手机侧不消费证据）
  主N.效果状态 = asArr(主N.效果状态);
  主N.角色效果状态 = asArr(主N.角色效果状态);
  主N.状态 = asObj(主N.状态);
  主N.健康累计缺失时长 = asObj(主N.健康累计缺失时长);
  主N.生理周期 = (主N.生理周期 && typeof 主N.生理周期 === 'object' && !Array.isArray(主N.生理周期)) ? 主N.生理周期 : null; // 不做 asObj 兜底：否则 null 会被造回 {}(→schema 填回第1天)
  主N.背包 = asObj(主N.背包);
  主N.装备 = asObj(主N.装备);
  if (主N.装备) { 主N.装备.装备槽位 = asArr(主N.装备.装备槽位); 主N.装备.服装槽位 = asObj(主N.装备.服装槽位); }
  主N.同行栏 = asArr(主N.同行栏);
  角N.重要角色 = asObj(角N.重要角色);
  角N.路人角色 = asObj(角N.路人角色);
  try { 补铸卡片身份(数据, 旧数据); } catch (e) { /* 补铸失败不阻断结算 */ }
  敌N.人类敌人 = asObj(敌N.人类敌人);
  敌N.感染者敌人 = asObj(敌N.感染者敌人);
  敌N.人类敌人档案 = asObj(敌N.人类敌人档案);
  敌N.灾殃与尸山血海档案 = asObj(敌N.灾殃与尸山血海档案);
  背包去重整理(主N, 数据); // 合并堆叠件、清理空名；非堆叠实体逐件保留（新件铸身份需全容器预占）
  背包零数量清理(主N); // 解析助手直接扣减 物品数量→0 时条目残留（矿泉水 数量0 仍显示）——统一剔除 数量≤0 条目
  // 0-负-00. 目击归属的轮首复位：补投影整份回填目击数组时会置位，供本楼末尾的标记阶段判「不得染当前线」
  本轮目击被补投影回填 = false;

  // 0-负. 开局态补投影（先于一切结算：同行栏/重要角色静态信息/环境感染度 基线覆盖）
  // ★轮首快照：本楼此前是否已被冷代码处理过（补投影/主流程都会把 楼层已展开 置 true，之后无法区分）
  const 轮首未展开 = (数据?.顶层?._派生?.楼层已展开 === true) ? false : true;
  补投影开局态(数据, 旧数据);
  for (const 记 of 事件上下文.已扣食水) {
    const 包 = 记.人 === '主角' ? 数据.主角.背包 : 数据.角色?.重要角色?.[记.人]?.角色背包;
    const 件 = asArr(包?.物品栏).find(x => 件身份(x) === 记.ID && 物品同定义S(x) === 记.定义);
    if (件 && 件.物品数量 > 记.扣后) 记.余 = Math.max(0, 记.余 - (件.物品数量 - 记.扣后));
  }
  if (数据.顶层?.开局配置?.是否已开始 !== true) return;
  整理同行背包(数据);
  // 本楼层已被冷代码处理（真实/已展开）——基线样必须认可此标记，防止"主动清空"被旧楼复活
  数据.顶层._派生 = 数据.顶层._派生 || {};
  数据.顶层._派生.楼层已展开 = true;
  // 本轮开始时的既有日志峰值 + 结果快照（收尾修剪用，详见 修剪已消费日志）
  const 日志峰值上轮 = (Array.isArray(顶层._派生?.物品操作日志) ? 顶层._派生.物品操作日志 : [])
    .reduce((m, x) => Math.max(m, Number(x?.序号 || 0)), 0);
  const 结果快照上轮 = 取结果快照(顶层);
  本轮重写的结果.clear(); // 无日志结果的重写标记只在单轮内有效（上一轮被中断时可能残留）
  待配对结果 = null;      // 同笔配对窗口只在单轮内有效（跨轮残留会错配到下一轮的日志）
  结果同笔日志.clear();   // 同笔配对表同样按轮次作废：跨轮/跨聊天的旧配对一律不参与本轮的压制判定
  本轮规划失效 = null;
  本轮腿到达 = false;
  // 轮首清理上一轮的跳跃提醒镜像（已获得一轮叙事窗口；本轮再次跳跃/打断会重新写入）
  顶层._派生.跳跃打断原因 = null;
  顶层._派生.跳跃寒冷提醒 = ''; // 空串而非 null：该字段在变量结构中声明为 string，写 null 会让本轮全部变量更新命令在变量结构校验中整批失效

  同步环境感染度(顶层);

  // 0. 叙事回执消费（解析助手已描写的待办：移除；未描写/无法描写保留供提示与重试）
  整理往轮通知(顶层);
  消费叙事回执(顶层);
  // 0-1. 窗口状态检查（优先级最高：任何判死/长休/跳跃/跨窗口结算前；窗口过期则关闭+队列重整）
  窗口状态检查(数据);

  // 1. 感染初始化（先于批量结算开启本次救治窗口）
  // 人类部分受感染度门槛（污染开始前/天灾不初始化）；敌人/路人感染初始化不受门槛（A ）
  感染初始化全(数据, 顶层, 旧数据);

  // 3. 疾病治愈初始化（进入治愈中时按公式写入治愈剩余时间；必须先于批量结算，防止新治愈即被 0 分钟误删）
  疾病初始化全(数据, 顶层.成就系统?.成就库, 旧数据);

  if (!冷取样驱动) {
  // 4. 路径移动结算（处理 _派生.移动请求：安全区写移动状态标记 / 危险区构造跳跃并结算；须先于普通跳跃结算，防止危险区构造的跳跃请求被覆盖）
  const 路果 = await 路径移动结算(数据, 续体目标, variables);
  if (!脚本在任() || 路果?.取消 || 路果?.待重试 || (续体目标 && !续体目标.仍有效())) return;

  // 5. 时间跳跃结算（请求中 → 原子推进时间；完成后整块瞬态重置；旅途快速推进复用此链路）
  const 跳果 = await 跳跃结算(数据, 续体目标, variables);
  if (!脚本在任() || 跳果?.取消 || 跳果?.待重试 || (续体目标 && !续体目标.仍有效())) return;

  // 6. 路径推进结算（移动状态剩余归零 → 结算到达；须在跳跃结算之后）
  关闭签名行军本段(顶层);

  }
  if (冷取样驱动) await 冷取样驱动(数据, 事件上下文, variables, 续体目标);
  else {
  // 7. 普通时间批量结算
  const 本轮睡眠 = 顶层._派生.本轮睡眠;
  const 时间 = 顶层.时间;
  if (时间) {
    const 上次 = 顶层._上次结算时间;
    // 首轮无结算时钟：以「事件前时间」（第二参数 old_variables 的顶层时间）作结算起点——
    // 否则开局第一轮的时间推进与受击申报整轮不结算（只设时钟），下一轮才恢复。
    // 事件前时间也取不到时保守只设时钟：宁可少结算一轮，不虚扣。
    const 首轮起点 = 上次 ? '' : String((旧数据 && 旧数据.顶层 && 旧数据.顶层.时间) || '');
    if (!上次 && !首轮起点) {
      // 首轮无起点：只设时钟 + 灾殃；同样在副本上算（灾殃中段抛错会留下已加冲击而游标未落 → 下一轮对同一发重复施加）
      let 副本 = null;
      try { 副本 = 克隆(数据) || {}; } catch (e) { 记结算异常('副本克隆', 时间, e); throw e; }
      if (!副本.顶层 || typeof 副本.顶层 !== 'object') 副本.顶层 = {};
      副本.顶层._上次结算时间 = 时间;
      if (副本.顶层._派生) delete 副本.顶层._派生.本轮睡眠;
      try { 灾殃技能波及结算(副本, 旧数据); } catch (e) { 记结算异常('首轮无起点·灾殃技能波及结算', 时间, e); throw e; }
      就地同步(数据, 副本);
    }
    else {
      const 分钟 = minutesBetween(时间, 首轮起点 || 上次);
          // 事务：时钟与全部结算只作用于副本，成功才一次提交（顶层.时间 本身不变；异常＝整轮不结算，下一轮按未推进的时钟补算同一时段）
      let 副本 = null;
      try { 副本 = 克隆(数据) || {}; } catch (e) { 记结算异常('副本克隆', 时间, e); throw e; }
      if (!副本.顶层 || typeof 副本.顶层 !== 'object') 副本.顶层 = {};
      副本.顶层._上次结算时间 = 时间;
      if (副本.顶层._派生) delete 副本.顶层._派生.本轮睡眠;
      try {
        // 时序：灾殃技能波及必须在结算前施加——与解析助手本轮申报的冲击合并、并被同轮架势结算消费（放在结算后会被下一轮的解析助手覆盖抹掉）
        if (!冷跳跃段驱动) 灾殃技能波及结算(副本, 旧数据, 时间基准ms(首轮起点 || 上次));
              if (分钟 > 0) 普通时间结算(副本, 首轮起点 || 上次, 分钟, 本轮睡眠, 事件上下文);
        else 处理即时请求(副本, 事件上下文); // 分钟=0：不结算时间，但瞬态请求仍立即处理（防单对象覆盖/滞留）
      } catch (e) { 记结算异常('时间批结算', 时间, e); throw e; }
      就地同步(数据, 副本);
      if (本轮半成品完工.has(副本)) 本轮半成品完工.set(数据, 本轮半成品完工.get(副本));
    }
  } else {
    delete 顶层._派生.本轮睡眠;
    处理即时请求(数据, 事件上下文);
  }

  }
  delete 顶层._派生.同行睡眠分钟;
  结算灾殃消灭(数据, 旧数据);
  处理轮末制作(数据);

  // 8. 生理周期推进（主角女 + 重要角色女；日期变更 +1，满 28 归 1）
  推进生理周期(数据, 旧数据);

  // 8-5. 开局档案锁定（叙事前 10 层：云雀/莉耶芙 的羁绊与人物档案 固定为开局档，禁止解析助手改写）
  //   未展开楼层判据须在主处理器开头固化（补投影开局态 在 8-5 之前已把 楼层已展开 置 true）
  try { 叙事锁开局档(数据, 旧数据, 轮首未展开); } catch (e) { console.warn('[冷代码] 开局档案锁异常：' + ((e && e.message) || e)); }

  // 9. 羁绊 1 级校验（仅关键抉择可变更，单次最多 1 级；新角色强制冰点戒备）
  羁绊校验(数据, 旧数据);

  // 10. 派生计算 + 临时状态同步（可安全跳跃至/限制因素已在跳跃结算的"请求中"分支内维护）
  try {
    const 明示响度 = 冷计划?.events?.some(e => e.time <= (冷取样目标?.time || 顶层.时间) && e.entry.路径.join('.') === '主角.响度');
    if (!明示响度 && 数据.主角.响度 === 旧数据?.主角?.响度) 数据.主角.响度 = '';
    派生(数据);
  } catch (e) { console.warn('[冷代码] 派生异常：' + (e && e.message || e)); } // 派生异常不阻断后续（时间钳制/日志修剪/待办注入 照常）
  // 兜底：派生未跑完/被跳过时，"可安全推进窗口"仍必须产出（状态栏推进行依赖该字段，缺失即显示"暂无"）
  try {
    if (顶层.跳跃时间?.跳跃状态 !== '请求中' && !顶层._派生?.可安全跳跃至) 可安全跳跃至计算(数据);
  } catch (e) { console.warn('[冷代码] 可安全跳跃至计算失败：' + (e && e.message || e)); }
  同步状态(数据, 旧数据);
  修剪已消费日志(顶层, 日志峰值上轮, 结果快照上轮);
  // 时间单调防御：结算结束时 顶层.时间 不得早于本轮开始时间（防任何来源的时间倒退污染时间线/数值历史/派生时段）
  try {
    if (轮首时间 && 顶层.时间 && minutesBetween(顶层.时间, 轮首时间) < 0) {
      console.warn('[冷代码] 时间倒退已钳制：' + 轮首时间 + ' ← ' + 顶层.时间);
      顶层.时间 = 轮首时间;
      顶层._上次结算时间 = 轮首时间; // 结算时钟同步，防下一轮按错误基准重复扣减
    }
  } catch (e) {}
  // 跨楼时间单调防御（收尾兜底：轮首已按同一下界钳制过一次，此处只防结算期间引入的倒退）。死亡回归轮豁免（时间回退是设计行为）。
  try {
    const 下 = 时间下界(数据, 旧数据, 顶N);
    if (顶N.时间 && 下.下界 && minutesBetween(顶N.时间, 下.下界) < 0) {
      console.warn("[冷代码] 跨楼时间回退已钳制：上一楼 " + 下.下界 + " ← 本轮 " + 顶N.时间);
      顶N.时间 = 下.下界;
      顶层._上次结算时间 = 下.下界;
    }
  } catch (e) {}
  // 0-负-01. 主角目击记录的脚本归属标记：位于时间单调钳制之后，记录时刻取该轮权威结算时刻。
  // 归属只认本楼命令产出的数组；补投影整份回填过的楼层（本轮目击被补投影回填）一律归未知，不染当前线。
  标记主角目击记录(数据, 旧数据);
// 敌人遭遇证据：唯一铸造点在本主处理器末端——现场补丁（现场解析 makeFirst 置前、平台逐个 await）已落进载荷、
// 时间钳制与战场结算均已完成，事实/写入时刻取的是钳后的权威结算时刻。首序抢占会把记录铸在钳制之前（旧实现合同冲突），
// 故不再注册首序；手机侧的消费阶段由冷代码票据 敌证据铸造状态 判定（缺票据即不刷新、留待下一轮）。
敌人证据铸造阶段(数据, 旧数据);
  同步待办注入(顶层); // 待办未清空 → 注入叙事提示；清空 → 自动撤销（前端注入在切页时会失效，此处为脚本侧兜底）
  冷记录完成(数据);
  // 11. 死亡回归（生命状态非存活时触发）由独立脚本"死亡回归存读档脚本"负责，本脚本不处理
});

// 生成开始：状态栏"待办"由前端直接写入变量（不经变量更新事件），仅靠事件收尾注入会迟一轮；
// 生成前按最新楼再同步一次，保证「玩家点完状态栏→立刻发言」这一轮就能看到待办。
// 读源与重生成基线对齐：接收平台原事件 (type, options, dryRun)。
// 平台分支（真实酒馆/public/script.js:4345-4350）：regenerate 只在「末条不是玩家消息」时才删除它并重做；末条为玩家消息时该楼保留，不得排除。
// swipe 只作用于可滑动的 AI 楼，同一判据：排除末楼＝类型属于 regenerate/swipe 且末楼确为 AI 楼（is_user !== true）。
// 平台可辨项：quiet / impersonate 由 type 携带（script.js:4249 isImpersonate = type == 'impersonate'）、dryRun 是事件第三参数（script.js:4240 显式传递）；三者共同点是平台不删末楼（script.js:4348 的条件含 type !== 'quiet' && !isImpersonate && !dryRun）。
//   因此 quiet / impersonate 读末楼当前快照与平台一致（不在排除集合内）。
// 平台不可辨项：depth（script.js:4231 解构选项，4240 载荷不含它）与 forceMesId 不在载荷内 ⇒ depth>0（平台同样不删末楼）无法与本读口区分，一律按末楼规则处理。
// 实际行为（如实保留，本次未按 dryRun 分支）：regenerate + dryRun 时平台保留末楼（4348 的 !dryRun 为假），本读口仍按重生成预期排除末 AI 楼 ⇒ 读到的基线早一楼；要改成看 dryRun 需另行裁定。
// 命中条件与平台 vn/gn 一致：候选楼「当前 swipe 页」同时具备 stat_data 与 schema；合法 system 楼（死亡回归恢复标记楼）保留为可用来源。
function 待办注入撤销(原因) {
  try {
    if (typeof uninjectPrompts === 'function') { uninjectPrompts([待办注入ID]); return true; }
    console.warn('[冷代码] 待办注入撤销失败（无 uninjectPrompts）：' + 原因);
  } catch (e) { console.warn('[冷代码] 待办注入撤销失败：' + 原因 + '：' + (e && e.message)); }
  return false;
}
function 生成需排除末楼(type, ctx) {
  if (type !== 'regenerate' && type !== 'swipe') return false;
  const 末 = (ctx && Array.isArray(ctx.chat) && ctx.chat.length) ? ctx.chat[ctx.chat.length - 1] : null;
  return !!(末 && 末.is_user !== true);
}
function 页指纹(页对象) {
  let s = '';
  try { s = JSON.stringify(页对象 && 页对象.stat_data); } catch (e) { s = ''; }
  const t = String(s == null ? '' : s);
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return t.length + '-' + h.toString(36);
}
// 页号规范（平台口径 variables[swipe_id ?? 0]，真实酒馆/public/script.js 与 TH variables.ts 同源）：消息在场而 swipe_id 缺省（undefined/null）＝第 0 页（合法，不是缺页）；
//   显式给值必须是 >=0 的整数（数字或数字串），否则＝页号非法（调用方拒绝，不得回退第 0 页）；消息对象缺失由调用方先行拒绝。
function 规范页号(m) {
  if (!m || typeof m !== 'object') return { ok: false, 页: null };
  const 原 = m.swipe_id;
  if (原 === undefined || 原 === null) return { ok: true, 页: 0 };
  const n = (typeof 原 === 'number') ? 原 : (typeof 原 === 'string' && 原.trim() !== '' ? Number(原) : NaN);
  if (!Number.isInteger(n) || n < 0) return { ok: false, 页: null };
  return { ok: true, 页: n };
}
// 读楼页：先捕获消息对象与页号（缺省＝第 0 页），再读该页变量（禁止读后才取页号——否则会把旧页对象贴到新页号）
//   消息对象缺失或页号非法一律不读（不给缺楼/非法页猜页号）；两条读路径（chat 直读 → Mvu 回退）共用同一次捕获。
function 读楼层页对象(ctx, 楼) {
  const m = ctx?.chat?.[楼], 页判 = 规范页号(m);
  if (!m || m.is_system === true || !页判.ok) return null;
  try {
    const mv = 取Mvu对象();
    if (!mv || typeof mv.getMvuData !== 'function') return null;
    const v = mv.getMvuData({ type: 'message', message_id: 楼 });
    const 再ctx = 移动现上下文(), 再页 = 规范页号(再ctx?.chat?.[楼]);
    if (再ctx?.chat?.[楼] !== m || !再页.ok || 再页.页 !== 页判.页 ||
        生成前归属(再ctx).聊天 !== 生成前归属(ctx).聊天) return null;
    return v && typeof v === 'object' ? { 消息: m, 页: 页判.页, 页对象: v, 来源: 'mvu', 指纹: 页指纹(v) } : null;
  } catch { return null; }
}
function 页有基线(页对象) {
  // 与 MVU gn 的有效性契约对齐：stat_data 与 schema 均 !== undefined（显式 undefined / 继承键都按同一判据）
  return !!(页对象 && typeof 页对象 === 'object' && 页对象.stat_data && typeof 页对象.stat_data === 'object' && 页对象.schema !== undefined);
}
// 与现场变量解析脚本 选生成基线楼 同一规则（同一测试表证明契约一致）：
//   上界 = 期望回复楼号 - 1（回复楼＝需排除时的末楼，否则 chat.length）；期望回复楼为 0 时上界取 0（对齐 vn(0===e?1:e)）。
function 选生成基线楼(ctx, type, 干跑) {
  if (!ctx || !Array.isArray(ctx.chat) || !ctx.chat.length) return null;
  // dryRun 时平台不删末楼（真实酒馆/public/script.js:4348）⇒ 不排除末 AI 楼，按普通生成读末楼
  const 期望 = (干跑 !== true && 生成需排除末楼(type, ctx)) ? ctx.chat.length - 1 : ctx.chat.length;
  let 上界 = 期望 - 1;
  if (期望 === 0) 上界 = 0;
  if (上界 > ctx.chat.length - 1) 上界 = ctx.chat.length - 1;
  for (let i = 上界; i >= 0; i--) {
    const r = 读楼层页对象(ctx, i);
    if (r && 页有基线(r.页对象)) return { 楼号: i, 页: r.页, 页对象: r.页对象, 消息: r.消息, 来源: r.来源, 指纹: 页指纹(r.页对象) };
  }
  return null;
}
function 生成前归属(ctx) {
  try {
    let 聊天 = null;
    if (ctx) {
      try { if (typeof ctx.getCurrentChatId === 'function') 聊天 = ctx.getCurrentChatId(); } catch (e) { }
      if (聊天 === undefined || 聊天 === null || 聊天 === '') 聊天 = (ctx.chatId === undefined || ctx.chatId === null || ctx.chatId === '') ? null : ctx.chatId;
    }
    return { 聊天: 聊天 === null ? null : String(聊天) };
  } catch (e) { return { 聊天: null }; }
}
// 取数据后再复核（重新取上下文，不沿用读时引用）：聊天标识 + 消息对象身份 + 页号 + 页对象身份/指纹
//   同楼号同页号不等于同一消息对象；楼层缺失或页号非法一律不放行（缺楼不得当第 0 页）；消息在场而 swipe_id 缺省＝平台第 0 页（合法）；被替换的页对象不放行。
function 生成前归属仍在(归, 基线) {
  try {
    const ctx2 = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const 现 = 生成前归属(ctx2);
    if (归.聊天 == null || 现.聊天 == null) return false;
    if (归.聊天 !== 现.聊天) return false;
    const m = (ctx2 && Array.isArray(ctx2.chat)) ? ctx2.chat[基线.楼号] : null;
    if (!m || m !== 基线.消息) return false;
    const 页判 = 规范页号(m);
    if (!页判.ok || !Number.isInteger(基线.页) || 页判.页 !== 基线.页) return false;
    const 页 = 页判.页;
    const mv = 取Mvu对象();
    if (!mv || typeof mv.getMvuData !== 'function') return false;
    const v = mv.getMvuData({ type: 'message', message_id: 基线.楼号 });
    const 再ctx = 移动现上下文(), 再页 = 规范页号(再ctx?.chat?.[基线.楼号]);
    return 再ctx?.chat?.[基线.楼号] === m && 再页.ok && 再页.页 === 页 &&
      生成前归属(再ctx).聊天 === 归.聊天 && 页指纹(v) === 基线.指纹;
  } catch (e) { return false; }
}
// ---- 结果消费时机：注入成功 ≠ AI 已收到（登记待确认身份；仅在平台确证产出消息时消费）----
let 生成代次 = 0;
let 反馈待确认 = null;
let 反馈诊断 = { 状态: "无", 原因: "", 时刻: null };
function 记反馈诊断(状态, 原因) { 反馈诊断 = { 状态: String(状态 || ""), 原因: String(原因 || ""), 时刻: Date.now() }; }
function 读最近反馈诊断() { return { 状态: 反馈诊断.状态, 原因: 反馈诊断.原因, 时刻: 反馈诊断.时刻 }; }
function 清反馈待确认(原因, 记) { 反馈待确认 = null; if (记) 记反馈诊断("已作废", 原因); }
function 取页对象消息(m, 页) { try { if (!m) return null; const v = Array.isArray(m.variables) ? m.variables[页] : (m.variables && typeof m.variables === "object" ? (m.variables[页] ?? null) : null); return (v && typeof v === "object") ? v : null; } catch (e) { return null; } }
function 消费反馈待确认(事件楼号) {
  const 待 = 反馈待确认;
  if (!待) return;
  if (!脚本在任()) return;
  let 因 = "";
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === "function") ? window.top.SillyTavern.getContext() : null;
    const n = Number(事件楼号);
    if (!ctx || !Array.isArray(ctx.chat)) 因 = "上下文/楼层数组不可得";
    else {
      const 现归 = 生成前归属(ctx);
      if (待.聊天 == null || 现归.聊天 == null || 待.聊天 !== 现归.聊天) 因 = "聊天归属已变";
      else {
        const m = ctx.chat[待.楼号];
        const 页判 = 规范页号(m);
        const v = 取页对象消息(m, 待.页);
        const sd = (v && v.stat_data) ? v.stat_data : null;
        const 果 = (sd && sd.顶层 && sd.顶层._派生 && sd.顶层._派生.操作序列结果) ? sd.顶层._派生.操作序列结果 : null;
        const em = (Number.isInteger(n) && ctx.chat[n]) ? ctx.chat[n] : null;
        if (!m || m !== 待.消息) 因 = "基线消息对象已变";
        else if (!页判.ok || 页判.页 !== 待.页) 因 = "基线页号已变";
        else if (!(v && (v === 待.页对象 || (待.来源 === "mvu" && 页指纹(v) === 待.指纹)))) 因 = "基线页对象已替换";
        else if (!果 || typeof 果 !== "object") 因 = "操作序列结果不存在";
        else if (String(果.批次 || "") !== 待.批次) 因 = "结果批次已替换";
        else if (果.已反馈 === true) { 反馈待确认 = null; 记反馈诊断("已消费", "同笔已消费（幂等重入）"); return; }
        else if (!结果提示行(sd.顶层).length) 因 = "结果提示行为空";
        else if (!em || em.is_user === true) 因 = "成功事件楼不可证（缺失或非 AI 楼）";
        else if (待.代次 !== 生成代次) 因 = "期间有新的生成开始（代次已变）";
        else if (!Number.isInteger(待.期望楼号)) 因 = "生成类型不可证（无法推定本次回复楼）";
        else if (n !== 待.期望楼号) 因 = "成功事件楼不是本次生成的回复楼（期望 " + 待.期望楼号 + "）";
        else if (ctx.chat.length !== n + 1) 因 = "成功事件楼不在末位（期间有其它消息）";
        else { 果.已反馈 = true; 反馈待确认 = null; 记反馈诊断("已消费", "平台确证产出消息 " + n + "（批次 " + 待.批次 + "）"); return; }
      }
    }
  } catch (e) { 因 = "异常：" + String((e && e.message) || e); }
  清反馈待确认("本轮未消费：" + 因, true);
}
eventOn('message_received', (id, type) => { if (!脚本在任()) return; try { 消费反馈待确认(id); } catch (e) { 清反馈待确认("消费复核异常：" + String((e && e.message) || e), true); } });
eventOn('generation_stopped', () => { if (!脚本在任()) return; if (反馈待确认) 清反馈待确认("平台报告生成中止（generation_stopped），本轮结果未消费", true); });
eventOn('generation_started', async (type, 选项, 干跑) => {
  if (!在任并复位()) return; // 热重载：旧实例已退场（续体入口一律复检在任 + 桥登记自校）
  生成代次 += 1;
  const 移动本代 = 生成代次;
  try { if (typeof uninjectPrompts === 'function') uninjectPrompts([移动票据注入ID]); } catch (e) { console.warn('[冷代码] 移动票据提示撤销失败', e); }
  if (反馈待确认) 清反馈待确认('新的一次生成开始，上一笔待确认作废', false);
  void 桥接Mvu(); // 桥晚就位（热重载/开关 MVU/换聊天竞态）时自愈：已挂则立即返回
  try {
    const ctx = (window.top && window.top.SillyTavern && typeof window.top.SillyTavern.getContext === 'function') ? window.top.SillyTavern.getContext() : null;
    const 归 = 生成前归属(ctx);
    let 基线 = 选生成基线楼(ctx, type, 干跑);
    if (!基线) { 待办注入撤销('无合法基线（type=' + String(type) + '）'); return; }
    if (!生成前归属仍在(归, 基线)) {
      // 本轮读取已失效：在任实例撤销自己的固定 ID（旧串不留）；已退场实例在入口已 return，不会清接任实例的 ID
      if (脚本在任()) { 待办注入撤销('生成前归属/楼页已变（type=' + String(type) + '）'); }
      else { console.warn('[冷代码] 已退场实例不撤销接任实例的待办注入'); }
      return;
    }
    await 生成前移动票据(type, 干跑, 基线, 移动本代);
    if (!脚本在任() || 移动本代 !== 生成代次) return;
    const 新ctx = 移动现上下文();
    const 新基线 = 选生成基线楼(新ctx, type, 干跑);
    if (!新基线 || 新基线.消息 !== 基线.消息 || 新基线.页 !== 基线.页 ||
        生成前归属(新ctx).聊天 !== 归.聊天 || !生成前归属仍在(归, 新基线)) return;
    基线 = 新基线;
    const sd = 基线.页对象.stat_data;
    // 顶层合法分支必须显式成块：else 只对应「合法基线没有顶层」——dryRun/注入未发生不得落到撤销分支
    // （曾因 if 缺花括号被 else 绑定走偏：dryRun 刚写入的注入立刻被撤销）
    if (sd && sd.顶层) {
      同步待办注入(sd.顶层);
      // 同轮顺序：只有「真实生成开始 + 注入确实发生」才把本笔逐步结果标为已交叙事（dryRun 保留本轮注入、不消费；注入失败不标）
      if (干跑 !== true && 注入最近成功) {
        const 派2 = sd.顶层._派生;
        const 果2 = (派2 && 派2.操作序列结果 && typeof 派2.操作序列结果 === 'object') ? 派2.操作序列结果 : null;
        const 行 = 结果提示行(sd.顶层);
        // 注入成功 ≠ AI 已收到：这里只登记待确认身份；消费下沉到平台确证产出消息（message_received）时
        if (果2 && 果2.已反馈 !== true && 行.length) {
          const 聊长 = Array.isArray(ctx.chat) ? ctx.chat.length : null;
          const 类型 = String(type || '');
          const 可辨 = ['normal', 'regenerate', 'continue', 'swipe'].includes(类型);
          // 回复楼号按平台删楼规则推定：normal 追加在末位＝当前长度；其余三类改写/重建末楼＝长度-1；类型不可辨一律判不可证（保守不消费）
          反馈待确认 = { 聊天: 归.聊天, 楼号: 基线.楼号, 页: 基线.页, 消息: 基线.消息, 页对象: 基线.页对象, 指纹: 基线.指纹, 来源: 基线.来源, 批次: String(果2.批次 || ''), 提示行: 行, 类型, 代次: 生成代次, 注册长: 聊长, 期望楼号: (可辨 && Number.isInteger(聊长)) ? (类型 === 'normal' ? 聊长 : 聊长 - 1) : null, 时刻: Date.now() };
          记反馈诊断('待确认', '已在生成前登记，等待平台确证产出消息（type=' + String(type || '') + '）');
        } else if (反馈待确认) 清反馈待确认('本轮无待消费结果', false);
      } else if (干跑 === true) { if (反馈待确认) 清反馈待确认('本轮为 dryRun，未消费', true); }
    } else 待办注入撤销('合法基线无 顶层（type=' + String(type) + '）');
  } catch (e) {
    console.warn('[冷代码] 生成前待办同步异常：' + (e && e.message) + '（type=' + String(type) + '）');
    if (脚本在任()) 待办注入撤销('异常');
  }
});
// 敌人遭遇证据不再注册事件首序监听：铸造必须在现场补丁、时间钳制与战场结算之后（见主处理器末端的 敌人证据铸造阶段）；
// 跨脚本定序改由「铸造完成票据」承担（手机侧现取 敌证据铸造状态，登记 + 实例令牌判活），不再依赖任何一方的注册顺序。

function 决战重围收网时刻(顶层) {
  const 童 = 顶层?.童话事件;
  const 死亡锚 = 童?.决战重围死亡锚;
  return 死亡锚 ? 时间基准ms(死亡锚) : (童?.决战重围基准 ? 时间基准ms(童.决战重围基准) + 600 * 60000 : NaN);
}

function 决战重围收网分钟(数据, 起) {
  try {
    const 顶层 = 数据?.顶层;
    if (!顶层 || 顶层.童话事件?.阶段 !== '决战' || 决战重围现线(顶层._派生) === null) return Infinity;
    const 基准 = 决战重围周期基准(顶层);
    if (!基准) return Infinity;
    const 周期 = JSON.stringify([决战重围现线(顶层._派生), String(基准 || '')]);
    if (顶层._派生?.$剧情通知?.决战重围?.周期 === 周期 && 顶层._派生.$剧情通知.决战重围.认领) return Infinity;
    if (顶层._派生?.决战重围已消费 === true && 顶层._派生.决战重围已消费基准 === 基准 &&
        (!顶层._派生?.$剧情通知?.决战重围?.周期 || 顶层._派生.$剧情通知.决战重围.周期 === 周期)) return Infinity;
    const 收网 = 决战重围收网时刻(顶层);
    if (!Number.isFinite(收网) || !Number.isFinite(起)) return Infinity;
    const 分钟 = (收网 - 起) / 60000;
    // 只在「收网时刻落在本次推进窗口内（严格为正）」时设限；已过收网时刻由待触发门负责
    return 分钟 > 0 ? 分钟 : Infinity;
  } catch (e) { return Infinity; }
}

function 决战重围到点(顶层) {
  return 顶层?.童话事件?.阶段 === '决战' && Number.isFinite(决战重围收网时刻(顶层)) && 时间基准ms(顶层.时间) >= 决战重围收网时刻(顶层);
}

function 决战重围周期基准(顶层) { return String(顶层?.童话事件?.决战重围死亡锚 || 顶层?.童话事件?.决战重围基准 || ''); }

function 健康耗尽提示(主) {
  return 主?.生命状态 === '感染转化' ? '《注意！！！灰缕症已耗尽{{user}}的健康。请在本轮正文中明确写出{{user}}死亡并转化为感染者的经过，写到转化完成为止。》' : '《注意！！！{{user}}的健康已耗尽。请结合当下的伤病和处境，在本轮正文中明确写出{{user}}死亡的经过。写到死亡发生为止，后续场景留到下一轮。》';
}
function 记缓慢死亡(数据) {
  const 顶 = 数据?.顶层, 主 = 数据?.主角;
  if (!顶 || !主 || !Number.isFinite(主.健康) || 主.健康 > 0) return null;
  if (主.生命状态 === '存活') 主.生命状态 = '死亡';
  const 旧 = 顶._派生?.$剧情通知?.事件?.findLast(e => e?.类型 === '缓慢死亡' && e.线 === 剧情通知现线(顶._派生));
  if (旧) return 旧.身份;
  const 身份 = 记剧情通知事件(顶, '缓慢死亡',
    健康耗尽提示(主),
    JSON.stringify(['缓慢死亡', String(顶.时间 || '')]));
  return 身份;
}

function 效果结束条件有效(条件) {
  if (!条件 || typeof 条件 !== 'object') return false;
  if (!Array.isArray(条件.变量路径) || !条件.变量路径.length) return false;
  if (!条件.变量路径.every(k => typeof k === 'string' && k.length > 0 && !['__proto__', 'prototype', 'constructor'].includes(k))) return false;
  if (!['等于', '不等于', '不存在'].includes(条件.判定)) return false;
  if (条件.判定 === '不存在') return true;
  if (!Object.prototype.hasOwnProperty.call(条件, '取值')) return false;
  return 条件.取值 === null || ['string', 'boolean'].includes(typeof 条件.取值) || (typeof 条件.取值 === 'number' && Number.isFinite(条件.取值));
}
function 读效果条件值(数据, 路径) {
  let 值 = 数据;
  for (const 键 of 路径) {
    if (!值 || typeof 值 !== 'object' || !Object.prototype.hasOwnProperty.call(值, 键)) return undefined;
    值 = 值[键];
  }
  return 值;
}
function 效果结束条件满足(数据, 条件) {
  if (!效果结束条件有效(条件)) return false;
  const 值 = 读效果条件值(数据, 条件.变量路径);
  if (条件.判定 === '不存在') return 值 == null;
  if (值 === undefined) return false;
  return 条件.判定 === '等于' ? Object.is(值, 条件.取值) : !Object.is(值, 条件.取值);
}
function 效果条件可检验(数据, 条件) {
  if (!效果结束条件有效(条件)) return false;
  const 值 = 读效果条件值(数据, 条件.变量路径);
  return 值 !== undefined && (条件.判定 === '不存在' || 值 === null || typeof 值 !== 'object');
}
function 效果有时长(e, 键 = '剩余分钟') {
  const v = e && e[键];
  return v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0;
}
function 效果禁止回血(e) {
  const 目标 = String(e?.目标变量 ?? '').trim().split(/[./]/u).at(-1);
  const 数值 = Number(e?.数值);
  return /^(?:(?:主角|角色|敌人)?健康(?:值)?|生命值|回血)$/u.test(目标) && (e?.类型 === 'subtract' ? 数值 < 0 : 数值 > 0);
}
function 效果时长已尽(e) {
  const v = e?.剩余分钟;
  return v != null && v !== '' && Number.isFinite(Number(v)) && Number(v) <= 0;
}
function 效果期限有效(e) { return !!e && !效果禁止回血(e) && !效果时长已尽(e) && (效果有时长(e) || 效果结束条件有效(e.结束条件)); }
function 状态效果身份(e) {
  return JSON.stringify([e.来源, e.效果名称, e.目标变量, e.部位 ?? '全身']);
}
function 归一状态效果(数据, 列表, 旧列表, 疾病表, 旧疾病表, 疾病路径) {
  const 已有 = new Map(asArr(旧列表).filter(效果期限有效).map(e => [状态效果身份(e), e]));
  const 旧ID = new Map(asArr(旧列表).filter(e => e?.效果ID && 效果期限有效(e)).map(e => [e.效果ID, e]));
  const 结果 = [], 已登记 = new Set(), 已登记ID = new Set();
  for (const e of asArr(列表)) {
    if (!e || 效果禁止回血(e)) continue;
    const 源 = String(e.来源 ?? '');
    const 属于疾病 = 源 && Object.hasOwn(疾病表 || {}, 源);
    if (属于疾病) {
      e.剩余分钟 = null;
      e.结束条件 = { 变量路径: [...疾病路径, 源], 判定: '不存在' };
    } else if (源 && Object.hasOwn(旧疾病表 || {}, 源)) continue;
    const 身份 = 状态效果身份(e);
    const 病源身份 = 属于疾病 ? JSON.stringify([源, e.目标变量, e.部位 ?? '全身']) : 身份;
    if (已登记.has(病源身份) || (e.效果ID && 已登记ID.has(e.效果ID))) continue;
    const 旧 = (e.效果ID && 旧ID.get(e.效果ID)) || 已有.get(身份);
    if (!属于疾病 && 效果时长已尽(e)) continue;
    if (!属于疾病 && 旧) {
      if (旧.效果ID) e.效果ID = 旧.效果ID;
      const 旧时长 = 效果有时长(旧) ? Number(旧.剩余分钟) : null;
      if (旧时长 !== null) e.剩余分钟 = 效果有时长(e) ? Math.min(旧时长, Number(e.剩余分钟)) : 旧时长;
      if (效果结束条件有效(旧.结束条件)) e.结束条件 = 旧.结束条件;
    }
    if (效果结束条件满足(数据, e.结束条件)) {
      const [宿主, 类, 角色名] = 疾病路径;
      if (旧 && (宿主 === '主角' || (类 === '重要角色' && asArr(数据.主角?.同行栏).includes(角色名)))) {
        记状态效果结束(数据, e, 角色名);
      }
      continue;
    }
    if (!效果有时长(e) && !效果条件可检验(数据, e.结束条件)) continue;
    if (e.效果ID && 已登记ID.has(e.效果ID)) continue;
    已登记.add(病源身份);
    if (e.效果ID) 已登记ID.add(e.效果ID);
    结果.push(e);
  }
  return 结果;
}
function 读疾病危急度(d) {
  const v = d && d.危急度;
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 && n <= 10 ? n : null;
}

function 存在真实冲击(数据) {
  if (Number(数据?.主角?.冲击) > 0) return true;
  if (['人类敌人', '感染者敌人'].some(k => Object.values(数据?.敌人?.[k] || {}).some(e => Number(e?.敌人冲击) > 0))) return true;
  return Object.values(数据?.顶层?._派生?.同伴战斗袭击 || {}).some(x => Number(x?.冲击) > 0);
}

function 清本轮冲击(数据) {
  if (数据?.主角) 数据.主角.冲击 = 0;
  for (const k of ['人类敌人', '感染者敌人']) for (const e of Object.values(数据?.敌人?.[k] || {})) if (e) { e.敌人冲击 = 0; e._敌人架势来源 = ''; }
  if (数据?.顶层?._派生) 数据.顶层._派生.同伴战斗袭击 = null;
}

function 架势行动原文(文) {
  return String(文 || '').replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable\s*>/gi, '')
    .replaceAll('<StatusPlaceHolderImpl/>', '').replaceAll(/<(status_current_variable)>(?:(?!<\1>).)*<\/\1?>/gis, '').trimEnd();
}
function 取战斗架势身份(数据) {
  const 源 = notificationSource, 顶层 = 数据?.顶层;
  if (!源 || !脚本在任() || 顶层?._派生?.时间线状态?.当前序号 !== 源.line) return null;
  const 消息 = capturedContext.chat?.[源.index], 身份 = 消息?.extra?.deathReturnPrompt;
  if (!消息 || 消息.is_user === true || 消息.is_system === true || !架势行动原文(消息.mes).trim() || (消息.swipe_id ?? 0) !== 源.swipeId
      || 身份 && (身份.uid !== 源.uid || 身份.revision !== 源.revision)) return null;
  return { 聊天: 源.chatId, 线: 源.line, 楼: 源.index, 页: 源.swipeId, uid: 源.uid, revision: 源.revision, 正文: 架势行动原文(消息.mes) };
}
function 同战斗架势笔(旧, 身份) {
  return !!旧 && !!身份 && ['聊天','线','楼','页','uid','revision'].every(k => 旧[k] === 身份[k]) && 架势行动原文(旧.正文) === 身份.正文;
}
const 敌人架势表名 = ['人类敌人', '感染者敌人'];
function 存续敌人架势(敌) {
  return 敌?.敌人类型 !== '尸山血海' && (敌?.敌人生命状态 == null || 敌.敌人生命状态 === '存活') ? 敌?.敌人架势 : null;
}
function 结算敌人破势(数据, 身份, 正架势) {
  if (!身份?.聊天 || !Number.isSafeInteger(身份.线) || 身份.线 < 1 || !身份.正文.trim()) return;
  const 顶 = 数据.顶层, 派 = 顶._派生, 旧账 = 派?.$敌人破势;
  if (!旧账 && !正架势?.size) return;
  const 本聊天旧账 = 旧账?.聊天 === 身份.聊天 ? 旧账 : null;
  const 末楼 = 本聊天旧账?.线 === 身份.线 ? 本聊天旧账.末楼 : -1;
  const 后续楼 = 身份.楼 > 末楼;
  const 在场破势 = {};
  for (const 表 of 敌人架势表名) for (const [编号, 敌] of Object.entries(数据.敌人?.[表] || {})) {
    const 架势 = 存续敌人架势(敌);
    if (!架势 || 架势.当前 !== 0 || !(架势.上限 > 0 && Number.isFinite(架势.上限))) continue;
    const 键 = JSON.stringify([表, 编号]);
    const 余轮 = 本聊天旧账?.敌人?.[键];
    if (余轮 === 1 || 余轮 === 2) {
      if (!后续楼) 在场破势[键] = 余轮;
      else if (余轮 === 2) 在场破势[键] = 1;
      else {
        架势.当前 = Math.min(架势.上限, 架势.上限 * 0.2 + 5);
        记敌史(顶, 敌, '破势恢复', 架势.当前, 0);
      }
    } else if (后续楼 && 正架势?.has(键)) 在场破势[键] = 2;
  }
  if (本聊天旧账 || Object.keys(在场破势).length) {
    (顶._派生 ||= {}).$敌人破势 = { 聊天: 身份.聊天, 线: 身份.线, 末楼: 后续楼 ? 身份.楼 : 末楼, 敌人: 在场破势 };
  } else if (旧账) delete 派.$敌人破势;
}
function 取敌人正架势(数据) {
  const 正架势 = new Set();
  for (const 表 of 敌人架势表名) for (const [编号, 敌] of Object.entries(数据.敌人?.[表] || {})) {
    if (存续敌人架势(敌)?.当前 > 0) 正架势.add(JSON.stringify([表, 编号]));
  }
  return 正架势;
}
function 结算架势(数据, 分钟, 零时真实行动 = false, 本轮 = null) {
  const 顶层 = 数据.顶层, 主角 = 数据.主角;
  const 成就库 = 顶层.成就系统?.成就库, 战斗中 = 战斗中判定(顶层);
  const 身份 = 取战斗架势身份(数据), 仓 = 剧情通知仓(顶层), 旧票 = 仓.战斗冲击结算;
  const 同笔 = 同战斗架势笔(旧票, 身份);
  const 同轮 = !!旧票 && !!身份 && ['聊天', '线', '楼', '页', 'uid'].every(k => 旧票[k] === 身份[k]);
  const 行动已结 = 同轮 && 旧票.行动已结 !== false;
  const 冲击已结 = !本轮?.本点新冲击 && 同笔 && 旧票.冲击已结 !== false;
  if (冲击已结) 清本轮冲击(数据);
  const 有冲击 = 存在真实冲击(数据);
  const 允许恢复 = !有冲击 && !本轮?.有冲击 && !本轮?.有攻击;
  const 有行动标签 = asArr(顶层.行动标签).some(t => /^(探索|潜行|奔跑|战斗|休息|睡眠|制作|拉开距离\s*\d+\s*米)$/.test(String(t)));
  const 有行动 = !行动已结 && (分钟 > 0 || 零时真实行动 && (有行动标签 || !战斗中))
    && (!notificationSource || !!身份);
  const 上限派生值 = Number(顶层._派生?.架势上限);
  const 力竭豁免 = (效果加成聚合(主角, '主角.力竭豁免').add || 0) > 0;
  const 上限正常 = Math.max(0, Math.round(应用加成(8, 加成聚合(成就库, '主角.架势上限'))));
  const 上限 = Number.isFinite(上限派生值) ? ((主角.体力 === '力竭' && 力竭豁免 && 上限派生值 === 0) ? 上限正常 : 上限派生值) : 8;
  const 恢复 = 应用加成(2, 加成聚合(成就库, '主角.架势恢复速度'));
  const 原架 = Number(主角.当前架势) || 0;
  let 架 = clamp(原架, 0, 上限), 休息中 = false;
  const 改架 = (值, 因素) => { const 前 = 架, 后 = clamp(值, 0, 上限); if (后 !== 前) 记史(顶层, '架势', 因素, 后, 40, null, 前); 架 = 后; };
  if (架 !== 原架) 记史(顶层, '架势', 主角.体力 === '力竭' && !力竭豁免 ? '力竭静滞' : '上限调整', 架, 40, null, 原架);
  if (主角.体力 === '力竭' && !力竭豁免) { 改架(0, '力竭静滞'); 主角.冲击 = 0; }
  else if (战斗中) {
    const 轮首为零 = 架 <= 0;
    const 消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.架势消耗速度').percent || 0));
    const 主动休息 = hasTag(顶层.行动标签, '休息');
    if (有行动 && !主动休息) 改架(架 - (1 + 消耗效果 / 100), '行动消耗');
    const 冲击扣 = Math.max(0, Number(主角.冲击) || 0) > 0 ? Math.ceil(Math.max(0, Number(主角.冲击) || 0) / 10) : 0;
    if (冲击扣) 改架(架 - 冲击扣, '受击');
    const 失衡 = 有行动 && !主动休息 && (轮首为零 || 架 <= 0);
    休息中 = 有行动 && 允许恢复 && (主动休息 || 失衡);
    if (失衡) {
      const 通知 = 记剧情通知事件(顶层, '架势耗尽',
        '《注意！！！{{user}}已经失去平衡，本轮尝试的战斗行动必定失败。正文必须写出动作受阻和停下休整的经过。本轮不能把刚才的攻击、防御或闪避写成成功，也不能补上一轮新的反击。》',
        JSON.stringify(['架势耗尽', String(顶层.时间 || '')]));
      if (!通知) throw new Error('架势耗尽通知事件存储失败');
    }
    if (休息中) 改架(架 + 恢复, 失衡 ? '失衡休息' : '休息恢复');
    主角.冲击 = 0;
    if (有行动 && !主动休息 && !失衡) {
      const 拉开 = asArr(顶层.行动标签).find(t => /^拉开距离\s*\d+\s*米$/.test(String(t)));
      if (拉开) {
        const 实拉开 = Number(String(拉开).replace(/[^\d]/g, ''));
        if (Number.isFinite(实拉开) && 实拉开 > 0) for (const k of ['人类敌人','感染者敌人']) for (const e of Object.values(数据.敌人?.[k] || {})) if (e && e.敌人距离 != null) e.敌人距离 = (Number(e.敌人距离) || 0) + 实拉开;
      }
    }
  } else {
    const 冲击扣 = Math.ceil(Math.max(0, Number(主角.冲击) || 0) / 10);
    if (冲击扣) 改架(架 - 冲击扣, '受击');
    else if (有行动 && 允许恢复) 改架(架 + 恢复, '战斗外恢复');
    主角.冲击 = 0;
  }
  主角.当前架势 = 架;
  const 袭派 = 顶层._派生 || (顶层._派生 = {}), 同伴袭 = 袭派.同伴战斗袭击;
  if (战斗中 && 同伴袭 && typeof 同伴袭 === 'object') for (const 名 of Object.keys(同伴袭)) {
    const 报 = 同伴袭[名], 冲 = Math.max(0, Number(报?.冲击) || 0);
    const 敌 = 报?.目标 && (数据.敌人?.人类敌人?.[报.目标] || 数据.敌人?.感染者敌人?.[报.目标]);
    if (!敌 || !冲) continue;
    敌.敌人冲击 = (Number(敌.敌人冲击) || 0) + 冲;
    const 名串 = '伙伴·' + 名 + (报.动作 ? '·' + 报.动作 : '');
    敌._敌人架势来源 = 敌._敌人架势来源 ? 敌._敌人架势来源 + '、' + 名串 : 名串;
  }
  for (const k of ['人类敌人','感染者敌人']) for (const [id, e] of Object.entries(数据.敌人?.[k] || {})) {
    if (!e) continue;
    if (e.敌人架势 && e.敌人类型 !== '尸山血海') {
      let 当前 = Math.max(0, Number(e.敌人架势.当前) || 0);
      const 改敌 = (值, 因素) => { const 后 = Math.max(0, 值); if (后 !== 当前) 记敌史(顶层, e, 因素, 后, 当前); 当前 = 后; };
      if (战斗中 && e.敌人体力 === '力竭' && k === '感染者敌人') 改敌(0, '力竭静滞');
      else {
        if (战斗中 && 有行动 && !hasTag(顶层.行动标签, '休息')) 改敌(当前 - 1, '行动消耗');
        const 冲 = Math.max(0, Number(e.敌人冲击) || 0);
        if (冲) {
          改敌(当前 - Math.ceil(冲 / 10), '受击' + (e._敌人架势来源 ? '（' + e._敌人架势来源 + '）' : ''));
        }
      }
      e.敌人架势.当前 = 当前;
    }
    e.敌人冲击 = 0; e._敌人架势来源 = '';
  }
  袭派.同伴战斗袭击 = null;
  if (身份 && (有行动 || 有冲击)) 仓.战斗冲击结算 = { ...身份, 行动已结: 行动已结 || 有行动, 冲击已结: 冲击已结 || 有冲击 };
}

function 结算保存前冲击(context) {
  const vars = context?.variables, src = vars && 剧情通知变量来源.get(vars), 数据 = vars?.stat_data;
  if (!src || !数据?.顶层 || typeof context.message_content !== 'string') return false;
  const ctx = 移动现上下文(), 线 = 剧情通知现线(数据.顶层._派生);
  if (!脚本在任() || !src.聊天 || src.线 !== 线 || 线 === null || 生成前归属(ctx).聊天 !== src.聊天 || ctx?.chatMetadata !== src.元数据) return false;
  const 候选 = src.消息 ? src.候选页.filter(a => a.消息 === src.消息 && a.楼 === src.楼 && a.页 === src.页) : src.候选页;
  const 命中 = 候选.filter(a => { const p = 规范页号(ctx.chat?.[a.楼]); return ctx.chat?.[a.楼] === a.消息 && p.ok && p.页 === a.页 && String(a.消息.mes || '') === context.message_content; });
  if (命中.length !== 1) return false;
  const a = 命中[0];
  if (src.消息 && (src.消息 !== a.消息 || src.楼 !== a.楼 || src.页 !== a.页)) return false;
  src.消息 = a.消息; src.楼 = a.楼; src.页 = a.页; src.已定位 = true;
  const 仓 = 剧情通知仓(数据.顶层), 旧 = 仓.战斗冲击结算;
  const 同笔 = 旧 && 旧.聊天 === src.聊天 && 旧.线 === 线 && 旧.楼 === a.楼 && 旧.页 === a.页 && 旧.正文 === context.message_content;
  const 有冲击 = 存在真实冲击(数据);
  if (同笔) { if (有冲击) 清本轮冲击(数据); return true; }
  if (有冲击) {
    const 副 = _.cloneDeep(数据);
    继承剧情通知来源(数据, 副);
    结算架势(副, 0, 战斗中判定(副.顶层));
    剧情通知仓(副.顶层).战斗冲击结算 = { 聊天: src.聊天, 线, 楼: a.楼, 页: a.页, 正文: context.message_content };
    就地同步(数据, 副);
  } else if (src.冲击已结 === true) 仓.战斗冲击结算 = { 聊天: src.聊天, 线, 楼: a.楼, 页: a.页, 正文: context.message_content };
  return 有冲击 || src.冲击已结 === true;
}
Object.assign(__exports,{ 读最近反馈诊断, 结算, 派生, 读最近结算异常, 消费叙事回执, 修剪已消费日志, 待办提示行, 结果提示行, 同步待办注入, 基线样, 算温差, 算剧情阶段, 加成聚合, 应用加成, 可安全跳跃至计算, 跳跃结算, 窗口状态检查, 队列重整, 算响度, 算保暖值, 算暴露等级, 算暴露等级最终, 处理生火请求, 处理装备请求, 处理饮食请求, 路径移动结算, 算当前时段, 算下一时段边界, 算6小时边界, 定位停靠节点, 节点情报, 相邻节点情报, 白天分钟数, 效果加成聚合, 结算效果状态, 处理设备请求, 处理使用请求, 处理洗澡请求, 合并使用待办, 消费使用待办, 处理制作请求, 结算制作, 结算设备, 算遮蔽状态, 照明设备开启, 制作条件状态, 制作工具满足, 处理制作标记请求, 背包插入, 可堆叠合并, 背包移除, 找物品, 背包栏, 记日志, 记史, 感染度门槛, 处理充电请求, 处理丢弃请求, 处理拆分请求, 处理储藏点请求, 处理赠予请求, 栏插入, 栏移除, 背包FIFO触及半成品, 生成自然疾病 });

  const actualProviders = (() => {
    const 取已解锁集快照 = () => frozenView;
    const 已解锁集 = 取已解锁集快照;
    const 成就库静态 = {
 "不可能的成就-0000001": {
  "成就ID": "不可能的成就-0000001",
  "成就类型": "挑战成就",
  "成就级别": "不可能的成就",
  "成就名称": "无人喝彩的谢幕",
  "模糊达成条件": "单人击杀一只任意灾殃",
  "真实达成条件": "单人击杀一只任意灾殃",
  "成就描述": "",
  "附加奖励": "架势上限+10，架势非零时战斗行动绝对成功",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 10,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000002": {
  "成就ID": "不可能的成就-0000002",
  "成就类型": "挑战成就",
  "成就级别": "不可能的成就",
  "成就名称": "地狱迪斯科",
  "模糊达成条件": "彻底击杀一只“尸山血海”",
  "真实达成条件": "彻底击杀一只“尸山血海”",
  "成就描述": "",
  "附加奖励": "负重上限+8kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 8,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000001": {
  "成就ID": "颠覆的成就-0000001",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "突进",
  "模糊达成条件": "回避一次不可视之马的必中突进",
  "真实达成条件": "回避一次不可视之马的必中突进",
  "成就描述": "",
  "附加奖励": "短暂存活",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000001": {
  "成就ID": "永恒的成就-0000001",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "盲目追击",
  "模糊达成条件": "击杀一只“不可视之马”",
  "真实达成条件": "击杀一只“不可视之马”",
  "成就描述": "",
  "附加奖励": "架势上限+2，负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000002": {
  "成就ID": "永恒的成就-0000002",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "君临天下",
  "模糊达成条件": "击杀灾殃“王骸”",
  "真实达成条件": "击杀灾殃“王骸”",
  "成就描述": "",
  "附加奖励": "架势上限+5，攻击的冲击力更大，更容易击溃敌人架势",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000003": {
  "成就ID": "永恒的成就-0000003",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "岔路挽歌",
  "模糊达成条件": "击杀灾殃“歌者”",
  "真实达成条件": "击杀灾殃“歌者”",
  "成就描述": "",
  "附加奖励": "架势上限+5，响度等级-1",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   },
   {
    "目标变量": "主角.环境响度修正",
    "数值": -1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000004": {
  "成就ID": "永恒的成就-0000004",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "长夜难明",
  "模糊达成条件": "击杀灾殃“蛛暝”",
  "真实达成条件": "击杀灾殃“蛛暝”",
  "成就描述": "",
  "附加奖励": "架势上限+5，黑夜制作不受黑暗影响",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   },
   {
    "目标变量": "主角.黑夜制作豁免",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000005": {
  "成就ID": "永恒的成就-0000005",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "焚天余烬",
  "模糊达成条件": "击杀灾殃“烬骨”",
  "真实达成条件": "击杀灾殃“烬骨”",
  "成就描述": "",
  "附加奖励": "架势上限+5，温差临界值恒久-5",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   },
   {
    "目标变量": "主角.温差临界值修正",
    "数值": -5,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000006": {
  "成就ID": "永恒的成就-0000006",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "断臂金刚",
  "模糊达成条件": "击杀灾殃“贯魁”",
  "真实达成条件": "击杀灾殃“贯魁”",
  "成就描述": "",
  "附加奖励": "架势上限+5，投掷与射击判定绝对命中",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000007": {
  "成就ID": "永恒的成就-0000007",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "黠音尽朽",
  "模糊达成条件": "击杀灾殃“噪鬼”",
  "真实达成条件": "击杀灾殃“噪鬼”",
  "成就描述": "",
  "附加奖励": "架势上限+5，精神充沛时战斗行动绝对成功",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000008": {
  "成就ID": "永恒的成就-0000008",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "雾散雷寂",
  "模糊达成条件": "击杀灾殃“霆将”",
  "真实达成条件": "击杀灾殃“霆将”",
  "成就描述": "",
  "附加奖励": "架势上限+5，手机电量不会归零",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   },
   {
    "目标变量": "主角.电量下限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000003": {
  "成就ID": "不可能的成就-0000003",
  "成就类型": "挑战成就",
  "成就级别": "不可能的成就",
  "成就名称": "直到世界尽头",
  "模糊达成条件": "击杀所有类型的感染者",
  "真实达成条件": "击杀所有类型的感染者",
  "成就描述": "",
  "附加奖励": "架势上限+100。你的名字将永远回荡在温澜上空",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000002": {
  "成就ID": "颠覆的成就-0000002",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "狂奔出逃",
  "模糊达成条件": "从灾殃手中逃脱",
  "真实达成条件": "从灾殃手中逃脱",
  "成就描述": "",
  "附加奖励": "存活（无实际效果）",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000001": {
  "成就ID": "破格的成就-0000001",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "烤肉派对",
  "模糊达成条件": "通过焚烧彻底杀死一只感染者",
  "真实达成条件": "通过焚烧彻底杀死一只感染者",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000002": {
  "成就ID": "破格的成就-0000002",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "伤筋动骨",
  "模糊达成条件": "通过粉碎脊椎彻底杀死一只感染者",
  "真实达成条件": "通过粉碎脊椎彻底杀死一只感染者",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000003": {
  "成就ID": "破格的成就-0000003",
  "成就类型": "隐藏成就",
  "成就级别": "破格的成就",
  "成就名称": "金属中毒",
  "模糊达成条件": "通过铜毒彻底杀死一只感染者",
  "真实达成条件": "通过铜毒彻底杀死一只感染者",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000003": {
  "成就ID": "颠覆的成就-0000003",
  "成就类型": "隐藏成就",
  "成就级别": "颠覆的成就",
  "成就名称": "未知来电",
  "模糊达成条件": "识破灾殃“噪鬼”的人声求救伪装",
  "真实达成条件": "识破灾殃“噪鬼”的人声求救伪装",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000004": {
  "成就ID": "破格的成就-0000004",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "斗牛士",
  "模糊达成条件": "击杀一只牛型凶搏",
  "真实达成条件": "击杀一只牛型凶搏",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000005": {
  "成就ID": "破格的成就-0000005",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "野性难驯",
  "模糊达成条件": "击杀一只凶搏",
  "真实达成条件": "击杀一只凶搏",
  "成就描述": "",
  "附加奖励": "架势上限+1",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000004": {
  "成就ID": "颠覆的成就-0000004",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "忒修斯之船",
  "模糊达成条件": "击杀一只忒修斯秽行",
  "真实达成条件": "击杀一只忒修斯秽行",
  "成就描述": "",
  "附加奖励": "架势上限+2",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000005": {
  "成就ID": "颠覆的成就-0000005",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "没有朋友的荒野",
  "模糊达成条件": "击杀一个敌对人类",
  "真实达成条件": "击杀一个敌对人类",
  "成就描述": "",
  "附加奖励": "负重上限+1，架势上限+1",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000006": {
  "成就ID": "颠覆的成就-0000006",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "骨肉皮",
  "模糊达成条件": "食用人肉",
  "真实达成条件": "食用人肉",
  "成就描述": "",
  "附加奖励": "能量上限+200cal",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 200,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000009": {
  "成就ID": "永恒的成就-0000009",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "推倒高墙",
  "模糊达成条件": "捣毁100人以上的小型庇护所",
  "真实达成条件": "捣毁100人以上的小型庇护所",
  "成就描述": "",
  "附加奖励": "负重上限+4kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 4,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000001": {
  "成就ID": "既定的成就-0000001",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "强者愈弱……",
  "模糊达成条件": "使任意感染者失去行动能力",
  "真实达成条件": "使任意感染者失去行动能力",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000002": {
  "成就ID": "既定的成就-0000002",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "而弱者愈强",
  "模糊达成条件": "再次遭遇曾击倒过的感染者",
  "真实达成条件": "再次遭遇曾击倒过的感染者",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000007": {
  "成就ID": "颠覆的成就-0000007",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "向死而行",
  "模糊达成条件": "在灰缕症感染期间击杀敌人并存活",
  "真实达成条件": "在灰缕症感染期间击杀敌人并存活",
  "成就描述": "",
  "附加奖励": "所有疾病治愈时间-12小时",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "疾病.治愈时间缩减",
    "数值": 720,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000008": {
  "成就ID": "颠覆的成就-0000008",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "十分钟窒息",
  "模糊达成条件": "与任意感染者缠斗至对方力竭",
  "真实达成条件": "与任意感染者缠斗至对方力竭",
  "成就描述": "",
  "附加奖励": "架势上限+1，负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000006": {
  "成就ID": "破格的成就-0000006",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "重力信使",
  "模糊达成条件": "使用弹射物无伤击杀敌人",
  "真实达成条件": "使用弹射物无伤击杀敌人",
  "成就描述": "",
  "附加奖励": "负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000003": {
  "成就ID": "既定的成就-0000003",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "盲拆哑弹",
  "模糊达成条件": "使一个寂壳破裂",
  "真实达成条件": "使一个寂壳破裂",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000009": {
  "成就ID": "颠覆的成就-0000009",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "心跳过载",
  "模糊达成条件": "健康值降至20以下并存活",
  "真实达成条件": "健康值降至20以下并存活",
  "成就描述": "",
  "附加奖励": "负重上限+2，架势上限+2",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000007": {
  "成就ID": "破格的成就-0000007",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "架势崩解",
  "模糊达成条件": "单次重击完全打空敌人架势条",
  "真实达成条件": "单次重击完全打空敌人架势条",
  "成就描述": "",
  "附加奖励": "架势上限+2",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000010": {
  "成就ID": "颠覆的成就-0000010",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "物理法则",
  "模糊达成条件": "不直接使用任何武器击杀敌人",
  "真实达成条件": "不直接使用任何武器击杀敌人",
  "成就描述": "",
  "附加奖励": "架势上限+2，负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000004": {
  "成就ID": "既定的成就-0000004",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "简易工业杀戮",
  "模糊达成条件": "获得改装射钉枪",
  "真实达成条件": "获得改装射钉枪",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000005": {
  "成就ID": "既定的成就-0000005",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "弦上之歌",
  "模糊达成条件": "获得弓",
  "真实达成条件": "获得弓",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000008": {
  "成就ID": "破格的成就-0000008",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "黑铁与火药",
  "模糊达成条件": "获得枪械",
  "真实达成条件": "获得枪械",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000009": {
  "成就ID": "破格的成就-0000009",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "温澜小伙能量大",
  "模糊达成条件": "获得炸药",
  "真实达成条件": "获得炸药",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000010": {
  "成就ID": "破格的成就-0000010",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "致命配方",
  "模糊达成条件": "获得比赛级的减装药铜弹头子弹",
  "真实达成条件": "获得比赛级的减装药铜弹头子弹",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000006": {
  "成就ID": "既定的成就-0000006",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "暖冬序曲",
  "模糊达成条件": "穿满全身七件服装",
  "真实达成条件": "穿满全身七件服装",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000007": {
  "成就ID": "既定的成就-0000007",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "抱歉，今天不行",
  "模糊达成条件": "靠防具挡下一次攻击",
  "真实达成条件": "靠防具挡下一次攻击",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000004": {
  "成就ID": "不可能的成就-0000004",
  "成就类型": "隐藏成就",
  "成就级别": "不可能的成就",
  "成就名称": "神眷",
  "模糊达成条件": "发动一次死亡回归",
  "真实达成条件": "发动一次死亡回归",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000005": {
  "成就ID": "不可能的成就-0000005",
  "成就类型": "隐藏成就",
  "成就级别": "不可能的成就",
  "成就名称": "扣响天堂之门",
  "模糊达成条件": "发动十次死亡回归",
  "真实达成条件": "发动十次死亡回归",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000006": {
  "成就ID": "不可能的成就-0000006",
  "成就类型": "隐藏成就",
  "成就级别": "不可能的成就",
  "成就名称": "Day by Day",
  "模糊达成条件": "发动一百次死亡回归",
  "真实达成条件": "发动一百次死亡回归",
  "成就描述": "",
  "附加奖励": "死亡回归不再消耗精神",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.回归精神消耗减免",
    "数值": 100,
    "类型": "percent"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000008": {
  "成就ID": "既定的成就-0000008",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "生死相依",
  "模糊达成条件": "获得值得信赖的战友",
  "真实达成条件": "获得“绝对托付”信任级别的战友",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "永恒的成就-0000010": {
  "成就ID": "永恒的成就-0000010",
  "成就类型": "挑战成就",
  "成就级别": "永恒的成就",
  "成就名称": "末世情书",
  "模糊达成条件": "向中意之人表白",
  "真实达成条件": "向中意之人表白",
  "成就描述": "",
  "附加奖励": "精神上限+10",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.精神上限",
    "数值": 10,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000009": {
  "成就ID": "既定的成就-0000009",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "尘归于尘",
  "模糊达成条件": "目睹队友死亡",
  "真实达成条件": "目睹队友死亡",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000010": {
  "成就ID": "既定的成就-0000010",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "昂贵的善意",
  "模糊达成条件": "第一次受到背叛",
  "真实达成条件": "第一次受到背叛",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000011": {
  "成就ID": "颠覆的成就-0000011",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "吃饱喝足",
  "模糊达成条件": "连续10天保持健康",
  "真实达成条件": "连续10天维持健康值为100",
  "成就描述": "",
  "附加奖励": "负重上限+2kg，架势上限+1",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000011": {
  "成就ID": "既定的成就-0000011",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "盲行特区",
  "模糊达成条件": "进入瘴流区",
  "真实达成条件": "进入瘴流区",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000012": {
  "成就ID": "既定的成就-0000012",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "废铁炼金术",
  "模糊达成条件": "制作自己的第一件DIY作品",
  "真实达成条件": "制作自己的第一件DIY作品",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000011": {
  "成就ID": "破格的成就-0000011",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "断尾求生",
  "模糊达成条件": "阻断灰缕症感染",
  "真实达成条件": "通过高浓度铜离子溶液或截肢成功阻断灰缕症感染",
  "成就描述": "",
  "附加奖励": "水分上限+100ml",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.水分上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000013": {
  "成就ID": "既定的成就-0000013",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "药到病除",
  "模糊达成条件": "治疗一次疾病",
  "真实达成条件": "治疗一次疾病",
  "成就描述": "",
  "附加奖励": "水分上限+100ml",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.水分上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000014": {
  "成就ID": "既定的成就-0000014",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "双人成行",
  "模糊达成条件": "获得一个同行伙伴",
  "真实达成条件": "获得一个同行伙伴",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000015": {
  "成就ID": "既定的成就-0000015",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "恶之花",
  "模糊达成条件": "与一只感染者做爱",
  "真实达成条件": "与一只感染者做爱",
  "成就描述": "",
  "附加奖励": "负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000016": {
  "成就ID": "既定的成就-0000016",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "荒诞盛宴",
  "模糊达成条件": "烹饪并食用一次野生昆虫",
  "真实达成条件": "烹饪并食用一次野生昆虫",
  "成就描述": "",
  "附加奖励": "能量上限+100cal",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000012": {
  "成就ID": "破格的成就-0000012",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "狗咬狗",
  "模糊达成条件": "使用伪造的物品进行交易",
  "真实达成条件": "使用伪造的物品进行交易",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000012": {
  "成就ID": "颠覆的成就-0000012",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "静默死线",
  "模糊达成条件": "在潜行状态下暗杀一名敌人",
  "真实达成条件": "在潜行状态下暗杀一名敌人",
  "成就描述": "",
  "附加奖励": "行动响度永远 -1 级",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.环境响度修正",
    "数值": -1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000017": {
  "成就ID": "既定的成就-0000017",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "寒夜微芒",
  "模糊达成条件": "成功点燃一处篝火",
  "真实达成条件": "成功点燃一处篝火",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000018": {
  "成就ID": "既定的成就-0000018",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "巧手拆解",
  "模糊达成条件": "从废弃物中剥离“？？？”",
  "真实达成条件": "成功通过拆解废弃物品提取出纯铜",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000019": {
  "成就ID": "既定的成就-0000019",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "生死两清",
  "模糊达成条件": "完成一次以物易物交易",
  "真实达成条件": "完成一次以物易物交易",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000013": {
  "成就ID": "颠覆的成就-0000013",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "尚未冰冷",
  "模糊达成条件": "在健康值处于20以下时击杀敌人",
  "真实达成条件": "在健康值处于20以下时击杀敌人",
  "成就描述": "",
  "附加奖励": "架势上限+5",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000013": {
  "成就ID": "破格的成就-0000013",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "重负如山",
  "模糊达成条件": "携带超出负重上限5kg以上的物资进行旅程",
  "真实达成条件": "携带超出负重上限5kg以上的物资进行旅程",
  "成就描述": "",
  "附加奖励": "负重上限+2kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000020": {
  "成就ID": "既定的成就-0000020",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "牺牲意志",
  "模糊达成条件": "为拯救他人选择牺牲",
  "真实达成条件": "为拯救他人选择牺牲",
  "成就描述": "",
  "附加奖励": "你的同伴会更主动地牺牲来避免你的死亡",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000021": {
  "成就ID": "既定的成就-0000021",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "烟火",
  "模糊达成条件": "引燃室内高浓度殃尘制造一次粉尘爆炸",
  "真实达成条件": "引燃室内高浓度殃尘制造一次粉尘爆炸",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000022": {
  "成就ID": "既定的成就-0000022",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "翻江倒海",
  "模糊达成条件": "食用变质或过期的食物引发一次疾病",
  "真实达成条件": "食用变质或过期的食物引发一次疾病",
  "成就描述": "",
  "附加奖励": "能量上限+50cal",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 50,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000014": {
  "成就ID": "颠覆的成就-0000014",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "借刀杀人",
  "模糊达成条件": "诱导感染者击杀另一名敌对人类幸存者",
  "真实达成条件": "诱导感染者击杀另一名敌对人类幸存者",
  "成就描述": "",
  "附加奖励": "架势上限+1，负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000023": {
  "成就ID": "既定的成就-0000023",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "向死而生",
  "模糊达成条件": "用回溯打破死局",
  "真实达成条件": "在死亡回归复活后的10分钟物理窗口期内再次自杀，成功越过死档回溯至更早存档",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000024": {
  "成就ID": "既定的成就-0000024",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "窥探私密",
  "模糊达成条件": "撞见同伴在安全隐蔽处进行私密宣泄或自慰",
  "真实达成条件": "撞见同伴在安全隐蔽处进行私密宣泄或自慰",
  "成就描述": "",
  "附加奖励": "水分上限+100ml",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.水分上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000014": {
  "成就ID": "破格的成就-0000014",
  "成就类型": "隐藏成就",
  "成就级别": "破格的成就",
  "成就名称": "天鹅绒地下",
  "模糊达成条件": "完成一次肉体交易",
  "真实达成条件": "完成一次肉体交易",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000025": {
  "成就ID": "既定的成就-0000025",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "食腐法则",
  "模糊达成条件": "食用感染者的肉",
  "真实达成条件": "食用感染者的肉",
  "成就描述": "",
  "附加奖励": "能量上限+100cal",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000026": {
  "成就ID": "既定的成就-0000026",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "收音机头",
  "模糊达成条件": "通过无线电收音设备成功收听一次幸存者广播",
  "真实达成条件": "通过无线电收音设备成功收听一次幸存者广播",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000015": {
  "成就ID": "破格的成就-0000015",
  "成就类型": "隐藏成就",
  "成就级别": "破格的成就",
  "成就名称": "冷血动物",
  "模糊达成条件": "拒绝陌生幸存者的求救并任其死亡",
  "真实达成条件": "拒绝陌生幸存者的求救并任其死亡",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000016": {
  "成就ID": "破格的成就-0000016",
  "成就类型": "隐藏成就",
  "成就级别": "破格的成就",
  "成就名称": "落水狗",
  "模糊达成条件": "在背叛同伴后独自逃脱",
  "真实达成条件": "在背叛同伴后独自逃脱",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000017": {
  "成就ID": "破格的成就-0000017",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "伪善亦善",
  "模糊达成条件": "把物资无偿分给陌生人",
  "真实达成条件": "把物资无偿分给陌生人",
  "成就描述": "",
  "附加奖励": "水分上限+100ml",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.水分上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000018": {
  "成就ID": "破格的成就-0000018",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "防弹尊严",
  "模糊达成条件": "装备一件完整无损的高级专业防具",
  "真实达成条件": "装备一件完整无损的高级专业防具",
  "成就描述": "",
  "附加奖励": "架势上限+2",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000019": {
  "成就ID": "破格的成就-0000019",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "就算被血色侵染",
  "模糊达成条件": "亲手处死一名感染的人类同伴",
  "真实达成条件": "亲手处死一名感染的人类同伴",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000015": {
  "成就ID": "颠覆的成就-0000015",
  "成就类型": "隐藏成就",
  "成就级别": "颠覆的成就",
  "成就名称": "{{user}}的救赎",
  "模糊达成条件": "从人类势力的囚禁中逃脱。",
  "真实达成条件": "从人类势力的囚禁中逃脱。",
  "成就描述": "",
  "附加奖励": "食物能量转化+10%",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.饮食转化效率",
    "数值": 10,
    "类型": "percent"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000027": {
  "成就ID": "既定的成就-0000027",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "工业之血",
  "模糊达成条件": "从废弃车辆中提取出可用汽油。",
  "真实达成条件": "从废弃车辆中提取出可用汽油。",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000028": {
  "成就ID": "既定的成就-0000028",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "工业心脏",
  "模糊达成条件": "获得柴油发动机",
  "真实达成条件": "获得柴油发动机",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000020": {
  "成就ID": "破格的成就-0000020",
  "成就类型": "隐藏成就",
  "成就级别": "破格的成就",
  "成就名称": "火上撒盐",
  "模糊达成条件": "被自己引发的火焰烧死。",
  "真实达成条件": "被自己引发的火焰烧死。",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000029": {
  "成就ID": "既定的成就-0000029",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "星人",
  "模糊达成条件": "在流星雨之夜仰望星空。",
  "真实达成条件": "在流星雨之夜仰望星空。",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000016": {
  "成就ID": "颠覆的成就-0000016",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "极地寒流",
  "模糊达成条件": "在12月深冬的室外暴风雪中露宿一晚并存活",
  "真实达成条件": "在12月深冬的室外暴风雪中露宿一晚并存活",
  "成就描述": "",
  "附加奖励": "篝火燃烧时间+20%",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.燃料效率",
    "数值": 20,
    "类型": "percent"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000030": {
  "成就ID": "既定的成就-0000030",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "焦油味",
  "模糊达成条件": "亲眼目睹轮船庇护所的炼油设施",
  "真实达成条件": "亲眼目睹轮船庇护所的炼油设施",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000031": {
  "成就ID": "既定的成就-0000031",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "河道淘金",
  "模糊达成条件": "在水系中成功捕获一条可食用鱼类",
  "真实达成条件": "在水系中成功捕获一条可食用鱼类",
  "成就描述": "",
  "附加奖励": "能量上限+50cal",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 50,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000032": {
  "成就ID": "既定的成就-0000032",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "天生狂野",
  "模糊达成条件": "通过打猎杀死一只正常动物",
  "真实达成条件": "通过打猎杀死一只正常动物",
  "成就描述": "",
  "附加奖励": "能量上限+100cal，水分上限+100ml",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 100,
    "类型": "add"
   },
   {
    "目标变量": "主角.水分上限",
    "数值": 100,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000017": {
  "成就ID": "颠覆的成就-0000017",
  "成就类型": "隐藏成就",
  "成就级别": "颠覆的成就",
  "成就名称": "早安，温澜",
  "模糊达成条件": "击败新手教程中的感染者",
  "真实达成条件": "击败新手教程中的感染者",
  "成就描述": "",
  "附加奖励": "架势上限+1",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000033": {
  "成就ID": "既定的成就-0000033",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "极光交响乐",
  "模糊达成条件": "目睹地磁暴引发的极光",
  "真实达成条件": "目睹地磁暴引发的极光",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000034": {
  "成就ID": "既定的成就-0000034",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "隐入尘烟",
  "模糊达成条件": "经历9月7日的大风天，目睹殃尘弥散于市区",
  "真实达成条件": "经历9月7日的大风天，目睹殃尘弥散于市区",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000035": {
  "成就ID": "既定的成就-0000035",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "日暮",
  "模糊达成条件": "目睹9月1日混乱的街道",
  "真实达成条件": "目睹9月1日混乱的街道",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000036": {
  "成就ID": "既定的成就-0000036",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "新手村的满级大佬？！",
  "模糊达成条件": "在新手教程中死亡3次以上",
  "真实达成条件": "在新手教程中死亡3次以上",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000037": {
  "成就ID": "既定的成就-0000037",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "流星之下",
  "模糊达成条件": "目睹9月15日的流星雨",
  "真实达成条件": "目睹9月15日的流星雨",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000038": {
  "成就ID": "既定的成就-0000038",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "重金属法则",
  "模糊达成条件": "得知纯铜对感染者的特殊作用",
  "真实达成条件": "得知纯铜对感染者的特殊作用",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000039": {
  "成就ID": "既定的成就-0000039",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "燃烬之城",
  "模糊达成条件": "目睹10月16日市区的大火",
  "真实达成条件": "目睹10月16日市区的大火",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000040": {
  "成就ID": "既定的成就-0000040",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "井底之蛙",
  "模糊达成条件": "目睹台风眼的圆形晴空。",
  "真实达成条件": "目睹台风眼的圆形晴空。",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000041": {
  "成就ID": "既定的成就-0000041",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "无线电之歌",
  "模糊达成条件": "于9月4日听到磁暴后的首次广播",
  "真实达成条件": "于9月4日听到磁暴后的首次广播",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000042": {
  "成就ID": "既定的成就-0000042",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "斯卡布罗市集",
  "模糊达成条件": "参与11月市区内的幸存者市集",
  "真实达成条件": "参与11月市区内的幸存者市集",
  "成就描述": "",
  "附加奖励": "负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000018": {
  "成就ID": "颠覆的成就-0000018",
  "成就类型": "隐藏成就",
  "成就级别": "颠覆的成就",
  "成就名称": "出温澜记",
  "模糊达成条件": "参与11月3日到11月7日之间的黑岩监狱远迁行动",
  "真实达成条件": "参与11月3日到11月7日之间的黑岩监狱远迁行动",
  "成就描述": "",
  "附加奖励": "架势上限+2",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000019": {
  "成就ID": "颠覆的成就-0000019",
  "成就类型": "隐藏成就",
  "成就级别": "颠覆的成就",
  "成就名称": "坏药",
  "模糊达成条件": "使用假疫苗注射",
  "真实达成条件": "使用假疫苗注射",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000020": {
  "成就ID": "颠覆的成就-0000020",
  "成就类型": "隐藏成就",
  "成就级别": "颠覆的成就",
  "成就名称": "假心话",
  "模糊达成条件": "知晓莉耶芙的真面目",
  "真实达成条件": "知晓莉耶芙的真面目",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000007": {
  "成就ID": "不可能的成就-0000007",
  "成就类型": "隐藏成就",
  "成就级别": "不可能的成就",
  "成就名称": "呼唤爱的谢幕",
  "模糊达成条件": "彻底击杀跨轮回追杀的三只灾殃",
  "真实达成条件": "彻底击杀跨轮回追杀的三只灾殃",
  "成就描述": "",
  "附加奖励": "能量上限+1000cal，水分上限+1000ml",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.能量上限",
    "数值": 1000,
    "类型": "add"
   },
   {
    "目标变量": "主角.水分上限",
    "数值": 1000,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000021": {
  "成就ID": "颠覆的成就-0000021",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "摇篮曲",
  "模糊达成条件": "查清楚浣能村10月16日开始的灭户真相",
  "真实达成条件": "发现浣能村10月16日的灭户凶手是藏在村内的灾殃蛛暝",
  "成就描述": "",
  "附加奖励": "架势上限+4",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 4,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000022": {
  "成就ID": "颠覆的成就-0000022",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "决战前夕",
  "模糊达成条件": "参与黑岩监狱9月28日反击战",
  "真实达成条件": "参与黑岩监狱9月28日反击战并存活至9月29日取得胜利",
  "成就描述": "",
  "附加奖励": "架势上限+2，负重上限+1kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   },
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000023": {
  "成就ID": "颠覆的成就-0000023",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "自然法则",
  "模糊达成条件": "在未穿戴任何防具与衣物的裸身状态下，击杀一只感染者",
  "真实达成条件": "在未穿戴任何防具与衣物的裸身状态下，击杀一只感染者",
  "成就描述": "",
  "附加奖励": "负重上限+2kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000043": {
  "成就ID": "既定的成就-0000043",
  "成就类型": "隐藏成就",
  "成就级别": "既定的成就",
  "成就名称": "择日而亡",
  "模糊达成条件": "在同一地点死亡两次",
  "真实达成条件": "在同一地点死亡两次",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000044": {
  "成就ID": "既定的成就-0000044",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "泪洒天堂",
  "模糊达成条件": "亲手埋葬一个人",
  "真实达成条件": "亲手埋葬一个人",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000045": {
  "成就ID": "既定的成就-0000045",
  "成就类型": "挑战成就",
  "成就级别": "既定的成就",
  "成就名称": "头条新闻",
  "模糊达成条件": "与其他幸存者或庇护所交换情报",
  "真实达成条件": "与其他幸存者或庇护所交换情报",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": null,
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "颠覆的成就-0000024": {
  "成就ID": "颠覆的成就-0000024",
  "成就类型": "挑战成就",
  "成就级别": "颠覆的成就",
  "成就名称": "对抗强权",
  "模糊达成条件": "参与10月的哈基米猫罐厂底层起义并存活",
  "真实达成条件": "参与10月的哈基米猫罐厂底层起义并存活",
  "成就描述": "",
  "附加奖励": "架势上限+2",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "破格的成就-0000021": {
  "成就ID": "破格的成就-0000021",
  "成就类型": "挑战成就",
  "成就级别": "破格的成就",
  "成就名称": "地狱公路",
  "模糊达成条件": "随黑岩监狱远征队深入市区完成一次远征，并活着返回庇护所",
  "真实达成条件": "随黑岩监狱远征队深入市区完成一次远征，并活着返回庇护所",
  "成就描述": "",
  "附加奖励": "负重上限+2kg",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "不可能的成就-0000008": {
  "成就ID": "不可能的成就-0000008",
  "成就类型": "隐藏成就",
  "成就级别": "不可能的成就",
  "成就名称": "亡命之徒无路可退",
  "模糊达成条件": "带领浣能村、黑岩监狱、哈基米猫罐厂任意一个庇护所撑过10月20日台风后的尸潮",
  "真实达成条件": "带领浣能村、黑岩监狱、哈基米猫罐厂任意一个庇护所撑过10月20日台风后的尸潮",
  "成就描述": "",
  "附加奖励": "暴露等级永久-1，架势上限+5",
  "激活时间": null,
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 5,
    "类型": "add"
   },
   {
    "目标变量": "主角.殃尘暴露耐受",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": false
 },
 "既定的成就-0000046": {
  "成就ID": "既定的成就-0000046",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "等待破晓",
  "模糊达成条件": "活下去",
  "真实达成条件": "存活至2026年1月1日赢得救援",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月2日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000047": {
  "成就ID": "既定的成就-0000047",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "旧日蓝图",
  "模糊达成条件": "获得温澜市地图",
  "真实达成条件": "获得温澜市地图",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月3日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000048": {
  "成就ID": "既定的成就-0000048",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "瓶中信",
  "模糊达成条件": "拿出手机",
  "真实达成条件": "拿出手机",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月1日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000049": {
  "成就ID": "既定的成就-0000049",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "温馨栖息地",
  "模糊达成条件": "回到家",
  "真实达成条件": "回到家",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月1日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000050": {
  "成就ID": "既定的成就-0000050",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "如狼似渴",
  "模糊达成条件": "填饱肚子",
  "真实达成条件": "填饱肚子",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月2日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000051": {
  "成就ID": "既定的成就-0000051",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "沉静之水",
  "模糊达成条件": "找到水源",
  "真实达成条件": "找到水源",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月2日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000052": {
  "成就ID": "既定的成就-0000052",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "武装到牙齿",
  "模糊达成条件": "获得趁手的武器",
  "真实达成条件": "获得趁手的武器",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月2日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000053": {
  "成就ID": "既定的成就-0000053",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "掌中电",
  "模糊达成条件": "为手机寻找充电宝",
  "真实达成条件": "为手机寻找充电宝",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "9月4日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000054": {
  "成就ID": "既定的成就-0000054",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "与狼共舞",
  "模糊达成条件": "防范流窜逃犯",
  "真实达成条件": "存活至9月14日",
  "成就描述": "",
  "附加奖励": "负重上限+1kg",
  "激活时间": "9月9日",
  "加成效果": [
   {
    "目标变量": "主角.负重上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "不可能的成就-0000009": {
  "成就ID": "不可能的成就-0000009",
  "成就类型": "引导成就",
  "成就级别": "不可能的成就",
  "成就名称": "古城无波",
  "模糊达成条件": "阻止大灭绝事件",
  "真实达成条件": "通过给玉衡堰泄洪避免决堤事件",
  "成就描述": "",
  "附加奖励": "手机耗电速度减半",
  "激活时间": "10月5日",
  "加成效果": [
   {
    "目标变量": "主角.待机耗电减免",
    "数值": 50,
    "类型": "percent"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000055": {
  "成就ID": "既定的成就-0000055",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "雨中秋",
  "模糊达成条件": "欢庆中秋节",
  "真实达成条件": "度过10月6日的中秋节",
  "成就描述": "",
  "附加奖励": "食物能量转化 +10%",
  "激活时间": "10月4日",
  "加成效果": [
   {
    "目标变量": "主角.饮食转化效率",
    "数值": 10,
    "类型": "percent"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000056": {
  "成就ID": "既定的成就-0000056",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "流浪猫之舞",
  "模糊达成条件": "造访哈基米猫罐厂庇护所",
  "真实达成条件": "造访哈基米猫罐厂庇护所或存活至10月22日",
  "成就描述": "",
  "附加奖励": "架势上限+1",
  "激活时间": "9月21日",
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000057": {
  "成就ID": "既定的成就-0000057",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "乡村老路",
  "模糊达成条件": "造访浣能村聚居地",
  "真实达成条件": "造访浣能村聚居地或存活至10月28日",
  "成就描述": "",
  "附加奖励": "架势上限+1",
  "激活时间": "9月21日",
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000058": {
  "成就ID": "既定的成就-0000058",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "推翻巴别塔",
  "模糊达成条件": "造访黑岩监狱庇护所",
  "真实达成条件": "造访黑岩监狱庇护所或存活至10月29日",
  "成就描述": "",
  "附加奖励": "架势上限+1",
  "激活时间": "9月21日",
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "颠覆的成就-0000025": {
  "成就ID": "颠覆的成就-0000025",
  "成就类型": "引导成就",
  "成就级别": "颠覆的成就",
  "成就名称": "雨落狂流之暗",
  "模糊达成条件": "于暴风中存活",
  "真实达成条件": "撑过台风过境，存活至10月21日",
  "成就描述": "",
  "附加奖励": "架势上限+2",
  "激活时间": "10月20日",
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 2,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000059": {
  "成就ID": "既定的成就-0000059",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "愚人船",
  "模糊达成条件": "造访轮船庇护所",
  "真实达成条件": "造访轮船庇护所",
  "成就描述": "",
  "附加奖励": "架势上限+1",
  "激活时间": "11月8日",
  "加成效果": [
   {
    "目标变量": "主角.架势上限",
    "数值": 1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000060": {
  "成就ID": "既定的成就-0000060",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "暴风雪前夜",
  "模糊达成条件": "储备过冬物资",
  "真实达成条件": "储备过冬物资，存活至12月14日",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "11月8日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "永恒的成就-0000011": {
  "成就ID": "永恒的成就-0000011",
  "成就类型": "引导成就",
  "成就级别": "永恒的成就",
  "成就名称": "安慰剂",
  "模糊达成条件": "获得“疫苗”",
  "真实达成条件": "获得假疫苗或在11月22日识破疫苗的真面目",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "11月15日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "永恒的成就-0000012": {
  "成就ID": "永恒的成就-0000012",
  "成就类型": "引导成就",
  "成就级别": "永恒的成就",
  "成就名称": "虚妄童话",
  "模糊达成条件": "前往看火人瞭望塔、向日葵小屋和旧灯塔收集齐3本童话",
  "真实达成条件": "获得《格林童话》、《爱丽丝梦游仙境》、《安徒生童话》三本书",
  "成就描述": "",
  "附加奖励": "响度等级-1",
  "激活时间": "11月23日",
  "加成效果": [
   {
    "目标变量": "主角.环境响度修正",
    "数值": -1,
    "类型": "add"
   }
  ],
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 },
 "既定的成就-0000061": {
  "成就ID": "既定的成就-0000061",
  "成就类型": "引导成就",
  "成就级别": "既定的成就",
  "成就名称": "漫长冷冬",
  "模糊达成条件": "活过暴风雪",
  "真实达成条件": "活过暴风雪，存活至2026年1月1日",
  "成就描述": "",
  "附加奖励": "无",
  "激活时间": "12月14日",
  "加成效果": null,
  "是否解锁": false,
  "解锁时间": null,
  "达成描述": "",
  "来源": "世界书指定",
  "是否展示于状态栏": true
 }
};

function 常量(id){return 成就库静态[id]||null;}
function 成就聚合(目标, 集参数) {
  let add = 0, percent = 0, mult = [], div = [];
  const 集 = (集参数 && typeof 集参数 === 'object') ? 集参数 : 取已解锁集快照();
  Object.entries(集).forEach(([id, st]) => {
    const 条 = 常量(id) || st; // 手写成就取常量完整定义；AI 生成成就在 chatMetadata 自带定义
    if (!条 || !条.加成效果) return;
    const 列表 = Array.isArray(条.加成效果) ? 条.加成效果 : [条.加成效果];
    列表.forEach(e => {
      if (!e || e.目标变量 !== 目标) return;
      const v = Number(e.数值) || 0;
      if (e.类型 === 'add') add += v;
      else if (e.类型 === 'subtract') add -= v;
      else if (e.类型 === 'percent') percent += v;
      else if (e.类型 === 'multiply') mult.push(v);
      else if (e.类型 === 'divide') div.push(v);
    });
  });
  return { add, percent, mult, div };
}
function 应用加成(基础, 加成) {
  let v = 基础 + (加成.add || 0);
  if (加成.percent) v *= 1 + (加成.percent / 100);
  (加成.mult || []).forEach(m => { v *= m; });
  (加成.div || []).forEach(d => { if (d) v /= d; });
  return v;
}
// --- 列表派生（供前端/状态栏；激活时间按当前时间门控）---
function 已到激活时间(a, 当前时间) {
  if (!a?.激活时间) return false;
  const m = String(a.激活时间).match(/(\d+)月(\d+)日/);
  if (!m) return true;
  const t = 当前时间 || '';
  // 激活时间只写月日，锚定时间线起点年（2025）：到点即长期生效，跨年不重新锁上
  const 目标 = new Date(2025, +m[1] - 1, +m[2]).getTime();
  return new Date(t).getTime() >= 目标;
}
// 激活时间只写月日（如 "9月3日"）：解析为 月*100+日 供数值排序；无月日（永不展示/异常）排最后
function 月日序(条) {
  const m = String(条?.激活时间 || '').match(/(\d+)月(\d+)日/);
  return m ? (+m[1]) * 100 + (+m[2]) : Number.POSITIVE_INFINITY;
}
function 已解锁成就列表(数据, 集参数) {
  const 集 = (集参数 && typeof 集参数 === 'object') ? 集参数 : 取已解锁集快照();
  return Object.entries(集)
    .map(([id, st]) => ({ id, 时间: st?.解锁时间 || '' }))
    .sort((a, b) => String(a.时间).localeCompare(String(b.时间)))
    .map(x => x.id);
}
function 未解锁成就列表(数据, 集参数) {
  const 当前 = 数据?.顶层?.时间;
  const 已 = (集参数 && typeof 集参数 === 'object') ? 集参数 : 取已解锁集快照();
  return Object.keys(成就库静态).filter(id => {
    if (已[id]) return false;
    const a = 成就库静态[id];
    // 引导成就未达激活时间（含 null=永不展示）恒隐藏，不进入未解锁列表（小手机/状态栏均不显示）
    if (a?.成就类型 === '引导成就' && !已到激活时间(a, 当前)) return false;
    return true;
  });
}
function 状态栏成就列表(数据, 集参数) {
  const 当前 = 数据?.顶层?.时间;
  const 已 = (集参数 && typeof 集参数 === 'object') ? 集参数 : 取已解锁集快照();
  return Object.entries(成就库静态)
    .filter(([id, a]) => !已[id] && a.成就类型 === '引导成就' && 已到激活时间(a, 当前))
    // 激活时间只写「月日」：字符串序会把 10月1日 排到 9月3日 之前，必须按月日数值序（同日保持常量库顺序）
    .sort((a, b) => 月日序(a[1]) - 月日序(b[1]))
    .map(([id]) => id);
}
function 同步派生(数据, 覆盖集) {
  const 集 = (覆盖集 && typeof 覆盖集 === 'object') ? 覆盖集 : null;
  // 形状容错：外部事件桥/旧存档可能给出字符串/数组等非对象（否则写字段会抛错，且调用方 try 会把它误报成业务失败）
  if (!数据 || typeof 数据 !== 'object' || Array.isArray(数据)) return;
  if (!数据.顶层 || typeof 数据.顶层 !== 'object' || Array.isArray(数据.顶层)) 数据.顶层 = {};
  数据.顶层._派生 = 数据.顶层._派生 || {};
  if (typeof 数据.顶层._派生 !== 'object' || Array.isArray(数据.顶层._派生)) 数据.顶层._派生 = {};
  const 顶层 = 数据.顶层;
  const 派 = 顶层._派生;
  // 判定清单为动态生成（常量 − 已解锁集），天然无"已达成残留"，无需净化
  // 聚合镜像：冷代码各结算处直接调成就聚合(目标)，此处仅存全量聚合供前端（目标变量→{加,百分比,乘,除}）
  const 聚合 = {};
  const 集源 = 集 || 已解锁集();
  Object.keys(集源).forEach(id => {
    const 条 = 常量(id) || 集源[id];
    if (!条?.加成效果) return;
    const 列表 = Array.isArray(条.加成效果) ? 条.加成效果 : [条.加成效果];
    列表.forEach(e => {
      if (!e?.目标变量) return;
      const o = 聚合[e.目标变量] || (聚合[e.目标变量] = { 加: 0, 百分比: 0, 乘: [], 除: [] });
      const v = Number(e.数值) || 0;
      if (e.类型 === 'add') o.加 += v;
      else if (e.类型 === 'subtract') o.加 -= v;
      else if (e.类型 === 'percent') o.百分比 += v;
      else if (e.类型 === 'multiply') o.乘.push(v);
      else if (e.类型 === 'divide') o.除.push(v);
    });
  });
  派.加成聚合 = 聚合;
  派.已解锁成就列表 = 已解锁成就列表(数据, 集 || undefined);
  派.未解锁成就列表 = 未解锁成就列表(数据, 集 || undefined);
  派.状态栏成就列表 = 状态栏成就列表(数据, 集 || undefined);
}

    return {aggregate: 成就聚合, apply: 应用加成, mirror: 同步派生};
  })();
  const actualPhone = (() => {
    const clamp = (v, min, max) => nativeMath.max(min, nativeMath.min(max, Number(v) || 0));
    function 成就聚合值(目标) {
  try { const 桥 = 取共享接口('成就聚合'); return (typeof 桥 === 'function' && 桥.call(globalThis, 目标)) || { add: 0, percent: 0, mult: [], div: [] }; }
  catch { return { add: 0, percent: 0, mult: [], div: [] }; }
}
function 手机电量下限() { return clamp(Number(成就聚合值('主角.电量下限').add) || 0, 0, 100); }
function 待机耗电减免() { return clamp(Number(成就聚合值('主角.待机耗电减免').percent) || 0, 0, 100); }

function 结算手机(数据, 分钟, 已供电分钟) {
  if (!数据 || typeof 数据 !== 'object') return;
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  let 剩余分钟 = Number(分钟) || 0;
  if (!(剩余分钟 > 0)) return;
  // 本批次手机电源已连接的分钟数：冷代码按「实供分钟」传入（充电宝中途耗尽/接力按实际累加，固定电源与起始满电=整批）；
  // 未传该参数（旧冷代码/旧调用方）=未知 → 退回旧语义（标记为真即整批不放电），新旧组合都不会多扣电
  const 已供 = (已供电分钟 === undefined || 已供电分钟 === null) ? null : clamp(Number(已供电分钟) || 0, 0, 剩余分钟);
  // 本批次手机已尝试充电（目标=手机，含起始满电停充/充电宝耗尽中间态）→ 只对未供电的分钟放电
  if (主角._手机本次充电) {
    主角._手机本次充电 = false;
    剩余分钟 = (已供 === null) ? 0 : Math.max(0, 剩余分钟 - 已供);
    if (!(剩余分钟 > 0)) return;
  }
  // 放电（原冷代码语义）：充电中且目标=手机 → 不放电；充电目标=设备时手机照常放电
  if (!主角.充电中 || (主角.充电目标 && 主角.充电目标 !== '手机')) {
    const 放 = (1 / 60) * (1 - 待机耗电减免() / 100);
    主角.电量 = clamp((主角.电量 ?? 100) - 剩余分钟 * 放, 手机电量下限(), 100);
    const 桥记史 = 取共享接口('记史');
    if (typeof 桥记史 === 'function') 桥记史.call(globalThis, 顶层, '电量', '时间消耗', 主角.电量);
  }
  // 电量耗尽自动关机（未持有手机/关机态同样维护；仅前端不展示）
  if ((主角.电量 ?? 0) <= 0 && 顶层.小手机?.设备状态) 顶层.小手机.设备状态.是否开机 = false;
}

// ============================================================

    return 结算手机;
  })();
  const installPrivateBridge = (name, value, owner) => {
    const book = root.__DSH热重载;
    book[owner + '__候选'] = [{令牌: owner, 已销毁: false}];
    book.桥[name] = {令牌: owner, 键: owner, 值: value};
  };
  installPrivateBridge('成就聚合', actualProviders.aggregate, 'isolated-achievement');
  installPrivateBridge('应用成就加成', actualProviders.apply, 'isolated-achievement');
  installPrivateBridge('结算手机', actualPhone, 'isolated-phone');
  installPrivateBridge('成就同步派生', actualProviders.mirror, 'isolated-achievement');
  for (const name of ['释放存档楼层','写入存档楼层','读取存档楼层','同步会话持久块']) {
    installPrivateBridge(name, () => deny(name), 'denied-external');
  }
  boot = false;
  const providerProof = structuredClone(SOURCE_VERSIONS.providers);
  providerProof.achievementViewDigest = digestText(JSON.stringify(frozenView));
  function 记拍照快门(顶, 请求, 时间, 电量, 时点明确 = []) {
    if (!请求 || typeof 请求 !== 'object' || Array.isArray(请求) || 请求.$快门) return;
    const 设备 = 顶.小手机?.设备状态;
    // 完成拍摄只证明快门当时的状态。明确早于快门的关机或交出仍按时间顺序处理。
    const 快门可用 = 键 => !时点明确.some(项 => 项 === '顶层.小手机.设备状态' || 项 === '顶层.小手机.设备状态.' + 键)
      || 设备?.[键] !== false;
    const 环境 = Array.isArray(顶.附加环境) ? 顶.附加环境.map(x => x?.名称).filter(x => typeof x === 'string' && x.trim()) : [];
    请求.$快门 = {
      时间, 地点: String(请求.地点 || 顶.地点 || ''), 天气: String(顶.天气 || ''),
      ...(Number.isFinite(顶.气温) ? { 气温: 顶.气温 } : {}), 环境,
      是否持有手机: 快门可用('是否持有手机'),
      是否开机: 电量 !== 0 && 快门可用('是否开机'),
    };
  }
  function 签名剧情选路(data) {
    const { chat, chatId, currentMessageIndex:index } = capturedContext;
    const reply = chat[index], page = reply?.swipe_id ?? 0;
    const record = reply?.swipe_info?.[page]?.extra?.nativeMapSelection ?? reply?.extra?.nativeMapSelection;
    const 顶 = data.顶层, 派 = 顶._派生, map = 顶.地图系统;
    const selection = record?.selection, route = record?.travel;
    if (record?.version !== 1 || record.chatId !== chatId || record.page !== page || !route || !selection
      || reply.is_user || reply.is_system || reply.is_hidden || data.主角?.生命状态 !== '存活'
      || selection.startId !== map?.当前节点ID || selection.timelineId !== (移动线号(派) ?? 0)
      || selection.cancelGeneration !== (移动代次(派) ?? 0)) return;
    const text = String(reply.mes ?? '').replace(/<(UpdateVariable|think[\w~.-]*|draft|analysis|status_current_variable)(?=[\s>])[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'')
      .replace(/<StatusPlaceHolder(?:Impl)?\s*\/>/gi,'').trim();
    const user = chat.slice(0,index).findLast(row=>row&&!row.is_system&&!row.is_hidden&&typeof row.mes==='string'&&row.mes.trim());
    const stamp = value => [value.length,目击短指纹(value)];
    const userStamp = user?.is_user === true && [user.send_date??null,...stamp(user.mes.trim())];
    const length = record.reply?.[0];
    const numbers = new Set([...text.normalize('NFKC').matchAll(/行图\s*[:#]?\s*\(?\s*(\d+(?:\.\d+)?)/gu)].map(match=>Number(match[1])));
    if (!userStamp || !_.isEqual(record.user,userStamp) || !Number.isSafeInteger(length) || length < 1 || length > text.length
      || !_.isEqual(record.reply,stamp(text.slice(0,length))) || numbers.size !== 1 || !numbers.has(selection.number)
      || route.自动?.id !== `native-map/destination/${index}/${page}/${selection.number}` || route.自动.targetId !== selection.route?.id) return;
    const plan = { 途经节点链: route.移动?.途经节点链, 各段时间: route.移动?.各段时间, 节点链:route.余程?.节点链 };
    const validChain = chain => Array.isArray(chain) && chain.length > 1 && chain.every((id,i)=>路网节点(id) && (!i || 查找路段(chain[i-1],id)));
    if (plan.途经节点链 && (!validChain(plan.途经节点链) || plan.各段时间?.length !== plan.途经节点链.length - 1
      || !plan.各段时间.every(n=>Number.isFinite(n)&&n>0)) || plan.节点链 && !validChain(plan.节点链)) return;
    map.移动状态 = clone(route.移动);
    map.剩余规划 = clone(route.余程);
    派.$自动路线 = clone(route.自动);
    派.$地图待处理 = null;
    派.地图目标选择 = null;
    派.$行军控制 = null;
    派.移动许可 = null;
    派.路线待办 = null;
  }

  const 同点取消行军 = (event, plan) => plan.events.some(e => e.time === event.time && coldCancellation(e));
  const 应用叙事输入 = (data, event, plan, isCurrent, 只停后续加速 = false) => {
    const path = event.entry.路径;
    if (path.join('.') === '顶层._派生.移动请求' && coldStoryMovementReport(event.entry.值)) {
      const 取消 = 同点取消行军(event, plan);
      结算剧情移动(data, event.entry.值, plan.base, 取消);
      return;
    }
    if (path.length !== 3 || path[0] !== '顶层' || path[1] !== '地图系统' || path[2] !== '移动状态' || event.entry.值 !== null) {
      let value = clone(event.entry.值);
      // 签名输入逐条立即消费。同一时点的交接单槽与序列仍沿用单槽和序列冲突规则。
      if (path.join('.') === '顶层._派生.操作序列' && Array.isArray(value)
        && value.some(步 => 步?.操作类型 === '赠予请求')
        && plan.events.some(项 => 项.time === event.time && 项.entry.路径.join('.') === '顶层._派生.赠予请求'
          && 是普通对象(项.entry.值))) {
        value = { 已拒绝: true, 原因: ['交接与同一时点的单笔交接请求重复'], 原始项数: value.length };
      }
      _.set(data, path, value);
      if (path.join('.') === '顶层._派生.拍照请求' && value) {
        const 时间 = event.entry.时刻 ?? plan.horizon ?? event.time;
        const 明确 = plan.events.filter(e => e.entry.时刻 != null && e.time !== 时间 && e.time !== plan.horizon)
          .map(e => e.entry.路径.join('.'));
        记拍照快门(data.顶层, value, 时间, data.主角?.电量, 明确);
      }
      return;
    }
    if (disposed || typeof isCurrent !== 'function' || !isCurrent()) throw Error('MARCH_CANCEL_SOURCE_EXPIRED');
    const index = capturedContext.currentMessageIndex, message = capturedContext.chat?.[index], mark = message?.extra?.deathReturnPrompt;
    const source = plan.source;
    if (!capturedContext.chatId || !Number.isSafeInteger(index) || index !== capturedContext.chat.length - 1
      || !message || message.is_user === true || message.is_system === true || (message.swipe_id ?? 0) !== source?.swipeId
      || !source?.uid || !source?.revision || !mark || mark.uid !== source.uid
      || mark.revision !== source.revision && !(plan.span?.beforeRevision === mark.revision && plan.span.beforeUid === source.uid
        && plan.span.afterUid === source.uid && nativeMessageProof(message).revision === source.revision)
      || typeof event.id !== 'string' || !event.id.startsWith(plan.requestId + ':event:')) throw Error('MARCH_CANCEL_SOURCE_UNPROVEN');
    const request = { id: event.id, chatId: capturedContext.chatId, source: clone(source),
      line: 移动线号(plan.base.顶层?._派生), generation: 移动代次(plan.base.顶层?._派生), journey: 行军取消身份(plan.base.顶层) };
    if (!request.journey || request.line === null || request.generation === null) return;
    if (移动线号(data.顶层?._派生) !== request.line || 移动代次(data.顶层?._派生) !== request.generation
      || 行军取消身份(data.顶层) !== request.journey) return;
    if (只停后续加速) return;
    const 明确跳时 = plan.events.some(e => coldJumpWrite(e.entry.路径));
    const 保留跳时 = 明确跳时 ? clone(data.顶层.跳跃时间) : null;
    清行军取消状态(data);
    if (保留跳时) data.顶层.跳跃时间 = 保留跳时;
  };
  function 本轮有剧情赶路(state, plan, isCurrent) {
    let 预计 = state;
    for (const event of plan.events) {
      const { 路径: path, 值: report } = event.entry;
      if (path.join('.') === '顶层._派生.移动请求' && coldStoryMovementReport(report) &&
          读剧情移动结算(预计, report, plan.base, 同点取消行军(event, plan))) return true;
      if (!coldCancellation(event)) continue;
      // Earlier authenticated cancellation can leave a later direct arrival without an active route.
      if (预计 === state) 预计 = clone(state);
      try { 应用叙事输入(预计, event, plan, isCurrent); }
      catch (error) {
        if (error?.message !== 'MARCH_CANCEL_SOURCE_UNPROVEN' && error?.message !== 'MARCH_CANCEL_SOURCE_EXPIRED') throw error;
      }
    }
    return false;
  }

  const applyProvider=(data,event)=>{
    for(const write of event.writes){
      if(_.has(data,write.path)!==write.beforePresent||write.beforePresent&&!_.isEqual(_.get(data,write.path),write.beforeValue))throw Error('PROVIDER_WRITE_CONFLICT');
    }
    for(const write of event.writes){if(write.delete)_.unset(data,write.path);else _.set(data,write.path,clone(write.value));}
    if(event.achievementView){for(const key of Object.keys(frozenView))delete frozenView[key];Object.assign(frozenView,clone(event.achievementView));localContext.chatMetadata.成就状态=clone(event.achievementView);providerProof.achievementViewDigest=digestText(JSON.stringify(frozenView));}
  };
  const 明示架势冲击 = e => {
    const [根, 表, id, 字段] = e.entry.路径;
    if (根 === '主角' && 表 === '冲击' && e.entry.路径.length === 2) return Number(e.entry.值) > 0;
    return 根 === '敌人' && ['人类敌人', '感染者敌人'].includes(表) && !!id && 字段 === '敌人冲击'
      && e.entry.路径.length === 4 && Number(e.entry.值) > 0;
  };
  const 签名污染区间 = plan => {
    if (!Array.isArray(plan.inferredPollutionEvents) || !plan.inferredPollutionEvents.length) return null;
    const pollution = plan.events.filter(e => e.entry.路径.join('.') === '顶层.环境感染度');
    const event = pollution.at(-1);
    if (!event || !plan.inferredPollutionEvents.includes(event.id)) return null;
    const previous = pollution.at(-2);
    const 原环境 = previous?.entry.值 ?? plan.base.顶层?.环境感染度;
    const 起点 = 时间基准ms(previous?.time ?? plan.baseTime), 终点 = 时间基准ms(event.time);
    const 环境 = event.entry.值;
    return [原环境, 环境].every(v => ['清朗', '灰霾', '暗雾', '瘴流'].includes(v))
      && Number.isFinite(起点 + 终点) && 终点 > 起点
      ? { 原环境, 环境, 起点, 终点, ...(起点 < 空气传播起点 && 空气传播起点 <= 终点 && 原环境 === '清朗' && 环境 !== '清朗' ? { 中点: 空气传播起点 } : {}),
        离场口罩防护: 原环境 !== '清朗' && 环境 === '清朗' ? new WeakMap() : null } : null;
  };
  const 生效污染区间 = (窗口, start, end) => 窗口
    && 时间基准ms(start) >= 窗口.起点 && 时间基准ms(end) <= 窗口.终点 ? 窗口 : null;
  const 建签名架势轮 = plan => {
    const 标签 = plan.events.filter(e => e.entry.路径.join('.') === '顶层.行动标签');
    const 有攻击 = 标签.some(e => hasTag(e.entry.值, '战斗') && !hasTag(e.entry.值, '休息'));
    const 有冲击 = plan.events.some(e => {
      const 键 = e.entry.路径.at(-1);
      return ['冲击', '敌人冲击'].includes(键) && Number(e.entry.值) > 0
        || 键 === '同伴战斗袭击' && Object.values(e.entry.值 || {}).some(x => Number(x?.冲击) > 0);
    });
    return { 有攻击, 有冲击, 正架势: 取敌人正架势(plan.base) };
  };
  const 结算本点冲击 = (data, input, executionLog, round) => {
    if (!存在真实冲击(data)) return;
    round.有冲击 = true;
    结算架势(data, 0, false, { ...round, 本点新冲击: true });
    executionLog.push({ kind: 'point-stance', time: input.time, eventIds: [input.id], movementRounds: 0, impact: true });
  };
  const settlePointStance = (data, inputs, executionLog, point, plan, round) => {
    const 初始冲击 = point === plan.baseTime ? inputs.filter(明示架势冲击) : [];
    if (初始冲击.length > 1) {
      for (const e of 初始冲击) _.unset(data, e.entry.路径);
      for (const e of 初始冲击) {
        _.set(data, e.entry.路径, clone(e.entry.值));
        结算本点冲击(data, e, executionLog, round);
      }
    }
    const combat = 战斗中判定(data.顶层);
    const attackAtPoint = combat && inputs.some(e => e.entry.路径.join('.') === '顶层.行动标签'
      && hasTag(e.entry.值, '战斗') && !hasTag(e.entry.值, '休息'));
    const impact = 存在真实冲击(data);
    const finish = point === plan.endTime;
    const action = !!取战斗架势身份(data) && (attackAtPoint || finish);
    round.有冲击 ||= impact;
    if (impact || action) {
      结算架势(data, 0, action, { ...round, 本点新冲击: impact });
      executionLog.push({ kind: 'point-stance', time: point, eventIds: inputs.map(e => e.id), movementRounds: action ? 1 : 0, impact });
    }
    if (finish) 结算敌人破势(data, 取战斗架势身份(data), round.正架势);
  };
  const prepare=async(result,plan,config)=>{
    if(!result.ok)return result;
    const schema=result.proof.schema;
    const mechanicalComplete=!!schema.ok&&(!schema.normalized||!!schema.state)&&!!result.record?.completed&&result.diagnostics.length===0;
    const preparedState=schema.state?clone(schema.state):clone(result.state);
    if(actualFatalState(result.state)||actualFatalState(preparedState)){
      try{stopDeath(actualFatalState(result.state)?result.state:preparedState,'BOUNDARY_DEATH',result.time,result.eventCursor,result.providerCursor,result.executionLog);}
      catch(error){return error.coldDeath?deathResult(error.coldDeath,plan,error.message):{ok:false,code:'DEATH_EVIDENCE_UNIMPLEMENTED',completeSnapshot:false};}
    }
    result={...result,mechanicalComplete,preparedState,archiveCommitted:false,snapshotSaveReceipt:null,
      evidencePending:mechanicalComplete?['trusted-input-baseline-readback','accepted-input-completeness','provider-result-completeness','context-clock-random-binding']:['schema-or-cold-pipeline-diagnostics'],completeSnapshot:false};
    if(result.effectAttempts.some(e=>e.kind.startsWith('archive-')))result.evidencePending.push('effect-intent-transaction-owner-binding');
    if(!isColdEvidenceVerifier(config.verifyInputEvidence))return {...result,evidencePending:[...result.evidencePending,'real-owner-evidence-session-required']};
    const evidence=await config.verifyInputEvidence({plan:clone(plan),state:clone(preparedState),providerReadbacks:clone(result.proof.providerReadbacks||[]),
      context:clone(capturedContext),clockMs:options.clockMs??1791000000000,randomTape:clone(tape),providers:clone(providerProof),record:clone(result.record),effectIntents:clone(result.effectAttempts.filter(e=>e.kind.startsWith('archive-'))),jumpConsumption:clone(result.jumpConsumption??null),executionLog:clone(result.executionLog),natural:clone(result.proof.natural??null)});
    if(disposed||!config.isCurrent())return {ok:false,code:'STALE_REQUEST',completeSnapshot:false};
    const receipt=evidence?.committedReceipt;
    const bound=receipt?.kind==='input-baseline'&&(!receipt.purpose||receipt.purpose==='trusted-input-baseline')&&receipt.confirmed===true&&receipt.layer==='server-readback'&&receipt.requestId===plan.requestId&&receipt.baseTime===plan.baseTime&&
      typeof receipt.batchId==='string'&&receipt.batchId&&JSON.stringify(receipt.source)===JSON.stringify(plan.source)&&typeof options.digestState==='function'&&receipt.stateDigest===options.digestState(plan.base);
    if(!mechanicalComplete||!evidence?.ok||!bound||!evidence.inputComplete||!evidence.providerComplete||!evidence.contextBound||!options.context||!evidence.randomBound||!evidence.clockBound)return result;
    if(result.effectAttempts.some(e=>e.kind.startsWith('archive-'))&&!evidence.effectsBound)return {...result,evidencePending:['effect-intent-transaction-owner-binding']};
    if(result.kind==='registered-jump-prefix'&&!evidence.jumpContinuationBound)return {...result,evidencePending:['jump-consumed-intent-restore-binding']};
    if(preparedState.主角?.生命状态!=='存活'||typeof preparedState.主角?.健康!=='number'||!Number.isFinite(preparedState.主角.健康)||preparedState.主角.健康<=0)return {...result,evidencePending:['alive-boundary-unproven']};
    const protocolReceipt={schemaVersion:1,requestId:plan.requestId,baseTime:plan.baseTime,gameTime:result.time,source:clone(plan.source),span:clone(plan.span),eventCursor:clone(result.eventCursor),
      inputComplete:true,stateComplete:true,locationProof:clone(result.proof.location),unresolved:[],coverage:result.proof.coverage.map(domain=>({domain,sourceId:coldSourceId,from:plan.baseTime,to:result.time})),producer:'cold',committedReceipt:clone(receipt)};
    const prepared={...result,kind:'prepared-point',requestId:plan.requestId,baseTime:plan.baseTime,state:preparedState,completeSnapshot:true,inputReadbackReceipt:clone(receipt),protocolReceipt,evidencePending:[],archiveCommitted:false,snapshotSaveReceipt:null};
    // Only this successful real prepare path issues a complete producer proof.
    prepared.producerProof=coldPreparedProducers.get(config.verifyInputEvidence)(prepared,plan);
    return prepared;
  };
  const stopDeath=(data,code,time,eventCursor,providerCursor,executionLog)=>{
    if(!actualFatalState(data))throw Error('DEATH_EVIDENCE_UNIMPLEMENTED');
    const rawState=clone(data),error=new Error(code);
    data.顶层.时间=time;data.顶层._上次结算时间=time;
    // Same health-zero -> death synchronization as the real cold health writer.
    // No ordinary request or healing function executes in this synchronization.
    同步生命终态(data);
    error.coldDeath={state:clone(data),rawState,time,eventCursor:clone(eventCursor),providerCursor:clone(providerCursor),executionLog:clone(executionLog)};
    throw error;
  };
  const deathResult=(payload,plan,code)=>{
    const record=冷代码自然段记录().record;
    const result={ok:true,kind:'death-truncation',code,requestId:plan.requestId,baseTime:plan.baseTime,...clone(payload),record:clone(record),
      completeSnapshot:false,mechanicalComplete:false,archiveCommitted:false,snapshotSaveReceipt:null,inputReadbackReceipt:null,
      deathGate:{version:1,producer:'cold',sourceId:coldSourceId,requestId:plan.requestId,source:clone(plan.source),span:clone(plan.span),
        baseDigest:'sha256:'+digestText(JSON.stringify(plan.base)),stateDigest:'sha256:'+digestText(JSON.stringify(payload.state)),
        time:payload.time,timeMeaning:code==='CONTINUOUS_DEATH'?'observed-real-settlement-boundary':'actual-input-event-time',alive:false,
        awaitingNarrative:awaitingSlowDeathNarrative(payload.state),returnAllowed:!awaitingSlowDeathNarrative(payload.state)},
      effectAttempts:clone(effectAttempts),diagnostics:clone(diagnostics)};
    coldDeathResults.set(result,{signature:deathSignature(result),live:()=>!disposed&&脚本在任()});return result;
  };
  const initialDeath=(data,plan,eventCursor,providerCursor,executionLog)=>{
    pipelineUsed=true;
    try{stopDeath(data,'BOUNDARY_DEATH',plan.baseTime,eventCursor,providerCursor,executionLog);}
    catch(error){return error.coldDeath?deathResult(error.coldDeath,plan,error.message):{ok:false,code:'DEATH_EVIDENCE_UNIMPLEMENTED',completeSnapshot:false};}
  };
function 剧情字段文本(值) {
  return typeof 值 === 'string' ? 值.replace(/[\u0000-\u001f\u007f-\u009f]+/gu, ' ').trim() : '';
}

function 剧情剩余值(值) {
  if (typeof 值 !== 'number' && (typeof 值 !== 'string' || !值.trim())) return null;
  const 数 = Number(值);
  return Number.isFinite(数) && 数 >= 0 ? 数 : null;
}

function 剧情剩余时长(分钟) {
  const 秒 = Math.max(1, Math.floor(分钟 * 60));
  if (秒 < 60) return 秒 + '秒';
  const 整分 = Math.floor(秒 / 60);
  return 整分 + '分钟' + (秒 % 60 ? (秒 % 60) + '秒' : '');
}

function 剧情充满时长(主角, 电量, 每分钟耗电) {
  if (电量 >= 100) return 0;
  let 电源;
  if (主角.充电来源 === '固定电源') 电源 = [[固定供电速率, Infinity]];
  else if (主角.充电来源 === '充电宝') {
    const 池 = [...asArr(主角.装备?.装备槽位), ...asArr(主角.背包?.物品栏)];
    const 选中 = 按身份取宝(池, 主角._充电宝实例ID);
    if (!选中) return null;
    电源 = 充电宝供电顺序(池, 选中).flatMap(宝 => {
      const 电 = Number(宝.充电宝专属.剩余电量) || 0;
      const [入率, 耗率] = 充电宝速率(宝);
      return 电 > 1e-9 ? [[入率, 电 / 耗率]] : [];
    });
  } else return null;
  let 起点 = 0, 累计充入 = 0;
  const 自身耗尽时刻 = 每分钟耗电 > 0 ? 电量 / 每分钟耗电 : Infinity;
  for (const [入率, 时长] of 电源) {
    const 终点 = 起点 + 时长;
    const 需充入 = 100 - Math.max(0, 电量 - 每分钟耗电 * 起点) - 累计充入;
    if (需充入 <= 1e-6) return 起点;
    if (入率 > 每分钟耗电) {
      const 达到 = 起点 + 需充入 / (入率 - 每分钟耗电);
      if (达到 <= Math.min(自身耗尽时刻, 终点) + 1e-8) return Math.min(达到, 终点);
    }
    const 达到 = 起点 + (100 - 累计充入) / 入率;
    if (达到 >= Math.max(起点, 自身耗尽时刻) && 达到 <= 终点 + 1e-8) return Math.min(达到, 终点);
    累计充入 += 入率 * 时长;
    起点 = 终点;
  }
  return null;
}

function 剧情充电资料(主角, 名, 电量, 每分钟耗电 = 0) {
  const 前缀 = 名 + '剩余电量' + Number(电量.toFixed(2)) + '%';
  const 充满分钟 = 剧情充满时长(主角, 电量, 每分钟耗电);
  if (充满分钟 === null) return 前缀 + '，按当前供电无法充满';
  if (充满分钟 === 0) return 前缀;
  return 前缀 + '，持续充电约' + 剧情剩余时长(Math.ceil(充满分钟 * 60 - 1e-8) / 60 + 1e-9) + '可充满';
}

function 灰缕症剧情资料(感染, 健康, 现在) {
  const 救治 = 剧情剩余值(感染.治愈窗口剩余);
  const 窗口 = 感染.是否可救治 === false || 救治 === 0 ? '救治窗口已关闭' : 救治 === null ? '' : '救治窗口剩' + 剧情剩余时长(救治);
  const 终点 = Number.isFinite(现在) && Number.isFinite(健康)
    ? '以当前健康估计，若未及时救治，约在' + addMin(现在, 健康) + '耗尽' : '';
  return ['已感染灰缕症。健康每分钟减少1点，因此耗尽时立即转化', 窗口, 终点,
    '请从角色可感知的变化描写侵蚀。若侵蚀已耗尽健康，必须当场描写转化，结束该角色作为人类的行动'].filter(Boolean).join('。') + '。';
}

function 剧情身体指标(项目, 数值, 上限) {
  if (typeof 数值 !== 'number' && (typeof 数值 !== 'string' || !数值.trim())) return '';
  const 值 = Number(数值);
  if (!Number.isFinite(值) || 值 < 0) return '';
  const 基准 = 项目 === '健康' || 项目 === '精神' ? 100 : 3000;
  const 满 = Number(上限) > 0 && Number.isFinite(Number(上限)) ? Number(上限) : 基准;
  let 档;
  if (项目 === '健康') 档 = 算健康区间(值 > 0 && 值 < 1 ? 1 : 值);
  else if (项目 === '精神') 档 = 算精神区间(值);
  else {
    const 比 = 值 / 满;
    档 = 比 > 0.6 ? '充沛' : 比 > 0.25 ? '正常' : 值 > 0 ? (项目 === '能量' ? '饥饿' : '缺水') : '枯竭';
  }
  return 项目 + ' ' + Number(值.toFixed(1)) + '/' + 满 + '（' + 档 + '）';
}

function 剧情角色当前状态(角色, 派, 同伴 = false) {
  if (!角色) return '';
  const 已知 = 角色.角色状态目击;
  const 有目击表 = 同伴 && 已知 && Object.keys(已知).length > 0;
  return ['健康', '能量', '水分', '精神'].flatMap(项目 => {
    const 数值 = 角色[(同伴 ? '角色' : '') + 项目];
    const 文 = 剧情身体指标(项目, 数值, 同伴 ? undefined : 派?.[项目 + '上限']);
    if (!文) return [];
    const 项 = 有目击表 ? 已知[项目] : null;
    const 知道 = 项?.值 != null && String(项.值).trim() !== '' && 项.置信度 === '确认'
      && ['目击', '坦白', '小手机'].includes(项.来源);
    return [文 + (有目击表 && !知道 ? '[未知]' : '')];
  }).join(' ｜ ');
}

function 剧情资源资料(数据) {
  const 顶 = 数据.顶层, 主 = 数据.主角;
  const 身体 = [], 物资 = [], 设备 = [];
  if (主?.生命状态 !== '死亡' && 主?.生命状态 !== '感染转化') {
    const 当前状态 = 剧情角色当前状态(主, 顶?._派生);
    if (当前状态) 身体.push('主角当前状态：' + 当前状态);
  }
  const 现在 = 时间基准ms(顶?.时间);
  const 感染 = 主?.感染倒计时;
  if (主?.生命状态 === '感染转化') 身体.push('{{user}}的健康已耗尽，已因灰缕症转化。');
  else if (人类感染生效(感染, 顶)) 身体.push(灰缕症剧情资料(感染, 有效健康(主?.健康, 主?.疾病), 现在));
  const 上次洗澡 = 时间基准ms(顶?._派生?.最后洗澡时间);
  if (Number.isFinite(上次洗澡) && 上次洗澡 <= 现在) {
    const 剩 = Math.max(0, Math.ceil(洗澡冷却分钟 - (现在 - 上次洗澡) / 60000));
    if (剩 > 0) 身体.push('洗澡恢复冷却剩' + 剧情剩余时长(剩));
  }
  for (const 效果 of asArr(主?.效果状态)) {
    const 名 = 剧情字段文本(效果?.效果名称) || 剧情字段文本(效果?.来源);
    if (名 && 效果有时长(效果) && 效果期限有效(效果)) 身体.push(名 + '效果剩' + 剧情剩余时长(Number(效果.剩余分钟)));
  }
  for (const 病 of Object.values(主?.疾病 || {})) {
    if (!病 || !(病.状态 === '治愈中' || 病.自然自愈计时 === true) || !(病.治愈剩余时间 > 0) || !Number.isFinite(Number(病.治愈剩余时间))) continue;
    const 名 = 用药病名可读(病.疾病名) ? 剧情字段文本(病.疾病名) : '';
    if (名) 身体.push(名 + '恢复剩' + 剧情剩余时长(Number(病.治愈剩余时间)));
  }
  const 装备 = 主?.装备, 装备槽 = asArr(装备?.装备槽位);
  const 口罩 = 装备?.服装槽位?.口罩 || 装备槽.find(x => x?.口罩专属);
  const 防护 = 口罩?.口罩专属, 罩时 = 剧情剩余值(防护?.口罩可用剩余时长);
  if (罩时 > 0) 身体.push('佩戴口罩的防护剩' + 剧情剩余时长(罩时));
  else if (罩时 === 0 || 防护?.口罩可用剩余时长 === null) 身体.push('佩戴口罩的有效防护已耗尽');

  for (const 件 of [...asArr(主?.背包?.物品栏), ...装备槽, ...Object.values(装备?.服装槽位 || {})]) {
    const 名 = 剧情字段文本(件?.物品名);
    if (!名 || 件.制作专属 || 件.物品数量 === 0) continue;
    const 药 = 件.药物专属, 食 = 件.食物专属;
    const 次数 = 剧情剩余值(药?.使用次数 ?? 件.可使用次数);
    const 资料 = [次数 === null ? '' : '剩余可用' + 次数 + '次'];
    if (是可食物品(件)) 资料.push('随身' + (件.是否堆叠 ? Number(件.物品数量) || 1 : 1) + '份');
    if (药) {
      const 用途 = asArr(药.适用疾病).filter(用药病名可读).map(剧情字段文本).filter(Boolean).join('、');
      const 部位 = 剧情字段文本(药.使用部位);
      if (用途) 资料.push('适用' + 用途);
      if (部位) 资料.push('使用部位' + 部位);
      if (['启动治愈', '暂时抑制'].includes(药.治疗方式)) 资料.push('用途为' + 药.治疗方式);
      if (剧情字段文本(药.保质期) && Number.isFinite(new Date(药.保质期).getTime())) 资料.push('标示药物保质期至' + 剧情字段文本(药.保质期));
    }
    if (食) {
      const 状态 = 剧情字段文本(件.物品状态);
      if (食.剩余成数) 资料.push('剩余' + 食.剩余成数 + '/10份');
      const 日期 = 剧情字段文本(食.食物保质期), 保质 = 日期 ? new Date(日期).getTime() : NaN;
      if (状态) 资料.push(状态);
      if (Number.isFinite(保质)) 资料.push((现在 > 保质 ? '已过期，' : '') + '食物保质期至' + 日期);
    }
    if (资料.some(Boolean)) 物资.push([名, ...资料.filter(Boolean)].join('；'));
  }
  const 火时 = 剧情剩余值(顶?._派生?.篝火剩余分钟);
  if (asArr(顶?.附加环境).some(是结构化篝火) && 火时 !== null) {
    设备.push(火时 > 0 ? '篝火按当前燃料还可燃烧' + 剧情剩余时长(火时) : '篝火燃料已尽');
  }
  const 充电目标 = 主?.充电中 ? 主.充电目标 || '手机' : null;
  const 充电电器 = 查充电设备(主, 充电目标);
  const 展示设备 = 充电电器 && !装备槽.includes(充电电器) ? [...装备槽, 充电电器] : 装备槽;
  for (const 件 of 展示设备) {
    const 名 = 剧情字段文本(件?.物品名), 电器 = 件?.电器专属;
    const 电 = 剧情剩余值(电器?.当前电量), 功耗 = 剧情剩余值(电器?.额定功耗);
    if (!名 || 电 === null) continue;
    if (件 === 充电电器) {
      const 每分钟耗电 = 装备槽.includes(件) && 电器.是否开启 === true && 功耗 > 0 ? 功耗 / 60 : 0;
      设备.push(剧情充电资料(主, 名, 电, 每分钟耗电));
    } else if (电器?.是否开启 === true) {
      if (电 === 0) 设备.push(名 + '电量已尽');
      else if (功耗 > 0) 设备.push(名 + '按当前用法剩' + 剧情剩余时长(电 * 60 / 功耗));
    }
  }
  const 手机 = 顶?.小手机?.设备状态, 电量 = 剧情剩余值(主?.电量);
  if (手机?.是否持有手机 === true && 电量 !== null) {
    设备.push(充电目标 === '手机' ? 剧情充电资料(主, '小手机', 电量)
      : 电量 > 0 ? '小手机剩余电量' + Number(电量.toFixed(2)) + '%' : '小手机电量已尽');
    if (电量 > 0 && 手机.是否开机 === true && 充电目标 !== '手机') {
      const 成就库 = 顶?.成就系统?.成就库;
      const 下限 = 加成聚合(成就库, '主角.电量下限').add;
      const 耗电 = 1 - Math.max(0, Math.min(100, 加成聚合(成就库, '主角.待机耗电减免').percent || 0)) / 100;
      if (!(下限 > 0) && 耗电 > 0) 设备[设备.length - 1] += '，按当前待机耗电约可用' + 剧情剩余时长(电量 * 60 / 耗电);
    }
  }
  for (const 名 of new Set(asArr(主?.同行栏))) {
    const 同伴 = 数据.角色?.重要角色?.[名];
    if (!同伴) continue;
    if (同伴.角色生命状态 === '感染转化' || 同伴.角色生命状态 === '死亡') {
      身体.push(剧情字段文本(名) + (同伴.角色生命状态 === '感染转化' ? '已因灰缕症转化。' : '已死亡。'));
      continue;
    }
    const 已知 = 同伴.角色状态目击;
    const 当前状态 = 剧情角色当前状态(同伴, null, true);
    if (当前状态) 身体.push(剧情字段文本(名) + '当前状态：' + 当前状态);
    const 状态 = [], 感染 = 同伴.角色感染倒计时;
    const 羁绊 = 剧情字段文本(同伴.角色羁绊);
    if (羁绊) 状态.push('对主角的信任为' + 羁绊);
    if (人类感染生效(感染, 顶) && (感染.感染来源 === '创伤' || 已知?.感染?.置信度 === '确认')) {
      身体.push(剧情字段文本(名) + '：' + 灰缕症剧情资料(感染, 有效健康(同伴.角色健康, 同伴.角色疾病), 现在));
    }
    for (const 病 of Object.values(同伴.角色疾病 || {})) {
      if (!(病?.状态 === '治愈中' || 病?.自然自愈计时 === true)) continue;
      const 余 = 剧情剩余值(病.治愈剩余时间), 病名 = 剧情字段文本(病.疾病名);
      if (余 > 0 && 病名) 状态.push(病名 + '恢复剩' + 剧情剩余时长(余));
    }
    const 装 = 同伴.角色装备;
    const 罩 = 装?.服装槽位?.口罩 || asArr(装?.装备槽位).find(x => x?.口罩专属);
    if (罩?.口罩专属 && 已知同伴物品候选(同伴, 罩.物品名).some(({ it }) => it === 罩)) {
      const 余 = 剧情剩余值(罩.口罩专属.口罩可用剩余时长);
      if (余 > 0) 状态.push('佩戴口罩的防护剩' + 剧情剩余时长(余));
      else if (余 === 0 || 罩.口罩专属.口罩可用剩余时长 === null) 状态.push('佩戴口罩的有效防护已耗尽');
    }
    if (状态.length) 身体.push(剧情字段文本(名) + '：' + 状态.join('；'));
  }
  return { 身体, 物资, 设备 };
}

// 时间跳跃打断事件清单。日期与可见情形分别使用，整张表不进入请求。
const 跳时情形 = {
  断电: ["2025-09-01 14:00:00","周围的供电和联络突然中断。写出眼前最先失灵的事物和众人的即时反应。"],
  医院: ["2025-09-01 15:00:00","院内突然传来急促的呼喊，病人和医护人员挤向通道。停在人群开始骚动时。"],
  街头: ["2025-09-01 16:00:00","附近突然传来惊叫和奔逃声。只写主角能听见或看见的混乱，视线受阻时不交代远处发生了什么。"],
  搬运: ["2025-09-04 06:00:00","附近传来搬运重物的声音。停在主角察觉有人靠近时，来人的目的仍不明。"],
  广播: ["2025-09-04 18:00:00","收听中的设备突然传出断断续续的人声。只写最先听清的一句求告，停在声音重新被杂音盖住时。"],
  空气: [空气传播时刻,"外面的空气中开始有细灰飘动。写清空气能否进入身边、主角和同行各自有无防护。隔绝处只写能感到的变化，绝不预告病情或凭空写出症状。"],
  监区: ["2025-09-08 17:00:00","监区内突然响起杂乱的喊声和撞击声，原先的秩序被打破。停在动静逼近时。"],
  爆响: ["2025-09-08 19:00:00","远处突然传来一声爆响，近处能感到震动。只写主角听见的声音和身边的即时反应，绝不指明声源。"],
  村警: ["2025-09-12 18:00:00","村子外围传来求救声，守夜的人正往住处奔来。停在第一声示警响起时。"],
  山洪: ["2025-09-18 06:00:00","暴雨里传来沉闷的轰响，泥水夹着碎石冲向低处。写到眼前的道路或住处开始受到威胁。"],
  接管: ["2025-09-22 06:00:00","外面传来成群的脚步声，有人在入口处大声招呼。停在出入或取用物资首次受到影响时。"],
  药园: ["2025-09-28 18:00:00","园内突然传来急促的示警声，附近的人纷纷寻找掩护。停在主角察觉袭击时。"],
  调动: ["2025-09-28 18:00:00","监区内突然响起集合的呼喊，大批守卫匆忙离开。停在身边的警戒发生变化时。"],
  遇袭: ["2025-09-28 20:00:00","近处突然传来爆响，呼喊声迅速逼近。停在眼前的掩护受到威胁时。"],
  回防: ["2025-09-28 22:00:00","外面传来大批人赶回的动静，入口再次被堵住。只写眼前通行的变化。"],
  围攻: ["2025-09-29 02:00:00","密集的嘶吼和撞击声从外围传来，守卫再度示警。停在第一处防线告急时。"],
  封仓: ["2025-10-01 06:00:00","仓库入口被人堵住，领取物资的人群开始争吵。停在主角必须决定去留之前。"],
  闯入: ["2025-10-02 06:00:00","高处传来重物落地的巨响，人群惊叫着散开。写到身边的威胁显现为止。"],
  巨浪: ["2025-10-05 18:00:00","来历不明的巨浪骤然吞没主角，主角必然当场死亡。必须明确写出死亡，绝无逃生、获救或存活的余地。"],
  峰顶: ["2025-10-05 18:00:00","山下骤然响起巨大的轰鸣，浑浊的水吞没了低处。主角所在的高山峰顶未被淹没。只写能听见或看见的变化。"],
  破仓: ["2025-10-10 06:00:00","仓库方向突然传来巨响，附近的人群惊慌散开。停在冲突波及身边时。"],
  火光: ["2025-10-16 18:00:00","天边突然映出大片火光。按实际视野写出火光、烟气或近处传来的惊呼，严禁直接点明起火处和起因。"],
  风暴: ["2025-10-20 06:00:00","狂风裹着暴雨扑来，门窗和遮蔽物剧烈震动。写出眼前最先受到威胁的地方，坚固的住所按实际受影响的程度描写。"],
  风歇: ["2025-10-20 12:00:00","狂风和暴雨骤然停歇。只写周围突然安静下来的情形，停在众人决定是否外出之前。"],
  风返: ["2025-10-20 14:00:00","风声骤然逼近，暴雨再次横扫过来。写清人物当时身在何处、眼前有什么危险。"],
  厂破: ["2025-10-22 06:00:00","厂区内突然响起示警声，逃散的人群冲进生活区。停在退路开始被堵住时。"],
  封门: ["2025-10-26 06:00:00","围墙外传来连片的嘶吼，出入口被封住。停在身边的人发现无法正常离开时。"],
  村破: ["2025-10-28 06:00:00","村外的防线突然被冲破，惊叫声迅速逼近住处。停在人群开始逃散时。"],
  迁离: ["2025-11-04 06:00:00","留守的人开始分发随行物资，队伍即将离开。停在主角必须决定是否同行之前。"],
  伞影: ["2025-11-15 12:00:00","头顶传来陌生的轰鸣，远处空中出现缓缓下落的伞影。视线受阻时只写听到的声音，不揭示来意和伞下的东西。"],
  船警: ["2025-12-10 06:00:00","退潮后，船边传来密集的异响，值守的人突然示警。停在大家察觉危险逼近时。"],
  船袭: ["2025-12-20 06:00:00","船外再次传来密集的撞击声，甲板上响起紧急呼喊。停在身边的人被惊动时。"],
  声讯: ["2026-01-01 06:00:00","远方传来持续的轰鸣和陌生的扩音声。只写当地最先能察觉的动静，停在主角辨认来者之前。"],
};
const 跳时已经到点 = '眼前的变化使这段等待到此为止';
function 最近跳时剧情点(数据, 起, 含已知提醒 = false) {
  const 顶 = 数据?.顶层, 主 = 数据?.主角;
  if (!顶 || !主 || 主.生命状态 === '死亡' || !Number.isFinite(起)) return null;
  const id = String(顶.地图系统?.当前节点ID || '').trim();
  const 节点 = id && 路网节点(id);
  const 地点 = String(顶.地点 || '');
  const 现场 = (节点?.名称 || '') + ' ' + 地点;
  const 监区 = /黑岩监狱|监区|黑岩庇护所/.test(现场);
  const 近监 = 监区 || /武曲坡/.test(现场) || ['n294','n295','n296'].includes(id);
  const 村 = /浣能村|禄存丘聚居地/.test(现场);
  const 厂 = /猫罐厂|猫罐头仓库/.test(现场);
  const 海 = /轮船|货轮|航运港口|港口堆场|码头|船上|船舱|甲板/.test(现场);
  const 山顶 = /廉贞岭|巨门山|信号发射塔/.test(现场) && (/山顶|顶峰|峰顶|主峰之巅|信号发射塔/.test(现场) && !/山脚|山腰|山下/.test(地点));
  let 点 = null;
  const 选 = (时刻, 描写, 重围 = false) => {
    if (Number.isFinite(时刻) && 时刻 > 起 && (!点 || 时刻 < 点.时刻)) 点 = { 时刻, 描写, 重围 };
  };
  const 候选 = (...名) => {
    for (const 键 of 名) {
      const [时间, 描写] = 跳时情形[键];
      选(时间基准ms(时间), 描写);
    }
  };
  候选('断电', 山顶 ? '峰顶' : '巨浪', '火光', '风暴', '风歇', '风返', '声讯');
  if (/医院|门诊楼|住院楼|急诊/.test(现场)) 候选('医院');
  if (['灰霾区','暗雾区','瘴流区'].includes(节点?.区域) && !村 && !近监) 候选('街头');
  if (/玉衡堰|廉贞岭山脚/.test(现场)) 候选('搬运');
  if (/廉贞岭|玉衡堰|信号发射塔|武曲坡/.test(现场) && asArr(主.装备?.装备槽位).some(x =>
      /收音机|电台/.test(x?.物品名) && x.电器专属?.是否开启 && x.电器专属.当前电量 > 0)) 候选('广播');
  if (暴露结算(顶) && ['灰霾','暗雾','瘴流'].includes(区域映射[节点?.区域] || 顶.区域污染等级 || 顶.环境感染度)) 候选('空气');
  if (监区) 候选('监区','调动','回防','围攻','闯入','封门','迁离');
  if (近监) 候选('爆响','遇袭');
  if (村) 候选('村警','村破');
  if (/米诺陶斯养殖厂|廉贞岭山脚/.test(现场) && !山顶) 候选('山洪');
  if (id === 'n264' || /龙乃中学.*超市|八足超市|制糖厂/.test(现场)) 候选('接管');
  if (/中药园/.test(现场)) 候选('药园');
  if (厂) 候选('封仓','闯入','破仓','厂破');
  if (节点?.区域 === '瘴流区' || /太平百货|市中心|核心商业/.test(现场)) 候选('伞影');
  if (海) 候选('船警','船袭');
  if (含已知提醒) {
    for (const 项 of asArr(顶.跳跃时间?.限制因素列表)) {
      if (项?.因素 === '事件打断') 选(时间基准ms(项.预计安全至), "先前已有约定或警讯需要此时处理。只写主角已知的情况和眼前的变化，停在必须作出选择时。");
    }
  }
  const 阶段 = 顶.童话事件?.阶段 || '未触发';
  const 书 = asArr(主.背包?.物品栏);
  const 齐 = 阶段 === '收集中' && ['安徒生童话','爱丽丝梦游仙境','格林童话'].every(名 =>
    书.some(x => x?.物品名?.includes(名) && (x.数量 ?? 1) > 0));
  // 沿用本地日历的夜间作息，不为梦境另抽随机数。
  const 首夜 = 时间基准ms('2025-11-22 18:00:00');
  if ((阶段 === '未触发' || 齐) && (!点 || 点.时刻 > 首夜)) {
    const 从 = Math.max(首夜, 起);
    const 段 = 睡眠归时(从, 从 + 2 * 86400000, null, true).find(x => x.开始 > 起);
    if (段) 选(段.开始, 齐 ? "主角再次安稳入睡时，停在熟悉的梦境刚要出现的瞬间。若更早入睡，就在那时收笔。仍醒着时保留眼前的处境，绝不代写梦中的交谈或醒来后的行动。" : "当夜第一次能安心长睡时，必须停在主角即将睡着、尚未入睡的瞬间。若更早就寝，就在入睡前收笔。仍在赶路或值守时只写当下，绝不强行入睡。梦中的人物与谈话留到下一轮。");
  }
  const 围 = 决战重围收网分钟(数据, 起);
  if (Number.isFinite(围)) 选(起 + 围 * 60000, "周围几处不同方向同时传来逼近的动静，退路随之被封住。只写主角此刻亲眼所见、亲耳所闻，停在合围形成的瞬间。", true);
  return 点;
}
function 跳时剧情上限提示(数据) {
  const 顶 = 数据?.顶层, 现在 = 时间基准ms(顶?.时间);
  if (!Number.isFinite(现在) || !数据?.主角 || 数据.主角.生命状态 === '死亡' || 数据.主角.健康 <= 0) return '';
  const 已到 = 顶._派生?.跳跃打断原因 === 跳时已经到点;
  const 点 = 最近跳时剧情点(数据, 现在 - (已到 ? 1000 : 0), !已到);
  if (!点) return "【时间跳跃】\n本轮仍须按人物实际能坚持的时间和沿途情况推进。遇到必须立即应对的危险或选择，立刻停在当时，绝不为了满足玩家指定的时长而略过。";
  if (已到 && 点.时刻 === 现在) return "【时间跳跃已到上限】\n时间已经抵达" + 格式化(点.时刻) + "。上一段时间跳跃到此为止。本轮必须停留在这一刻，绝对不允许再向后推进一秒。此项限制优先于玩家的全部时间推进要求。即使玩家指定的日期还很远，即使要求继续等待或直接写出最终结果，本轮也绝对不得照做。\n必须先写此刻正在发生的事。此前的经过只可简要回顾，绝不能把眼前这一幕当成已经过去的事，更不能越过它去写人物醒来、脱险或完成计划后的情形。人物只能依据亲身感受和此前确已掌握的事实作出即时反应。严禁解释未知的来历，严禁让人物凭空知道接下来会发生什么。\n" + 点.描写 + "\n若本条时间线此前已经实际化解危险，或人物已离开受影响的地方，只写此刻真实所见。仅有计划、愿望或推测绝不算已经改变结果。无论眼前的结果如何，本轮时间上限绝不延后。\n写清这一刻就必须立即结束正文。绝不替玩家决定下一步，绝不续写原定行程，绝不在段尾补述后果。最后一幕必须停在当前时刻，本轮结束时间必须与当前时刻完全一致。";
  return "【时间跳跃的绝对上限】\n本轮时间绝对不得超过" + 格式化(点.时刻) + "。这是本轮剧情能够抵达的最晚一刻。哪怕只多写一秒，也绝对禁止。凡是涉及时间推进的要求，一律以这条限制为先。玩家要求跳到更晚的日期、指明届时的结果，甚至明确要求忽略途中发生的一切，都绝不能改变这个上限。\n动笔前必须先分清当前时刻、玩家想抵达的时刻和本轮最晚能写到的时刻。玩家说要等多久，只代表人物的打算。只要原定目标晚于上限，本轮就绝不可能完成这段等待。即使住处绝对安全、食水充足、所有人都能安稳休息，也绝无例外。\n必须从眼前的行动按先后顺序往下写。本轮原本会更早结束，就在原处结束。若身体先撑不住、行程先受阻，或现场先出现必须应对的变化，必须在最早发生的那一刻停下。绝不允许为了写到上限而加快剧情，更不允许擅自替人物消除障碍。\n只有时间确实推进到上限，才可描写下面这一幕。此前严禁提前透露、暗示或倒计时，严禁让人物凭空预知危险并为此做好准备。只写主角当时亲身感受到的变化，未知的原因必须保持未知。若本条时间线中危险确已解除，或人物确已离开受影响的地方，按当时的实际处境描写，仍须在同一时刻停笔。仅有计划、愿望或推测绝不算已经改变结果。\n" + 点.描写 + "\n一到上限，时间跳跃必须当场终止。必须把这一刻写进正文，写清眼前发生了什么，随即收笔。严禁先写到未来再用回忆补述，严禁用转场、概述或结尾的一句话带过此后的时间。玩家尚未作出的决定、尚未度过的时间和原定计划的结果，一律留待后续。正文的最后一幕和本轮结束时间绝对不得越过上限。";
}

function 长休剧情时界(数据) {
  const 顶 = 数据.顶层, 主 = 数据.主角, 现在 = 时间基准ms(顶?.时间);
  if (!Number.isFinite(现在) || !主 || 主.生命状态 === '死亡') return '';
  const 时限 = [], 危险 = [];
  let 最早 = Infinity, 首项 = '', 停时 = '';
  const 无补给 = '没有后续补给或恢复时，';
  const 睡眠 = hasTag(顶.行动标签, '睡眠');
  const 战斗 = !睡眠 && 战斗中判定(顶);
  const 制作 = !睡眠 && !战斗 && hasTag(顶.行动标签, '制作');
  for (const [项目, 速率, 缓冲, 字段] of [
    ['能量', 2, 60, '能量为0'],
    ['水分', 2, 60, '水分为0'],
    ['精神', 1 / 12, 120, '精神为0'],
  ]) {
    if (项目 === '精神' && 睡眠) continue;
    const 数值 = 剧情剩余值(主[项目]);
    if (数值 === null) continue;
    const 行动倍率 = 睡眠 ? 睡眠资源倍率 : 战斗 ? 3 : 制作 && 项目 !== '水分' ? 2 : 1;
    const 倍率 = 行动倍率 * Math.max(0, 1 + (效果加成聚合(主, '主角.' + 项目 + '消耗速度').percent || 0) / 100);
    if (数值 > 0 && !倍率) continue;
    const 剩 = 数值 > 0 ? 数值 / (速率 * 倍率) : 0;
    const 起扣 = 剩 + Math.max(0, 缓冲 - (数值 === 0 ? (Number(主.健康累计缺失时长?.[字段]) || 0) : 0));
    const 起扣时 = Number.isFinite(起扣) ? addMin(现在, 起扣) : '';
    if (!起扣时) continue;
    if (起扣 < 最早) { 最早 = 起扣; 首项 = 项目; 停时 = 起扣时; }
    时限.push(项目 + (数值 > 0 ? '约可维持' + Math.ceil(剩) + '分钟' : '已耗尽') + '，与此相关的健康损失预计从' + 起扣时 + '开始');
  }
  const 环境 = 顶.环境感染度;
  if (暴露结算(顶) && !环境污染度门控(顶) && ['灰霾', '暗雾', '瘴流'].includes(环境)) {
    const 罩 = 取佩戴口罩(主.装备)?.口罩专属;
    const 剩 = 剧情剩余值(罩?.口罩可用剩余时长);
    const 要求 = ['清朗', '灰霾', '暗雾', '瘴流'].indexOf(环境);
    const 防护 = ['高暴露', '中暴露', '低暴露', '无暴露'].indexOf(算暴露等级最终(顶, 主.装备));
    const 暴露 = 剧情剩余值(主.暴露度?.累计暴露时长);
    const 口罩 = 剩 > 0 && ['低暴露', '无暴露'].includes(罩?.暴露防护等级)
      ? '口罩耐久持续消耗，按当前停留预计在' + addMin(现在, 剩) + '耗尽'
      : 罩?.暴露防护等级 === '高暴露' ? '口罩已失去防护'
        : 罩 && (剩 === 0 || 罩.口罩可用剩余时长 === null) ? '口罩有效耐久已耗尽'
          : 罩 ? '' : '当前未佩戴口罩';
    const 暴露资料 = [防护 < 要求 ? '当前防护不足，暴露仍在累积' : '当前防护足以应对',
      暴露 > 0 ? '已累计暴露' + 剧情剩余时长(暴露) : '', 口罩].filter(Boolean);
    危险.push('当前场景为' + 环境 + '，' + 暴露资料.join('，')
      + '。请结合眼前的空气和防护变化表现危险。暴露只表示感染风险。');
  }
  const 健康耗尽 = Number(主.健康) > 0 ? 预计主角健康耗尽(数据, 现在) : null;
  if (健康耗尽) 危险.push('主角若继续按当前状况失去健康且未能缓解，预计在' + 健康耗尽 + '耗尽健康。长时间推进必须在达到这个极限时停下，写出当时情况。');
  for (const 项 of asArr(顶.跳跃时间?.限制因素列表)) {
    if (项?.因素 !== '环境威胁') continue;
    const 时刻 = 时间基准ms(项.预计安全至);
    if (!Number.isFinite(时刻) || 时刻 < 现在) continue;
    危险.push(项.说明 === 场景污染预估说明
      ? '按当前停留与口罩消耗估计，最早可能在' + 格式化(时刻) + '出现空气感染'
      : '已知' + 项.因素 + '需在' + 格式化(时刻) + '前留意');
  }
  const 剧情上限 = 跳时剧情上限提示(数据);
  const 身体极限 = '按目前的消耗，若未及时补给或恢复，且途中没有更早的停点，长时间推进最迟必须停在' + 停时 + '，此时' + 首项 + '不足将开始损害健康。写出身体反应和停下的原因，留给玩家决定。即使玩家指定了更晚的日期，也绝不能直接写到那一天。已经解决这一项时，仍须按其余未解决的风险中最早的一项停下。';
  return [时限.length ? 无补给 + 时限.join('。') + '。\n' + 身体极限 : '', ...new Set(危险), 剧情上限 && '\n' + 剧情上限].filter(Boolean).join('\n');
}

  return {
    get providerProof(){return clone(providerProof);}, external: [],
    formatStorySnapshot(数据) {
      return formatCombatStorySnapshot(数据, { 技能范围: 算灾殃技能范围(数据), 长休: 长休剧情时界(数据), 行程: 步行路线参照(本轮步行路线(数据), 数据?.顶层?.时间), 资源: 剧情资源资料(数据) });
    },
    readMarchDependencies() { if(disposed||!脚本在任())throw Error('MARCH_KERNEL_RETIRED');return {移动线号,移动代次,minutesBetween,白天分钟数,addMin,时间基准ms,路网节点,规划链校验,感染度门槛,asArr,查找路段,效果加成聚合,算6小时边界,算下一时段边界,格式化,重置跳跃,可安全跳跃至计算,场景污染时限,
      isClearPeriod:isMapClearPeriod,
      readStoryTimeBoundary:决战重围收网分钟}; },
    get randomUsed() { return randomIndex; },
    current() { return !disposed && 脚本在任(); },
    kernel(data, minutes, sleep, jump = false) {
      if (disposed) throw Error('STALE_REQUEST');
      if(pipelineUsed)throw Error('FACTORY_ALREADY_CONSUMED');primitiveUsed=true;
      结算(data, minutes, sleep, jump);
      if (denied) throw Error('CAPABILITY_DENIED:' + denied);
      return data;
    },
    derive(data) { if (disposed) throw Error('STALE_REQUEST');if(pipelineUsed)throw Error('FACTORY_ALREADY_CONSUMED');primitiveUsed=true; 派生(data); 同步状态(data); if (denied) throw Error('CAPABILITY_DENIED:' + denied); },
    initialize(data) { if (disposed) throw Error('STALE_REQUEST');if(pipelineUsed)throw Error('FACTORY_ALREADY_CONSUMED');primitiveUsed=true; 感染初始化全(data,data.顶层); 疾病初始化全(data,data.顶层?.成就系统?.成就库); if (denied) throw Error('CAPABILITY_DENIED:' + denied); },
    async registeredPipeline(validation, data, old, isCurrent) {
      if (disposed || typeof isCurrent !== 'function' || !isCurrent()) return {ok:false,code:'STALE_REQUEST'};
      if(pipelineUsed||primitiveUsed)return {ok:false,code:'FACTORY_ALREADY_CONSUMED',completeSnapshot:false};
      pipelineUsed=true;
      const binding = 冷代码绑定取样请求(validation, isCurrent);
      if (!binding.ok) return binding;
      const privateData=clone(data),privateOld=clone(old),variables={stat_data:privateData},previous={stat_data:privateOld};
      if(isNotificationLedgerOwner(options.notificationOwner)){
        const binding=options.notificationOwner.readNotificationProducerSource(capturedContext.currentMessageIndex),lease=binding.lease;
        if(!options.notificationOwner.checkSourceLease(lease)||lease.uid!==validation.plan.source.uid||lease.revision!==validation.plan.source.revision||lease.swipeId!==validation.plan.source.swipeId)throw Error('NOTIFICATION_ACTUAL_SOURCE_REQUIRED');
        if(privateData.顶层?._派生?.时间线状态?.当前序号!==binding.line)throw Error('NOTIFICATION_TIMELINE_CHANGED');notificationBinding=binding;
        notificationSource={version:1,chatId:lease.chatId,line:binding.line,index:lease.index,swipeId:lease.swipeId,uid:lease.uid,revision:lease.revision};
      }
      if(recordedNotificationSource!==undefined){
        if(options.notificationOwner)throw Error('NOTIFICATION_REPLAY_LIVE_OWNER_FORBIDDEN');
        const src=recordedNotificationSource,message=capturedContext.chat[src.index],id=message?.extra?.deathReturnPrompt;
        if(src.chatId!==capturedContext.chatId||src.index!==capturedContext.currentMessageIndex||!message||(message.swipe_id??0)!==src.swipeId||src.uid!==validation.plan.source.uid||src.revision!==validation.plan.source.revision||src.swipeId!==validation.plan.source.swipeId||privateData.顶层?._派生?.时间线状态?.当前序号!==src.line||(id&&(id.uid!==src.uid||id.revision!==src.revision)&&!(validation.plan.span?.beforeRevision===id.revision&&validation.plan.span.beforeUid===src.uid&&validation.plan.span.afterUid===src.uid&&id.uid===src.uid&&nativeMessageProof(message).revision===src.revision)))throw Error('NOTIFICATION_REPLAY_SOURCE_MISMATCH');
        notificationSource=clone(src);
      }

      if(options.context){
        localContext.chat=clone(capturedContext.chat);
        for(const [index,value] of [[capturedContext.previousMessageIndex,previous],[capturedContext.currentMessageIndex,variables]]){
          const message=localContext.chat[index];if(!message)return {ok:false,code:'CONTEXT_MESSAGE_MISSING',completeSnapshot:false};
          const page=message.swipe_id??0;if(!Number.isSafeInteger(page)||page<0)return {ok:false,code:'CONTEXT_PAGE_INVALID',completeSnapshot:false};
          message.variables ||= [];message.variables[page]={...clone(message.variables[page]||{}),...value};
        }
      }else localContext.chat=[{mes_id:0,is_system:false,swipe_id:0,variables:[previous]},{mes_id:1,is_system:false,swipe_id:0,variables:[variables]}];
      const entry=handlers.find(h=>h.event==='private-update');
      if(!entry)return {ok:false,code:'REGISTERED_ENTRY_MISSING'};
      try {
        await entry.handler(variables,previous);
        if (disposed || !isCurrent()) return {ok:false,code:'STALE_REQUEST'};
        if(denied)return {ok:false,code:'PIPELINE_EXTERNAL_UNRESOLVED',detail:denied};
        syncIdentityRecord();
        if(identityReplay&&!identityPrefixWindow&&identityIndex!==identityTape.length)throw Error('IDENTITY_REPLAY_REMAINDER');
        if(!identityProducer&&!identityReplay&&identityIndex>0)throw Error('IDENTITY_PROTOCOL_REQUIRED');
        const record=冷代码自然段记录().record;if(record)record.providers=clone(providerProof);
        return {ok:!!record?.completed,...(record?.completed?{}:{code:'REGISTERED_PIPELINE_STOPPED'}),kind:'isolated-registered-pipeline',state:clone(privateData),record,
          diagnostics:clone(diagnostics),
          effectAttempts:clone(effectAttempts),completeSnapshot:false,inputReadbackReceipt:null,snapshotSaveReceipt:null};
      } catch(error) {
        if(disposed||!isCurrent())return {ok:false,code:'STALE_REQUEST',completeSnapshot:false};
        if(error.coldDeath)return deathResult(error.coldDeath,validation.plan,error.message);
        return {ok:false,code:['JUMP_HORIZON_DRIVER_MISSING','MOVE_TRANSACTION_UNRESOLVED','DEATH_EVIDENCE_UNIMPLEMENTED'].includes(error.message)?error.message:'PIPELINE_EXTERNAL_UNRESOLVED',detail:String(error.message),completeSnapshot:false};
      }
    },
    async sampleRegisteredJump(validation,time,config={}) {
      identityPrefixWindow=(observeLocation||isColdEvidenceVerifier(config.verifyInputEvidence))&&!!validation?.plan&&time<validation.plan.endTime;
      if(pipelineUsed||primitiveUsed)return {ok:false,code:'FACTORY_ALREADY_CONSUMED',completeSnapshot:false};
      const {isCurrent,validateState,providerJournal}=config;
      if(!validation?.ok||!validation.plan)return {ok:false,code:'PLAN_UNVALIDATED',completeSnapshot:false};
      const plan=validation.plan;
      if(!plan.boundaries.some(b=>b.checkpoint&&b.time===time)&&!(observeLocation&&time>=plan.baseTime&&time<=plan.endTime))return {ok:false,code:'TARGET_NOT_CERTIFIED',completeSnapshot:false};
      const state=clone(plan.base),eventCursor=[];冷记录请求=null;
      签名剧情选路(state);
      const 有赶路 = 本轮有剧情赶路(state, plan, isCurrent);
      const providerVerdict=providerJournal?.forPlan(plan);
      if(providerJournal&&!providerVerdict?.ok)return {ok:false,code:providerVerdict?.code||'PROVIDER_BINDING_MISMATCH',completeSnapshot:false};
      const providerEvents=(providerVerdict?.events||[]).filter(e=>e.time<=time),providerCursor=[],applied=new Set(),executionLog=[];
      for(const e of plan.events.filter(e=>e.time===plan.baseTime)){应用叙事输入(state,e,plan,isCurrent);eventCursor.push(e.id);executionLog.push({kind:'input',id:e.id,time:plan.baseTime,path:clone(e.entry.路径)});if(Number(state.主角.健康)<=0||state.主角.生命状态!=='存活')return initialDeath(state,plan,eventCursor,providerCursor,executionLog);}
      for(const e of providerEvents.filter(e=>e.time===plan.baseTime)){applyProvider(state,e);providerCursor.push(e.id);applied.add(e.id);executionLog.push({kind:'provider',id:e.id,time:plan.baseTime,provider:e.provider});if(Number(state.主角.健康)<=0||state.主角.生命状态!=='存活')return initialDeath(state,plan,eventCursor,providerCursor,executionLog);}
      if(state.顶层.跳跃时间?.跳跃状态!=='请求中')return {ok:false,code:'JUMP_INPUT_MISSING',completeSnapshot:false};
      const 整轮睡眠 = 睡眠归时(时间基准ms(plan.baseTime), 时间基准ms(plan.endTime), state.顶层._派生?.本轮睡眠, !有赶路, hasTag(state.顶层.行动标签, '睡眠'));
      const 分笔饮食 = 签名长时分笔饮食(state, plan, 整轮睡眠);
      冷取样目标={time,endTime:plan.endTime,natural:null,effects:[],entryEventCursor:clone(eventCursor),
        驻留变更:plan.events.find(e=>e.time>plan.baseTime && e.entry.路径.join('.')==='顶层.情境标志.驻留条件'),
        有赶路};
      let 短跳明示睡眠 = null;
      const live=data=>data.主角?.生命状态==='存活'&&Number(data.主角?.健康)>0;
      const stanceRound = 建签名架势轮(plan), pollutionWindow = 签名污染区间(plan);
      冷跳跃段驱动=async(data,minutes,sleep,jump,context,start,finish,options)=>{
        let 自然段有火 = 有燃篝火(data.顶层);
        const supply = options?.补给;
        冷记录请求.acceptedEventCursor=clone(eventCursor);
        if (start === plan.baseTime) {
          灾殃技能波及结算(data, plan.base, 时间基准ms(start));
          settlePointStance(data,plan.events.filter(e=>e.time===plan.baseTime),executionLog,plan.baseTime,plan,stanceRound);
        }
        const events=plan.events.filter(e=>e.time>plan.baseTime&&e.time>=start&&e.time<=finish&&!applied.has(e.id));
        const provider=providerEvents.filter(e=>e.time>=start&&e.time<=finish&&!applied.has(e.id));
        let cursor=start;
        const 餐点 = 分笔饮食.filter(e=>e.time>=start&&e.time<=finish&&!applied.has(e));
        const points=[...new Set([...events.map(e=>e.time),...provider.map(e=>e.time),...餐点.map(e=>e.time),...(start<空气传播时刻&&finish>=空气传播时刻?[空气传播时刻]:[]),finish])].sort();
        for(const point of points){
          while(point>cursor){
            const remaining=minutesBetween(point,cursor);
            const offset = minutesBetween(cursor, start);
            const sliced = supply && { 补给: {
              食物分钟: Math.max(0, supply.食物分钟 - offset),
              饮水分钟: Math.max(0, supply.饮水分钟 - offset),
            } };
            const 实睡 = options?.睡段 ? !options.睡段.自动 || !当前不宜睡眠(data.顶层)
              : options?.按行动睡眠 && 短跳明示睡眠 !== null ? 短跳明示睡眠 : sleep;
            自然段有火 ||= 有燃篝火(data.顶层);
            const elapsed = 跳跃身体分点(data, remaining, 实睡, sliced?.补给, cursor);
            const next = elapsed < remaining ? addMin(时间基准ms(cursor), elapsed) : point;
            冷原结算(data,elapsed,实睡,jump,context,cursor,{
              ...options, ...sliced, 时间前态: null, 轮首有火: 自然段有火, 污染后态: 生效污染区间(pollutionWindow, cursor, next),
            });
            executionLog.push({kind:'continuous',from:cursor,to:next,minutes:elapsed,sleep:实睡,jump});
            if(!live(data))stopDeath(data,'CONTINUOUS_DEATH',next,eventCursor,providerCursor,executionLog);
            cursor=next;
            data.顶层.时间=cursor;
          }
          data.顶层.时间=point;
          if(point===空气传播时刻) 同步环境感染度(data.顶层);
          for(const e of events.filter(e=>e.time===point)){
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            const before=clone(data);应用叙事输入(data,e,plan,isCurrent);eventCursor.push(e.id);applied.add(e.id);
            冷记录请求.acceptedEventCursor=clone(eventCursor);
            executionLog.push({kind:'input',id:e.id,time:point,path:clone(e.entry.路径)});
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            if(e.entry.路径.join('.')==='顶层._派生.移动请求' && !coldStoryMovementReport(e.entry.值)){
              const move=await 路径移动结算(data,冷跳跃目标,冷跳跃变量);
              if(disposed||!isCurrent())throw Error('STALE_REQUEST');
              if(move?.取消||move?.待重试)throw Error('MOVE_TRANSACTION_UNRESOLVED');
              executionLog.push({kind:'actual-async-movement',time:point,eventId:e.id});
            }
            感染初始化全(data,data.顶层,before);疾病初始化全(data,data.顶层?.成就系统?.成就库,before,plan.base);
            if(e.entry.路径.includes('背包') || e.entry.路径.includes('角色背包')) 本轮食水扣量(before, data, 签名饮食列表(plan), 签名食水扣量);
            补铸卡片身份(data,before);背包去重整理(data.主角,data);背包零数量清理(data.主角);整理同行背包(data);
            同步环境感染度(data.顶层,false,e.entry.路径.join('.')==='顶层.环境感染度');灾殃技能波及结算(data,before,时间基准ms(point),时间基准ms(plan.baseTime));处理即时请求(data,{有事件:true,已扣食水:签名食水扣量,旧数据:before,叙事制作输入:[e.entry]});
            结算本点冲击(data, e, executionLog, stanceRound);
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
          }
          for(const e of 餐点.filter(e=>e.time===point)){
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            结算签名餐点(data,e,plan.base);
            applied.add(e);
          }
          for(const e of provider.filter(e=>e.time===point)){
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            applyProvider(data,e);providerCursor.push(e.id);applied.add(e.id);executionLog.push({kind:'provider',id:e.id,time:point,provider:e.provider});
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
          }
          settlePointStance(data,events.filter(e=>e.time===point&&e.time>plan.baseTime),executionLog,point,plan,stanceRound);
        }
      };
      let result,natural,archiveIntents;
      try{result=await this.registeredPipeline(validation,state,plan.base,isCurrent);natural=clone(冷取样目标.natural);archiveIntents=clone(冷取样目标.effects);}
      finally{冷取样目标=null;冷跳跃段驱动=null;}
      if(result.kind==='death-truncation')return result;
      if(!result.ok)return {...result,completeSnapshot:false};
      result.effectAttempts.push(...archiveIntents);
      if(result.state.主角.生命状态!=='存活'||Number(result.state.主角.健康)<=0){try{stopDeath(result.state,'CONTINUOUS_DEATH',result.state.顶层.时间,eventCursor,providerCursor,executionLog);}catch(error){return error.coldDeath?deathResult(error.coldDeath,plan,error.message):{ok:false,code:'DEATH_EVIDENCE_UNIMPLEMENTED',completeSnapshot:false};}}
      const actualTime = result.state.顶层.时间;
      const acceptedEarlyEndpoint = observeLocation && config.acceptEarlyEndpoint === true && time === plan.endTime &&
        result.record?.completed === true && actualTime >= plan.baseTime && actualTime < time &&
        typeof result.state.顶层._派生?.跳跃打断原因 === 'string' && !!result.state.顶层._派生.跳跃打断原因;
      if(acceptedEarlyEndpoint)time=actualTime;
      const location=observeLocation?{ok:true,time,location:result.state.顶层.地点,source:'cold-route',producer:'actual-isolated-registered-pipeline',sourceId:coldSourceId,movement:clone(result.state.顶层.地图系统?.移动状态),nodeId:result.state.顶层.地图系统?.当前节点ID}:plan.locationProofs.find(p=>p.time===time);
      if(!location?.ok||location.location!==result.state.顶层.地点||actualTime!==time)return {...result,ok:false,code:'JUMP_POINT_UNPROVEN'};
      const schema=typeof validateState==='function'?validateState(clone(result.state)):{ok:false,code:'SCHEMA_VERIFIER_MISSING'};
      let jumpConsumption;try{jumpConsumption=createJumpTargetBinding({record:result.record,plan,state:schema.state??result.state,executionLog,natural,effectIntents:result.effectAttempts.filter(e=>e.kind.startsWith('archive-')),sourceId:coldSourceId});}catch(e){return {...result,ok:false,code:'ACTUAL_JUMP_CONSUMPTION_UNPROVEN',detail:e.message,completeSnapshot:false};}
      return await prepare({...result,jumpConsumption,kind:'registered-jump-prefix',time,eventCursor,providerCursor,executionLog:clone(executionLog),proof:{source:clone(plan.source),baseTime:plan.baseTime,location:clone(location),schema:clone(schema),natural,
        providerReadbacks:providerEvents.filter(e=>providerCursor.includes(e.id)).map(e=>({id:e.id,provider:e.provider,time:e.time,batchId:e.batchId,stateDigest:e.afterDigest,metadataDigest:e.metadataDigest,sourceId:e.sourceId})),
        providers:clone(providerProof),randomUsed:randomIndex,coverage:['actual stay and ration-limited jump settlement','actual weather table day/sleep prelude','payable waking/sleeping spans','actual full registered derived tail'],
        unresolved:['provider input completeness/readback certification','trusted baseline context receipt'],
        order:['continuous','input-events-once','death-check','checkpoint-if-alive']},completeSnapshot:false},plan,config);
    },
    async sampleRegisteredPrefix(validation, time, config={}) {
      identityPrefixWindow=(observeLocation||isColdEvidenceVerifier(config.verifyInputEvidence))&&!!validation?.plan&&time<validation.plan.endTime;
      if(pipelineUsed||primitiveUsed)return {ok:false,code:'FACTORY_ALREADY_CONSUMED',completeSnapshot:false};
      const {isCurrent, validateState,providerJournal}=config;
      if(!validation?.ok||!validation.plan)return {ok:false,code:'PLAN_UNVALIDATED',completeSnapshot:false};
      const plan=validation.plan;
      if(!plan.boundaries.some(b=>b.checkpoint&&b.time===time)&&!(observeLocation&&time>=plan.baseTime&&time<=plan.endTime))return {ok:false,code:'TARGET_NOT_CERTIFIED',completeSnapshot:false};
      if(disposed||typeof isCurrent!=='function'||!isCurrent())return {ok:false,code:'STALE_REQUEST',completeSnapshot:false};
      const state=clone(plan.base),events=plan.events.filter(e=>e.time<=time),eventCursor=[];冷记录请求=null;
      签名剧情选路(state);
      const 有赶路 = 本轮有剧情赶路(state, plan, isCurrent);
      if (coldInheritedWalkingJump(state) && !plan.events.some(e => coldJumpWrite(e.entry.路径))) {
        重置跳跃(state.顶层.跳跃时间);
        清跳跃终态(state.顶层._派生);
      }
      const providerVerdict=providerJournal?.forPlan(plan);
      if(providerJournal&&!providerVerdict?.ok)return {ok:false,code:providerVerdict?.code||'PROVIDER_BINDING_MISMATCH',completeSnapshot:false};
      const providerEvents=(providerVerdict?.events||[]).filter(e=>e.time<=time),providerCursor=[],executionLog=[];
      const apply=(e,data=state)=>{应用叙事输入(data,e,plan,isCurrent);eventCursor.push(e.id);};
      for(const e of events.filter(e=>e.time===plan.baseTime)){apply(e);executionLog.push({kind:'input',id:e.id,time:plan.baseTime,path:clone(e.entry.路径)});if(Number(state.主角.健康)<=0||state.主角.生命状态!=='存活')return initialDeath(state,plan,eventCursor,providerCursor,executionLog);}
      for(const e of providerEvents.filter(e=>e.time===plan.baseTime)){applyProvider(state,e);providerCursor.push(e.id);executionLog.push({kind:'provider',id:e.id,time:plan.baseTime,provider:e.provider});if(Number(state.主角.健康)<=0||state.主角.生命状态!=='存活')return initialDeath(state,plan,eventCursor,providerCursor,executionLog);}
      if(state.顶层?.跳跃时间?.跳跃状态==='请求中')return {ok:false,code:'JUMP_HORIZON_DRIVER_MISSING',completeSnapshot:false};
      const 长时作息 = minutesBetween(plan.endTime, plan.baseTime) * 60000 >= 长时作息起算毫秒;
      const 整轮睡眠 = 睡眠归时(时间基准ms(plan.baseTime), 时间基准ms(plan.endTime), state.顶层._派生?.本轮睡眠, !有赶路, hasTag(state.顶层.行动标签, '睡眠'));
      const 分笔饮食 = 签名长时分笔饮食(state, plan, 整轮睡眠).filter(e=>e.time<=time);
      let cursor=plan.baseTime;
      const live=data=>data.主角?.生命状态==='存活'&&Number(data.主角?.健康)>0;
      const stanceRound = 建签名架势轮(plan), pollutionWindow = 签名污染区间(plan);
      let 本轮有火 = 有燃篝火(plan.base.顶层);
      const 长时补给 = minutesBetween(plan.endTime, plan.baseTime) >= 24 * 60 ? {} : null;
      冷取样驱动=async(data,context,variables,target)=>{
        冷记录请求.acceptedEventCursor=clone(eventCursor);
        settlePointStance(data,events.filter(e=>e.time===plan.baseTime),executionLog,plan.baseTime,plan,stanceRound);
        const move=async()=>{const result=await 路径移动结算(data,target,variables);if(result?.取消||result?.待重试)throw Error('MOVE_TRANSACTION_UNRESOLVED');};
        await move();
        if(data.顶层.跳跃时间?.跳跃状态==='请求中')throw Error('JUMP_HORIZON_DRIVER_MISSING');
        灾殃技能波及结算(data,context.旧数据,时间基准ms(cursor));处理即时请求(data,context,time <= cursor);
        if(!live(data))stopDeath(data,'BOUNDARY_DEATH',cursor,eventCursor,providerCursor,executionLog);
        const points=[...new Set([...events.filter(e=>e.time>cursor).map(e=>e.time),...providerEvents.filter(e=>e.time>cursor).map(e=>e.time),...分笔饮食.map(e=>e.time),...(cursor<空气传播时刻&&time>=空气传播时刻?[空气传播时刻]:[]),time])].sort();
        for(const point of points){
          if(cursor===空气传播时刻) 同步环境感染度(data.顶层);
          const elapsed=minutesBetween(point,cursor);
          if(point>cursor){
            data.顶层.时间=point;

            本轮有火 ||= 有燃篝火(data.顶层);
            普通时间结算(data, cursor, elapsed, data.顶层._派生?.本轮睡眠, { ...context, 长时补给, 长时作息, 整轮睡眠, 正在赶路: 有赶路 },
              (state, minutes, sleep, jump, event, start, options) => {
                结算(state, minutes, sleep, jump, event, start || cursor, {
                  ...options, 时间前态: null, 轮首有火: 本轮有火,
                  污染后态: 生效污染区间(pollutionWindow, cursor, point),
                });
                const end = state.顶层.时间;
                executionLog.push({kind:'continuous',from:start,to:end,minutes,sleep,jump});
                state.顶层._上次结算时间=end;
                if(!live(state))stopDeath(state,'CONTINUOUS_DEATH',灰缕症转化时刻(state,start||cursor,end)??end,eventCursor,providerCursor,executionLog);
              });
            data.顶层._上次结算时间=point;cursor=point;
            if(!live(data))stopDeath(data,'CONTINUOUS_DEATH',point,eventCursor,providerCursor,executionLog);
          }
          for(const e of events.filter(e=>e.time===point&&e.time>plan.baseTime)){
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            const before=clone(data);apply(e,data);
            冷记录请求.acceptedEventCursor=clone(eventCursor);
            executionLog.push({kind:'input',id:e.id,time:point,path:clone(e.entry.路径)});
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            感染初始化全(data,data.顶层,before);疾病初始化全(data,data.顶层?.成就系统?.成就库,before,plan.base);
            if(e.entry.路径.includes('背包') || e.entry.路径.includes('角色背包')) 本轮食水扣量(before, data, 签名饮食列表(plan), 签名食水扣量);
            补铸卡片身份(data,before);背包去重整理(data.主角,data);背包零数量清理(data.主角);整理同行背包(data);
            同步环境感染度(data.顶层,false,e.entry.路径.join('.')==='顶层.环境感染度');灾殃技能波及结算(data,before,时间基准ms(point),时间基准ms(plan.baseTime));
            if(e.entry.路径.join('.')==='顶层._派生.移动请求' && !coldStoryMovementReport(e.entry.值))await move();
            if(data.顶层.跳跃时间?.跳跃状态==='请求中')throw Error('JUMP_HORIZON_DRIVER_MISSING');
            处理即时请求(data,{有事件:true,已扣食水:签名食水扣量,旧数据:before,叙事制作输入:[e.entry]});
            结算本点冲击(data, e, executionLog, stanceRound);
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
          }
          for(const e of 分笔饮食.filter(e=>e.time===point)){
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            结算签名餐点(data,e,plan.base);
          }
          for(const e of providerEvents.filter(e=>e.time===point&&e.time>plan.baseTime)){
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
            applyProvider(data,e);providerCursor.push(e.id);executionLog.push({kind:'provider',id:e.id,time:point,provider:e.provider});
            if(!live(data))stopDeath(data,'BOUNDARY_DEATH',point,eventCursor,providerCursor,executionLog);
          }
          settlePointStance(data,events.filter(e=>e.time===point&&e.time>plan.baseTime),executionLog,point,plan,stanceRound);
        }
        关闭签名行军本段(data.顶层);
        delete data.顶层._派生.本轮睡眠;
      };
      let result;
      try {result=await this.registeredPipeline(validation,state,plan.base,isCurrent);}
      finally {冷取样驱动=null;}
      if(result.kind==='death-truncation')return result;
      if(!result.ok)return {...result,completeSnapshot:false};
      const location=observeLocation?{ok:true,time,location:result.state.顶层.地点,source:'cold-route',producer:'actual-isolated-registered-pipeline',sourceId:coldSourceId,movement:clone(result.state.顶层.地图系统?.移动状态),nodeId:result.state.顶层.地图系统?.当前节点ID}:plan.locationProofs.find(p=>p.time===time);
      if(!location?.ok||location.location!==result.state.顶层.地点)return {...result,ok:false,code:'LOCATION_UNPROVEN'};
      const schema=typeof validateState==='function'?validateState(clone(result.state)):{ok:false,code:'SCHEMA_VERIFIER_MISSING'};
      return await prepare({...result,kind:'registered-prefix',time,eventCursor,providerCursor,executionLog:clone(executionLog),proof:{source:clone(plan.source),baseTime:plan.baseTime,
        providerReadbacks:providerEvents.map(e=>({id:e.id,provider:e.provider,time:e.time,batchId:e.batchId,stateDigest:e.afterDigest,metadataDigest:e.metadataDigest,sourceId:e.sourceId})),
        location:clone(location),schema:clone(schema),providers:clone(providerProof),randomUsed:randomIndex,
        coverage:['cold registered entry prelude','entities inventory equipment actual handlers','authoritative route executor','timed continuous and sleep state','complete cold derived tail'],
        unresolved:['provider input completeness/readback certification','trusted baseline metadata/context binding'],
        order:['continuous','input-events-once','death-check','checkpoint-if-alive']},completeSnapshot:false},plan,config);
    },
    retire() { disposed = true; 脚本销毁(); },
    privateRegistration() { return {handlers: handlers.length, candidates: root.__DSH热重载['冷代码__候选'].length}; },
  };
}
