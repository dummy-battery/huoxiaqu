import {ID_KEY,clone,digest,ledgerSourceVersion,messageProof} from './ledger.mjs';
const insist=(ok,reason)=>{if(!ok)throw Error(reason);};
export function includesJumpCompletionFloor(archive,source) {
 const jump=archive.completeCertificate?.scheduleBinding?.jump;
 return Boolean(jump&&archive.gameTime===jump.endTime&&archive.gameTime===archive.anchor.span?.endTime
  &&archive.gameTime===source?.gameTime&&archive.anchor.source?.revision===source?.revision);
}

export function selectReturnVisibilityWindow({ledger,records,archiveId}) {
 const archive=ledger.archives.find(a=>a.archiveId===archiveId&&!a.retirement);
 insist(archive?.committed===true,'return-visibility-archive-unproven');
 const uid=archive.anchor.source?.uid??archive.anchor.messageUid,revision=archive.anchor.source?.revision??archive.anchor.revision;
 const anchor=ledgerSourceVersion(ledger,uid,revision);
 insist(anchor&&!anchor.retirement,'return-visibility-anchor-unproven');
 const jump=archive.completeCertificate?.scheduleBinding?.jump;
 const byUid=new Map(ledger.records.map(r=>[r.uid,r])),live=new Map();
 records.slice(1).forEach((message,index)=>{const id=message.extra?.[ID_KEY];if(!id)return;insist(!live.has(id.uid),'return-visibility-duplicate-floor');live.set(id.uid,{message,index});});
 const rows=[],selected=new Set(),seen=new Set();
 function select(source,required=false) {
  if(selected.has(source.uid))return;
  const current=byUid.get(source.uid),floor=live.get(source.uid);
  if(!floor){insist(!required,'return-visibility-anchor-deleted');return;}
  if(jump&&source.uid===anchor.uid&&source.revision!==current?.revision)return;
  insist(current&&!current.retirement&&current.visibility!=='virtual'&&!current.ignored,'return-visibility-floor-unproven');
  const {message,index}=floor,id=message.extra[ID_KEY];
  let proof=messageProof({...message,is_system:current.isSystem});
  if(proof.revision!==current.revision&&index===0&&Array.isArray(message.swipes)&&typeof message.swipes[current.swipeId]==='string')
   proof=messageProof({...message,is_system:current.isSystem,mes:message.swipes[current.swipeId]});
  insist(id.revision===current.revision&&proof.revision===current.revision&&proof.swipeId===current.swipeId,'return-visibility-floor-version-changed');
  rows.push({uid:current.uid,revision:current.revision,swipeId:current.swipeId,isUser:current.isUser,sourceRevision:source.revision});selected.add(source.uid);
 }
 if(!jump||includesJumpCompletionFloor(archive,byUid.get(anchor.uid)))select(anchor,true);
 let cursor=byUid.get(archive.frontierUid);
 if(archive.anchor.span?.beforeRevision)cursor=ledgerSourceVersion(ledger,archive.frontierUid,archive.anchor.span.beforeRevision);
 while(cursor&&rows.length<10) {
  const key=cursor.uid+':'+cursor.revision;insist(!seen.has(key),'return-visibility-chain-cycle');seen.add(key);
  if(cursor.kind==='return') {
   const target=ledger.archives.find(a=>a.archiveId===cursor.targetArchiveId);
   insist(target?.committed===true&&cursor.parentUid===target.frontierUid,'return-visibility-parent-archive-unproven');
   const completion=byUid.get(target.anchor.source?.uid);
   if(includesJumpCompletionFloor(target,completion))select(completion);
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


const storyBody = row => String(row?.mes ?? '').replace(/<UpdateVariable>[\s\S]*$/i, '')
 .replaceAll('<StatusPlaceHolderImpl/>', '').trim();
const story = row => row && row.extra?.回归存档点 !== true && row.extra?.type !== 'narrator'
 && (row.is_user || row.name !== 'SillyTavern System') && !!storyBody(row) && !storyBody(row).includes('<!--开局前端-->');
const page = row => row?.swipe_id ?? 0;
const legacyIdentity = row => ({
 digest: digest(storyBody(row)), page: page(row), date: String(row.send_date ?? ''), user: row.is_user === true,
});
const activeState = row => row?.variables?.[page(row)]?.stat_data;
const sameLegacyFloor = (row, ref) => story(row) && page(row) === ref?.page && String(row.send_date ?? '') === ref.date
 && (row.is_user === true) === ref.user && digest(storyBody(row)) === ref.digest;
const uniqueIndex = values => values.length === 1 ? values[0] : -1;

export function rememberLegacyCheckpointFloor(slot, key, row) {
 if (!story(row) || !slot?.快照?.[key]) return;
 const sources = slot.提示来源 ??= {};
 for (const id of Object.keys(sources)) if (!Object.hasOwn(slot.快照, id)) delete sources[id];
 sources[key] = legacyIdentity(row);
}

function findLegacyCheckpointFloor(chat, before, checkpoint, slot) {
 if (!checkpoint) return -1;
 const key = '档' + checkpoint.存档楼层号;
 const previous = chat.slice(0, before);
 const exact = slot?.提示来源?.[key];
 if (exact) {
  const matches = previous.flatMap((row, index) => sameLegacyFloor(row, exact) ? [index] : []);
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) return -1;
 }
 if (checkpoint.备注 === '初始档') {
  const genesis = previous.findIndex(row => row.extra?.回归存档点 === true && !row.extra.存档点死亡时间
   && row.extra.存档点时间 === checkpoint.检查点时间);
  if (genesis >= 0) {
   const first = previous.findIndex((row, index) => index > genesis && !row.is_user && story(row));
   if (first >= 0 && !previous.slice(genesis + 1, first).some(row => row.extra?.存档点死亡时间)) return first;
  }
 }
 const candidates = previous.flatMap((row, index) => {
  if (!story(row) || row.is_user) return [];
  const state = activeState(row), top = state?.顶层;
  if (state?.主角?.生命状态 !== '存活' || top?.时间 !== checkpoint.检查点时间 || top?.地点 !== checkpoint.地点) return [];
  const matches = top.死亡回归系统?.检查点队列?.some(cp => cp?.存档楼层号 === checkpoint.存档楼层号);
  return [{ index, matches }];
 });
 return candidates.find(item => item.matches)?.index ?? uniqueIndex(candidates.map(item => item.index));
}

export function selectLegacyReturnVisibilityWindow(chat, checkpoint, slot) {
 const origin = findLegacyCheckpointFloor(chat, chat.length, checkpoint, slot);
 if (origin < 0) return null;
 const rows = [];
 for (let i = origin; i >= 0 && rows.length < 10; i--) {
  const row = chat[i];
  if (row.extra?.回归存档点 && row.extra?.存档点死亡时间) {
   const priorRef = row.extra?.huoxiaquReturnContext?.anchor;
   const past = activeState(row)?.顶层?.死亡回归系统;
   const prior = priorRef
    ? uniqueIndex(chat.slice(0, i).flatMap((r, j) => sameLegacyFloor(r, priorRef) ? [j] : []))
    : findLegacyCheckpointFloor(chat, i, past?.检查点队列?.[past.当前激活存档下标 ?? 0], slot);
   if (prior < 0) break;
   i = prior + 1;
   continue;
  }
  if (story(row) && !['死亡', '感染转化'].includes(activeState(row)?.主角?.生命状态))
   rows.push(legacyIdentity(row));
 }
 return { version: 1, anchor: legacyIdentity(chat[origin]), rows: rows.reverse() };
}

export function matchReturnContextFloors(chat, window) {
 if (window?.version !== 1 || !Array.isArray(window.rows)) return [];
 return window.rows.slice(-10).flatMap(ref => {
  const matches = chat.flatMap((row, index) => {
   const id = row.extra?.[ID_KEY];
   const matches = ref?.uid ? id?.uid === ref.uid && id.revision === ref.revision
    && (row.swipe_id ?? null) === ref.swipeId : sameLegacyFloor(row, ref);
   return matches && story(row) ? [{ row, index }] : [];
  });
  return matches.length === 1 ? matches : [];
 });
}
