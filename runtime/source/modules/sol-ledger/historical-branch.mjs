import {canonical,clone,digest,ledgerDigest,validateLedger,messageProof,ID_KEY,LEDGER_KEY,validId,validateNativeVersions} from './ledger.mjs';
import {encodeNativeRecords,canonicalNativeRecords} from '../sol-save/cold-candidate/native-chat-codec.mjs';
import {createHistoryNodeCodec,historyVersionKey} from './history-nodes.mjs';
export {historyVersionKey} from './history-nodes.mjs';
export const BRANCH_STORE_KEY='deathReturnBranches';
const KEY=BRANCH_STORE_KEY,hash=x=>'sha256:'+digest(canonical(x)),insist=(ok,reason)=>{if(!ok)throw Error(reason);};
export function snapshotBranch(records){const rows=encodeNativeRecords(records);delete rows[0].chat_metadata[KEY];return rows;}
function checkSnapshot(rows,chatId){
 insist(Array.isArray(rows)&&rows.length>1,'branch-snapshot-shape');const ledger=rows[0]?.chat_metadata?.[LEDGER_KEY];
 validateLedger(ledger);insist(ledger.chatId===chatId&&ledger.receipt?.confirmed===true&&ledger.receipt.layer==='server-readback'&&ledger.receipt.digest===ledgerDigest(ledger),'branch-snapshot-ledger-unproven');
 const ids=new Map([...ledger.records.filter(r=>r.visibility!=='virtual'),...(ledger.displaySources??[])].map(r=>[r.uid,r])),seen=new Set();
 for(const [index,row]of rows.slice(1).entries()){const id=row.extra?.[ID_KEY],record=ids.get(id?.uid);insist(record&&id.revision===record.revision&&!seen.has(id.uid),'branch-snapshot-source-unproven');seen.add(id.uid);let proof;try{proof=messageProof({...row,is_system:record.isSystem});}catch{proof=null;}
  if(index===0&&proof?.revision!==record.revision&&record.swipeId!==null&&Array.isArray(row.swipes))proof=messageProof({...row,is_system:record.isSystem,mes:row.swipes[record.swipeId]});
  insist(proof?.revision===record.revision&&proof.swipeId===record.swipeId,'branch-snapshot-body-changed');
 }
 const current=ledger.currentState,ret=ledger.records.find(r=>r.uid===current.returnUid),source=rows.slice(1).find(m=>m.extra?.[ID_KEY]?.uid===(current.sourceUid??ret?.restoreSourceUid));
 insist(source&&hash(source.variables?.[source.swipe_id??0]?.stat_data)===current.stateRevision,'branch-current-state-unproven');return ledger;
}
function emptyStore(chatId){return {version:2,kind:'content-addressed-history-v1',chatId,nodes:{},roots:{},sources:{},families:{},archived:{},pending:null};}
export function verifyBranchStore(metadata,ledger){
 const store=metadata[KEY];if(!store){insist(!ledger.branchStoreDigest,'branch-store-missing');return true;}
 insist(store.version===2&&store.kind==='content-addressed-history-v1'&&store.chatId===ledger.chatId&&hash(store)===ledger.branchStoreDigest,'branch-store-commit-changed');
 createHistoryNodeCodec(store.nodes).verify();
 for(const[id,root]of Object.entries(store.roots))insist(id===root.node&&Object.hasOwn(store.nodes,id)&&validId(root.ledgerDigest)&&root.chatId===ledger.chatId,'branch-root-unproven');
 for(const[key,entry]of Object.entries(store.sources))insist(key===historyVersionKey(entry.uid,entry.revision,entry.swipeId)&&validId(entry.uid)&&validId(entry.revision)&&store.roots[entry.base]&&validId(entry.parentUid),'branch-source-certificate-invalid');
 for(const key of Object.keys(store.sources))sourceLineage(store,key);
 for(const[id,family]of Object.entries(store.families)){insist(validId(id)&&family.id===id&&Array.isArray(family.versions)&&family.versions.length>0&&new Set(family.versions.map(v=>v.key)).size===family.versions.length,'branch-family-invalid');for(const v of family.versions)insist(v.key===historyVersionKey(v.uid,v.revision,v.swipeId)&&(!v.root||store.roots[v.root]),'branch-family-version-invalid');}
 for(const[id,b]of Object.entries(store.archived))insist(validId(id)&&id===b.id&&b.readOnly===true&&store.roots[b.root],'branch-archive-invalid');
 if(store.manualPending){const m=store.manualPending;insist(m.version===1&&validId(m.id)&&store.roots[m.root]&&validId(m.requestId)&&validId(m.nextUid)&&validId(m.eventId)&&validId(m.storyUid)&&validId(m.source?.uid)&&validId(m.source.revision)&&Number.isSafeInteger(m.source.index)&&m.source.index>0,'manual-prefix-journal-invalid');}
 if(store.pending)insist(store.families[store.pending.familyId]&&store.roots[store.pending.base]&&Number.isSafeInteger(store.pending.page)&&store.pending.page===store.families[store.pending.familyId].versions.length,'branch-pending-invalid');return true;
}
function storeFor(metadata,ledger){verifyBranchStore(metadata,ledger);return clone(metadata[KEY]??emptyStore(ledger.chatId));}
function putRoot(store,records){const rows=snapshotBranch(records),l=checkSnapshot(rows,store.chatId),node=createHistoryNodeCodec(store.nodes).encode(rows);store.roots[node]={node,chatId:store.chatId,ledgerDigest:l.receipt.digest,frontierUid:l.frontierUid};return node;}
function readRoot(store,id){const ref=store.roots[id];insist(ref&&ref.chatId===store.chatId,'branch-root-missing');const rows=createHistoryNodeCodec(store.nodes).decode(ref.node),l=checkSnapshot(rows,store.chatId);insist(l.receipt.digest===ref.ledgerDigest&&l.frontierUid===ref.frontierUid,'branch-root-certificate-changed');return rows;}
function sourceLineage(store,key){
 const seen=new Set();let entry=store.sources[key];insist(entry,'branch-lineage-source-missing');
 while(entry.continuation){insist(!seen.has(key),'branch-lineage-cycle');seen.add(key);const edge=entry.continuation,prior=store.sources[edge.previousKey];
  insist(edge.version===1&&validId(edge.requestId)&&prior&&prior.uid===entry.uid&&prior.swipeId===entry.swipeId&&prior.parentUid===entry.parentUid&&prior.base===entry.base,'branch-lineage-edge-unproven');key=edge.previousKey;entry=prior;
 }
 return key;
}
function findFamily(store,key){if(!store.sources?.[key])return undefined;const lineage=sourceLineage(store,key),families=Object.values(store.families).filter(f=>f.versions.some(v=>sourceLineage(store,v.key)===lineage));insist(families.length<=1,'branch-lineage-family-ambiguous');return families[0];}
export function linkNativeContinuationRevision(records,ledger,{oldSource,newSource}){
 const metadata=records[0]?.chat_metadata;insist(metadata&&oldSource&&newSource,'branch-continuation-arguments');
 const store=storeFor(metadata,ledger),oldKey=historyVersionKey(oldSource.uid,oldSource.revision,oldSource.swipeId),newKey=historyVersionKey(newSource.uid,newSource.revision,newSource.swipeId),base=store.sources[oldKey];
 // Legacy sources remain legacy. No preimage is minted from the changed body.
 if(!base)return {linked:false,reason:'branch-preimage-unavailable'};
 validateNativeVersions(ledger);const prior=ledger.nativeVersions?.[oldKey],current=ledger.records.find(r=>r.uid===newSource.uid),edge=current?.nativeContinuation;
 insist(oldKey!==newKey&&oldSource.uid===newSource.uid&&oldSource.swipeId===newSource.swipeId&&prior&&current
  &&prior.record.uid===oldSource.uid&&prior.record.revision===oldSource.revision&&prior.record.swipeId===oldSource.swipeId
  &&current.revision===newSource.revision&&current.swipeId===newSource.swipeId&&current.parentUid===base.parentUid
  &&edge?.previousRevision===oldSource.revision&&edge.requestId===prior.requestId&&prior.newRevision===newSource.revision,'branch-continuation-certificate-unproven');
 const row=records.slice(1).filter(m=>m.extra?.[ID_KEY]?.uid===newSource.uid);insist(row.length===1&&row[0].extra[ID_KEY].revision===newSource.revision&&messageProof({...row[0],is_system:current.isSystem}).revision===newSource.revision,'branch-continuation-current-body-unproven');
 insist(!store.sources[newKey]&&!store.pending,'branch-continuation-coordinate-conflict');const family=findFamily(store,oldKey),lineage=sourceLineage(store,oldKey);
 store.sources[newKey]={...clone(base),revision:newSource.revision,continuation:{version:1,previousKey:oldKey,requestId:edge.requestId}};
 if(family){const versions=family.versions.filter(v=>sourceLineage(store,v.key)===lineage);insist(versions.length===1,'branch-continuation-page-ambiguous');Object.assign(versions[0],{key:newKey,uid:newSource.uid,revision:newSource.revision,swipeId:newSource.swipeId,root:null});}
 metadata[KEY]=store;ledger.branchStoreDigest=hash(store);return {linked:true,oldKey,newKey,rootDeferred:true};
}
function familyRow(store,v){insist(v.root,'branch-version-body-unavailable');const rows=readRoot(store,v.root),matches=rows.slice(1).filter(m=>m.extra?.[ID_KEY]?.uid===v.uid&&m.extra[ID_KEY].revision===v.revision&&(m.swipe_id??null)===v.swipeId);insist(matches.length===1,'branch-version-source-ambiguous');return matches[0];}
export function captureBranchBase(records){const rows=snapshotBranch(records),l=checkSnapshot(rows,rows[0].chat_metadata[LEDGER_KEY].chatId),front=l.records.find(r=>r.uid===l.frontierUid);if(!(front?.isUser||front?.kind==='return'))return null;return {chatId:l.chatId,frontierUid:l.frontierUid,digest:hash(rows),records:rows};}
export function prepareBranchBirth(message,metadata,ledger){
 const pending=metadata[KEY]?.pending;if(!pending||message.is_user)return null;verifyBranchStore(metadata,ledger);insist(ledger.frontierUid===metadata[KEY].roots[pending.base].frontierUid&&!message.extra?.[ID_KEY],'branch-birth-prefix-unproven');
 const family=metadata[KEY].families[pending.familyId],body=message.mes,state=message.variables?.[message.swipe_id??0]??{},info=clone(message.extra??{});
 const rows=family.versions.map(v=>familyRow(metadata[KEY],v));message.swipes=rows.map(m=>m.mes);message.variables=rows.map(m=>clone(m.variables?.[m.swipe_id??0]??{}));message.swipe_info=rows.map(m=>clone(m.swipe_info?.[m.swipe_id??0]??{extra:m.extra??{}}));
 message.swipe_id=pending.page;
 // 只供新回复第一次结算读取，签名提交后 pending 即被清除。
 if(pending.photoSourceKey)Object.defineProperty(message,Symbol.for('huoxiaqu.album-source.v1'),{value:{page:pending.page,source:family.versions.findIndex(v=>v.key===pending.photoSourceKey)},configurable:true});
 message.swipes.push(body);message.variables.push(state);message.swipe_info.push({extra:info});return clone(pending);
}
export function attachBranchBase(records,ledger,source,base,pending=null){
 if(!base||source.isUser&&base.kind!=='native-delete-prefix'||source.parentUid!==base.frontierUid||base.chatId!==ledger.chatId)return false;insist(hash(base.records)===base.digest,'branch-base-memory-changed');
 const metadata=records[0].chat_metadata,old=metadata[LEDGER_KEY],store=storeFor(metadata,old??ledger),root=putRoot(store,base.records),key=historyVersionKey(source.uid,source.revision,source.swipeId),entry={uid:source.uid,revision:source.revision,swipeId:source.swipeId,parentUid:source.parentUid,base:root};
 insist(!store.sources[key]||canonical(store.sources[key])===canonical(entry),'branch-source-base-conflict');store.sources[key]=entry;
 if(pending){insist(canonical(store.pending)===canonical(pending),'branch-pending-source-changed');const f=store.families[pending.familyId];insist(source.swipeId===f.versions.length,'branch-new-page-coordinate-invalid');f.versions.push({key,uid:source.uid,revision:source.revision,swipeId:source.swipeId,root:null});store.pending=null;}
 metadata[KEY]=store;ledger.branchStoreDigest=hash(store);return true;
}
function fillCertifiedSwipes(rows,store,family,selected){const row=rows.slice(1).find(m=>m.extra?.[ID_KEY]?.uid===selected.uid&&m.extra[ID_KEY].revision===selected.revision);insist(row,'branch-selected-row-missing');
 const before=messageProof({...row,is_system:rows[0].chat_metadata[LEDGER_KEY].records.find(r=>r.uid===selected.uid).isSystem});const bodies=family.versions.map(v=>v.key===selected.key?row:familyRow(store,v));
 row.swipes=bodies.map(m=>m.mes);row.swipe_info=bodies.map(m=>clone(m.swipe_info?.[m.swipe_id??0]??{extra:m.extra??{}}));row.variables=bodies.map(m=>clone(m.variables?.[m.swipe_id??0]??{}));
 insist(messageProof({...row,is_system:before.isSystem}).revision===selected.revision,'branch-selected-projection-changed');
}
export function prepareHistoricalBranch(records,{targetUid,selectedRevision,selectedSwipeId,branchId,batchId,mode='regenerate',targetPage=null}){
 const current=encodeNativeRecords(records),metadata=current[0].chat_metadata,l=metadata[LEDGER_KEY];verifyBranchStore(metadata,l);checkSnapshot(snapshotBranch(current),l.chatId);
 const matches=current.slice(1).filter(m=>m.extra?.[ID_KEY]?.uid===targetUid),source=l.records.find(r=>r.uid===targetUid);insist(matches.length===1&&source&&!source.retirement&&!source.isUser&&['ordinary','checkpoint','death'].includes(source.kind),'branch-target-source-unproven');
 insist(source.revision===selectedRevision&&source.swipeId===selectedSwipeId&&matches[0].extra[ID_KEY].revision===source.revision,'branch-target-version-changed');
 const store=storeFor(metadata,l),key=historyVersionKey(source.uid,source.revision,source.swipeId),entry=store.sources[key];insist(entry,'branch-preimage-unavailable');insist(!store.pending,'branch-generation-pending');
 insist(validId(branchId)&&validId(batchId)&&!store.archived[branchId],'branch-identity-conflict');const oldRoot=putRoot(store,current);let family=findFamily(store,key);
 if(!family){insist((source.swipeId??0)===0&&(!matches[0].swipes||matches[0].swipes.length<=1),'branch-legacy-pages-unproven');family={id:source.uid,versions:[{key,uid:source.uid,revision:source.revision,swipeId:source.swipeId,root:oldRoot}]};store.families[family.id]=family;}
 const selectedVersions=family.versions.filter(v=>sourceLineage(store,v.key)===sourceLineage(store,key));insist(selectedVersions.length===1,'branch-selected-lineage-ambiguous');Object.assign(selectedVersions[0],{key,uid:source.uid,revision:source.revision,swipeId:source.swipeId,root:oldRoot});store.archived[branchId]={id:branchId,readOnly:true,root:oldRoot,familyId:family.id,selected:key};
 let next,selected=null;
 if(mode==='select'){insist(Number.isSafeInteger(targetPage)&&targetPage>=0&&targetPage<family.versions.length,'branch-selected-page-unproven');selected=family.versions[targetPage];next=readRoot(store,selected.root);fillCertifiedSwipes(next,store,family,selected);}
 else {insist(mode==='regenerate','branch-operation-invalid');next=readRoot(store,entry.base);insist(next[0].chat_metadata[LEDGER_KEY].frontierUid===source.parentUid,'branch-base-prefix-changed');store.pending={photoSourceKey:key,familyId:family.id,page:family.versions.length,base:entry.base,storyUid:source.storyUid??source.uid};}
 const nm=next[0].chat_metadata,nl=nm[LEDGER_KEY];nm[KEY]=store;nl.branchStoreDigest=hash(store);nl.revision=l.revision+1;nl.receipt={confirmed:true,layer:'server-readback',batchId,digest:ledgerDigest(nl)};verifyBranchStore(nm,nl);checkSnapshot(snapshotBranch(next),nl.chatId);
 return {records:next,archivedBranchId:branchId,baseFrontierUid:nl.frontierUid,targetUid,selectedKey:selected?.key??null,mode,expected:canonicalNativeRecords(next)};
}
export function readHistoricalBranches(metadata,ledger){verifyBranchStore(metadata,ledger);return clone(Object.values(metadata[KEY]?.archived??{}));}
export function readBranchChoices(metadata,ledger,uid,revision,swipeId){verifyBranchStore(metadata,ledger);const f=findFamily(metadata[KEY]??emptyStore(ledger.chatId),historyVersionKey(uid,revision,swipeId));return f?clone(f.versions.map((v,page)=>({page,uid:v.uid,revision:v.revision,swipeId:v.swipeId,committed:!!v.root}))):[];}

