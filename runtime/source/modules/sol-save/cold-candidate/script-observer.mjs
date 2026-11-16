// Per real script instance. These records observe execution; they never replay it.
const nativeObservers = new WeakSet();
const observedTasks = new WeakMap();
export function readScriptObservation(record) {
  const task=observedTasks.get(record);
  return task?structuredClone({settled:task.settled===true,beforeMetadata:task.beforeMetadata,afterMetadata:task.afterMetadata,result:task.result}):null;
}
export function readScriptObservationParent(record) { return observedTasks.get(record)?.parent?.record??null; }
export const isScriptObserver = value => nativeObservers.has(value);
export function createScriptObserver({ alive, context, instance }) {
  let sequence = 0;
  const subscribers = new Set(), active = new Set();
  const variableSources = new WeakMap();
  const notify = record => { let failed=false; for (const fn of subscribers) {
    try { fn(record); } catch(error) { failed=true; console.warn('[provider] observation subscriber failed',String(error?.message||error)); }
  } return failed; };
  function begin(kind, key, parent=null) {
    let ctx, captureFailed=false;
    try {ctx=context();if(!Array.isArray(ctx?.chat))throw Error('CONTEXT_MISSING');}
    catch {ctx={chat:[],chatMetadata:null,getCurrentChatId:()=>null};captureFailed=true;}
    if(parent&&(!active.has(parent)||parent.record.instance!==instance||parent.record.kind!=='mvu'||kind!=='metadata-save'))throw Error('METADATA_PARENT_TASK_UNPROVEN');
    const inherited=parent?.record;
    if(inherited&&(ctx.chat!==inherited.chat||ctx.chatMetadata!==inherited.metadata||ctx.chat[inherited.index]!==inherited.message||(inherited.message.swipe_id??0)!==inherited.swipe))throw Error('METADATA_PARENT_SOURCE_CHANGED');
    const causal=kind==='mvu'&&key&&variableSources.get(key);
    const index = inherited?inherited.index:kind==='message' ? ctx.chat.indexOf(key) : kind==='mvu' ? causal?.current()?ctx.chat.indexOf(causal.message):ctx.chat.findIndex(m=>m.variables?.[m.swipe_id??0]===key) : ctx.chat.length-1;
    const message = ctx.chat[index];
    let resolve;
    const promise = new Promise(r => { resolve = r; });
    const record = Object.freeze({ kind, key, instance, sequence: ++sequence,
      chat: ctx.chat, metadata: ctx.chatMetadata, chatId: ctx.getCurrentChatId(),
      message, index, swipe: message?.swipe_id ?? 0,
      time: (kind==='mvu'?key:message?.variables?.[message?.swipe_id ?? 0])?.stat_data?.顶层?.时间,
      get beforeState() {return structuredClone(internal.beforeState);},
      get promise() { return promise.then(result => structuredClone(result)); } });
    const internal = { record, resolve, parent, beforeMetadata:structuredClone(ctx.chatMetadata), beforeState:structuredClone((kind==='mvu'?key:message?.variables?.[message?.swipe_id??0])?.stat_data) }; observedTasks.set(record,internal);active.add(internal); internal.notificationFailed=notify(record)||captureFailed; return internal;
  }
  function end(internal, actual) {
    Promise.resolve(actual).then(value => { try { const r=internal.record;const result={ ok: !internal.notificationFailed, value:structuredClone(value), afterState:structuredClone((r.kind==='mvu'?r.key:r.message?.variables?.[r.swipe])?.stat_data) };internal.afterMetadata=structuredClone(r.metadata);internal.result=result;internal.settled=true;internal.resolve(result); }
      catch(error) { internal.resolve({ok:false,error:'OBSERVATION_RESULT_CLONE_FAILED'}); } },
      error => internal.resolve({ ok: false, error: String(error?.message || error) }))
      .finally(() => active.delete(internal));
    return actual;
  }
  const publicView = Object.freeze({ instance, alive,
    bindVariableSource(key,message,current) {
      const ctx=context();
      if(!key||typeof key!=='object'||!ctx.chat.includes(message)||typeof current!=='function'||!current())throw Error('REAL_MVU_STARTED_SOURCE_REQUIRED');
      const old=variableSources.get(key);if(old&&old.message!==message)throw Error('MVU_CLONE_SOURCE_REBOUND');
      variableSources.set(key,{message,current});
    },
    snapshot: () => ({ sequence, active: [...active].map(x => x.record) }),
    subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
  });
  nativeObservers.add(publicView);
  return Object.freeze({begin,end,public:()=>publicView});
}

// Completion of a Promise alone is insufficient for provider certification.
export function explicitFailure(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return null;
  seen.add(value);
  if (value.ok === false || value.成功 === false || value.未落盘 === true || value.取消 === true ||
      value.confirmed === false || value.失败 || value.放弃 || value.取消 || value.未确认 === true ||
      value.元数据确认 === false || ['待对账','失败','部分成功'].includes(value.状态) ||
      value.已写 === false && value.原因 ||
      Array.isArray(value.未完成项)&&value.未完成项.length || Array.isArray(value.可重放项)&&value.可重放项.length) return value;
  for (const item of Object.values(value)) { const failure = explicitFailure(item, seen); if (failure) return failure; }
  return null;
}
