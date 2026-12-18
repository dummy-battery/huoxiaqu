export function createNotificationProjection(_) {
if (typeof _?.cloneDeep !== 'function') throw Error('CLONE_DEPENDENCY_REQUIRED');

function 移动线号(派) {
  const n = 派?.时间线状态 == null ? 1 : 派.时间线状态.当前序号;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function 剧情通知现线(派) { const n = 移动线号(派); return Number.isSafeInteger(n) && n >= 1 ? n : null; }

function 剧情通知仓(顶层) {
  const p = 顶层._派生 || (顶层._派生 = {});
  if (!p.$剧情通知 || typeof p.$剧情通知 !== 'object' || Array.isArray(p.$剧情通知)) p.$剧情通知 = { 序号: 0, 生产序号: {}, 事件: [], 行军: null };
  const w = p.$剧情通知;
  if (!Array.isArray(w.事件)) w.事件 = [];
  w.事件 = w.事件.filter(e => !['封锁停程', '灾殃范围'].includes(e?.类型) || e.已交付 === true);
  if (!w.生产序号 || typeof w.生产序号 !== 'object' || Array.isArray(w.生产序号)) w.生产序号 = {};
  return w;
}

function 取剧情通知待发(顶层, 聊天) {
  const w = 剧情通知仓(顶层), line = 剧情通知现线(顶层?._派生);
  const 紧要 = new Set(['缓慢死亡', '同行终态', '决战重围', '灰缕症感染', '铜毒', '架势耗尽']);
  return _.cloneDeep(w.事件.concat(w.行军 ? [w.行军] : []).filter(x => x && x.来源已证 === true && x.已交付 !== true && x.聊天 === 聊天 && x.线 === line)
    .sort((甲, 乙) => Number(紧要.has(乙.类型)) - Number(紧要.has(甲.类型))));
}

function 行军本段正文(本) {
  if (!本 || !(本.分钟 > 0)) return '';
  if (本.夜休) return `《注意！！！原定行程本段在${本.地点}夜休。正文必须在${本.止}或更早结束，改乘交通工具或走捷径也须遵守时限。》`;
  const 节律 = 本.模式 === '急行军' ? '夜里也继续赶路。' : '';
  const 续 = 本.继续原因 ? `{{user}}仍受${本.继续原因}影响，已决定继续。` : '';
  const 停 = 本.停点 ? `走到这一段的上限时，写出因${本.停点.原因}停下的情形。` : '';
  return `《注意！！！${续}从${本.起}沿${本.路段}继续赶路，步行按${本.模式}估计最远可到${本.地点}。正文必须在${本.止}或更早结束。乘车或走捷径也须遵守时限，写清实际经过的路段和用时。${节律}${停}途中遇事可提前停下。》`;
}
function 行军续写提示(本) {
  if (!(本?.分钟 > 0)) return '';
  return `《注意！！！从刚才的段尾续写，承接已经完成的路程和动作。${本.夜休 ? '原定夜休地点为' : '按步行估计最远可到'}${本.地点}。正文必须在${本.止}或更早结束，改乘交通工具或走捷径也须遵守时限。》`;
}

function photoKey(photo) {
  return JSON.stringify([photo.照片ID, photo.画面描写, photo.拍摄地点, photo.拍摄时间]);
}

/** stateSnapshot is the full stat_data object, containing 顶层. */
function selectPending(stateSnapshot, chatId) {
  const copy = _.cloneDeep(stateSnapshot);
  const top = copy.顶层, derived = top?._派生;
  const events = 取剧情通知待发(top, chatId);
  for (const photo of Array.isArray(derived?.照片展示待办) ? derived.照片展示待办 : []) {
    if (!photo || !(photo.画面描写 || photo.照片ID)) continue;
    const description = String(photo.画面描写 || photo.照片ID);
    const picture = description.length > 180 ? description.slice(0, 180) + '…' : description;
    events.push({ 身份: 'photo-display:' + photoKey(photo), 类型: '照片展示', 正文: '请在本轮正文展示照片：' + picture,
      聊天: chatId, 线: 剧情通知现线(derived), 来源已证: true });
  }
  return events;
}

function formatNoticeBodies(events) {
  const 强 = [], 轻 = [], 结果 = [];
  for (const e of events) {
    const 原 = String(e?.正文 || '').trim();
    if (!原 || ['封锁停程', '灾殃范围'].includes(e.类型)) continue;
    if (e.类型 === '照片展示失败' || e.类型 === '状态栏食用') 结果.push(原);
    else if (原.startsWith('注意：')) 轻.push(原);
    else 强.push(原.startsWith('《注意！！！') || /^(?:请|务必|必须|禁止|不要|让|要求)/.test(原) ? 原 : '《注意！！！' + 原 + '》');
  }
  return [强.length && '【优先执行】\n' + 强.join('\n'), 轻.join('\n'),
    结果.length && '【操作结果】\n' + 结果.join('\n')].filter(Boolean).join('\n\n');
}

function formatMarchSegment(segmentSnapshot) {
  return 行军本段正文(_.cloneDeep(segmentSnapshot));
}

return Object.freeze({selectPending, formatNoticeBodies, formatMarchSegment, formatMarchContinue:行军续写提示});
}
