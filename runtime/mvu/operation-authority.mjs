const copy=value=>structuredClone(value);
const native=value=>JSON.parse(JSON.stringify(value));
export function createOperationAuthority({getContext,runtimeWindow,rootWindow,isCurrent,onFailure,onBegin,onWrite,onPublication}){
 const operations=new WeakMap(),writes=new WeakMap(),publications=new WeakMap(),scheduled=new WeakMap(),clones=new WeakMap();
 const prewriteFailures=new WeakMap();
 const partialFailures=new WeakMap();
 const partialView=op=>{try{
  if(!op||!op.scheduled||!same(op.ref)||!['fulfilled','rejected'].includes(op.stage)||op.ref.index!==op.ref.chat.length-1)return null;
  const job=scheduled.get(op.scheduled),list=op.writes.map(w=>writes.get(w));
  if(!job||job.operations.length!==1||job.operations[0]!==op.capability||!list.length||list.some(w=>!['fulfilled','rejected'].includes(w.stage)||w.kind==='chat-variables'))return null;
  if(!list.some(w=>w.kind==='message-variables'&&w.stage==='fulfilled'))return null;
  let expected=op.sourceBefore;
  for(const w of list){if(JSON.stringify(w.before)!==JSON.stringify(expected)||JSON.stringify(w.metadata)!==op.prewrite.metadata)return null;
   if(w.stage==='rejected'&&w.kind!=='message-refresh')return null;
   expected=w.expected;
  }
  if(JSON.stringify(native(op.ref.message))!==JSON.stringify(expected)||JSON.stringify(native(op.ref.metadata))!==op.prewrite.metadata)return null;
  const original=JSON.parse(op.prewrite.chat);
  if(op.ref.chat.length!==original.length||op.prewrite.refs.some((r,i)=>op.ref.chat[i]!==r.message||i!==op.ref.index&&JSON.stringify(native(r.message))!==JSON.stringify(original[i])))return null;
  return Object.freeze({operation:op.capability,scheduled:op.scheduled,index:op.ref.index,message:op.ref.message,chat:op.ref.chat,metadata:op.ref.metadata,chatId:op.ref.chatId,
   before:copy(op.sourceBefore),after:copy(expected),beforeChat:original,beforeMetadata:JSON.parse(op.prewrite.metadata)});
 }catch{return null;}};
 const partialFailure=op=>{if(!partialView(op))return null;if(!op.partialFailure){op.partialFailure=Object.freeze({kind:'private-MVU-owned-partial-failure'});partialFailures.set(op.partialFailure,op);}return op.partialFailure;};

 let sequence=0;
 const active=()=>isCurrent();
 const capture=index=>{
  const ctx=getContext(),message=ctx.chat[index];
  if(!message)throw Error('MVU_OPERATION_SOURCE_ABSENT');
  return {chat:ctx.chat,metadata:ctx.chatMetadata,message,index,swipe:message.swipe_id??0,chatId:ctx.getCurrentChatId(),target:JSON.stringify([ctx.chatId,ctx.groupId??null,ctx.characterId??null,ctx.characters?.[ctx.characterId]?.avatar??null]),document:runtimeWindow.document,element:rootWindow.document.documentElement};
 };
 const same=ref=>{const ctx=getContext();return active()&&runtimeWindow.document===ref.document&&rootWindow.document.documentElement===ref.element&&ctx.chat===ref.chat&&ctx.chatMetadata===ref.metadata&&ctx.chat[ref.index]===ref.message&&(ref.message.swipe_id??0)===ref.swipe&&ctx.getCurrentChatId()===ref.chatId&&JSON.stringify([ctx.chatId,ctx.groupId??null,ctx.characterId??null,ctx.characters?.[ctx.characterId]?.avatar??null])===ref.target;};
 const prewriteSnapshot=ref=>({ref,chat:JSON.stringify(native(ref.chat)),metadata:JSON.stringify(native(ref.metadata)),
   refs:ref.chat.map(message=>({message,variables:message.variables,selected:message.variables?.[message.swipe_id??0]}))});
 const unchangedPrewrite=s=>same(s.ref)&&s.ref.chat.length===s.refs.length&&s.refs.every((p,i)=>s.ref.chat[i]===p.message
   &&p.message.variables===p.variables&&p.message.variables?.[p.message.swipe_id??0]===p.selected)
   &&JSON.stringify(native(s.ref.chat))===s.chat&&JSON.stringify(native(s.ref.metadata))===s.metadata;
 const safeScheduledFailure=job=>{try{return !!job&&unchangedPrewrite(job.prewrite)&&job.operations.every(cap=>{
   const op=operations.get(cap);return op&&['rejected','noop'].includes(op.stage)&&op.writes.length===0&&unchangedPrewrite(op.prewrite);});}catch{return false;}};
 const prewriteFailure=job=>{
   if(!safeScheduledFailure(job))return null;
   if(!job.prewriteFailure){job.prewriteFailure=Object.freeze({kind:'private-MVU-prewrite-failure'});prewriteFailures.set(job.prewriteFailure,job);}
   return job.prewriteFailure;
 };
 function fail(error,detail){try{onFailure(error,detail);}catch{} }
 function notify(callback,...args){if(!callback)return;try{const value=callback(...args);if(value&&typeof value.then==='function')throw Error('MVU_REVISION_OBSERVER_MUST_BE_SYNCHRONOUS');}catch(error){fail(error);}}
 const requireOperation=cap=>{const op=operations.get(cap);if(!op||!same(op.ref)||op.failed)throw Error('MVU_PRIVATE_OPERATION_INVALID');return op;};
 function readOperation(cap){const op=operations.get(cap);if(!op||!same(op.ref)||op.failed)return null;return Object.freeze({operationId:op.id,index:op.ref.index,clone:op.clone,message:op.ref.message,chat:op.ref.chat,metadata:op.ref.metadata,swipe:op.ref.swipe,chatId:op.ref.chatId,target:op.ref.target,stage:op.stage,promise:op.promise,sourceBefore:copy(op.sourceBefore),writes:Object.freeze([...op.writes]),scheduled:op.scheduled,publication:op.publication??null});}
 function readWrite(cap){const write=writes.get(cap);if(!write||!readOperation(write.operation))return null;return Object.freeze({operation:write.operation,kind:write.kind,index:write.index,stage:write.stage,promise:write.promise,before:copy(write.before),rows:copy(write.rows),options:copy(write.options),expected:copy(write.expected),variableResult:write.variableResult?copy(write.variableResult):null,after:write.after?copy(write.after):null,error:write.error??null});}
 const facade=Object.freeze({readOperation,readWrite,partialFailure(cap){return partialFailure(operations.get(cap));},readPartialFailure(cap){return partialView(partialFailures.get(cap));},readPrewriteFailure(cap){const job=prewriteFailures.get(cap);return safeScheduledFailure(job)?Object.freeze({scheduled:job.capability,index:job.ref.index,message:job.ref.message,chat:job.ref.chat,metadata:job.ref.metadata,chatId:job.ref.chatId}):null;},readScheduled(cap){const job=scheduled.get(cap);if(!job||!same(job.ref))return null;return Object.freeze({stage:job.stage,index:job.ref.index,operations:Object.freeze(job.operations.map(op=>operations.get(op)?.stage))});},readPublication(cap){const p=publications.get(cap);if(!p||!readOperation(p.operation))return null;return Object.freeze({operation:p.operation,promise:p.promise,after:copy(p.after),writes:Object.freeze([...p.writes]),stage:'fulfilled'});}});
 return Object.freeze({facade,
  deferScheduled(cap,promise){const job=scheduled.get(cap);if(!job||!same(job.ref)||job.stage!=='running'||job.nativeTail
    ||!promise||typeof promise.then!=='function')throw Error('MVU_NATIVE_RENDER_TAIL_REQUIRED');job.nativeTail=promise;promise.catch(()=>{});},
  startScheduled(index){const cap=Object.freeze({kind:'private-MVU-scheduled-invocation'});const ref=capture(index);scheduled.set(cap,{capability:cap,ref,prewrite:prewriteSnapshot(ref),sourceBefore:native(getContext().chat[index]),operations:[],stage:'running'});return cap;},
  trackScheduled(cap,promise){const job=scheduled.get(cap);if(!job||!same(job.ref)||job.stage!=='running'||!promise||typeof promise.then!=='function')throw Error('MVU_PRIVATE_SCHEDULE_REQUIRED');job.originalPromise=promise;const lifetime=promise.then(async value=>{if(job.nativeTail)await job.nativeTail;return value;});job.promise=lifetime;
   lifetime.then(()=>{job.stage='fulfilled';if(!same(job.ref))return fail(Error('MVU_SCHEDULE_STALE'));if(!job.operations.length&&JSON.stringify(native(job.ref.message))!==JSON.stringify(job.sourceBefore)||job.operations.some(op=>!['fulfilled','noop'].includes(operations.get(op)?.stage)))fail(Error('JO_COMPLETED_WITHOUT_OWN_FULFILLED_YT'),{kind:'scheduled-rejected',prewriteFailure:prewriteFailure(job)});},error=>{job.stage='rejected';fail(error,{kind:'scheduled-rejected',prewriteFailure:prewriteFailure(job),partialFailure:job.operations.length===1?partialFailure(operations.get(job.operations[0])):null});});return lifetime;},
  open(index,scheduledCap){const job=scheduledCap==null?null:scheduled.get(scheduledCap);if(scheduledCap!=null&&(!job||job.stage!=='running'||!same(job.ref)||index!==job.ref.index))throw Error('MVU_YT_WITHOUT_ACTUAL_JO_INVOCATION');if(!getContext().chat[index])return null;const ref=capture(index),cap=Object.freeze({kind:'private-MVU-Yt-operation'});operations.set(cap,{capability:cap,id:++sequence,ref,scheduled:scheduledCap??null,sourceBefore:native(ref.message),prewrite:prewriteSnapshot(ref),stage:'opened',clone:null,promise:null,writes:[],failed:false});if(job)job.operations.push(cap);return cap;},
  begin(cap,index,clone){const op=requireOperation(cap);if(op.stage!=='opened'||index!==op.ref.index||!clone||typeof clone!=='object'||clones.has(clone))throw Error('MVU_CLONE_OPERATION_MISMATCH');op.clone=clone;op.stage='parsing';clones.set(clone,cap);notify(onBegin,cap);},
  track(cap,promise){const op=requireOperation(cap);if(!['opened','parsing'].includes(op.stage)||!promise||typeof promise.then!=='function'||op.promise)throw Error('MVU_ORIGINAL_YT_PROMISE_REQUIRED');op.promise=promise;
   promise.then(()=>{if(!same(op.ref)||op.failed)return fail(Error('MVU_PUBLICATION_STALE'));if(!op.clone){op.stage='noop';return;}if(op.writes.some(w=>writes.get(w)?.stage!=='fulfilled')||!op.writes.some(w=>writes.get(w)?.kind==='message-variables'))return fail(Error('MVU_ORIGINAL_TRANSPORT_TAIL_REQUIRED'));
    op.stage='fulfilled';const publication=Object.freeze({kind:'private-MVU-Yt-publication'});publications.set(publication,{operation:cap,promise,after:native(op.ref.message),writes:[...op.writes]});op.publication=publication;notify(onPublication,cap,publication);
   },error=>{op.stage='rejected';op.failed=true;fail(error,{operation:cap,kind:'parse-rejected',current:same(op.ref),prewriteFailure:prewriteFailure(scheduled.get(op.scheduled)),partialFailure:partialFailure(op)});});},
  prepareWrite(cap,kind,args){const op=requireOperation(cap);if(op.stage!=='parsing'||!op.clone)throw Error('MVU_TRANSPORT_WITHOUT_CLONE');if(!['message-text','message-refresh','message-variables','chat-variables'].includes(kind))throw Error('MVU_TRANSPORT_KIND_INVALID');
   const before=native(op.ref.message),metadata=native(op.ref.metadata);let rows=null,options=null,expected=copy(before);
   if(kind.startsWith('message-')&&kind!=='message-variables'){
    [rows,options]=args;if(!Array.isArray(rows)||rows.length!==1||rows[0].message_id!==op.ref.index)throw Error('MVU_TEXT_OPERATION_INDEX_MISMATCH');
    if(expected.variables&&typeof expected.variables==='object'&&!Array.isArray(expected.variables))expected.variables=Array.from({length:expected.swipes?.length??1},(_,i)=>expected.variables[i]??{});
    if(kind==='message-text'){if(Object.keys(rows[0]).sort().join(',')!=='message,message_id'||typeof rows[0].message!=='string'||options?.refresh!=='none')throw Error('MVU_TEXT_OPERATION_SHAPE_INVALID');expected.mes=rows[0].message;
      if(Array.isArray(expected.swipes)&&typeof expected.swipe_id==='number')expected.swipes[expected.swipe_id]=rows[0].message;
    }else if(Object.keys(rows[0]).join(',')!=='message_id'||options?.refresh!=='affected')throw Error('MVU_REFRESH_OPERATION_SHAPE_INVALID');
   }else{options=args[1];if(typeof args[0]!=='function'||options?.type!==(kind==='message-variables'?'message':'chat')||kind==='message-variables'&&options.message_id!==op.ref.index)throw Error('MVU_VARIABLE_OPERATION_INDEX_MISMATCH');}
   const writeCap=Object.freeze({kind:'private-MVU-original-write'});writes.set(writeCap,{operation:cap,kind,index:op.ref.index,stage:'prepared',promise:null,before,metadata,rows:rows?native(rows):null,options:native(options),expected,after:null});op.writes.push(writeCap);notify(onWrite,cap,writeCap);return writeCap;},
  trackWrite(cap,writeCap,promise){const op=requireOperation(cap),write=writes.get(writeCap);if(!write||write.operation!==cap||write.stage!=='prepared'||!promise||typeof promise.then!=='function')throw Error('MVU_ORIGINAL_WRITE_PROMISE_REQUIRED');write.promise=promise;write.stage='pending';
   promise.then(()=>{try{if(!same(op.ref)||op.failed)throw Error('MVU_WRITE_STALE');write.after=native(op.ref.message);if(JSON.stringify(op.ref.metadata)!==JSON.stringify(write.metadata))throw Error('MVU_TRANSPORT_EXTRA_METADATA');if(JSON.stringify(write.after)!==JSON.stringify(write.expected))throw Error('MVU_TRANSPORT_EXTRA_MESSAGE_LEAF');write.stage='fulfilled';notify(onWrite,cap,writeCap);}catch(error){op.failed=true;write.stage='rejected';write.error=error;fail(error);}},error=>{write.stage='rejected';write.error=error;op.failed=true;if(write.kind!=='message-refresh')fail(error);});},
  variableResult(cap,result){const op=requireOperation(cap),write=writes.get(op.writes.at(-1));if(!write||!['message-variables','chat-variables'].includes(write.kind)||!['prepared','pending'].includes(write.stage)||write.variableResult)throw Error('MVU_ACTUAL_VARIABLE_CALLBACK_REQUIRED');
   write.variableResult=native(result);if(write.kind==='message-variables'){write.expected.variables??=[];write.expected.variables[op.ref.swipe]=native(result);}else write.metadata.variables=native(result);return write.kind;},
  rejectWrite(cap,writeCap,error){const write=writes.get(writeCap),op=operations.get(cap);if(write?.operation===cap){write.stage='rejected';write.error=error;}if(op)op.failed=true;fail(error);},
 });
}
