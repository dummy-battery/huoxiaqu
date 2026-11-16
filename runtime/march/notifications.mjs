import {readPureDependencies} from './pure-core.mjs';
// Attribution is supplied by a previously authenticated source, never inferred.
export function createPureNotifications({attribution,pendingIds=[]}) {
 const {剧情通知仓,移动线号}=readPureDependencies(),intents=[];
 const cancel=reason=>{intents.push({kind:'revoke-story-notice',reason});};
 function source(top,explicit){
  const a=explicit??attribution;
  if(!a||a.聊天!==attribution.聊天||a.线!==attribution.线||a.楼!==attribution.楼||a.页!==attribution.页||移动线号(top._派生)!==a.线)throw Error('PURE_NOTICE_SOURCE_UNPROVEN');
  return a;
 }
 function revoke(top,id=null){const w=剧情通知仓(top),old=w.行军;if(!old||(id&&old.身份!==id))return false;w.行军=null;if(pendingIds.includes(old.身份))cancel('行军段已撤销');return true;}
 function put(top,body,fact,explicit=null){
  if(!String(body||'').trim()){revoke(top);return null;}
  const a=source(top,explicit),w=剧情通知仓(top),old=w.行军;
  if(old&&old.聊天===a.聊天&&old.线===a.线&&old.事实键===String(fact)){const text=String(body||'').trim();if(old.正文!==text){old.正文=text;if(pendingIds.includes(old.身份))cancel('本段真实安排已变');}return old.身份;}
  const t=String(body||'').trim(),f=String(fact||'');if(!t||!f||!Number.isSafeInteger(w.序号)||w.序号<0||!Number.isSafeInteger(w.序号+1))throw Error('PURE_NOTICE_SEQUENCE_UNPROVEN');
  const n=w.序号+1,e={身份:JSON.stringify([a.聊天,a.线,a.楼,a.页,n]),类型:'行军',正文:t,聊天:a.聊天,线:a.线,源楼:a.楼,源页:a.页,事实键:f,来源已证:true,已交付:false};
  w.序号+=1;w.行军=e;if(old&&pendingIds.includes(old.身份))cancel('行军段已替换');return e.身份;
 }
 return {置行军剧情通知:put,撤行军剧情通知:revoke,readIntents:()=>structuredClone(intents)};
}
