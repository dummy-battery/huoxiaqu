export function createNotificationProjection(_) {
if (typeof _?.cloneDeep !== 'function') throw Error('CLONE_DEPENDENCY_REQUIRED');

function 移动线号(派) {
  const n = 派?.时间线状态 == null ? 1 : 派.时间线状态.当前序号;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function 剧情通知现线(派) { const n = 移动线号(派); return Number.isSafeInteger(n) && n >= 1 ? n : null; }

function 剧情通知仓(顶层) {
  const p = 顶层._派生 || (顶层._派生 = {});
  if (!p.$剧情通知 || typeof p.$剧情通知 !== 'object' || Array.isArray(p.$剧情通知)) p.$剧情通知 = { 序号: 0, 生产序号: {}, 旧提示: [], 事件: [], 行军: null };
  const w = p.$剧情通知;
  if (!Array.isArray(w.事件)) w.事件 = [];
  w.事件 = w.事件.filter(e => !e || e.类型 !== '封锁停程' || e.已交付 === true);
  if (!w.生产序号 || typeof w.生产序号 !== 'object' || Array.isArray(w.生产序号)) w.生产序号 = {};
  return w;
}

function 取剧情通知待发(顶层, 聊天) {
  const w = 剧情通知仓(顶层), line = 剧情通知现线(顶层?._派生);
  return _.cloneDeep(w.事件.concat(w.行军 ? [w.行军] : []).filter(x => x && x.来源已证 === true && x.已交付 !== true && x.聊天 === 聊天 && x.线 === line));
}

function 行军本段正文(本) {
  if (!本 || !(本.分钟 > 0)) return '';
  const 节律 = 本.模式 === '急行军' ? '夜间也继续前行。' : 本.夜休 ? '本段为原地夜休。' : '';
  if (本.停点) return `《注意！！！${本.继续原因 ? '已决定继续原行程，但' : ''}受${本.停点.原因}影响，{{user}}将按${本.模式}沿${本.路段}赶路至${本.止}后停下，${节律}请描写赶路与停下时的身体状况。》`;
  if (本.继续原因 && !本.夜休) return `《注意！！！{{user}}仍受${本.继续原因}影响，但已决定按${本.模式}沿${本.路段}继续赶路至${本.止}，${节律}请描写沿途经过。》`;
  if (本.夜休) return `《注意！！！常行军已进入夜间休息时段，{{user}}将在${本.地点}休息至${本.止}，请结合当地条件描写扎营或借宿休息的经过。》`;
  if (本.模式 === '急行军') return `《注意！！！当前{{user}}正在急行军，本段将沿${本.路段}持续赶路至${本.止}，夜间也继续前行，请结合当前身体状况描写赶路的经过。》`;
  return `《注意！！！当前{{user}}正在常行军赶路，本段行程沿${本.路段}从${本.起}至${本.止}，请描写这一段赶路的经过。》`;
}

/** stateSnapshot is the full stat_data object, containing 顶层. */
function selectPending(stateSnapshot, chatId) {
  const copy = _.cloneDeep(stateSnapshot);
  return 取剧情通知待发(copy.顶层, chatId);
}

function formatNoticeBodies(eventsSnapshot) {
  const events = _.cloneDeep(eventsSnapshot);
  const naturalSeen = new Set(), lines = [];
    for (const e of events) {
      if (e?.类型 === '封锁停程') continue;
      if (e.类型 === '自然疾病') { if (naturalSeen.has(e.正文)) continue; naturalSeen.add(e.正文); }
      // 最小格式分派：已以《注意！！！开头 或 以「注意：」开头 的原样发送；其余历史事件保留原兼容包法
      const 原 = String(e.正文 || '');
      const 命令句 = /^(?:请|务必|必须|禁止|不要|让|要求)/.test(原);
      if (原.startsWith('《注意！！！') || 原.startsWith('注意：') || 命令句) lines.push(原);
      else lines.push('《注意！！！' + 原 + '》');
    }
  return lines.length ? '【优先执行】\n' + lines.join('\n') : '';
}

function formatMarchSegment(segmentSnapshot) {
  return 行军本段正文(_.cloneDeep(segmentSnapshot));
}

return Object.freeze({selectPending, formatNoticeBodies, formatMarchSegment});
}
