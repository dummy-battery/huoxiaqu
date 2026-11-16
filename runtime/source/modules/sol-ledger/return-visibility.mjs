import {ID_KEY,clone,ledgerSourceVersion,messageProof} from './ledger.mjs';
const insist=(ok,reason)=>{if(!ok)throw Error(reason);};
export function selectReturnVisibilityWindow({ledger,records,archiveId}) {
 const archive=ledger.archives.find(a=>a.archiveId===archiveId&&!a.retirement);
 insist(archive?.committed===true,'return-visibility-archive-unproven');
 const uid=archive.anchor.source?.uid??archive.anchor.messageUid,revision=archive.anchor.source?.revision??archive.anchor.revision;
 const anchor=ledgerSourceVersion(ledger,uid,revision);
 insist(anchor&&!anchor.retirement,'return-visibility-anchor-unproven');
 const byUid=new Map(ledger.records.map(r=>[r.uid,r])),live=new Map();
 records.slice(1).forEach((message,index)=>{const id=message.extra?.[ID_KEY];if(!id)return;insist(!live.has(id.uid),'return-visibility-duplicate-floor');live.set(id.uid,{message,index});});
 const rows=[],selected=new Set(),seen=new Set();
 function select(source,required=false) {
  if(selected.has(source.uid))return;
  const current=byUid.get(source.uid),floor=live.get(source.uid);
  if(!floor){insist(!required,'return-visibility-anchor-deleted');return;}
  insist(current&&!current.retirement&&current.visibility!=='virtual'&&!current.ignored,'return-visibility-floor-unproven');
  const {message,index}=floor,id=message.extra[ID_KEY];
  let proof=messageProof({...message,is_system:current.isSystem});
  if(proof.revision!==current.revision&&index===0&&Array.isArray(message.swipes)&&typeof message.swipes[current.swipeId]==='string')
   proof=messageProof({...message,is_system:current.isSystem,mes:message.swipes[current.swipeId]});
  insist(id.revision===current.revision&&proof.revision===current.revision&&proof.swipeId===current.swipeId,'return-visibility-floor-version-changed');
  rows.push({uid:current.uid,revision:current.revision,swipeId:current.swipeId,isUser:current.isUser,sourceRevision:source.revision});selected.add(source.uid);
 }
 select(anchor,true);
 let cursor=byUid.get(archive.frontierUid);
 if(archive.anchor.span?.beforeRevision)cursor=ledgerSourceVersion(ledger,archive.frontierUid,archive.anchor.span.beforeRevision);
 while(cursor&&rows.length<10) {
  const key=cursor.uid+':'+cursor.revision;insist(!seen.has(key),'return-visibility-chain-cycle');seen.add(key);
  if(cursor.kind==='return') {
   const target=ledger.archives.find(a=>a.archiveId===cursor.targetArchiveId);
   insist(target?.committed===true&&cursor.parentUid===target.frontierUid,'return-visibility-parent-archive-unproven');
   cursor=target.anchor.span?.beforeRevision?ledgerSourceVersion(ledger,target.frontierUid,target.anchor.span.beforeRevision):byUid.get(cursor.parentUid);continue;
  }
  if(!cursor.retirement&&cursor.visibility!=='virtual'&&!cursor.isSystem&&!cursor.ignored&&cursor.kind!=='death')select(cursor);
  if(cursor.parentUid===null){cursor=null;break;}
  insist(byUid.has(cursor.parentUid),'return-visibility-parent-missing');cursor=byUid.get(cursor.parentUid);
 }
 return {version:1,archiveId,anchor:{uid,revision,swipeId:anchor.swipeId},rows:rows.reverse()};
}
export function restoreReturnVisibility(args) {
 const window=selectReturnVisibilityWindow(args),selected=new Set(window.rows.map(r=>r.uid));
 for(const row of args.records.slice(1))if(selected.has(row.extra?.[ID_KEY]?.uid))row.is_system=false;
 return clone(window);
}
