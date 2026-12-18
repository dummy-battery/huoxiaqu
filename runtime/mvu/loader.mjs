import * as actualProviderModule from '../source/modules/sol-save/cold-candidate/provider-input.mjs';
import {originalSha,candidateSha,originalBytes,candidateBytes} from './fixed-source.mjs';
import {createOperationAuthority} from './operation-authority.mjs';
export const gatewayProviderModule=actualProviderModule;
const claims=new Map(),instances=new WeakMap(),installedDocuments=new WeakMap(),registrations=new WeakMap();
const activeKey='__deathReturnFixedMVUObservation',hostKey='__deathReturnFixedMVUHostInstalls',hostRegistryKey='__deathReturnFixedMVUHostRegistry';
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const weakHas=WeakMap.prototype.has,weakGet=WeakMap.prototype.get,weakDelete=WeakMap.prototype.delete;
const isRealWeakMap=value=>{if(value===null||typeof value!=='object')return false;try{weakHas.call(value,value);return true;}catch{return false;}};
const realTableHas=(table,key)=>isRealWeakMap(table)&&weakHas.call(table,key);
const realTableGet=(table,key)=>isRealWeakMap(table)?weakGet.call(table,key):undefined;
const mapHas=Map.prototype.has,mapGet=Map.prototype.get,mapSet=Map.prototype.set,mapDelete=Map.prototype.delete,mapEntries=Map.prototype.entries;
const isRealMap=value=>{if(value===null||typeof value!=='object')return false;try{mapHas.call(value,value);return true;}catch{return false;}};
const getHostRegistry=element=>{
 const existing=element[hostRegistryKey];
 if(existing!=null){if(typeof existing!=='object'||!isRealMap(existing.entries))throw Error('FOREIGN_MVU_HOST_REGISTRY');return existing;}
 const created={entries:new Map()};element[hostRegistryKey]=created;return created;
};
const currentFrameDocument=frame=>{try{return frame?.document;}catch{return undefined;}};
const registryRecordForDocument=(registry,document)=>{
 if(!registry||!isRealMap(registry.entries))return null;
 for(const record of mapEntries.call(registry.entries)){
  const value=record[1];if(value?.document===document)return value;
 }
 return null;
};
const pruneStaleHostRecords=(registry,hostTable)=>{
 if(!registry||!isRealMap(registry.entries))return;
 for(const pair of mapEntries.call(registry.entries)){
  const frame=pair[0],record=pair[1];if(!record?.document||!record?.marker)continue;
  const current=currentFrameDocument(frame);
  // A detached/opaque frame cannot prove that its old document is stale. Only
  // a live WindowProxy that now exposes a different document may be pruned.
  if(current===undefined||current===record.document)continue;
  try{record.retire?.();}catch{}
  if(realTableGet(hostTable,record.document)===record.marker)weakDelete.call(hostTable,record.document);
  if(installedDocuments.get(record.document)===record.marker)installedDocuments.delete(record.document);
  if(mapGet.call(registry.entries,frame)===record)mapDelete.call(registry.entries,frame);
 }
};
const removeHostRecord=(element,frame,document,marker)=>{
 const registry=element[hostRegistryKey];
 if(!registry||!isRealMap(registry.entries))return;
 for(const pair of mapEntries.call(registry.entries)){
  const value=pair[1];if(value?.frame===frame&&value.document===document&&value.marker===marker)mapDelete.call(registry.entries,pair[0]);
 }
};
function createFixedMVULifecycle(current,retired){
 const stops=new Set();let disposed=false;
 function subscribe(listener,on,off){
  if(disposed||!current())return ()=>{};
  let stopped=false,handle;
  const wrapped=(...args)=>{if(stopped||disposed||!current())return;const result=listener(...args);return result&&typeof result.then==='function'?Promise.race([result,retired]):result;};
  const stop=()=>{if(stopped)return;stopped=true;stops.delete(stop);if(typeof handle==='function')handle();else if(typeof handle?.stop==='function')handle.stop();else off(wrapped);};
  handle=on(wrapped);stops.add(stop);if(disposed||!current())stop();return stop;
 }
 function dispose(){if(disposed)return;disposed=true;const errors=[];for(const stop of [...stops])try{stop();}catch(error){errors.push(error);}if(errors.length)throw new AggregateError(errors,'MVU_LIFECYCLE_UNSUBSCRIBE_FAILED');}
 return Object.freeze({subscribe,dispose});
}
export function authenticateFixedMVURegistration(registration){const instance=registrations.get(registration);return !!instance&&instance.current();}
export function claimFixedRuntime(url){const instance=claims.get(url);if(!instance)return null;claims.delete(url);if(!instance.current())return null;instance.claimed=true;return instance.bridge;}
async function readVerified(url,expected,size){const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('FIXED_MVU_ASSET_UNAVAILABLE');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==size||await sha(bytes)!==expected)throw Error('FIXED_MVU_ASSET_DRIFT');return bytes;}
export async function readOriginalRollback(){return readVerified(new URL('./original/mvu-original.mjs',import.meta.url),originalSha,originalBytes);}
export async function installFixedMVU({providerModule,runtimeWindow,rootWindow,dispatchOptions}){
 if(providerModule!==actualProviderModule)throw Error('SAME_GATEWAY_PROVIDER_NAMESPACE_REQUIRED');
 if(runtimeWindow!==globalThis.window||rootWindow!==globalThis.window?.parent)throw Error('CURRENT_RUNTIME_FRAME_REQUIRED');
 if(!runtimeWindow||!rootWindow||!rootWindow.document?.documentElement||!runtimeWindow.document)throw Error('ACTUAL_PARENT_FRAME_REQUIRED');
 if(dispatchOptions?.onFirst!==runtimeWindow.eventMakeFirst||dispatchOptions?.onLast!==runtimeWindow.eventMakeLast)throw Error('ACTUAL_ST_EVENT_REGISTRARS_REQUIRED');
 if(dispatchOptions?.getContext!==rootWindow.SillyTavern?.getContext)throw Error('ACTUAL_ST_CONTEXT_REQUIRED');
 const currentOwner=()=>{try{return dispatchOptions.owner.alive()===true;}catch{return false;}};
 if(!currentOwner())throw Error('MVU_RUNTIME_OWNER_RETIRED');
 const element=rootWindow.document.documentElement,document=runtimeWindow.document;
 const hostTable=element[hostKey];
 if(hostTable!=null&&!isRealWeakMap(hostTable))throw Error('FOREIGN_MVU_HOST_INSTALL_TABLE');
 const hostRegistry=getHostRegistry(element);pruneStaleHostRecords(hostRegistry,hostTable);
 if(installedDocuments.has(document)||realTableHas(hostTable,document)||registryRecordForDocument(hostRegistry,document))throw Error('PREVIOUS_MVU_HOST_UNLOAD_REQUIRED');
 if(rootWindow.Mvu!=null)throw Error('EXISTING_MVU_HOST_UNLOAD_REQUIRED');
 const bytes=await readVerified(new URL('./candidate/mvu-fixed.mjs',import.meta.url),candidateSha,candidateBytes),original=await readOriginalRollback();
 if(!currentOwner()||runtimeWindow.document!==document||rootWindow.document.documentElement!==element||runtimeWindow.parent!==rootWindow)throw Error('MVU_HOST_CHANGED_DURING_ASSET_READ');
 const hostTableNow=element[hostKey];
 if(hostTableNow!=null&&!isRealWeakMap(hostTableNow))throw Error('FOREIGN_MVU_HOST_INSTALL_TABLE');
 const hostRegistryNow=getHostRegistry(element);pruneStaleHostRecords(hostRegistryNow,hostTableNow);
 if(installedDocuments.has(document)||realTableHas(hostTableNow,document)||registryRecordForDocument(hostRegistryNow,document))throw Error('PREVIOUS_MVU_HOST_UNLOAD_REQUIRED');
 if(rootWindow.Mvu!=null)throw Error('EXISTING_MVU_HOST_UNLOAD_REQUIRED');
 if(element[activeKey]&&element[activeKey]!==instances.get(element)?.registration)throw Error('FOREIGN_MVU_OBSERVATION_ACTIVE');
 const previous=instances.get(element);if(previous){if(previous.document===document)throw Error('PREVIOUS_MVU_HOST_UNLOAD_REQUIRED');previous.retire();}
 const priorMvuDescriptor=Object.getOwnPropertyDescriptor(rootWindow,'Mvu');
 if(priorMvuDescriptor&&!Object.hasOwn(priorMvuDescriptor,'value'))throw Error('FOREIGN_MVU_HOST_DESCRIPTOR');
 const sameMvuDescriptor=(a,b)=>!a&&!b||!!a&&!!b&&Object.hasOwn(a,'value')&&Object.hasOwn(b,'value')&&a.value===b.value&&a.writable===b.writable&&a.enumerable===b.enumerable&&a.configurable===b.configurable;
 let publishedMvuDescriptor=null;
 const cleanup=new Set();
 const onRetire=stop=>{if(current())cleanup.add(stop);else stop();};
 function releaseMvu(api){
  const owned=publishedMvuDescriptor;if(!owned||owned.value!==api)return false;
  if(!sameMvuDescriptor(Object.getOwnPropertyDescriptor(rootWindow,'Mvu'),owned)){publishedMvuDescriptor=null;return false;}
  if(priorMvuDescriptor)Object.defineProperty(rootWindow,'Mvu',priorMvuDescriptor);else if(!Reflect.deleteProperty(rootWindow,'Mvu'))return false;
  publishedMvuDescriptor=null;return true;
 }
 function publishMvu(api){
  if(!current())return false;
  if(!api||typeof api!=='object')throw Error('MVU_API_PUBLICATION_INVALID');
  const descriptor=Object.getOwnPropertyDescriptor(rootWindow,'Mvu');
  if(publishedMvuDescriptor){if(sameMvuDescriptor(descriptor,publishedMvuDescriptor)&&publishedMvuDescriptor.value===api)return true;throw Error('MVU_API_PUBLICATION_OWNERSHIP_CHANGED');}
  if(!sameMvuDescriptor(descriptor,priorMvuDescriptor)||priorMvuDescriptor?.writable===false)throw Error('MVU_API_PUBLICATION_OWNERSHIP_CHANGED');
  Object.defineProperty(rootWindow,'Mvu',priorMvuDescriptor?{...priorMvuDescriptor,value:api}:{value:api,writable:true,enumerable:true,configurable:true});
  publishedMvuDescriptor=Object.getOwnPropertyDescriptor(rootWindow,'Mvu');return true;
 }
 const dispatch=actualProviderModule.installSTProviderDispatch(dispatchOptions);
 let alive=true,blobURL=null,raw,retireCode='MVU_OBSERVER_RETIRED',resolveRetired;
 const retired=new Promise(resolve=>{resolveRetired=resolve;}),nativeTokens=new WeakMap(),scheduledTokens=new WeakMap(),variableTails=new WeakMap(),manualOperations=new WeakSet();
 const instance={document,claimed:false,registration:null,bridge:null,current:()=>alive&&currentOwner()&&instances.get(element)===instance&&element[activeKey]===instance.registration&&runtimeWindow.document===document&&rootWindow.document.documentElement===element&&runtimeWindow.parent===rootWindow,retire:null};
 const lifecycle=createFixedMVULifecycle(current,retired);
 function retire(){if(!alive)return;alive=false;for(const stop of cleanup)try{stop();}catch{}cleanup.clear();releaseMvu(publishedMvuDescriptor?.value);resolveRetired(Object.freeze({ok:false,code:retireCode}));try{try{lifecycle.dispose();}finally{dispatch.dispose();}}finally{if(element[activeKey]===instance.registration)delete element[activeKey];if(instances.get(element)===instance)instances.delete(element);if(blobURL){claims.delete(blobURL);URL.revokeObjectURL(blobURL);}}}
 function fail(error){retireCode='MVU_OBSERVATION_FAILED:'+String(error?.message||error);try{retire();}catch{}}
 function current(){if(!alive)return false;if(instance.current())return true;retireCode='MVU_RUNTIME_INSTANCE_STALE';try{retire();}catch{}return false;}
 instance.retire=retire;
 const ctx=dispatchOptions.getContext(),bus=ctx.eventSource,changed=ctx.eventTypes?.CHAT_CHANGED;
 if(changed&&bus?.on&&bus?.removeListener){
   const check=()=>{if(!currentOwner())retire();};
   bus.on(changed,check);
   cleanup.add(()=>bus.removeListener(changed,check));
 }
 let pendingParseRecovery=null,rejectedInputOperation=null;
 const rejectedInputOperations=new WeakMap();
 const retainInputFailure=(operation,error)=>{
  const rejection=dispatchOptions.timed.readInputRejection?.(),view=operation?authority.facade.readOperation(operation):null;
  if(!rejection||rejection.error!==error||view?.stage!=='parsing'||view.writes.length!==0)return false;
  rejectedInputOperations.set(operation,rejection);rejectedInputOperation=operation;return true;
 };
 const rejectInputBeforeWrite=operation=>{
  const rejection=dispatchOptions.timed.readInputRejection?.();if(!rejection)return;
  if(!retainInputFailure(operation,rejection.error))throw Error('INPUT_REJECTION_OPERATION_UNPROVEN');throw rejection.error;
 };
 const moduleAttemptSchedules=new Map(),moduleAttemptFailures=new WeakMap();let latestScheduled=null;
 const observedFailure=error=>{
  const scheduled=moduleAttemptFailures.get(error),job=scheduled?authority.facade.readScheduled(scheduled):null;
  if(job?.stage==='running'&&job.operations.length===0)return;
  const operation=rejectedInputOperation,rejection=operation?rejectedInputOperations.get(operation):null;
  if(rejection?.error===error&&dispatchOptions.timed.readInputRejection?.()===rejection&&retainInputFailure(operation,error))return;
  fail(error);
 };
 const authority=createOperationAuthority({getContext:dispatchOptions.getContext,runtimeWindow,rootWindow,isCurrent:current,
  onFailure:(error,detail)=>{if(detail?.partialFailure){
    const pending=raw?.recoverPartialFailure?.(detail.partialFailure);
    if(pending&&typeof pending.then==='function'){pendingParseRecovery=pending;pending.then(ok=>{if(ok!==true)fail(error);},()=>fail(error)).finally(()=>{if(pendingParseRecovery===pending)pendingParseRecovery=null;});return;}
  }if(detail?.prewriteFailure){
    const pending=raw?.recoverScheduledParseFailure?.(detail.prewriteFailure,error);
    if(pending&&typeof pending.then==='function'){
      pendingParseRecovery=pending;
      pending.then(ok=>{if(ok!==true)fail(error);},()=>fail(error)).finally(()=>{if(pendingParseRecovery===pending)pendingParseRecovery=null;});return;
    }
  }if(detail?.kind==='parse-rejected' &&detail.current===true&&manualOperations.has(detail.operation))return;fail(error);}});
 const registration=Object.freeze({dispatch,providerModule:actualProviderModule,frame:runtimeWindow,document,current,operations:authority.facade,originalSha,candidateSha});
 instance.registration=registration;registrations.set(registration,instance);instances.set(element,instance);element[activeKey]=registration;
 try{raw=dispatch.bindMVURuntime(originalSha,{runtimeRegistration:registration});}catch(error){retire();throw error;}
 const call=(method,...args)=>{if(!current())throw Error(retireCode);try{return raw[method](...args);}catch(error){fail(error);throw error;}};
 const useNativeParse=()=>current()&&!dispatchOptions.getContext().chatMetadata?.deathReturnLedger;
 const bridge={onRetire,useNativeParse,fail:observedFailure,publishMvu,releaseMvu,lifecycleCurrent:current,subscribeLifecycle:lifecycle.subscribe,
  beginModuleAttempt(id,marker){if(!current())throw Error(retireCode);const result=raw.beginModuleAttempt(id,marker),job=authority.facade.readScheduled(latestScheduled);if(job?.stage==='running'&&job.index===dispatchOptions.getContext().chat.length-1&&job.operations.length===0)moduleAttemptSchedules.set(id,latestScheduled);return result;},
  sealModuleAttemptResult(id,text){if(!current())throw Error(retireCode);try{return raw.sealModuleAttemptResult(id,text);}catch(error){const scheduled=moduleAttemptSchedules.get(id),job=scheduled?authority.facade.readScheduled(scheduled):null;if(job?.stage==='running'&&job.operations.length===0&&error!==null&&['object','function'].includes(typeof error))moduleAttemptFailures.set(error,scheduled);throw error;}},
  endModuleAttempt(id){moduleAttemptSchedules.delete(id);return raw.endModuleAttempt(id);},
  async prepareModuleParse(index,extra){if(!current())throw Error(retireCode);return await raw.prepareModuleParse(index,extra);},
  schedule:index=>{if(!useNativeParse())call('schedule',index);},
  deferScheduled(capability,promise){if(!current())throw Error(retireCode);return authority.deferScheduled(capability,promise);},
  startScheduled(index){if(!current())throw Error(retireCode);const ticket=call('startScheduled',index);if(!ticket)return null;const capability=authority.startScheduled(index);latestScheduled=capability;scheduledTokens.set(capability,ticket);return capability;},
  trackScheduled(capability,promise){if(!current())return;const ticket=scheduledTokens.get(capability);if(!ticket)throw Error('MVU_SCHEDULE_CAPABILITY_MISMATCH');const lifetime=authority.trackScheduled(capability,promise);call('trackScheduled',ticket,lifetime,capability);},
  async prepareManualReroll(index){if(useNativeParse())return null;if(pendingParseRecovery)await pendingParseRecovery;if(!current())throw Error(retireCode);return await raw.prepareManualReroll(index);},
  async finishManualReroll(ticket){if(!current())throw Error(retireCode);return await raw.finishManualReroll(ticket);},
  async abortManualReroll(ticket,error){return await raw.abortManualReroll(ticket,error);},
  open(index,scheduled,manual){if(!current())throw Error(retireCode);const capability=authority.open(index,scheduled);raw.bindManualOperation(manual,capability);if(manual!=null)manualOperations.add(capability);return capability;},
  begin(operation,index,clone){if(!current())throw Error(retireCode);authority.begin(operation,index,clone);rejectInputBeforeWrite(operation);let token;try{token=raw.begin(index,clone,operation);}catch(error){if(!retainInputFailure(operation,error))fail(error);throw error;}if(!token)throw Error('MVU_PROVIDER_OPERATION_CAPABILITY_REQUIRED');nativeTokens.set(operation,token);return token;},
  track(operation,promise){if(!current())return;const rejection=dispatchOptions.timed.readInputRejection?.();if(rejectedInputOperations.has(operation)||rejection&&retainInputFailure(operation,rejection.error)){authority.track(operation,promise);return;}const token=nativeTokens.get(operation);if(!token)throw Error('MVU_OPERATION_CLONE_REQUIRED');authority.track(operation,promise);call('track',token,promise);},
  prepareWrite(operation,kind,args){if(!current())throw Error(retireCode);rejectInputBeforeWrite(operation);const capability=authority.prepareWrite(operation,kind,args),token=nativeTokens.get(operation);if(!token)throw Error('MVU_OPERATION_NATIVE_TOKEN_REQUIRED');if(kind==='message-text')call('beforeMessageWrite',token,args[0],args[1]);return capability;},
  variableResult(operation,result){if(!current())return;const kind=authority.variableResult(operation,result);if(kind==='message-variables'){call('observeVariableResult',nativeTokens.get(operation),result);const tail=variableTails.get(operation)??{};tail.observed=true;variableTails.set(operation,tail);if(tail.promise&&!tail.tracked){tail.tracked=true;call('trackVariableWrite',nativeTokens.get(operation),tail.promise);}}},
  trackWrite(operation,write,promise){if(!current())return;authority.trackWrite(operation,write,promise);const view=authority.facade.readWrite(write);if(view?.kind==='message-text')call('trackMessageWrite',nativeTokens.get(operation),promise);else if(view?.kind==='message-variables'){const tail=variableTails.get(operation)??{};tail.promise=promise;variableTails.set(operation,tail);if(tail.observed&&!tail.tracked){tail.tracked=true;call('trackVariableWrite',nativeTokens.get(operation),promise);}}},
  rejectWrite(operation,write,error){authority.rejectWrite(operation,write,error);},
 };
 instance.bridge=Object.freeze(bridge);
 const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes),from="from'../loader.mjs'",to='from'+JSON.stringify(import.meta.url);
 if(source.split(from).length!==2){retire();throw Error('FIXED_MVU_LOADER_ANCHOR_INVALID');}
 const transported=source.replace(from,to);blobURL=URL.createObjectURL(new Blob([transported],{type:'text/javascript'}));claims.set(blobURL,instance);
 const hostMarker=Object.freeze({frame:runtimeWindow,document,sourceSha:candidateSha});
 if(!element[hostKey])element[hostKey]=new WeakMap();
 if(!isRealWeakMap(element[hostKey])){retire();throw Error('FOREIGN_MVU_HOST_INSTALL_TABLE');}
 installedDocuments.set(document,hostMarker);element[hostKey].set(document,hostMarker);
 const hostRecord=Object.freeze({frame:runtimeWindow,document,marker:hostMarker,retire,registration,sourceSha:candidateSha});
 const activeHostRegistry=getHostRegistry(element);mapSet.call(activeHostRegistry.entries,runtimeWindow,hostRecord);
 try{
 runtimeWindow.addEventListener('pagehide',event=>{
  if(event?.isTrusted!==true||![runtimeWindow,document].includes(event.target))return;
  retireCode='MVU_HOST_DOCUMENT_UNLOADED';try{retire();}finally{
   if(event.persisted===false){
    if(installedDocuments.get(document)===hostMarker)installedDocuments.delete(document);
    if(realTableGet(element[hostKey],document)===hostMarker)weakDelete.call(element[hostKey],document);
    removeHostRecord(element,runtimeWindow,document,hostMarker);
   }
  }
 });
  await import(/* webpackIgnore: true */ blobURL);
  if(!instance.claimed||!current())throw Error('FIXED_MVU_PRIVATE_ENTRY_NOT_CLAIMED');
  const wiring=Object.freeze({current:()=>current()?dispatch.current():null,resolveObservedSource:key=>current()?dispatch.resolveObservedSource(key):null,
   registerTerminalIntent:(...args)=>{if(!current())throw Error(retireCode);return dispatch.registerTerminalIntent(...args);},bindEndpoint:(...args)=>current()?Promise.race([dispatch.bindEndpoint(...args),retired]):retired,
   waitFor:id=>current()?Promise.race([dispatch.waitFor(id),retired]):retired,waitForTerminal:id=>current()?Promise.race([dispatch.waitForTerminal(id),retired]):retired,dispose:retire});
  return Object.freeze({wiring,registration,current,retire,sourceSha:candidateSha,transportSha:await sha(new TextEncoder().encode(transported)),scope:'verified-full-module-evaluation',rollbackBytes:()=>original.slice()});
 }catch(error){retire();if(installedDocuments.get(document)===hostMarker)installedDocuments.delete(document);if(realTableGet(element[hostKey],document)===hostMarker)weakDelete.call(element[hostKey],document);removeHostRecord(element,runtimeWindow,document,hostMarker);error.requiresReload=true;throw error;}
}