export function verifyHistoricalRestoreRecords(records){try{const rows=encodeNativeRecords(records),l=checkSnapshot(snapshotBranch(rows),rows[0].chat_metadata[LEDGER_KEY].chatId);verifyBranchStore(rows[0].chat_metadata,l);return Object.keys(rows[0].chat_metadata[KEY]?.archived??{}).length>0;}catch{return false;}}

export function captureDeletionBase(records){
 const rows=snapshotBranch(records),ledger=checkSnapshot(rows,rows[0].chat_metadata[LEDGER_KEY].chatId);
 return {kind:'native-delete-prefix',chatId:ledger.chatId,frontierUid:ledger.frontierUid,digest:hash(rows),records:rows};
}
export function completePendingBranchSource(records,ledger=records[0]?.chat_metadata?.[LEDGER_KEY]){
 const metadata=records[0]?.chat_metadata,store=metadata?.[KEY],pending=store?.pending;if(!pending)return false;
 verifyBranchStore(metadata,ledger);const base=readRoot(store,pending.base),prefix=base[0].chat_metadata[LEDGER_KEY];
 if(ledger.frontierUid===prefix.frontierUid)return false;
 const source=ledger.records.find(r=>r.uid===ledger.frontierUid),row=records.at(-1),id=row?.extra?.[ID_KEY];
 insist(source?.committed===true&&!source.retirement&&!source.isUser&&!source.isSystem&&['ordinary','checkpoint','death'].includes(source.kind)
  &&source.parentUid===prefix.frontierUid&&source.storyUid===pending.storyUid&&source.swipeId===pending.page
  &&id?.uid===source.uid&&id.revision===source.revision&&(row.swipe_id??null)===source.swipeId
  &&messageProof({...row,is_system:source.isSystem}).revision===source.revision&&records.length===base.length+1,'branch-completion-source-unproven');
 for(let i=1;i<base.length;i++){
  const a=base[i],b=records[i];insist(a.extra?.[ID_KEY]?.uid===b.extra?.[ID_KEY]?.uid&&a.extra[ID_KEY].revision===b.extra[ID_KEY].revision
   &&(a.swipe_id??null)===(b.swipe_id??null),'branch-completion-prefix-changed');
 }
 return attachBranchBase(records,ledger,source,{chatId:ledger.chatId,frontierUid:prefix.frontierUid,digest:hash(base),records:base},clone(pending));
}
export function prepareHistoricalDelete(records,{targetUid,revision,swipeId,fromIndex,branchId,batchId}){
 const current=encodeNativeRecords(records),metadata=current[0].chat_metadata,ledger=checkSnapshot(snapshotBranch(current),metadata[LEDGER_KEY].chatId);
 if(completePendingBranchSource(current,ledger))ledger.receipt.digest=ledgerDigest(ledger);
 const source=ledger.records.find(r=>r.uid===targetUid),row=current[fromIndex+1];
 insist(Number.isSafeInteger(fromIndex)&&fromIndex>0&&source&&!source.retirement&&row?.extra?.[ID_KEY]?.uid===targetUid
  &&source.revision===revision&&source.swipeId===swipeId&&['ordinary','checkpoint','death','input'].includes(source.kind),'delete-source-unproven');
 const store=storeFor(metadata,ledger),key=historyVersionKey(targetUid,revision,swipeId),entry=store.sources[key];
 insist(entry&&!store.pending,'delete-prefix-preimage-unavailable');
 const next=readRoot(store,entry.base),nl=next[0].chat_metadata[LEDGER_KEY];
 insist(next.length===fromIndex+1&&nl.frontierUid===source.parentUid,'delete-prefix-length-or-frontier-changed');
 for(let i=1;i<next.length;i++){
  const a=next[i],b=current[i];insist(a.extra?.[ID_KEY]?.uid===b.extra?.[ID_KEY]?.uid&&a.extra[ID_KEY].revision===b.extra[ID_KEY].revision
   &&(a.swipe_id??null)===(b.swipe_id??null),'delete-prefix-identity-changed');
  a.is_system=b.is_system===true;
 }
 insist(validId(branchId)&&validId(batchId)&&!store.archived[branchId],'delete-identity-conflict');
 const oldRoot=putRoot(store,current);store.archived[branchId]={id:branchId,readOnly:true,root:oldRoot,deletedSource:key};
 const nm=next[0].chat_metadata;nm[KEY]=store;nl.branchStoreDigest=hash(store);nl.revision=ledger.revision+1;
 nl.receipt={confirmed:true,layer:'server-readback',batchId,digest:ledgerDigest(nl)};
 verifyBranchStore(nm,nl);checkSnapshot(snapshotBranch(next),nl.chatId);
 return {records:next,expected:canonicalNativeRecords(next),archivedBranchId:branchId,fromIndex,removedUids:current.slice(fromIndex+1).map(m=>m.extra?.[ID_KEY]?.uid)};
}

