import {canonical} from './ledger.mjs';
const entries=new WeakMap();
const key=source=>canonical({uid:source.uid,revision:source.revision,swipeId:source.swipeId});
export function recordModuleSourceInput(owner,plan,isCurrent){
  if(!owner?.alive?.()||typeof isCurrent!=='function'||!isCurrent()||!plan?.source||!Array.isArray(plan.events)||!plan.base)throw Error('MODULE_INPUT_RECEIPT_UNPROVEN');
  let values=entries.get(owner);if(!values){values=new Map();entries.set(owner,values);}
  for(const [id,value]of values)if(!value.current())values.delete(id);
  values.set(key(plan.source),{plan:structuredClone(plan),current:isCurrent});
}
export function readModuleSourceInput(owner,source,{optional=false}={}){
  const value=entries.get(owner)?.get(key(source));
  if(!value){if(optional&&owner.alive())return null;throw Error('MODULE_INPUT_SOURCE_RECEIPT_REQUIRED');}
  if(!owner.alive())throw Error('MODULE_INPUT_SOURCE_RECEIPT_REQUIRED');
  if(!value.current()){entries.get(owner)?.delete(key(source));if(optional)return null;throw Error('MODULE_INPUT_SOURCE_RECEIPT_REQUIRED');}
  return structuredClone(value.plan);
}
