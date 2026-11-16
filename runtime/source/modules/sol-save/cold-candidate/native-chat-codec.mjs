import {canonical as strictCanonical} from '../../sol-ledger/ledger.mjs';
const datePath=path=>path[0]==='chat'&&Number.isSafeInteger(path[1])&&
  (path.length===3&&['gen_started','gen_finished'].includes(path[2])||
   path.length===5&&path[2]==='swipe_info'&&Number.isSafeInteger(path[3])&&['gen_started','gen_finished'].includes(path[4]));
function encode(value,path,seen,types) {
 if(value===null||typeof value==='string'||typeof value==='boolean')return value;
 if(typeof value==='number'){if(!Number.isFinite(value))throw Error('NATIVE_NONFINITE_VALUE');return value;}
 if(value===undefined){types.push({path,kind:'undefined'});return undefined;}
 if(typeof value!=='object')throw Error('NATIVE_NONJSON_VALUE');
 if(seen.has(value))throw Error('NATIVE_CYCLE');
 if(Object.prototype.toString.call(value)==='[object Date]'){
  if(!datePath(path)||Object.hasOwn(value,'toJSON'))throw Error('NATIVE_DATE_PATH_INVALID');
  // Native JSON.stringify serializes a Date through Date.prototype.toJSON, which invokes the
  // value's own toISOString property; reading the builtin slot instead would diverge silently.
  if(Object.hasOwn(value,'toISOString'))throw Error('NATIVE_DATE_INVALID');
  let time;try{time=Date.prototype.getTime.call(value);}catch{throw Error('NATIVE_DATE_INVALID');}
  if(!Number.isFinite(time))throw Error('NATIVE_DATE_INVALID');
  // A genuine Date's direct prototype is that realm's Date.prototype, whose own [[Prototype]]
  // is that realm's Object.prototype (whose [[Prototype]] is null). A subclass prototype has
  // Date.prototype as its parent instead, so this structural test rejects Date subclasses in
  // any realm without instanceof. (Slot probe on the prototype itself is unusable here:
  // Date.prototype.getTime.call(Date.prototype) throws in this runtime.)
  const dproto=Object.getPrototypeOf(value),pparent=dproto===null?null:Object.getPrototypeOf(dproto);
  if(dproto===null||pparent===null||Object.getPrototypeOf(pparent)!==null)throw Error('NATIVE_DATE_INVALID');
  const text=Date.prototype.toISOString.call(value);types.push({path,kind:'Date',time});return text;
 }
 if(Array.isArray(value)){
  // JSON.stringify applies the toJSON hook to arrays as well; the transport copy cannot execute
  // a user function, so any own or inherited toJSON disqualifies the array.
  if('toJSON' in value)throw Error('NATIVE_NONPLAIN_VALUE');
}else{
  const proto=Object.getPrototypeOf(value);
  // Prototype must be null or a real realm Object.prototype (its own [[Prototype]] is null,
  // it owns a constructor, and that constructor points straight back at it); any inherited
  // toJSON disqualifies the value instead of being silently dropped from the transport shape.
  const brandedProto=proto===null||Object.getPrototypeOf(proto)===null&&Object.hasOwn(proto,'constructor')&&typeof proto.constructor==='function'&&proto.constructor.prototype===proto;
  if(Object.prototype.toString.call(value)!=='[object Object]'||!brandedProto||'toJSON' in value)throw Error('NATIVE_NONPLAIN_VALUE');
 }
 seen.add(value);
 try {
  // Every stat_data, including archived states, retains the project's strict JSON gate.
  if(path.at(-1)==='stat_data'){strictCanonical(value);return structuredClone(value);}
  if(Array.isArray(value)){const out=[];for(let i=0;i<value.length;i++){
    if(!Object.hasOwn(value,i)){types.push({path:[...path,i],kind:'hole'});out.push(null);continue;}
    const next=encode(value[i],[...path,i],seen,types);out.push(next===undefined?null:next);
  }return out;}
  const out={};for(const key of Object.keys(value)){const next=encode(value[key],[...path,key],seen,types);if(next!==undefined)Object.defineProperty(out,key,{value:next,enumerable:true,writable:true,configurable:true});}return out;
 }finally{seen.delete(value);}
}
function snapshot(metadata,chat) {
 if(!Array.isArray(chat))throw Error('NATIVE_CHAT_ARRAY_REQUIRED');
 const types=[],seen=new Set(),data={chat_metadata:encode(metadata,['chat_metadata'],seen,types),chat:encode(chat,['chat'],seen,types)};
 return {data,types};
}
export function encodeNativeRecords(records) {
 if(!Array.isArray(records)||records.length<1||!records[0]||!Object.hasOwn(records[0],'chat_metadata'))throw Error('NATIVE_HEADER_REQUIRED');
 const {data}=snapshot(records[0].chat_metadata,records.slice(1)),header=encode(records[0],['header'],new Set(),[]);
 header.chat_metadata=data.chat_metadata;return [header,...data.chat];
}
export const canonicalNativeRecords=records=>strictCanonical(encodeNativeRecords(records));
export function canonicalNativeOwnerReadbackRecords(records) {
 const projected=encodeNativeRecords(records),timed=projected[0].chat_metadata?.timedWorldInfo;
 if(timed&&typeof timed==='object'&&!Array.isArray(timed)){
  for(const type of ['sticky','cooldown','delay'])if(Object.hasOwn(timed,type)){
   const effects=timed[type];
   const native=effects&&typeof effects==='object'&&!Array.isArray(effects)&&Object.values(effects).every(effect=>effect&&typeof effect==='object'&&!Array.isArray(effect)
    &&Object.keys(effect).sort().join(',')==='end,hash,protected,start'&&Number.isSafeInteger(effect.hash)
    &&Number.isSafeInteger(effect.start)&&effect.start>=0&&Number.isFinite(effect.end)&&typeof effect.protected==='boolean');
   if(native)delete timed[type];
  }
  if(!Object.keys(timed).length)delete projected[0].chat_metadata.timedWorldInfo;
 }
 return canonicalNativeRecords(projected);
}
export function canonicalHostSnapshot(metadata,chat){return strictCanonical(snapshot(metadata,chat));}
export function canonicalNativeMessage(message,index=0){return strictCanonical(encode(message,['chat',index],new Set(),[]));}
export function cloneNativeMessage(message,index=0){canonicalNativeMessage(message,index);return structuredClone(message);}
export function cloneNativeRecords(records){canonicalNativeRecords(records);return structuredClone(records);}
export function syncNativeHost(target,value) {
 if(Object.prototype.toString.call(target)==='[object Date]'){
  const expected=Date.prototype.toISOString.call(target),actual=Object.prototype.toString.call(value)==='[object Date]'?Date.prototype.toISOString.call(value):value;
  if(actual!==expected)throw Error('NATIVE_LIVE_DATE_CHANGED');return target;
 }
 if(Array.isArray(target)&&Array.isArray(value)){target.length=value.length;for(let i=0;i<value.length;i++)target[i]=syncNativeHost(target[i],value[i]);return target;}
 if(target&&value&&typeof target==='object'&&typeof value==='object'&&!Array.isArray(target)&&!Array.isArray(value)&&Object.prototype.toString.call(value)!=='[object Date]'){
  for(const key of Object.keys(target))if(!Object.hasOwn(value,key)&&target[key]!==undefined)delete target[key];
  for(const key of Object.keys(value))target[key]=syncNativeHost(target[key],value[key]);return target;
 }
 return structuredClone(value);
}