export function prepareManualReparse(records,{index,branchId,batchId,requestId,nextUid,eventId}){
 const current=encodeNativeRecords(records),metadata=current[0].chat_metadata,ledger=checkSnapshot(snapshotBranch(current),metadata[LEDGER_KEY].chatId);
 const row=current[index+1],id=row?.extra?.[ID_KEY],source=ledger.records.find(r=>r.uid===id?.uid);
 insist(index===current.length-2&&index>0&&source?.uid===ledger.frontierUid&&!source.retirement&&!source.isUser&&!source.isSystem
  &&['ordinary','checkpoint'].includes(source.kind)&&!ledger.pendingNarrative,'manual-current-tail-unproven');
 const store=storeFor(metadata,ledger),key=historyVersionKey(source.uid,source.revision,source.swipeId),entry=store.sources[key];
 insist(entry&&!store.pending&&!store.manualPending,'manual-prefix-preimage-unavailable');
 const prefix=readRoot(store,entry.base),nl=prefix[0].chat_metadata[LEDGER_KEY];
 insist(prefix.length===index+1&&nl.frontierUid===source.parentUid,'manual-prefix-frontier-changed');
 for(let i=1;i<prefix.length;i++){
  const a=prefix[i],b=current[i];insist(a.extra?.[ID_KEY]?.uid===b.extra?.[ID_KEY]?.uid&&a.extra[ID_KEY].revision===b.extra[ID_KEY].revision
   &&(a.swipe_id??null)===(b.swipe_id??null),'manual-prefix-identity-changed');a.is_system=b.is_system===true;
 }
 insist(nl.currentState.timelineId===ledger.currentState.timelineId,'manual-prefix-timeline-changed');
 retainManualPhoneLedger(metadata,prefix[0].chat_metadata,ledger.chatId,ledger.currentState.timelineId,row);
 const oldRoot=putRoot(store,current);store.archived[branchId]={id:branchId,readOnly:true,root:oldRoot,manualSource:key};
 insist(validId(source.storyUid??source.uid),'manual-story-identity-unproven');
 store.manualPending={version:1,id:branchId,root:oldRoot,requestId,nextUid,eventId,storyUid:source.storyUid??source.uid,source:{uid:source.uid,revision:source.revision,swipeId:source.swipeId,index}};
 prefix[0].chat_metadata[KEY]=store;nl.branchStoreDigest=hash(store);nl.revision=ledger.revision+1;
 nl.receipt={confirmed:true,layer:'server-readback',batchId,digest:ledgerDigest(nl)};
 verifyBranchStore(prefix[0].chat_metadata,nl);checkSnapshot(snapshotBranch(prefix),nl.chatId);
 return {records:prefix,original:clone(row),journal:clone(store.manualPending)};
}
export function finishManualReparse(records,{batchId,restore=false,hidden=null}){
 const current=encodeNativeRecords(records),metadata=current[0].chat_metadata,ledger=metadata[LEDGER_KEY];validateLedger(ledger);verifyBranchStore(metadata,ledger);
 const store=storeFor(metadata,ledger),journal=store.manualPending;insist(journal,'manual-prefix-journal-missing');
 const next=restore?readRoot(store,journal.root):current,nm=next[0].chat_metadata,nl=nm[LEDGER_KEY];
 delete store.manualPending;nm[KEY]=store;nl.branchStoreDigest=hash(store);nl.revision=ledger.revision+1;
 if(restore){
  const live=new Map(current.slice(1).filter(row=>row.extra?.[ID_KEY]).map(row=>[row.extra[ID_KEY].uid,row]));
  for(const row of next.slice(1)){const now=live.get(row.extra?.[ID_KEY]?.uid);if(now&&now.extra[ID_KEY].revision===row.extra[ID_KEY].revision&&(now.swipe_id??null)===(row.swipe_id??null))row.is_system=now.is_system===true;}
  if(hidden!==null)next[journal.source.index+1].is_system=hidden;
 }
 nl.receipt={confirmed:true,layer:'server-readback',batchId,digest:ledgerDigest(nl)};
 verifyBranchStore(nm,nl);checkSnapshot(snapshotBranch(next),nl.chatId);return next;
}

