function photoKey(photo) {
  return JSON.stringify([photo.照片ID, photo.画面描写, photo.拍摄地点, photo.拍摄时间]);
}

export function reduceDelivery(state,proof,verify){
function 剧情通知输出仍在(){return verify()===true;}
function 移动线号(派) {
  const n = 派?.时间线状态 == null ? 1 : 派.时间线状态.当前序号;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function 剧情通知现线(派) { const n = 移动线号(派); return Number.isSafeInteger(n) && n >= 1 ? n : null; }
function 决战重围现线(派) {
  const n = 派?.时间线状态?.当前序号;
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}
function 消费决战重围交付(顶层, t, all) {
  try {
    const 派 = 顶层?._派生;
    if (!派) return false;
    const 认领 = 派.$剧情通知?.决战重围;
    if (!认领 || !认领.认领) return false;
    // 本笔必须真的投递了该认领身份
    if (!t.身份.includes(认领.认领)) return false;
    const 线 = 决战重围现线(派);
    const 基准 = String(顶层?.童话事件?.决战重围死亡锚 || 顶层?.童话事件?.决战重围基准 || '');
    const 本周期 = JSON.stringify([线, 基准]);
    // 可靠周期匹配：认领时记录的周期必须与当前周期逐字相同（旧周期回执不得清新周期）
    if (认领.周期 !== 本周期 || !基准 || 线 === null) return false;
    const 在线 = all.some(x => x?.身份 === 认领.认领 && x.已交付 === true && x.线 === 线 && x.聊天 === t.聊天);
    if (!在线) return false;
    派.决战重围已消费 = true;
    派.决战重围已消费基准 = 基准;
    派.决战重围待触发 = false;
    return true;
  } catch (e) { return false; }
}
function 应用剧情通知交付(顶层, t) {
  if (!剧情通知输出仍在(t) || 剧情通知现线(顶层?._派生) !== t.线) return false;
  const w = 顶层?._派生?.$剧情通知;
  if (!w || !Array.isArray(w.事件)) return false;
  const all = w.事件.concat(w.行军 ? [w.行军] : []);
  for (const id of t.身份) if (!all.some(x => x?.身份 === id && x.聊天 === t.聊天 && x.线 === t.线)) return false;
  for (const e of all) if (t.身份.includes(e.身份)) e.已交付 = true;
  // 决战重围交付后按「可靠周期匹配」消费（旧票不消费新周期；失败不消费）
  消费决战重围交付(顶层, t, all);
  return true;
}
const next = structuredClone(state), derived = next.顶层?._派生;
if (!verify() || 剧情通知现线(derived) !== proof.timelineId) throw Error("notification-batch-not-current");
const photos = new Set(proof.selectedEvents.filter(e => e.类型 === '照片展示').map(e => e.身份));
const identities = proof.selectedEvents.filter(e => e.类型 !== '照片展示').map(e => e.身份);
if (identities.length && !应用剧情通知交付(next.顶层,{ 聊天:proof.chatId,线:proof.timelineId,身份:identities }))
  throw Error("notification-batch-not-current");
if (photos.size && Array.isArray(derived.照片展示待办))
  derived.照片展示待办 = derived.照片展示待办.filter(photo => !photo || !photos.has('photo-display:' + photoKey(photo)));
return next;
}
