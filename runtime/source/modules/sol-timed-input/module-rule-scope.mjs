import {canonical,ID_KEY} from '../sol-ledger/ledger.mjs';
const poolKey=Symbol.for('rolecard.module-rule-pool.v1');
const macroKey=Symbol.for('rolecard.module-input-context.v1');
const clone=value=>structuredClone(value);
const promptRows=data=>Array.isArray(data?.prompt)?data.prompt:data?.messages??data?.chat;
function promptText(data){
  const rows=promptRows(data);
  return (typeof data?.prompt==='string'?[data.prompt]:[]).concat(Array.isArray(rows)?rows.flatMap(row=>typeof row?.content==='string'?[row.content]:Array.isArray(row?.content)?row.content.filter(part=>part?.type==='text'&&typeof part.text==='string').map(part=>part.text):[]):[]).join('\n');
}
export function createModuleRuleScopes({host,getContext,owner,timed,onFirst,pagehide,substituteMacros}={}){
  if(!host?.document||typeof onFirst!=='function'||typeof substituteMacros!=='function')throw Error('MODULE_SCOPE_DEPENDENCIES_REQUIRED');
  const page=host.document,element=page.documentElement,attempts=new Map(),results=new WeakMap(),prepared=new Map();
  let live=true,stopPrompt=null,stopPromptReady=null;
  const stop=value=>{if(typeof value==='function')value();else value?.stop?.();};
  const stopPrompts=()=>{stop(stopPrompt);stop(stopPromptReady);stopPrompt=stopPromptReady=null;};
  const prune=()=>{
    for(const [id,value]of attempts)if(!value.current())attempts.delete(id);
    for(const [index,value]of prepared)if(!value.current())prepared.delete(index);
    if(!attempts.size)stopPrompts();
  };
  const alive=()=>live&&host.document===page&&owner.alive();
  const router=()=>{const value=element[poolKey];if(!alive()||value?.version!==2||typeof value.readScopes!=='function'||typeof value.bindScope!=='function'||typeof value.prepareLocalScope!=='function'||typeof value.setInputContext!=='function')throw Error('MODULE_ROUTER_SCOPE_BRIDGE_REQUIRED');return value;};
  const readRequest=index=>{
    const ctx=getContext(),message=ctx.chat[index],request=timed.inspect(),lease=owner.acquireSourceLease(index);
    if(!alive()||!request||index!==ctx.chat.length-1||!message||lease.isUser||lease.isSystem||owner.checkSourceLease(lease)!==true)throw Error('MODULE_PARSE_SOURCE_UNPROVEN');
    const refs={chat:ctx.chat,metadata:ctx.chatMetadata,chatId:ctx.getCurrentChatId(),message,swipe:message.swipe_id??0,uid:lease.uid,requestId:request.requestId};
    const current=()=>{try{const now=getContext(),value=owner.acquireSourceLease(index);return alive()&&timed.current()&&timed.inspect()?.requestId===refs.requestId&&now.chat===refs.chat&&now.chatMetadata===refs.metadata&&now.getCurrentChatId()===refs.chatId&&now.chat[index]===refs.message&&(refs.message.swipe_id??0)===refs.swipe&&value.uid===refs.uid&&owner.checkSourceLease(value);}catch{return false;}};
    const proof=timed.readCaptureProof(request.requestId);
    if(!timed.verifyCaptureProof(proof)||canonical(proof.base)!==canonical(request.base))throw Error('MODULE_BASE_CAPTURE_UNPROVEN');
    const baseline=clone(proof.base);
    let variables=null;
    for(let i=index-1;i>=0;i--){const row=ctx.chat[i],value=row.variables?.[row.swipe_id??0];if(row.extra?.[ID_KEY]?.uid===proof.sourceContext?.baseSourceUid&&value?.stat_data&&canonical(value.stat_data)===canonical(baseline)){variables=clone(value);break;}}
    variables??={stat_data:clone(baseline)};
    const input={requestId:request.requestId,index,state:baseline,current};
    const selectedRouter=router();selectedRouter.setInputContext(input);
    return {index,requestId:request.requestId,refs,current,base:baseline,variables,router:selectedRouter};
  };
  const formatted=view=>substituteMacros(view.text);
  const selectScope=(attempt,text)=>{
    const choices=attempt.router.readScopes(attempt.index).filter(view=>view.requestId===attempt.requestId&&view.current()&&text.includes(formatted(view)));
    if(!choices.length)throw Error('MODULE_PROMPT_RULES_UNPROVEN');
    if(choices.some(view=>view.text!==choices[0].text))throw Error('MODULE_PROMPT_RULES_AMBIGUOUS');
    return choices.at(-1);
  };
  const observePromptReady=data=>{
    if(data?.dryRun||!alive()||!Array.isArray(data?.chat))return;
    const text=promptText(data),matching=[...attempts.values()].filter(attempt=>attempt.current()&&text.includes(attempt.marker));
    if(!matching.length)return;
    if(matching.length!==1)throw Error('MODULE_PROMPT_ATTEMPT_AMBIGUOUS');
    const attempt=matching[0],scope=selectScope(attempt,text);
    attempt.prePrompt={rows:data.chat,scope,rules:formatted(scope)};
  };
  const observePrompt=(data,dryRun)=>{
    if(dryRun||!alive())return;
    const text=promptText(data),rows=promptRows(data);
    const matching=[...attempts.values()].filter(attempt=>attempt.current()&&(text.includes(attempt.marker)||Array.isArray(rows)&&attempt.prePrompt?.rows===rows&&attempt.prePrompt.scope.current()));
    if(!matching.length)return;
    if(matching.length!==1)throw Error('MODULE_PROMPT_ATTEMPT_AMBIGUOUS');
    const attempt=matching[0],prior=Array.isArray(rows)&&attempt.prePrompt?.rows===rows?attempt.prePrompt:null;
    const scope=prior?.scope??selectScope(attempt,text),rules=prior?.rules??formatted(scope);
    if(!scope.current()||!text.includes(rules))throw Error('MODULE_PROMPT_RULES_UNPROVEN');
    attempt.prompt={data,rows,scope,rules};
  };
  const beginAttempt=(generationId,marker)=>{
    prune();
    if(typeof generationId!=='string'||!generationId||typeof marker!=='string'||!marker||attempts.has(generationId))throw Error('MODULE_ATTEMPT_IDENTITY_REQUIRED');
    const request=readRequest(getContext().chat.length-1);
    attempts.set(generationId,{...request,generationId,marker,prompt:null});
    stopPrompts();stopPromptReady=onFirst('chat_completion_prompt_ready',observePromptReady);stopPrompt=onFirst('generate_after_data',observePrompt);
  };
  const sealAttempt=(generationId,text)=>{
    const attempt=attempts.get(generationId);
    if(typeof text!=='string'||!attempt?.current()||!attempt.prompt?.scope.current()||promptRows(attempt.prompt.data)!==attempt.prompt.rows||!promptText(attempt.prompt.data).includes(attempt.prompt.rules))throw Error('MODULE_ACTUAL_PROMPT_CERTIFICATE_REQUIRED');
    const result=Object.freeze({kind:'private-module-analysis-result'});
    results.set(result,{text,requestId:attempt.requestId,index:attempt.index,router:attempt.router,scope:attempt.prompt.scope,refs:attempt.refs});
    return result;
  };
  const endAttempt=generationId=>{attempts.delete(generationId);if(!attempts.size)stopPrompts();};
  const prepareParse=async(index,extra)=>{
    prune();
    const ctx=getContext();if(ctx.chat[index]?.is_user===true)return {text:extra};
    const request=readRequest(index),old=prepared.get(index);
    if(old?.scope.current())throw Error('MODULE_PARSE_ALREADY_PREPARED');
    let selected,text;
    if(extra!==undefined){
      const result=extra&&typeof extra==='object'?results.get(extra):null;
      if(!result||result.requestId!==request.requestId||result.index!==index||result.router!==request.router||result.refs.chat!==request.refs.chat||result.refs.metadata!==request.refs.metadata||result.refs.message!==request.refs.message||!result.scope.current())throw Error('MODULE_ANALYSIS_RESULT_UNPROVEN');
      selected=result.scope;text=result.text;results.delete(extra);
    }else selected=await request.router.prepareLocalScope(index);
    if(!request.current()||element[poolKey]!==request.router||!selected?.current()||selected.requestId!==request.requestId)throw Error('MODULE_PARSE_SCOPE_EXPIRED');
    const scope=request.router.bindScope(selected.capability,owner,request.requestId);
    prepared.set(index,{...request,scope,used:false});
    return {text,variables:clone(request.variables)};
  };
  const bindParse=({index,requestId})=>{
    const value=prepared.get(index);
    if(!value||value.used||value.requestId!==requestId||!value.current()||!value.scope.current())throw Error('MODULE_PARSE_BINDING_UNPROVEN');
    value.used=true;timed.bindModuleScope(value.scope);return value.scope;
  };
  const macroBridge=Object.freeze({version:1,readMacroVariables(context){
    const values=[...attempts.values()];if(!values.length)return undefined;
    const current=values.filter(value=>value.current());if(current.length!==values.length)throw Error('MODULE_VARIABLE_BASELINE_EXPIRED');
    const first=current[0];
    if(current.some(value=>value.requestId!==first.requestId||canonical(value.base)!==canonical(first.base)))throw Error('MODULE_VARIABLE_BASELINE_AMBIGUOUS');
    if(Number.isInteger(context?.message_id)&&context.message_id!==first.index)return undefined;
    return clone(first.variables);
  }});
  if(element[macroKey]&&element[macroKey]!==macroBridge)throw Error('MODULE_VARIABLE_MACRO_OWNER_CONFLICT');
  Object.defineProperty(element,macroKey,{value:macroBridge,configurable:true});
  const dispose=()=>{if(!live)return;live=false;stopPrompts();attempts.clear();prepared.clear();if(element[macroKey]===macroBridge)delete element[macroKey];};
  const stopHide=pagehide?.(dispose);
  const currentParse=requestId=>[...prepared.values()].some(value=>value.requestId===requestId&&value.used&&value.current()&&value.scope.current());
  return Object.freeze({beginAttempt,sealAttempt,endAttempt,prepareParse,bindParse,currentParse,dispose:()=>{stopHide?.();dispose();}});
}