function retainManualPhoneLedger(original,target,chatId,timelineId,source){
 const previous=original.小手机_更新;
 if(previous&&typeof previous==='object'&&!Array.isArray(previous)){
  const retained={};for(const key of ['上次AI序号','已计AI身份','上次触发时间','次数','上次请求ID'])if(Object.hasOwn(previous,key))retained[key]=clone(previous[key]);
  target.小手机_更新=retained;
 }
 const requests={},credentials={},valid=id=>typeof id==='string'&&id.trim()===id&&id.length>0&&id.length<=256&&!['__proto__','constructor','prototype'].includes(id);
 for(const metadata of [target,original]){const completed=metadata.小手机_已完成请求;
  if(completed?.聊天id!==chatId||!completed.请求||typeof completed.请求!=='object'||Array.isArray(completed.请求))continue;
  for(const [id,value]of Object.entries(completed.请求))if(value===true&&valid(id))Object.defineProperty(requests,id,{value:true,writable:true,enumerable:true,configurable:true});
 }
 const receipt=original.小手机_事务回执,transaction=receipt?.事务;
 if(receipt?.成功===true&&transaction?.完成===true&&transaction.层==='server-readback'&&transaction.聊天id===chatId&&transaction.时间线序号===timelineId
  &&valid(receipt.请求ID)&&transaction.请求ID===receipt.请求ID)Object.defineProperty(requests,receipt.请求ID,{value:true,writable:true,enumerable:true,configurable:true});
 const keep=(id,record)=>{
  if(!valid(id)||!record||Object.keys(record).sort().join(',')!==['类型','摘要256','聊天id','时间线序号','状态'].sort().join(',')||record.状态!=='完成'
    ||typeof record.类型!=='string'||!record.类型.trim()||!/^([a-f0-9]{64})$/.test(record.摘要256)||record.聊天id!==chatId
    ||!Number.isSafeInteger(record.时间线序号)||record.时间线序号!==timelineId)return;
  const value=clone(record);insist(!Object.hasOwn(credentials,id)||canonical(credentials[id])===canonical(value),'manual-phone-completion-definition-conflict');
  Object.defineProperty(credentials,id,{value,writable:true,enumerable:true,configurable:true});Object.defineProperty(requests,id,{value:true,writable:true,enumerable:true,configurable:true});
 };
 for(const metadata of [target,original]){const completed=metadata.小手机_已完成请求;
  if(completed?.聊天id===chatId&&completed.凭据&&typeof completed.凭据==='object'&&!Array.isArray(completed.凭据))for(const [id,record]of Object.entries(completed.凭据))keep(id,record);
 }
 const completed=source?.variables?.[source.swipe_id??0]?.stat_data?.顶层?._派生?.手机请求凭据;
 if(completed&&typeof completed==='object'&&!Array.isArray(completed))for(const [id,record]of Object.entries(completed))keep(id,record);
 if(Object.keys(requests).length)target.小手机_已完成请求={聊天id:chatId,请求:requests,...(Object.keys(credentials).length?{凭据:credentials}:{})};
}
