import {syncNativeHost} from './modules/sol-save/cold-candidate/native-chat-codec.mjs';
import {createProductionLedger} from './modules/sol-ledger/production-adapter.mjs';
import { 原生回归路径 } from '../native-opening-tail.mjs';
import { digest } from './modules/sol-ledger/ledger.mjs';
import { gameTime, seconds, randomSecond, validPlan } from './modules/sol-bugs/random-candidate/random-scheduler.mjs';
import { CHECKPOINT_CAPACITY, checkpointQueue, retainReturnedCheckpointNumbers, isLongJumpSpan } from './modules/sol-ledger/checkpoint-queue.mjs';
import {matchReturnContextFloors, rememberLegacyCheckpointFloor, selectLegacyReturnVisibilityWindow} from './modules/sol-ledger/return-visibility.mjs';
const 联合入口有效 = globalThis.window?.[Symbol.for('huoxiaqu.runtime-frame-current.v1')];
if (联合入口有效 && !联合入口有效()) throw Error('CARD_RUNTIME_RETIRED');
// runtime/entry.mjs is an ES module and does not inherit Tavern Helper's bare
// getContext binding. Resolve the same host API lazily through the top window.
const getContext = () => window.top.SillyTavern.getContext();
const _thEventBind = window.top.TavernHelper._bind;
const eventOn = (event, listener) => _thEventBind._eventOn.call(window, event, listener);
const eventMakeLast = (event, listener) => _thEventBind._eventMakeLast.call(window, event, listener);
const eventMakeFirst = (event, listener) => _thEventBind._eventMakeFirst.call(window, event, listener);
let 死亡Ledger=null;
function 死亡Ledger上下文(){return 死亡Ledger?.readProjectionContext() || getContext();}
// ============================================================
// 死亡回归存读档脚本（独立交付 · 单独导入 · 必与冷代码结算脚本同时启用）
// 职责：死亡回归的"存档楼层"机制——持久化快照存储、检查点初始化/生成（长休）
// 死亡触发后的全量变量恢复 + 回归机械结算，以及回归完成后在最新死亡楼层之后
// 插入【存档点（过去）】系统楼层（死亡楼与回溯楼分开两楼：回溯楼携带恢复后的 stat_data
// 作为当前世界线继续推进的权威楼层；同时作防重复结算锚点）。
// 与"冷代码结算脚本"的分工：
// 冷代码 = 时间驱动的机械结算（能量/水分/健康/感染/疾病/跳跃/派生）+ 死亡触发（生命状态置"死亡/感染转化"）
// 本脚本 = 死亡触发后的回归响应（读档恢复 + 结算），以及随机排期检查点的保存事务
// 快照存放位置：酒馆聊天级元数据（chatMetadata，楼层删除/重roll不清除）优先；
// 回退到 MVU 变量库顶层独立键"死亡回归存档"（stat_data 平级，AI 不可见、不被 schema 剥离）
// 事件挂载：Mvu.events.VARIABLE_UPDATE_ENDED
// 加载顺序：本脚本放在 冷代码 → 小手机 之后、开局初始化之前启用（保证同事件内先结算后恢复）；
// 即便顺序颠倒，本脚本的微任务补检仍能捕获冷代码结算中途引发的死亡，无硬性依赖。
// 防重复结算守卫（重roll 死亡楼层 / 解析助手对同一死亡消息重复应用更新时会再次触发本事件）：
// 守卫1 楼层锚点：最后楼层带 extra.回归存档点 标记 → 其上方死亡已处理过，跳过（新死亡楼层必然排在标记之后）
// 守卫2 死亡时间：本次死亡记录.死亡时间 === 顶层.时间 → 同一次死亡只结算一次。有楼层能力时加位置约束：
// 仅当"标记楼层之后没有新楼层"（重roll/重复应用/标记被删）才跳过；标记之后有新楼层 = 新死亡，放行
// （时间循环中重演同刻死亡完全可能，误跳会致死亡态滞留）；无楼层能力（旧版酒馆）时退化为纯时间比较
// 回归存档点楼层的版本兼容：SillyTavern 1.12.14~1.18 的 死亡Ledger上下文() 暴露 chat 数组 + addOneMessage + saveChat；
// 旧版本或接口缺失时静默降级为不插入楼层（回归记忆提示兜底），回归主流程不受影响。
// ============================================================

// ============================================================
// 热重载安全：同一页面内本脚本被替换/重复导入（含双份脚本树）时，旧实例退场，不留双份监听与残留
//   · 代次登记挂在父页 <html> 上（不写 window.top 直属性，免被框架卸载时的还原动作清掉）
//   · 新实例装载先调旧实例 退场()；脚本退场() 内 eventClearAll() 摘掉本 iframe 的全部事件监听
//   · 长生命周期回调开头判 脚本在任()：旧实例即便仍被事件触发也直接返回
// ============================================================
const 热重载键名 = '死亡回归存读档';
const 热重载书 = (function () {
  const 取书 = function (宿主) { try { return 宿主.__DSH热重载 || (宿主.__DSH热重载 = {}); } catch (e) { return null; } };
  try { const 书 = 取书(window.top.document.documentElement); if (书) return 书; } catch (e) { /* 无父页 */ }
  // 不把 window.top 当权威宿主：框架的清理保护器会在本 iframe 卸载时还原它记录过的父页属性，
  // 用它会出现「注册表被清空 → 所有实例都判在任」；父页 <html> 上的 expando 不受该还原影响。
  try { const 书 = 取书(globalThis); if (书) return 书; } catch (e) { /* 忽略 */ }
  return 取书(globalThis) || {};
})();
const 热重载旧 = 热重载书[热重载键名] || null;
// 代次必须单调唯一（挂在注册表上的自增计数）：条目可能被接管者卸载删除，按「条目代次 + 1」会与复活实例撞号
const 本脚本代次 = (function () {
  try {
    const 键 = '__代次_' + 热重载键名;
    const n = (Number(热重载书[键]) || 0) + 1;
    热重载书[键] = n;
    return n;
  } catch (e) { return 1; }
})();
// 每次装载的唯一身份：在任判定只认令牌 —— 不认代次，也不认 DOM 存在性
// （热替换时旧文档 pagehide 触发的那一刻 frameElement 仍 isConnected=true）
const 本实例令牌 = (function () { try { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); } catch (e) { return 'tok-' + Math.random().toString(36).slice(2, 10); } })();
const 退场栈 = [];
let 本脚本已销毁 = false;
function 登记退场(函数) { try { if (typeof 函数 === 'function') 退场栈.push(函数); } catch (e) { /* 忽略 */ } }
// 候选表（父页 <html> expando，同一脚本的历次装载共用）：每条记录自己的令牌与「已销毁」标记。
// 「已销毁」只由实例自身的 pagehide/unload 写入 —— 别的实例只读它，不代它复活（退场后无心跳、无事件回调、无人接管）。
function 候选表() { try { const 书 = 热重载书; let 表 = 书[热重载键名 + '__候选']; if (!Array.isArray(表)) 表 = 书[热重载键名 + '__候选'] = []; return 表; } catch (e) { return []; } }
// 在任判定（fail-closed）：自己是候选表里最后一个「未销毁」的候选才算在任；查不到自己 → 不在任。
// 已销毁的实例永不复位（其 pagehide 之后恒为 false，迟到心跳/异步续体同样拿不到资格）。
const 本卡仍在前台 = (() => {
  const 上下文 = () => window.top?.SillyTavern?.getContext?.();
  const 初始 = 上下文();
  const 编号 = 初始?.characterId, 头像 = 初始?.characters?.[编号]?.avatar, 群组 = 初始?.groupId ?? null;
  return () => {
    try {
      const 当前 = 上下文();
      if (!当前 || (当前.groupId ?? null) !== 群组) return false;
      return 头像 ? 当前.characters?.[当前.characterId]?.avatar === 头像 : 当前.characterId === 编号;
    } catch { return false; }
  };
})();
function 脚本在任() {
  if (联合入口有效 && !联合入口有效()) return false;
  if (!本卡仍在前台()) return false;
  if (本脚本已销毁) return false;
  try {
    const 表 = 候选表();
    for (let i = 表.length - 1; i >= 0; i--) {
      const 条 = 表[i];
      if (!条 || 条.已销毁) continue;
      return 条.令牌 === 本实例令牌;
    }
  } catch (e) { return false; }
  return false;
}
// 让位：由新实例装载时调用 —— 只清自己的产物，保留事件监听（本实例若仍存活，新实例日后被移除时可自动复位）
function 脚本退场() {
  for (let i = 退场栈.length - 1; i >= 0; i--) { try { 退场栈[i](); } catch (e) { /* 忽略 */ } }
  退场栈.length = 0;
}
// 销毁：绑定自身的 pagehide/unload —— 不可逆退出（标已销毁 + 清产物 + 摘掉本 iframe 的监听）
function 脚本销毁() {
  if (本脚本已销毁) return;
  本脚本已销毁 = true;
  for (let i = 退场栈.length - 1; i >= 0; i--) { try { 退场栈[i](); } catch (e) { /* 忽略 */ } }
  退场栈.length = 0;
  try { const 表 = 候选表(); for (const 条 of 表) if (条 && 条.令牌 === 本实例令牌) 条.已销毁 = true; } catch (e) { /* 忽略 */ }
  try { 归还实例桥(); } catch (e) { /* 保守缺席 */ }
  try { if (typeof eventClearAll === 'function') eventClearAll(); } catch (e) { /* 忽略 */ }
}
try { 候选表().push({ 令牌: 本实例令牌, 代: 本脚本代次, 时间: Date.now(), 已销毁: false }); } catch (e) { /* 忽略 */ }
热重载书[热重载键名] = { 代: 本脚本代次, 令牌: 本实例令牌, 退场: 脚本退场 };
// 让位顺序：先登记自己 → 再叫旧实例让位（旧实例只清产物、保留监听，其自身 pagehide 到来时才标记已销毁）
try { if (热重载旧 && typeof 热重载旧.退场 === 'function') 热重载旧.退场(); } catch (e) { /* 忽略 */ }
try { if (typeof $ === 'function') { $(window).on('un' + 'load', 脚本销毁); $(window).on('page' + 'hide', 脚本销毁); } } catch (e) { /* 忽略 */ }

// --- 工具 ---
const clamp = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
const minutesBetween = (t1, t2) => (t1 && t2 ? (new Date(t1) - new Date(t2)) / 60000 : 0);
const hasTag = (tags, t) => Array.isArray(tags) && tags.includes(t);
const 格式化 = ms => {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
const 最终回溯终点 = '2025-09-01 15:00:00';
// 时间串可解析判定（晚加载兜底建档的前置闸：当前时间不可解析就不建档，绝不伪造固定开局时间）
const 时间可解析 = 值 => {
  if (typeof 值 !== 'string') return false;
  const m = 值.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return false;
  const [年, 月, 日, 时, 分, 秒] = m.slice(1).map(Number);
  if (年 < 1 || 月 < 1 || 月 > 12 || 日 < 1 || 时 > 23 || 分 > 59 || 秒 > 59) return false;
  const d = new Date(0); d.setUTCFullYear(年, 月 - 1, 日); d.setUTCHours(时, 分, 秒, 0);
  return d.getUTCFullYear() === 年 && d.getUTCMonth() === 月 - 1 && d.getUTCDate() === 日 && Number.isFinite(Date.parse(值));
};
const 合法档号 = 值 => { const n = 合法线号(值); return n != null && n > 0 ? n : null; };
const 合法下标 = 值 => { if (值 === undefined) return 0; const n = 合法线号(值); return n != null && n < CHECKPOINT_CAPACITY ? n : null; };
const 普通对象 = 值 => !!值 && typeof 值 === 'object' && !Array.isArray(值);
function 有效恢复快照(快照, 时间) {
  return 普通对象(快照) && ['顶层', '主角', '角色', '敌人'].every(k => 普通对象(快照[k]))
    && 快照.顶层.开局配置?.是否已开始 === true && 快照.主角.生命状态 === '存活'
    && 时间可解析(快照.顶层.时间) && (时间 === undefined || (时间可解析(时间) && Date.parse(时间) === Date.parse(快照.顶层.时间)));
}
// 仅同步计算期间生效；外部桥调用事实不可回滚，不包含在本地提交承诺里。
let 回归计算事务 = null;
// 成就 percent 聚合（拆分后由独立「成就系统模块」单点维护：主角.回归精神消耗减免，Day by Day 100% 不再耗精神）
function 成就percent(_成就库, 目标) {
  const 桥成就聚合 = 取共享接口('成就聚合');
  if (typeof 桥成就聚合 === 'function') return 桥成就聚合.call(globalThis, 目标).percent || 0;
  let p = 0;
  Object.values(_成就库 || {}).forEach(a => {
    if (!a || !a.是否解锁 || !a.加成效果) return;
    const 列表 = Array.isArray(a.加成效果) ? a.加成效果 : [a.加成效果];
    列表.forEach(e => { if (e && e.目标变量 === 目标 && e.类型 === 'percent') p += Number(e.数值) || 0; });
  });
  return p;
}

// --- 快照持久化后端（优先 chatMetadata，回退变量库顶层键）---
function 取后端(变量) {
  if (回归计算事务?.变量 === 变量) return 规整块(回归计算事务.槽);
  const 新块 = { 快照: {}, 计数: 0, 开局快照: null, 死亡次数: 0, 连续死亡窗口截止时间: null, 当前激活存档下标: 0 };
  let 块 = null;
  try {
    const ctx = (typeof getContext === 'function' && 死亡Ledger上下文())
      || (typeof SillyTavern === 'object' && SillyTavern.getContext && SillyTavern.getContext());
    if (ctx && ctx.chatMetadata && typeof ctx.chatMetadata === 'object') {
      const 原 = ctx.chatMetadata['死亡回归存档'];
      块 = (原 && typeof 原 === 'object' && !Array.isArray(原)) ? 原 : (ctx.chatMetadata['死亡回归存档'] = 新块);
    }
  } catch (e) { 块 = null; }
  if (!块) {
    const 原 = 变量['死亡回归存档'];
    块 = (原 && typeof 原 === 'object' && !Array.isArray(原)) ? 原 : (变量['死亡回归存档'] = 新块);
  }
  return 规整块(块);
}
// 规整快照后端块：顶层对象存在但嵌套 快照/计数/开局快照 损坏时修复（防回归/检查点链路 TypeError）
function 规整块(块) {
  if (!块 || typeof 块 !== 'object' || Array.isArray(块)) return { 快照: {}, 计数: 0, 开局快照: null };
  if (!块.快照 || typeof 块.快照 !== 'object' || Array.isArray(块.快照)) 块.快照 = {};
  const 计 = 块.计数 === undefined ? 0 : 合法线号(块.计数);
  块.计数 = 计; // 不可证计数不重置成可重复分配的 0
  const 死次 = Number(块.死亡次数);
  块.死亡次数 = Number.isFinite(死次) && 死次 >= 0 ? 死次 : 0;
  if (块.连续死亡窗口截止时间 === undefined) 块.连续死亡窗口截止时间 = null;
  块.当前激活存档下标 = 合法下标(块.当前激活存档下标);
  if (块.开局快照 !== undefined && (块.开局快照 === null || typeof 块.开局快照 !== 'object' || Array.isArray(块.开局快照))) 块.开局快照 = null;
  return 块;
}
// 检查点写入后异步调用聊天保存；同步返回仅确认内存改动，不表示磁盘完成。
async function 写卡保存确认(选) {
  let 诊断 = null;
  const 失败 = 原因 => {
    try { if (诊断) console.warn('[死亡回归] 原生保存首因', JSON.parse(JSON.stringify(诊断))); } catch {}
    return { confirmed: false, layer: 'server-readback', reason: 原因 };
  };
  const 异常类别 = 错 => ['AbortError', 'TimeoutError', 'TypeError', 'SyntaxError'].includes(错?.name) ? 错.name : 'other';
  const 差异路径 = (左, 右) => {
    const 已知键 = new Set('chat_metadata user_name character_name deathReturnLedger integrity revision records receipt confirmed layer batchId digest genesis archives frontierUid pendingNarrative currentState uid kind eventId stateRevision stateRef key schemaVersion deathReturnPrompt 开局开场白 variables stat_data swipe_id swipes swipe_info extra mes is_user is_system name send_date gen_started gen_finished'.split(' '));
    const 路径 = [], 待查 = [[左, 右, '$']]; let 访问 = 0;
    while (待查.length && 路径.length < 12 && 访问++ < 10000) {
      const [甲, 乙, 路] = 待查.pop();
      if (甲 === 乙) continue;
      if (!甲 || !乙 || typeof 甲 !== 'object' || typeof 乙 !== 'object' || Array.isArray(甲) !== Array.isArray(乙)) { 路径.push(路); continue; }
      const 键集 = [...new Set([...Object.keys(甲), ...Object.keys(乙)])].sort();
      let 未知差异 = false;
      for (let i = 键集.length - 1; i >= 0; i--) {
        const 键 = 键集[i];
        if (Array.isArray(甲) && /^(0|[1-9]\d*)$/.test(键)) 待查.push([甲[键], 乙[键], 路 + '[' + 键 + ']']);
        else if (已知键.has(键)) 待查.push([甲[键], 乙[键], 路 + '.' + 键]);
        else if (规范串(甲[键]) !== 规范串(乙[键])) 未知差异 = true;
      }
      if (未知差异) 路径.push(路 + '.<field>');
    }
    return { paths: 路径, truncated: 待查.length > 0 };
  };
  const 读取拒绝码 = 响应 => {
    if (typeof 响应?.clone !== 'function') return;
    const 开始 = 诊断.startedAt, 状态 = 诊断.save.httpStatus;
    let 副本, 定时;
    try {
      副本 = 响应.clone();
      Promise.race([副本.json(), new Promise(resolve => { 定时 = setTimeout(() => resolve(null), 1000); })])
        .then(值 => {
          const 错误码 = 值?.error === 'integrity' ? 'integrity'
            : 值?.error === "The request's body.chat is not an array." ? 'chat-not-array'
            : 值?.error === 'An error has occurred, see the console logs for more information.' ? 'server-error'
            : 'unclassified';
          console.warn('[死亡回归] 原生SAVE拒绝码', { startedAt: 开始, httpStatus: 状态, errorCode: 错误码 });
        }, () => { console.warn('[死亡回归] 原生SAVE拒绝码', { startedAt: 开始, httpStatus: 状态, errorCode: 'unreadable' }); })
        .finally(() => { clearTimeout(定时); try { 副本.body?.cancel()?.catch(() => {}); } catch {} });
    } catch {}
  };
  const 深副本 = 值 => JSON.parse(JSON.stringify(值));
  const 规范串 = 值 => {
    if (Array.isArray(值)) return '[' + 值.map(规范串).join(',') + ']';
    if (值 && typeof 值 === 'object') return '{' + Object.keys(值).sort().map(键 => JSON.stringify(键) + ':' + 规范串(值[键])).join(',') + '}';
    return JSON.stringify(值);
  };
  const 文本 = 值 => 值 == null ? '' : String(值);
  let 锁表, 锁键, 令牌;
  try {
    if (!选 || typeof 选.取上下文 !== 'function' || typeof 选.仍有效 !== 'function' || !选.仍有效()) return 失败('保存归属不可证');
    const ctx = 选.取上下文();
    const 根 = 选.根窗口;
    if (!根 || !ctx || !Array.isArray(ctx.chat) || !ctx.chat.length || !ctx.chatMetadata || typeof ctx.getRequestHeaders !== 'function') return 失败('保存接口或聊天记录缺失');
    const 文件 = 文本(ctx.chatId), 聊天ID = 文本(ctx.getCurrentChatId?.());
    const 群 = ctx.groupId != null && 文本(ctx.groupId) !== '';
    const 原群ID = 文本(ctx.groupId);
    const 群ID = 群 ? 原群ID : '';
    const 角色ID = 文本(ctx.characterId);
    const 头像 = 群 ? '' : 文本(ctx.characters?.[ctx.characterId]?.avatar);
    if (!文件 || !聊天ID || (!群 && !头像)) return 失败('保存目标缺失');
    const 锁名 = '__写卡保存确认锁表';
    const 原锁表 = 根[锁名];
    if (原锁表 != null && (typeof 原锁表 !== 'object' || Array.isArray(原锁表))) return 失败('保存锁形状无效');
    锁表 = 原锁表 || (根[锁名] = Object.create(null));
    锁键 = JSON.stringify([群 ? 'group' : 'character', 群ID || 头像, 文件]);
    if (锁表[锁键]) return 失败('同聊天保存正在进行');
    令牌 = {};
    锁表[锁键] = 令牌;
    const 聊天 = ctx.chat;
    const 楼引用 = 聊天.map(楼 => ({ 楼, 页: 楼?.swipe_id ?? 0, 变量: 楼?.variables, 变量页: 楼?.variables?.[楼?.swipe_id ?? 0] }));
    const 当前记录 = 现 => 深副本([{ chat_metadata: 现.chatMetadata, user_name: 'unused', character_name: 'unused' }, ...现.chat]);
    const 基线 = 当前记录(ctx), 基线串 = 规范串(基线);
    const 仍成立 = () => {
      try {
        if (!选.仍有效() || 锁表[锁键] !== 令牌) return false;
        const 现 = 选.取上下文();
        if (!现 || 现.chat !== 聊天 || 文本(现.chatId) !== 文件 || 文本(现.getCurrentChatId?.()) !== 聊天ID || 文本(现.characterId) !== 角色ID || 文本(现.groupId) !== 原群ID) return false;
        if (!群 && 文本(现.characters?.[现.characterId]?.avatar) !== 头像) return false;
        if (现.chat.length !== 楼引用.length) return false;
        for (let i = 0; i < 楼引用.length; i++) {
          const 原 = 楼引用[i], 楼 = 现.chat[i];
          if (楼 !== 原.楼 || (楼?.swipe_id ?? 0) !== 原.页 || 楼?.variables !== 原.变量 || 楼?.variables?.[原.页] !== 原.变量页) return false;
        }
        return 规范串(当前记录(现)) === 基线串;
      } catch { return false; }
    };
    const 记录 = 深副本(基线);
    if (选.准备 != null) {
      if (typeof 选.准备 !== 'function') return 失败('准备接口无效');
      const 返回 = 选.准备(记录);
      if (返回 && typeof 返回.then === 'function') return 失败('准备必须同步完成');
    }
    const 期望 = 深副本(记录), 期望串 = 规范串(期望);
    const 追加 = 期望.slice(基线.length);
    const 移除 = 基线.slice(期望.length);
    const 合法移除 = 移除.length > 0 && Array.isArray(选.允许移除楼层) && 移除.length === 选.允许移除楼层.length
      && 移除.every((楼, i) => typeof 选.允许移除楼层[i] === 'string' && 楼.extra?.deathReturnPrompt?.uid === 选.允许移除楼层[i]);
    const 已证历史恢复 = typeof 选.验证历史恢复 === 'function' && 选.验证历史恢复(深副本(期望)) === true;
    if ((期望.length < 基线.length && !合法移除) || !期望[0]?.chat_metadata || (追加.length && !已证历史恢复 && (!Array.isArray(选.允许追加楼层)
      || 追加.length !== 选.允许追加楼层.length || 追加.some((楼,i) => 楼.extra?.deathReturnPrompt?.uid !== 选.允许追加楼层[i]
        || !楼.is_system || 楼.extra?.回归存档点 !== true)))) return 失败('待保存记录形状无效');
    if (!仍成立()) return 失败('准备期间保存归属变化');
    const 网络 = 选.网络 || (typeof 根.fetch === 'function' ? 根.fetch.bind(根) : null);
    if (typeof 网络 !== 'function') return 失败('网络接口缺失');
    const 请求 = 群 ? { id: 文件, chat: 期望, force: false } : { avatar_url: 头像, file_name: 文件, ch_name: 文本(ctx.characters?.[ctx.characterId]?.name), chat: 期望, force: false };
    const 读请求 = 群 ? { id: 文件 } : { avatar_url: 头像, file_name: 文件 };
    const 请求头 = ctx.getRequestHeaders();
    if (!仍成立()) return 失败('保存发送前归属变化');
    诊断 = { version: 1, startedAt: Date.now(), stage: 'save', save: { outcome: 'not-sent', httpStatus: null }, readback: { outcome: 'not-sent', httpStatus: null } };
    let 保存异常 = false, 保存拒绝 = false;
    try {
      const 存 = await 网络(群 ? '/api/chats/group/save' : '/api/chats/save', { method: 'POST', cache: 'no-store', headers: 请求头, body: JSON.stringify(请求) });
      诊断.save = { outcome: 存?.ok ? 'http-ok' : 'http-rejected', httpStatus: Number.isInteger(存?.status) ? 存.status : null };
      if (!仍成立()) return 失败('保存等待期间归属变化');
      保存拒绝 = !存?.ok;
      if (保存拒绝) 读取拒绝码(存);
    } catch (错) { 保存异常 = true; 诊断.save = { outcome: 'exception', httpStatus: null, exception: 异常类别(错) }; }
    if (!仍成立()) return 失败('保存返回后归属变化');
    诊断.stage = 'readback'; 诊断.readback.outcome = 'in-flight';
    const 读 = await 网络(群 ? '/api/chats/group/get' : '/api/chats/get', { method: 'POST', cache: 'no-store', headers: ctx.getRequestHeaders(), body: JSON.stringify(读请求) });
    诊断.readback = { outcome: 读?.ok ? 'http-ok' : 'http-rejected', httpStatus: Number.isInteger(读?.status) ? 读.status : null };
    if (!仍成立()) return 失败('读回等待期间归属变化');
    if (!读?.ok) return 失败('服务器读回失败');
    诊断.stage = 'readback-json';
    const 实际 = await 读.json();
    if (!仍成立()) return 失败('读回解析期间归属变化');
    if (!Array.isArray(实际) || 规范串(深副本(实际)) !== 期望串) {
      诊断.stage = 'compare';
      诊断.comparison = { actualEqualsExpected: false, actualEqualsBefore: 规范串(实际) === 基线串, expectedEqualsBefore: 期望串 === 基线串,
        actualExpected: 差异路径(实际, 期望), actualBefore: 差异路径(实际, 基线), expectedBefore: 差异路径(期望, 基线) };
      return 失败(保存拒绝 || 保存异常 ? '保存未确认且服务器内容未匹配' : '服务器内容与本笔整批不一致');
    }
    if (选.提交 != null) {
      if (typeof 选.提交 !== 'function') return 失败('提交接口无效');
      const 返回 = 选.提交(深副本(期望));
      if (返回 && typeof 返回.then === 'function') return 失败('提交必须同步完成');
    }
    return { confirmed: true, layer: 'server-readback', reason: null, records: 期望 };
  } catch (错) { if (诊断) { 诊断.exception = 异常类别(错); if (诊断.stage === 'readback' || 诊断.stage === 'readback-json') 诊断.readback.outcome = 'exception'; } return 失败('保存确认异常'); }
  finally { if (锁表 && 令牌 && 锁表[锁键] === 令牌) delete 锁表[锁键]; }
}

function 检查点根窗口() {
  try { return window.top || window.parent || window; } catch { return window; }
}
function 检查点兼容锁() {
  const 根 = 检查点根窗口();
  return 根.__写卡检查点兼容锁 || (根.__写卡检查点兼容锁 = new WeakMap());
}
function 检查点在途() {
  try { return 检查点兼容锁().has(死亡Ledger上下文()?.chat); } catch { return true; }
}
function 检查点同步叶(真, 副) {
  if (_.isEqual(真, 副)) return 真;
  if (Array.isArray(副) && Array.isArray(真)) {
    真.length = 副.length;
    for (let i = 0; i < 副.length; i++) 真[i] = 检查点同步叶(真[i], 副[i]);
    return 真;
  }
  if (副 && typeof 副 === 'object' && !Array.isArray(副) && 真 && typeof 真 === 'object' && !Array.isArray(真)) {
    for (const k of Object.keys(真)) if (!(k in 副) || 副[k] === undefined) delete 真[k];
    for (const k of Object.keys(副)) if (副[k] !== undefined) 真[k] = 检查点同步叶(真[k], 副[k]);
    return 真;
  }
  return _.cloneDeep(副);
}
function 检查点捕获(变量, 旧变量) {
  const ctx = 死亡Ledger上下文(), chat = ctx?.chat, id = ctx?.getCurrentChatId?.();
  if (!id || !Array.isArray(chat)) return null;
  const 匹配 = (判) => chat.flatMap((楼, 楼号) => {
    const 页 = 楼?.swipe_id ?? 0, 值 = 楼?.variables?.[页];
    return 值 && 判(值) ? [{ 楼, 楼号, 页, 值 }] : [];
  });
  let 项 = 匹配(v => v === 变量 || v.stat_data === 变量?.stat_data);
  if (!项.length) 项 = 匹配(v => _.isEqual(v, 变量));
  if (!项.length && 旧变量) 项 = 匹配(v => _.isEqual(v, 旧变量));
  if (项.length !== 1) return null;
  const { 楼, 楼号, 页, 值 } = 项[0];
  const 槽 = ctx.chatMetadata?.死亡回归存档, 快照 = 槽?.快照;
  if (!槽 || !快照) return null;
  const 仍有效 = () => {
    const 现 = 死亡Ledger上下文();
    return 脚本在任() && 现?.getCurrentChatId?.() === id && 现.chat === chat
      && 现.chatMetadata?.死亡回归存档 === 槽 && 槽.快照 === 快照
      && chat[楼号] === 楼 && (楼.swipe_id ?? 0) === 页 && 楼.variables?.[页] === 值;
  };
  return { chat, id, 楼, 楼号, 页, 值, 槽, 快照, 仍有效 };
}
async function 检查点原生保存窗口(变量, 数据, 选项, 执行) {
  const ctx = 死亡Ledger上下文();
  if (死亡Ledger?.readProjectionContext() || !ctx?.chatMetadata?.deathReturnLedger) return await 执行();
  const 目标 = 选项.目标 || 检查点捕获(变量), 根 = 检查点根窗口(), 页 = 根.document;
  const owner = 页?.documentElement?.__deathReturnLedgerOwners?.active;
  const 窗口 = 页?.documentElement?.[Symbol.for('death-return-native-chat-save-window.v1')];
  if (!目标 || typeof 窗口 !== 'function') throw Error('checkpoint-native-save-window-unproven');
  const chat = ctx.chat, metadata = ctx.chatMetadata, id = ctx.getCurrentChatId();
  const 前像 = JSON.stringify([metadata, chat, 变量, 数据]);
  const 仍有效 = () => {
    const 现 = 死亡Ledger上下文();
    return 脚本在任() && 根.document === 页 && 现?.chat === chat && 现.chatMetadata === metadata
      && 现.getCurrentChatId() === id && 目标.仍有效() && 选项.来源在任?.() !== false
      && JSON.stringify([metadata, chat, 变量, 数据]) === 前像;
  };
  const 回执 = await 窗口(owner, async () => {
    if (!仍有效()) throw Error('checkpoint-native-save-preimage-changed');
    const result = await 执行();
    return { ok: result?.confirmed === true && (result.成功 === true || result.ok === true), result };
  }, 仍有效);
  return 回执.result;
}
async function 检查点事务(变量, 数据, 选项 = {}) {
  try { return await 检查点原生保存窗口(变量, 数据, 选项, () => 检查点事务原入口(变量, 数据, 选项)); }
  catch (error) { return { 成功: false, 原因: String(error.message), 取消: true, 待重试: true }; }
}
async function 随机目标批事务(变量, 数据, 证书, 选项 = {}) {
  try { return await 检查点原生保存窗口(变量, 数据, 选项, () => 随机目标批事务原入口(变量, 数据, 证书, 选项)); }
  catch (error) { return { ok: false, confirmed: false, reason: String(error.message) }; }
}
async function 检查点事务原入口(变量, 数据, 选项 = {}) {
  const 目标 = 选项.目标 || 检查点捕获(变量);
  const 拒 = (原因, 取消 = false) => ({ 成功: false, 原因, 取消, 待重试: true });
  if (!目标 || !目标.仍有效() || 选项.来源在任?.() === false) return 拒('检查点目标不可唯一确认', true);
  const 锁 = 检查点兼容锁(), chat = 目标.chat;
  if (锁.has(chat)) return 拒('同聊天检查点在途', true);
  const 令 = {}, 数据串 = JSON.stringify(数据), 变量串 = JSON.stringify(变量), 槽串 = JSON.stringify(目标.槽);
  const 元串 = JSON.stringify(死亡Ledger上下文()?.chatMetadata), 聊串 = JSON.stringify(chat);
  const 仍有效 = () => (!选项.随机档 || (JSON.stringify(死亡Ledger上下文()?.chatMetadata) === 元串 && JSON.stringify(chat) === 聊串 && 选项.参与仍有效?.() !== false)) && 脚本在任() && 目标.仍有效() && 选项.来源在任?.() !== false
    && JSON.stringify(数据) === 数据串 && JSON.stringify(变量) === 变量串 && JSON.stringify(目标.槽) === 槽串;
  if (合法下标(数据?.顶层?.死亡回归系统?.当前激活存档下标) == null) return 拒('激活下标不可证');
  const n = 目标.槽.计数;
  if (!Number.isSafeInteger(n) || n < 0 || n >= Number.MAX_SAFE_INTEGER) return 拒('档号不可证');
  const 档号 = n + 1, 档键 = '档' + 档号;
  if (Object.hasOwn(目标.快照, 档键)) return 拒('目标档号已占用');
  const 存档数据 = 选项.随机档 ? 选项.archiveState : 数据;
  if (选项.随机档 && 选项.验证完整快照?.(存档数据) !== true) return 拒('完整中间快照未证');
  if (!有效恢复快照(存档数据)) return 拒('检查点数据无效');
  const 档顶 = 存档数据.顶层;
  const 待数据 = _.cloneDeep(数据), 顶 = 待数据.顶层, 回 = 顶.死亡回归系统;
  const 待槽 = _.cloneDeep(目标.槽), 派 = 顶._派生 || (顶._派生 = {});
  let 队 = 回.检查点队列 || [];
  if (选项.长休 && 回.连续死亡窗口截止时间) {
    const 激活 = 合法下标(回.当前激活存档下标);
    for (let i = 0; i < 激活; i++) if (队[i]?.存档楼层号 != null) delete 待槽.快照['档' + 队[i].存档楼层号];
    队 = 队.slice(激活);
    回.连续死亡窗口截止时间 = null;
  }
  if (!选项.随机档) {
  }
  const 快 = _.cloneDeep(选项.随机档 ? 存档数据 : 待数据);
  待槽.快照[档键] = 快;
  if (!死亡Ledger上下文()?.chatMetadata?.deathReturnLedger) rememberLegacyCheckpointFloor(待槽, 档键, 目标.楼);
  待槽.计数 = 档号;
  const 摘要 = typeof 提取场景摘要 === 'function' ? 提取场景摘要(档顶, 存档数据.主角 || {}) : '';
  回.检查点队列 = checkpointQueue([{ 检查点时间: 档顶.时间 || '', 存档楼层号: 档号,
    剧情阶段标记: 档顶._派生?.剧情阶段 || '', 地点: 档顶.地点 || '', 场景摘要: 摘要, 备注: 选项.静默 ? '初始档' : '' }, ...队]);
  retainReturnedCheckpointNumbers(回);
  回.最后写入检查点时间 = 档顶.时间 || '';
  回.当前激活存档下标 = 0;
  const 淘汰 = 队[CHECKPOINT_CAPACITY - 1];
  if (淘汰?.存档楼层号 != null) delete 待槽.快照['档' + 淘汰.存档楼层号];
  待槽.死亡次数 = Number(待数据.主角?.死亡次数) || 0;
  待槽.连续死亡窗口截止时间 = 回.连续死亡窗口截止时间 || null;
  待槽.当前激活存档下标 = 0;
  if (选项.长休) {
    const 写 = 取共享接口('写长休结果');
    if (typeof 写 !== 'function') return 拒('长休回执桥缺失');
    写(顶, '成功（长休完成，已写入第 ' + 档号 + ' 档 · ' + String(顶.时间 || '') + '）');
  }
  const 待变量 = _.cloneDeep(变量); 待变量.stat_data = 待数据;
  let 已提交 = false, 待记录 = null;
  锁.set(chat, 令);
  try {
    const 果 = await 写卡保存确认({ 取上下文: () => 死亡Ledger上下文(), 仍有效, 根窗口: 检查点根窗口(),
      准备: records => {
        if (!仍有效()) throw Error('准备时归属失效');
        records[0].chat_metadata.死亡回归存档 = _.cloneDeep(待槽);
        records[目标.楼号 + 1].variables[目标.页] = _.cloneDeep(待变量);
        if (选项.随机档) {
          if (typeof 选项.准备随机批次 !== 'function') throw Error('随机批次参与接口缺失');
          选项.准备随机批次(records, { 档键, 档号, 档时间: 档顶.时间, 目标 });
          const 原端 = _.cloneDeep(数据), 待端 = _.cloneDeep(records[目标.楼号 + 1].variables[目标.页].stat_data);
          delete 原端.顶层.死亡回归系统; delete 待端.顶层.死亡回归系统;
          if (!_.isEqual(原端, 待端)) throw Error('批次参与方改变真实端点');
          const 原档 = _.cloneDeep(存档数据), 待档 = _.cloneDeep(records[0].chat_metadata.死亡回归存档.快照[档键]);
          if (原档.顶层.死亡回归系统) delete 原档.顶层.死亡回归系统.随机排期;
          if (待档.顶层.死亡回归系统) delete 待档.顶层.死亡回归系统.随机排期;
          if (!_.isEqual(原档, 待档)) throw Error('批次参与方改变已证快照实体');
        }
        if (死亡Ledger上下文().chatMetadata?.deathReturnLedger) 死亡Ledger.prepareCheckpoint(records,{index:目标.楼号,state:records[目标.楼号+1].variables[目标.页].stat_data,key:档键,protocolReceipt:选项.protocolReceipt??null,span:选项.span??null,producerState:选项.随机档?存档数据:null,sample:选项.sample??null,plan:选项.plan??null});
        待记录 = _.cloneDeep(records);
      },
      提交: () => {
        if (!仍有效()) throw Error('提交时归属失效');
        const 发布变量 = 选项.随机档 ? 待记录[目标.楼号 + 1].variables[目标.页] : 待变量;
        const 发布槽 = 选项.随机档 ? 待记录[0].chat_metadata.死亡回归存档 : 待槽;
        检查点同步叶(目标.槽, 发布槽);
        if (选项.随机档) {
          检查点同步叶(死亡Ledger上下文().chatMetadata, 待记录[0].chat_metadata);
          for (let i = 0; i < chat.length; i++) chat[i].extra = 检查点同步叶(chat[i].extra || {}, 待记录[i + 1].extra || {});
        }
        检查点同步叶(目标.值, 发布变量);
        if (变量 !== 目标.值) 检查点同步叶(变量, 发布变量);
        // 数据可能是冷结算副本；保持该副本的根对象身份。
        if (数据 !== 变量.stat_data) 检查点同步叶(数据, 发布变量.stat_data);
        已提交 = true;
      }
    });
    if (果?.confirmed !== true || 果?.layer !== 'server-readback' || !已提交) return 拒(果?.reason || '整批保存未确认', !仍有效());
    // 此处只看提交结果身份；提交前的内容签名守卫仍用于准备/网络/提交，不能在已改动后复用。
    const 提交仍有效 = () => {
      if (!脚本在任() || !目标.仍有效() || 选项.来源在任?.() === false) return false;
      const 现 = 死亡Ledger上下文(), 回现 = 数据?.顶层?.死亡回归系统;
      return 现?.chat === 目标.chat && 现?.chatMetadata?.死亡回归存档 === 目标.槽
        && 目标.槽.快照 === 目标.快照 && 目标.槽.计数 === 档号
        && 回现?.检查点队列?.[0]?.存档楼层号 === 档号 && 回现?.最后写入检查点时间 === 档顶.时间
        && 目标.值?.stat_data?.顶层?.死亡回归系统?.检查点队列?.[0]?.存档楼层号 === 档号
        && 有效恢复快照(目标.快照[档键], 档顶.时间);
    };
    let 账本签收 = null;
    if (死亡Ledger上下文().chatMetadata?.deathReturnLedger) { 账本签收 = await 死亡Ledger.acceptCheckpoint(果); if (!账本签收?.ok) return 拒(账本签收?.reason || "已提交批次来源未证"); }
    if (选项.随机档 && typeof 选项.提交后批次 === 'function' && 提交仍有效()) {
      try { 账本签收 = await 选项.提交后批次(果); }
      catch (e) { console.warn('[检查点] 已提交，账本签收失败：' + String(e?.message || e)); 账本签收 = false; }
    }
    let 通知已受理 = false;
    try {
      if (!选项.随机档 && !选项.静默 && 提交仍有效()) {
        通知已受理 = await 通知认证存档批次(数据, 目标, 账本签收, 提交仍有效);
      }
    } catch (e) { console.warn('[检查点] 已提交，手机通知失败：' + String(e?.message || e)); }
    return { 成功: true, 楼层号: 档号, 检查点时间: 档顶.时间 || '', 已提交: true, 通知已受理, 账本签收, confirmed: true, layer: 'server-readback', records: 果.records };
  } catch (e) {
    console.warn('[检查点] 保存未确认：' + String(e?.message || e));
    try { 选项.取消批次?.(); } catch { /* 仅取消参与方在途票据 */ }
    return 拒(String(e?.message || e), !仍有效());
  } finally { 死亡Ledger?.cancelCheckpoint(); if (锁.get(chat) === 令) 锁.delete(chat); }
}

async function 通知认证存档批次(数据, 目标, 签收, 仍有效) {
  const ids = 签收?.ok === true ? 签收.consumedTargetArchiveIds : null;
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !id)) return false;
  const 通知 = 取共享接口('通知存档已提交');
  if (typeof 通知 !== 'function') return false;
  let 全部受理 = true;
  for (const id of ids) {
    if (!仍有效()) return false;
    const api = 死亡Ledger.getConsumerApiV1();
    if (api?.version !== 1 || api.available !== true || !api.ownerLease || !api.current()) return false;
    const view = api.readArchives();
    if (view?.version !== 1 || view.available !== true || view.confirmed !== true || view.layer !== 'server-readback' || view.chatId !== api.chatId || view.ownerLease !== api.ownerLease || !api.current() || !仍有效()) return false;
    const matches = view.archives.filter(a => a.archiveId === id);
    if (matches.length !== 1) { 全部受理 = false; continue; }
    const a = matches[0];
    if (a.commit?.confirmed !== true || a.commit.layer !== 'server-readback' || a.commit.archiveId !== id || !a.commit.batchId) { 全部受理 = false; continue; }
    try {
      const accepted = await 通知(数据, { confirmed: true, layer: 'server-readback', 聊天: 目标.chat, chatId: view.chatId, archiveId: id, commit: a.commit });
      if (!api.current() || !仍有效()) return false;
      if (accepted !== true) 全部受理 = false;
    } catch (e) { 全部受理 = false; console.warn('[检查点] 已提交，手机通知失败：' + String(e?.message || e)); }
  }
  return 全部受理;
}

async function 原生随机存档批(变量, 数据, 选项 = {}) {
  const ctx = 死亡Ledger上下文(), 目标 = 选项.目标 ?? 检查点捕获(变量);
  const 失败 = code => ({ ok: false, code, commits: [] });
  const 起点 = 选项.baseTime, 终点 = 选项.endTime, 前态 = 选项.baseState;
  const 系统 = 数据?.顶层?.死亡回归系统, 前系统 = 前态?.顶层?.死亡回归系统;
  const 槽 = 目标?.槽, 锁 = 检查点兼容锁();
  const 当前 = () => 脚本在任() && 目标?.仍有效() && 选项.来源在任?.() !== false
    && 原生回归路径(死亡Ledger上下文(), window.top.document);
  if (!当前() || 目标.值 !== 变量 || 变量.stat_data !== 数据 || 起点 !== 前态?.顶层?.时间 || 终点 !== 数据?.顶层?.时间)
    return 失败('NATIVE_CHECKPOINT_SOURCE_CHANGED');
  const start = seconds(起点), end = seconds(终点);
  if (start === null || end === null || end < start || !系统 || !前系统 || !Number.isSafeInteger(槽?.计数))
    return 失败('NATIVE_CHECKPOINT_INTERVAL_INVALID');
  if (锁.has(目标.chat) || 槽.随机排期?.pending) return 失败('NATIVE_CHECKPOINT_PENDING');
  const 在决战 = 状态 => 状态?.顶层?.童话事件?.阶段 === '决战' || 状态?.顶层?.童话事件?.绝望童话事件?.阶段 === '决战';
  const 可存 = (状态, 时刻) => 有效恢复快照(状态, 时刻) && Number(状态.主角.健康) > 0 && !在决战(状态);
  const 长跳 = isLongJumpSpan(起点, 终点) && 可存(前态, 起点) && 可存(数据, 终点);
  const 已归档 = new Set((前系统.检查点队列 || []).filter(Boolean).map(cp => cp.存档楼层号));
  if ((系统.检查点队列 || []).some(cp => cp && !已归档.has(cp.存档楼层号) && cp.检查点时间 === 终点
      && 槽.快照['档' + cp.存档楼层号]?.顶层?.时间 === 终点)) return { ok: true, code: 'NATIVE_CHECKPOINT_ALREADY_SAVED', commits: [] };
  const 新排期 = 时刻 => {
    const delaySeconds = randomSecond();
    return { version: 1, id: 'schedule:' + crypto.randomUUID(), baseTime: 时刻,
      targetTime: gameTime(seconds(时刻) + delaySeconds), delaySeconds };
  };
  const 可用排期 = p => validPlan(p) && p.baseTime <= 起点;
  const 最近档时 = 前系统.检查点队列?.find(cp => cp && seconds(cp.检查点时间) !== null && cp.检查点时间 <= 起点)?.检查点时间;
  let 排期 = [前系统.随机排期, 系统.随机排期, 槽.随机排期?.current].find(可用排期) ?? 新排期(最近档时 || 起点);
  if (seconds(排期.targetTime) > end && !长跳) {
    if (!validPlan(系统.随机排期) || !validPlan(槽.随机排期?.current)) {
      const journal = { version: 1, current: 排期, pending: null, duelDeferred: false };
      const receipt = await 写卡保存确认({ 取上下文: 死亡Ledger上下文, 根窗口: 检查点根窗口(), 仍有效: 当前,
        准备(records) {
          records[0].chat_metadata.死亡回归存档.随机排期 = journal;
          records[目标.楼号 + 1].variables[目标.页].stat_data.顶层.死亡回归系统.随机排期 = 排期;
        },
        提交() { 槽.随机排期 = _.cloneDeep(journal); 系统.随机排期 = _.cloneDeep(排期); } });
      if (!receipt.confirmed) return 失败('NATIVE_CHECKPOINT_PLAN_UNCONFIRMED');
    }
    return { ok: true, code: 'NATIVE_CHECKPOINT_NOT_DUE', commits: [] };
  }
  const 旧排期 = 排期;
  const 源文摘要 = digest(String(目标.楼.mes || '').replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/giu, '').trim());
  const 旧批 = 目标.楼.extra?.huoxiaquNativeSave?.[目标.页];
  const 同一轮 = 旧批?.源文摘要 === 源文摘要 && 旧批.开始 === 起点 && 旧批.结束 === 终点 && 旧批.期号 === 旧排期.id;
  const 初态 = JSON.stringify([变量, 槽]);
  const 档 = [];
  const 令牌 = {};
  锁.set(目标.chat, 令牌);
  try {
    if (在决战(数据)) return { ok: true, code: 'NATIVE_CHECKPOINT_DUEL', commits: [] };
    const randomPoints = [];
    let 时刻 = 槽.随机排期?.duelDeferred === true || 在决战(前态) ? 终点 : gameTime(Math.max(start, seconds(排期.targetTime)));
    while (seconds(时刻) <= end) {
      const 上次排期 = 同一轮 ? 旧批.排期点?.find(point => point.时间 === 时刻)?.排期 : null;
      const 之后 = validPlan(上次排期) && 上次排期.baseTime === 时刻 ? 上次排期 : 新排期(时刻);
      randomPoints.push({ 时间: 时刻, 排期: 之后 });
      排期 = 之后;
      时刻 = 排期.targetTime;
    }
    if (长跳) 档.push({ 时间: 起点, 状态: 前态, 排期: 旧排期, 跳跃: 'start' });
    const 候选 = 长跳 ? randomPoints.filter(x => x.时间 > 起点 && x.时间 < 终点).slice(-2) : randomPoints;
    for (const point of 候选) {
      if (!当前()) return 失败('NATIVE_CHECKPOINT_SOURCE_CHANGED');
      if (point.时间 === 终点 && !可存(数据, 终点)) break;
      const sampled = point.时间 === 起点 ? { ok: true, state: 前态 } : point.时间 === 终点 && 可存(数据, 终点)
        ? { ok: true, state: 数据 } : await 选项.sample(point.时间, { prefixOnly: 长跳 });
      if (sampled?.deathAtOrBeforeTarget) break;
      if (sampled?.ok && 可存(sampled.state, point.时间)) 档.push({ ...point, 状态: sampled.state, 跳跃: 长跳 ? 'middle' : null });
      else if (!长跳) {
        if (!可存(数据, 终点)) return 失败(sampled?.code ?? 'NATIVE_CHECKPOINT_SAMPLE_UNAVAILABLE');
        const 续期 = 同一轮 && 旧批.排期点?.find(p => p.时间 === 终点)?.排期;
        const 实点 = { 时间: 终点, 排期: validPlan(续期) ? 续期 : 新排期(终点) };
        randomPoints.splice(randomPoints.indexOf(point), randomPoints.length, 实点);
        档.push({ ...实点, 状态: 数据, 跳跃: null });
        break;
      }
    }
    if (长跳) 档.push({ 时间: 终点, 状态: 数据, 排期, 跳跃: 'end' });
    if (!档.length) return { ok: true, code: 'NATIVE_CHECKPOINT_NO_SAMPLE', commits: [] };
    if (!当前() || JSON.stringify([变量, 槽]) !== 初态) return 失败('NATIVE_CHECKPOINT_SOURCE_CHANGED');

    const 等待变量 = _.cloneDeep(变量), 等待槽 = _.cloneDeep(槽);
    const 开始以前 = 目标.chat.slice(0, 目标.楼号).findLast(row => !row.is_user && !row.is_system
      && !row.extra?.回归存档点 && row.variables?.[row.swipe_id ?? 0]?.stat_data?.顶层?.时间 === 起点);
    const 归档系统 = 等待变量.stat_data.顶层.死亡回归系统;
    if (数据.主角?.生命状态 === '存活' && 归档系统.连续死亡窗口截止时间 && 归档系统.连续死亡窗口截止时间 < 终点) {
      归档系统.检查点队列 = checkpointQueue(归档系统.检查点队列.slice(合法下标(归档系统.当前激活存档下标) ?? 0));
      归档系统.连续死亡窗口截止时间 = null;
    }
    let 队列 = (归档系统.检查点队列 || []).filter(Boolean);
    const 提交 = [];
    for (const point of 档) {
      const 同时 = 队列.find(cp => cp.检查点时间 === point.时间);
      const 同批号 = 同一轮 ? 旧批.档位?.find(cp => cp.time === point.时间)?.archiveId : null;
      const 已有号 = 同批号 && 等待槽.快照['档' + 同批号]?.顶层?.时间 === point.时间 ? 同批号 : null;
      const 重用旧起点 = 同时 && point.跳跃 === 'start' && _.isEqual(等待槽.快照['档' + 同时.存档楼层号], point.状态);
      const 编号 = 已有号 ?? (重用旧起点 ? 同时.存档楼层号 : ++等待槽.计数), 键 = '档' + 编号;
      if (!Number.isSafeInteger(编号) || (!已有号 && !重用旧起点 && Object.hasOwn(等待槽.快照, 键))) return 失败('NATIVE_CHECKPOINT_NUMBER_CONFLICT');
      const 快照 = _.cloneDeep(point.状态), 顶 = 快照.顶层;
      顶.死亡回归系统.随机排期 = _.cloneDeep(point.排期);
      if (!重用旧起点) 等待槽.快照[键] = 快照;
      if (point.跳跃 === 'middle') (等待槽.长跳样本 ??= {})[键] = { 开始: 起点, 恢复: point.时间 };
      const 结束楼 = point.时间 === 终点 ? 目标.楼 : 开始以前;
      if (结束楼 && !重用旧起点) rememberLegacyCheckpointFloor(等待槽, 键, 结束楼);
      const 记录 = { 检查点时间: point.时间, 存档楼层号: 编号, 剧情阶段标记: 顶._派生?.剧情阶段 || '', 地点: 顶.地点 || '',
        场景摘要: 提取场景摘要(顶, 快照.主角), 备注: 重用旧起点 ? 同时.备注 : '' };
      队列 = [记录, ...队列.filter(cp => cp.检查点时间 !== point.时间)].slice(0, CHECKPOINT_CAPACITY);
      提交.push({ time: point.时间, archiveId: 编号, role: point.跳跃 });
    }
    归档系统.检查点队列 = checkpointQueue(队列);
    归档系统.最后写入检查点时间 = 档.at(-1).时间;
    归档系统.当前激活存档下标 = 0;
    归档系统.随机排期 = _.cloneDeep(档.at(-1).排期);
    retainReturnedCheckpointNumbers(归档系统);
    Object.assign(等待槽, { 死亡次数: Number(数据.主角.死亡次数) || 0, 连续死亡窗口截止时间: 归档系统.连续死亡窗口截止时间 || null,
      当前激活存档下标: 0, 随机排期: { version: 1, current: _.cloneDeep(归档系统.随机排期), pending: null, duelDeferred: false } });
    const 保留 = new Set((归档系统.检查点队列 || []).filter(Boolean).map(cp => '档' + cp.存档楼层号));
    for (const row of [开始以前, 目标.楼]) {
      for (const page of row?.variables || []) {
        for (const cp of page?.stat_data?.顶层?.死亡回归系统?.检查点队列 || []) if (cp) 保留.add('档' + cp.存档楼层号);
      }
    }
    for (const archive of ctx.chatMetadata.deathReturnLedger?.archives || []) if (archive.stateRef?.key) 保留.add(archive.stateRef.key);
    for (const 键 of Object.keys(等待槽.快照)) {
      if (保留.has(键)) continue;
      delete 等待槽.快照[键];
      if (等待槽.提示来源) delete 等待槽.提示来源[键];
      if (等待槽.长跳样本) delete 等待槽.长跳样本[键];
    }
    const receipt = await 写卡保存确认({ 取上下文: 死亡Ledger上下文, 根窗口: 检查点根窗口(), 仍有效: 当前,
      准备(records) {
        records[0].chat_metadata.死亡回归存档 = 等待槽;
        const 楼 = records[目标.楼号 + 1];
        楼.variables[目标.页] = 等待变量;
        ((楼.extra ??= {}).huoxiaquNativeSave ??= {})[目标.页] = { 源文摘要, 开始: 起点, 结束: 终点, 期号: 旧排期.id,
          排期点: randomPoints, 档位: 提交 };
      },
      提交(records) {
        const 楼 = records[目标.楼号 + 1];
        检查点同步叶(槽, records[0].chat_metadata.死亡回归存档);
        检查点同步叶(变量, 楼.variables[目标.页]);
        目标.楼.extra = 检查点同步叶(目标.楼.extra ?? {}, 楼.extra);
      } });
    return receipt.confirmed ? { ok: true, confirmed: true, layer: receipt.layer, code: 'NATIVE_CHECKPOINT_SAVED', commits: 提交 }
      : { ...失败('NATIVE_CHECKPOINT_SAVE_UNCONFIRMED'), reason: receipt.reason };
  } finally { if (锁.get(目标.chat) === 令牌) 锁.delete(目标.chat); }
}


async function 随机目标批事务原入口(变量, 数据, 证书, 选项 = {}) {
  const 目标=检查点捕获(变量), 拒=原因=>({ok:false,confirmed:false,reason:原因});
  if(!目标||!目标.仍有效()||选项.来源在任?.()===false||!证书?.ok||!证书.scheduleBatch||!证书.samples?.length)return 拒('scheduled-native-target-unproven');
  const 锁=检查点兼容锁(),令={};if(锁.has(目标.chat))return 拒('scheduled-native-inflight');
  const 原=JSON.stringify([死亡Ledger上下文().chatMetadata,目标.chat]),数据原=JSON.stringify(数据);
  const 仍有效=()=>目标.仍有效()&&选项.来源在任?.()!==false&&JSON.stringify([死亡Ledger上下文().chatMetadata,目标.chat])===原&&JSON.stringify(数据)===数据原;
  let 提交了=false,准备结果;
  锁.set(目标.chat,令);
  try {
    const 果=await 写卡保存确认({取上下文:死亡Ledger上下文,仍有效,根窗口:检查点根窗口(),
      准备:records=>{
        records[目标.楼号+1].variables[目标.页].stat_data=_.cloneDeep(数据);
        准备结果=死亡Ledger.prepareCheckpoints(records,{index:目标.楼号,state:records[目标.楼号+1].variables[目标.页].stat_data,
          targets:证书.samples.map(sample=>({sample,plan:证书.validation.plan,producerState:sample.state,protocolReceipt:sample.protocolReceipt,span:sample.protocolReceipt.span})),scheduleBatch:证书.scheduleBatch});
      },
      提交:records=>{
        if(!仍有效())throw Error('scheduled-native-publication-expired');
        syncNativeHost(死亡Ledger上下文().chatMetadata,records[0].chat_metadata);
        records.slice(1).forEach((m,i)=>syncNativeHost(目标.chat[i],m));
        if(变量!==目标.值)syncNativeHost(变量,目标.值);
        if(数据!==目标.值.stat_data)syncNativeHost(数据,目标.值.stat_data);
        提交了=true;
      }});
    if(!果.confirmed||!提交了){死亡Ledger.noteCheckpointSaveFailure?.();return 拒(果.reason||'scheduled-native-save-unconfirmed');}
    const 接=await 死亡Ledger.acceptCheckpoint(果);if(!接.ok)return {...接,actualCommitted:true};
    return {...接,confirmed:true,layer:'server-readback',archiveIds:准备结果.archiveIds};
  }catch(e){return 拒(e.message);}
  finally{死亡Ledger.cancelCheckpoint();if(锁.get(目标.chat)===令)锁.delete(目标.chat);}
}

// Metadata ticket persistence only; archive creation stays in 检查点事务.
async function 随机排期日志事务(变量, 随机排期, 选项 = {}) {
  const 目标 = 检查点捕获(变量), 拒 = 原因 => ({confirmed:false,layer:null,committed:false,原因});
  if (!目标 || !目标.仍有效() || 选项.来源在任?.() === false) return 拒('日志目标未证');
  const 锁 = 检查点兼容锁(); if (锁.has(目标.chat)) return 拒('同聊天保存已在途');
  const 原元 = JSON.stringify(死亡Ledger上下文().chatMetadata), 原聊 = JSON.stringify(目标.chat), 令 = {};
  const 仍有效 = () => 目标.仍有效() && 选项.来源在任?.() !== false
    && JSON.stringify(死亡Ledger上下文().chatMetadata) === 原元 && JSON.stringify(目标.chat) === 原聊;
  let 提交了 = false;
  锁.set(目标.chat, 令);
  try {
    const 果 = await 写卡保存确认({取上下文:()=>死亡Ledger上下文(),仍有效,根窗口:检查点根窗口(),
      准备:records=>{records[0].chat_metadata.死亡回归存档.随机排期 = _.cloneDeep(随机排期);},
      提交:()=>{if(!仍有效())throw Error('日志提交归属失效');目标.槽.随机排期 = _.cloneDeep(随机排期);提交了=true;}});
    return {confirmed:果?.confirmed===true && 提交了,layer:果?.layer,committed:提交了};
  } finally { if(锁.get(目标.chat)===令)锁.delete(目标.chat); }
}

function 安全保存聊天() {
  if (死亡Ledger?.readProjectionContext()) return;
  if (回归计算事务) return; // 副本计算不得保存半成品
  try {
    const ctx = (typeof getContext === 'function' && 死亡Ledger上下文())
      || (typeof SillyTavern === 'object' && SillyTavern.getContext && SillyTavern.getContext());
    if (ctx && typeof ctx.saveChat === 'function') Promise.resolve(ctx.saveChat()).catch(() => {});
  } catch { /* 忽略 */ }
}
// 会话持久块（chatMetadata「死亡回归存档」）与 stat_data 状态同批更新。
// 根因：新建/重整/初始化检查点只改 stat_data，下一楼被基线初始化成 0/null 后会被旧块值反灌
//（长休新档被降级为旧档、已关闭的连续死亡窗口被重新打开）。所有改动会话状态的写点统一走这里。
function 同步会话持久块(变量, 数据) {
  if (检查点在途()) { console.warn("[死亡回归] 同步会话持久块：检查点在途，保留重试"); return false; }
  try {
    const 块 = 取后端(变量);
    const 回归 = 数据?.顶层?.死亡回归系统;
    if (!块 || !回归) return;
    块.死亡次数 = Number(数据?.主角?.死亡次数) || 0;
    块.连续死亡窗口截止时间 = 回归.连续死亡窗口截止时间 || null;
    块.当前激活存档下标 = 合法下标(回归.当前激活存档下标);
  } catch (e) {
    try { console.warn('[死亡回归] 会话持久块同步失败：' + ((e && e.message) || e)); } catch (e2) { /* 忽略 */ }
  }
}
// 写入/读取/释放存档楼层（全局接口，冷代码结算脚本的"检查点生成"亦调用同名全局函数）
function 写入存档楼层(变量, 快照) {
  if (检查点在途()) { console.warn("[死亡回归] 写入存档楼层：检查点在途，保留重试"); return null; }
  const 块 = 取后端(变量);
  if (!块.快照 || typeof 块.快照 !== 'object' || Array.isArray(块.快照)) 块.快照 = {};
  const n = 合法线号(块.计数);
  if (n == null || n >= Number.MAX_SAFE_INTEGER || !有效恢复快照(快照)) return null;
  const id = n + 1;
  if (Object.hasOwn(块.快照, '档' + id)) return null;
  块.计数 = id;
  块.快照['档' + id] = _.cloneDeep(快照);
  安全保存聊天();
  return id;
}
function 读取存档楼层(变量, 楼层号) {
  if (合法档号(楼层号) == null) return null;
  const 块 = 取后端(变量);
  return 块.快照['档' + 楼层号] || null;
}
// 只读存档楼层：与 读取存档楼层 取同一后端（chatMetadata 优先、其次变量库），但**不经过 取后端**
//（不创建/不规整 chatMetadata 键、不落盘）——供分配水位在「任何副作用之前」扫描将被恢复的档位。
// 后端优先级与 取后端 同源：chatMetadata 存在即只看它（读不到就是 null，不回落变量库）。
function 只读存档楼层(变量, 楼层号) {
  if (合法档号(楼层号) == null) return null;
  if (回归计算事务?.变量 === 变量) return 回归计算事务.槽.快照?.['档' + 楼层号] || null;
  try {
    const ctx = (typeof getContext === 'function' && 死亡Ledger上下文())
      || (typeof SillyTavern === 'object' && SillyTavern.getContext && SillyTavern.getContext());
    const 元 = (ctx && ctx.chatMetadata && typeof ctx.chatMetadata === 'object') ? ctx.chatMetadata : null;
    if (元) {
      const 块 = (元['死亡回归存档'] && typeof 元['死亡回归存档'] === 'object') ? 元['死亡回归存档'] : null;
      const 快照 = (块 && 块.快照 && typeof 块.快照 === 'object') ? 块.快照 : null;
      return (快照 && 快照['档' + 楼层号]) || null;
    }
  } catch (e) { /* 忽略，走变量库 */ }
  try {
    const 块 = (变量 && typeof 变量 === 'object' && 变量['死亡回归存档'] && typeof 变量['死亡回归存档'] === 'object') ? 变量['死亡回归存档'] : null;
    const 快照 = (块 && 块.快照 && typeof 块.快照 === 'object') ? 块.快照 : null;
    return (快照 && 快照['档' + 楼层号]) || null;
  } catch (e) { return null; }
}
function 释放存档楼层(变量, 楼层号) {
  if (检查点在途()) { console.warn("[死亡回归] 释放存档楼层：检查点在途，保留重试"); return false; }
  if (合法档号(楼层号) == null) return;
  const 块 = 取后端(变量);
  if (!块.快照 || typeof 块.快照 !== 'object' || Array.isArray(块.快照)) 块.快照 = {};
  delete 块.快照['档' + 楼层号];
  安全保存聊天();
}

// --- 手机待提交账本：只取跨轮回持久部分（成就/成就补全/通知）＋其原始请求/聊天/来源时间线身份 ---
// 随当前线的效果（羁绊基线/相遇）不随旧账本回灌恢复线；当前无持久项时不复活任何旧账本（可能已提交并清理过）。
// 不合并不同请求、不从旧快照猜最新事务；异聊天账本由手机侧对账按 聊天id 自行拒绝（零当前写入、不清账）。
function 持久手机账本(账) {
  if (!账 || typeof 账 !== 'object' || Array.isArray(账)) return null;
  const 成就 = Array.isArray(账.成就) ? 账.成就 : [];
  const 成就补全 = Array.isArray(账.成就补全) ? 账.成就补全 : [];
  const 弹窗 = Array.isArray(账.弹窗) ? 账.弹窗 : [];
  if (!成就.length && !成就补全.length && !弹窗.length) return null;
  return {
    请求ID: String(账.请求ID == null ? '' : 账.请求ID),
    聊天id: (账.聊天id == null ? null : String(账.聊天id)),
    时间线序号: Number(账.时间线序号) || 0,
    时间: String(账.时间 == null ? '' : 账.时间),
    成就: _.cloneDeep(成就),
    成就补全: _.cloneDeep(成就补全),
    弹窗: _.cloneDeep(弹窗),
    羁绊基线: null,
    相遇: [],
  };
}
// --- 时间线号（内部唯一身份）：只认「转换后仍可安全区分」的非负整数 ---
// 0 合法且可区分；boolean/空串/小数/负数/非数一律「不可证」→ null（不得用 Number 强转假证出旧号）；
// 且必须过安全整数闸：Number('9'×30)=1e30、2**60、MAX_SAFE_INTEGER+1 这类值 +1 后与原值相等（等于发重复号）
// 或直接溢出，不能当可靠身份。
function 合法线号(v) {
  let n = null;
  if (typeof v === 'number') n = v;
  else if (typeof v === 'string') { const s = v.trim(); if (!/^\d+$/.test(s)) return null; n = Number(s); }
  else return null;
  return (Number.isSafeInteger(n) && n >= 0) ? n : null;
}
// 线号三态（存读档口径，与手机 目击线号/冷代码 目击当前线 同一判据）：
//   时间线状态整体缺失或显式 null → 初线 1；普通对象但缺 当前序号 键 → 1（schema 默认值）；
//   键在但号不可证（含显式 null/布尔/空串/小数/负数/超精度）→ null；非法状态形状（字符串/数字/数组等）→ null（**不当初线**）。
function 死亡读线三态(状) {
  if (状 === null || 状 === undefined) return 1;
  if (typeof 状 !== 'object' || Array.isArray(状)) return null;
  if (!Object.prototype.hasOwnProperty.call(状, '当前序号')) return 1;
  return 合法线号(状.当前序号);
}
// --- 快照恢复范围（保留项除外；死亡回归系统自身字段与跳跃时间块不恢复）---
function 应用快照恢复(数据, 快照) {
  if (!有效恢复快照(快照)) throw Error('回归快照不完整或状态无效');
  const 当前顶层 = 数据.顶层 || {};
  const 当前主角 = 数据.主角 || {};
  const 当前角色 = 数据.角色 || {};
  const 当前回归 = 当前顶层.死亡回归系统 || {};
  // 恢复前先取**当前数据**里的手机待提交账本（快照里的旧账本一律不复活）
  const 当前待提交 = 持久手机账本(当前顶层._派生 && 当前顶层._派生.手机账本待提交);
  // 保留项（当前值）：求生指北 / 废土日志 / 精神 / 死亡次数 / 本次死亡记录 / 童话事件（绝望童话事件·神级例外：玛丽·安是神，事件进度不随世界倒流）；死亡回归系统自身全部字段维持当前
  // 相册、天气、同行现实状态随快照恢复，手机已知人物资料另存到回归标记。
  // 注意：成就已拆分——完整定义在 成就系统模块内嵌常量、已解锁状态在 chatMetadata（天然跨轮回保留，不随快照）；
  // 判定清单由成就系统模块动态生成（常量−已解锁），不占 stat_data、无恢复/保留问题
  const 保留 = {
    求生指北: 当前顶层.小手机?.求生指北,
    废土日志: 当前顶层.小手机?.废土日志,
    精神: 当前主角.精神,
    死亡次数: 当前主角.死亡次数,
    本次死亡记录: 当前回归.本次死亡记录,
    死亡回归系统: 当前回归,
    童话事件: 当前顶层.童话事件, // 阶段与决战重围基准跨轮回保留：不重复触发初次梦境、不重置收集进度与追杀状态
    莉耶芙羁绊: 当前角色.重要角色?.['莉耶芙']?.角色羁绊, // 莉耶芙（妖精·神级例外）：羁绊跨轮回保留，双线一致；快照回退不抹除当前羁绊
    开局配置: 当前顶层.开局配置, // 开局选择从一开始定死（物品除外）：开局配置属流程记录，不随快照回退；仅记录不参与结算
  主角目击记录: 当前顶层._派生?.主角目击记录, // 主角已知信息（跨轮回记忆）：目击记录跨档保留；已知信息摘要为派生缓存，由小手机按保留的目击记录重算（白名单清空）
  };
  const 深 = _.cloneDeep(快照);
  数据.顶层 = 深.顶层 || {};
  数据.主角 = 深.主角 || {};
  数据.角色 = 深.角色 || {};
  数据.敌人 = 深.敌人 || {};
  // 写回保留项
  // 成就（完整定义=模块常量、已解锁=chatMetadata、判定清单=动态生成）：不占 stat_data，无保留项处理
  if (保留.求生指北) { 数据.顶层.小手机 = 数据.顶层.小手机 || {}; 数据.顶层.小手机.求生指北 = 保留.求生指北; }
  if (保留.废土日志) { 数据.顶层.小手机 = 数据.顶层.小手机 || {}; 数据.顶层.小手机.废土日志 = 保留.废土日志; }
  if (保留.精神 != null) 数据.主角.精神 = 保留.精神;
  if (保留.死亡次数 != null) 数据.主角.死亡次数 = 保留.死亡次数;
  if (保留.本次死亡记录) { 数据.顶层.死亡回归系统 = 数据.顶层.死亡回归系统 || {}; 数据.顶层.死亡回归系统.本次死亡记录 = 保留.本次死亡记录; }
  // 开局配置（流程记录）：一开始选择即定死，后续聊天/死亡回归不随快照回退（物品实际持有由背包快照维护，本记录仅作回顾）
  if (保留.开局配置 !== undefined) 数据.顶层.开局配置 = 保留.开局配置;
  // 主角已知信息（跨轮回记忆）：目击记录恢复为当前值（不随快照回退）；已知信息摘要属派生缓存，白名单清空后由小手机重算
  if (保留.主角目击记录) { 数据.顶层._派生 = 数据.顶层._派生 || {}; 数据.顶层._派生.主角目击记录 = 保留.主角目击记录; }
  // 童话事件（绝望童话事件·神级例外）：跨轮回保留阶段与决战重围基准（死亡回归不重复触发初次梦境、不重置收集进度与追杀）
  if (保留.童话事件) 数据.顶层.童话事件 = 保留.童话事件;
  // 莉耶芙羁绊（妖精·神级例外）：恢复后写回当前羁绊（跨轮回保留；档案可能不在快照中时补齐极简结构）
  if (保留.莉耶芙羁绊) {
    数据.角色.重要角色 = 数据.角色.重要角色 || {};
    数据.角色.重要角色['莉耶芙'] = 数据.角色.重要角色['莉耶芙'] || {};
    数据.角色.重要角色['莉耶芙'].角色羁绊 = 保留.莉耶芙羁绊;
  }
  // 死亡回归系统自身全部字段维持当前（队列/激活下标/窗口/回归标志不随快照恢复）
  数据.顶层.死亡回归系统 = 保留.死亡回归系统 || 数据.顶层.死亡回归系统 || {};
  if (回归计算事务?.槽 && (回归计算事务.原生 || 回归计算事务.槽.随机排期)) {
    const 排期 = 快照.顶层?.死亡回归系统?.随机排期;
    const 原生 = 回归计算事务.原生;
    const 日志 = 原生
      ? (validPlan(排期) && 排期.baseTime <= 快照.顶层.时间 ? {version:1,current:_.cloneDeep(排期),pending:null,duelDeferred:false} : null)
      : 死亡Ledger.readRestoreSchedule(快照);
    if (日志) {
      数据.顶层.死亡回归系统.随机排期 = _.cloneDeep(日志.current);
      回归计算事务.槽.随机排期 = 日志;
    } else {
      if (!原生) throw Error('目标快照排期未证');
      const baseTime = 快照.顶层.时间, delaySeconds = randomSecond();
      const next = { version: 1, id: 'schedule:' + crypto.randomUUID(), baseTime, targetTime: gameTime(seconds(baseTime) + delaySeconds), delaySeconds };
      数据.顶层.死亡回归系统.随机排期 = next;
      回归计算事务.槽.随机排期 = {version:1,current:_.cloneDeep(next),pending:null,duelDeferred:false};
    }
  }
  // 跳跃时间整块为瞬态结算字段：立即重置（不随快照恢复）；快照缺失/为 null 时初始化为完整"未跳跃"块
  if (数据.顶层.跳跃时间) 重置跳跃(数据.顶层.跳跃时间);
  else 数据.顶层.跳跃时间 = { 跳跃状态: '未跳跃', 目标时间: null, 跳跃前时间: null, 跳跃打断原因: null, 可安全跳跃至: null, 限制因素列表: [], 最小限制因素: '', 跳跃前位置快照: {}, 跳跃分钟数: 0 };
  // 全量瞬态清空（白名单）：回归后不允许任何旧 待办/请求/结果/回执 复活（防跨轮回重复结算/重复叙事；回归后玩家重新发起）
  if (数据.顶层._派生) {
    const 派 = 数据.顶层._派生;
    // 按值类型回填默认（数组→[]、对象→null、布尔→false、数字→0、其余→''），与 schema prefault 对齐
    const 清空 = (原) => {
      if (Array.isArray(原)) return [];
      if (原 === null) return null;
      if (typeof 原 === 'boolean') return false;
      if (typeof 原 === 'number') return 0;
      if (typeof 原 === 'object') return null;
      return '';
    };
    const 键们 = [
      // 待办类
      '使用待办', '生火待办', '路线待办', '储藏点待办', '赠予待办', '制作待办', '照片展示待办',
      // 请求类
      '饮食请求', '生火请求', '装备请求', '充电请求', '丢弃请求', '拆分请求',
      '储藏点请求', '赠予请求', '移动请求', '设备开关请求', '使用请求', '制作请求', '制作标记请求', '洗澡请求',
      '第三API请求', '照片操作请求', '拍照请求', '同行档案操作请求', '内容编辑请求',
      // 结果/回执类
      '饮食结果', '生火结果', '装备结果', '充电结果', '丢弃结果', '拆分结果',
      '储藏点结果', '赠予结果', '移动结果', '设备状态结果', '使用结果', '制作结果', '洗澡结果',
      '第三API回执', '照片操作回执', '同行档案操作回执', '内容编辑回执',
      // 追加型日志（防复活）
      '物品操作日志',
      // 其他瞬态（开局信号也清：防回归后旧确认/结果复活；世界书开关以 成功→非成功 信号重置）
      '开局确认', '开局初始化结果', '同伴战斗袭击', '跳跃寒冷提醒',
      // 叙事确认型回执与日志游标（随物品操作日志/待办一并重置）；跳跃规划镜像（跳跃时间 整块重置同口径，防残留误导）
      '已知信息摘要', // 派生缓存：目击记录已跨轮回保留，摘要由小手机重算
      '叙事回执', '日志游标', '日志序号',
      '可安全跳跃至', '限制因素', '最小限制因素', '跳跃打断原因',
      '预计消耗能量', '预计消耗水分', '预计消耗食物量', '预计睡眠时间',
    ];
    for (const 键 of 键们) {
      if (键 in 派) 派[键] = 清空(派[键]);
    }
    // 结果回执ID 与结果值同生共死：上面的按值类型清空会把对象写成 null（schema 不接受），故单独归零为 {}
    if ('结果回执ID' in 派) 派.结果回执ID = {};
    if ('移动许可' in 派) 派.移动许可 = null;
    delete 派.跳跃补给;
    delete 派.本轮睡眠;
    // 老存档回到当前规则后，已废止的暂存字段随恢复一并丢弃。
    delete 派.跳跃继续消磨;
    delete 派.跳跃稳定水源;
    delete 派.跳跃食用过期食物;
  }
  // 恢复时回归标记楼层索引随快照带回旧值必须清空——成功插楼后再写入新值；失败=null（防守卫2 用旧索引误判重复/漏判）
  数据.顶层._派生 = 数据.顶层._派生 || {};
  数据.顶层._派生.回归标记楼层索引 = null;
  // 手机待提交账本：只保留**当前数据**里的跨轮回持久部分（成就/成就补全/通知）与其原始请求/聊天/时间线身份；
  // 随当前线的 羁绊基线/相遇 不回灌恢复线；当前没有持久项时删除（不复活快照里的旧账本——可能已提交并清理过）
  if (当前待提交) 数据.顶层._派生.手机账本待提交 = 当前待提交;
  else delete 数据.顶层._派生.手机账本待提交;
  // 生命状态由回归流程统一重置为存活
  数据.主角.生命状态 = '存活';
}

// --- 队列原语 ---
function 队列重整(变量, 回归, 数据) {
  if (!回归) return;
  const 激活 = 合法下标(回归.当前激活存档下标);
  if (激活 == null) { console.warn('[死亡回归] 队列重整下标不可证，保留原队列'); return false; }
  const 队列 = 回归.检查点队列 || [];
  for (let i = 0; i < 激活; i++) { const 槽 = 队列[i]; if (槽) 释放存档楼层(变量, 槽.存档楼层号); } // 丢弃未来线并释放
  const 保留 = checkpointQueue(队列.slice(激活));
  回归.检查点队列 = 保留;
  retainReturnedCheckpointNumbers(回归);
  回归.当前激活存档下标 = 0;
  // 激活归 0 同批写进会话持久块（否则下一楼被基线覆盖时会被旧块旧下标反灌，新档被降级）
  if (数据) 同步会话持久块(变量, 数据);
}
function 窗口状态检查(变量, 数据, 死亡时间) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 回归 = 顶层.死亡回归系统;
  if (!回归) return;
  const 截止 = 回归.连续死亡窗口截止时间;
  if (!截止) return;
  if (new Date(死亡时间 ?? 顶层.时间) > new Date(截止)) {
    回归.连续死亡窗口截止时间 = null;
    队列重整(变量, 回归, 数据);
  }
}
// 队列自检与修复：顺序/时间下界校验 + 激活槽修复；全空则重建初始档
function 队列自检(变量, 数据) {
  const 回归 = 数据?.顶层?.死亡回归系统;
  if (!回归) return;
  if (合法下标(回归.当前激活存档下标) == null) return false;
  const 原队 = Array.isArray(回归.检查点队列) ? 回归.检查点队列 : [];
  const 队列 = 原队.slice(0, CHECKPOINT_CAPACITY);
  const 底 = 回归.最终回溯终点 || 最终回溯终点;
  const 已用 = new Set();
  let 上个时间 = Infinity;
  for (let i = 0; i < 队列.length; i++) {
    const 槽 = 队列[i];
    if (!槽) continue;
    const 号 = 合法档号(槽.存档楼层号);
    const t = 时间可解析(槽.检查点时间) ? Date.parse(槽.检查点时间) : NaN;
    const 快 = 号 == null ? null : 读取存档楼层(变量, 号);
    if (!时间可解析(底) || !Number.isFinite(t) || t >= 上个时间 || t < Date.parse(底)
        || 号 == null || 已用.has(号) || !有效恢复快照(快, 槽.检查点时间)) {
      队列[i] = null; // 拒绝坏槽，保留原始快照；重复引用不能删除有效槽共享的档。
    } else { 上个时间 = t; 已用.add(号); }
  }
  回归.检查点队列 = 队列;
  let idx = 合法下标(回归.当前激活存档下标);
  if (!队列[idx]) {
    const 后 = 队列.findIndex((q, i) => i > idx && !!q);
    idx = 后 >= 0 ? 后 : 队列.findIndex(q => !!q);
  }
  回归.当前激活存档下标 = idx >= 0 ? idx : 0;
  if (idx < 0) 检查点初始化(变量, 数据);
}

// --- 场景摘要：存档时自动记录当前楼层场景（回归记忆提示的素材，供主叙事 AI 读取衔接记忆）---
function 提取场景摘要(顶层, 主角) {
  const 段 = [];
  段.push(`时间：${顶层?.时间 || '未知'}`);
  段.push(`地点：${顶层?.地点 || '未知'}`);
  if (顶层?.天气) 段.push(`天气：${顶层.天气}`);
  if (顶层?.气温 != null) 段.push(`气温：${顶层.气温}°C`);
  if (顶层?._派生?.剧情阶段) 段.push(`剧情阶段：${顶层._派生.剧情阶段}`);
  const 环境 = Array.isArray(顶层?.附加环境) ? 顶层.附加环境.map(x => x && typeof x === 'object' && !Array.isArray(x) && typeof x.名称 === 'string' ? x.名称.trim() : '').filter(Boolean) : [];
  if (环境.length) 段.push(`环境：${环境.join('、')}`);
  const 同行 = Array.isArray(主角?.同行栏) ? 主角.同行栏 : [];
  if (同行.length) 段.push(`同行：${同行.join('、')}`);
  return 段.join('｜');
}

// --- 回归存档点楼层：回归完成后在最新楼层之后插入【存档点（过去）】系统楼层 ---
// 作用1：帮主叙事 AI 理解楼层顺序——该楼层以下为回归后的当前时间线，以上为已抹除的死亡时间线；
// 文本同时标注"回溯时刻 + 死亡时刻 + 死亡类型"，多次回归后 AI 可精确对齐每个标记与每次死亡
// 作用2：作为防重复结算锚点（extra.回归存档点 标记；见 死亡回归结算 顶部的守卫1/守卫2）
// 版本兼容：死亡Ledger上下文().chat 为数组且存在 addOneMessage 或 TH createChatMessages 时插入；否则静默降级（回归记忆提示兜底）
// 归属约束：插入、写回、保存一律绑定"进入本函数时的聊天"——进入时捕获聊天标识与聊天数组身份，异步每次继续前复核，
//   标识变化 / chatMetadata 被换（取不到标识时） / 数组被换 / 目标楼身份不符一律零写入并留一次告警；主通道 addOneMessage 在同一同步段内完成入数组与渲染，
//   宿主内部没有 await 窗口；TH createChatMessages 内部有 await 且 splice 取宿主当前聊天，只认领已落在本聊天的插入。
// 落盘经 saveChat（异步不阻塞回归流程）；插入失败不影响回归主流程
// 插入成功后在 顶层._派生.回归标记楼层索引 记录标记位置（守卫2 判定"标记之后是否有新楼层"的依据；_派生 为脚本自有瞬态空间）
function 取上下文() {
  if (死亡Ledger?.readProjectionContext()) return 死亡Ledger.readProjectionContext();
  try {
    return (typeof getContext === 'function' && 死亡Ledger上下文())
      || (typeof SillyTavern === 'object' && SillyTavern.getContext && SillyTavern.getContext())
      || null;
  } catch (e) { return null; }
}
// 聊天标识：优先 getCurrentChatId()，回退 chatId；取不到时返回空串（只按数组身份复核）
function 取聊天标识(ctx) {
  try {
    if (ctx && typeof ctx.getCurrentChatId === 'function') { const id = ctx.getCurrentChatId(); if (id) return String(id); }
  } catch (e) { /* 忽略 */ }
  try { if (ctx && ctx.chatId) return String(ctx.chatId); } catch (e) { /* 忽略 */ }
  return '';
}
// 只留玩家在手机里能读到的资料。档案放在回归标记上，不把旧线的人和关系带回现实。
function 留存手机人物档案(chat, 当前) {
  const 记忆 = new Map();
  const 收录 = (名, 类别, 档案, 摘要, 日志) => {
    if (!名 || typeof 名 !== 'string') return;
    const 旧 = 记忆.get(名);
    const 内容 = Object.fromEntries(Object.entries(档案 || {}).filter(([,值]) =>
      Array.isArray(值) && 值.length || Number.isFinite(值) || typeof 值 === 'string' && 值.trim() && !/^[?？]+$/.test(值.trim())));
    if (!Object.keys(内容).length && !摘要 && !旧 && !日志?.length) return;
    const 记录 = new Map();
    for (const 项 of [...(旧?.日志 || []), ...(Array.isArray(日志) ? 日志 : [])]) 记录.set(JSON.stringify(项), 项);
    记忆.set(名, { 名, 类别: 类别 || 旧?.类别 || '路人', 档案: _.cloneDeep({ ...旧?.档案, ...内容 }),
      摘要: String(摘要 || 旧?.摘要 || ''), 日志: _.cloneDeep([...记录.values()]) });
  };
  const 从死亡页 = 数据 => {
    const 角 = 数据?.角色;
    if (!角) return;
    const 卡片 = Array.isArray(角.登场人物卡片) ? 角.登场人物卡片 : [];
    const 可见 = new Set(Array.isArray(数据.主角?.同行栏) ? 数据.主角.同行栏 : []);
    for (const 卡 of 卡片) {
      const 名 = 卡?.NPC识别名;
      if (!名) continue;
      可见.add(名);
      if (!角.重要角色?.[名] && !角.路人角色?.[名]) 收录(名, null, null, 卡.简要信息);
    }
    for (const 类别 of ['重要','路人']) {
      for (const [名,人] of Object.entries(角[类别+'角色'] || {})) {
        if (可见.has(名)) 收录(名, 类别, 人?.人物档案, 人?.角色人设摘要, 人?.羁绊变更日志);
      }
    }
  };
  const 旧楼 = [];
  for (let i = (chat?.length || 0) - 1; i > 0; i--) {
    const 标记 = chat[i]?.extra;
    if (!标记?.回归存档点 || !标记.存档点死亡时间) continue;
    if (Array.isArray(标记.手机人物档案)) {
      for (const 条 of 标记.手机人物档案) if (条) 收录(条.名, 条.类别, 条.档案, 条.摘要, 条.日志);
      break;
    }
    const 死亡页 = chat[i-1], 数据 = 死亡页?.variables?.[死亡页.swipe_id ?? 0]?.stat_data;
    if (['死亡','感染转化'].includes(数据?.主角?.生命状态)) 旧楼.push(数据);
  }
  旧楼.reverse().forEach(从死亡页);
  从死亡页(当前);
  return [...记忆.values()];
}
function 插入回归标记楼层(激活cp, 死亡类型, 顶层, 回归数据, 由发送保存 = false, 手机人物档案 = []) {
  const 复位 = () => { if (顶层 && typeof 顶层 === 'object') 顶层._死亡已处理 = false; };
  try {
    const ctx = 取上下文();
    const chat = ctx?.chat;
    if (!Array.isArray(chat)) { 复位(); return; }
    const 有create = typeof createChatMessages === 'function';
    const 有add = typeof ctx?.addOneMessage === 'function';
    if (!有create && !有add) { 复位(); return; } // 旧版酒馆/接口缺失：静默降级
    // 无回归目标检查点（极端防御）不再放弃插入——用回归后顶层时间/地点兜底，保证"系统插入楼层"始终发生
    const 时间 = 激活cp?.检查点时间 || 顶层?.时间 || '';
    const 地点 = 激活cp?.地点 || 顶层?.地点 || '';
    const 死亡时间 = 顶层?.死亡回归系统?.本次死亡记录?.死亡时间 || '';
    const 死亡标签 = `${死亡类型 === '感染转化' ? '感染转化' : '死亡'}${死亡时间 ? '（' + 死亡时间 + '）' : ''}`;
    if (chat.length) {
      const 最后 = chat[chat.length - 1];
      // 防双插：仅当最后标记楼的「存档点死亡时间」非空且等于本次死亡时间才跳过（播种楼 null 绝不误拦）
      if (最后 && 最后.extra && 最后.extra.回归存档点 === true && 最后.extra.存档点死亡时间 && String(最后.extra.存档点死亡时间) === String(死亡时间)) { 复位(); return; }
    }
    const 时间线序号 = 合法线号(顶层?._派生?.时间线状态?.当前序号);
    const 已抹除序号 = 合法线号(顶层?._派生?.时间线状态?.已抹除序号);
    // 死亡楼与回溯楼分开两楼：回溯楼携带「恢复后的完整 MvuData」作为当前世界线权威（防基线覆盖）
    const 回溯数据 = 回归数据 && typeof 回归数据 === 'object'
      ? _.cloneDeep(回归数据)
      : { stat_data: { 顶层: _.cloneDeep(顶层 || {}) } };
    if (回溯数据?.stat_data?.顶层 && typeof 回溯数据.stat_data.顶层 === 'object') {
      回溯数据.stat_data.顶层._死亡已处理 = false;
      // 恢复态＝权威的已处理态（快照取自已处理楼层或开局档）：补挂「楼层已展开」标记，插楼载荷与双保险写回都要带上；
      // 否则恢复楼与其后续楼层会被 冷代码 的 补投影开局态 判成基线覆盖产物，从死前楼层回灌 敌人表/同伴机械数值。
      // 完整性前置：只有「已开局 + 有主角/角色主体」的恢复态才敢标权威（防止将来调用方传半成品被标成已处理态）。
      const 恢复态完整 = 回溯数据.stat_data.顶层.开局配置?.是否已开始 === true && !!回溯数据.stat_data.主角 && !!回溯数据.stat_data.角色;
      if (恢复态完整) {
        回溯数据.stat_data.顶层._派生 = 回溯数据.stat_data.顶层._派生 || {};
        回溯数据.stat_data.顶层._派生.楼层已展开 = true;
      }
    }
    const 文案 = `【存档点（过去）】世界回溯至 ${时间}${地点 ? '（' + 地点 + '）' : ''}。以上楼层为已抹除的死亡时间线（第${已抹除序号 ?? '未知'}时间线，${死亡标签}，你保有记忆，玛丽·安与莉耶芙为既有例外）；以下自存档点继续（第${时间线序号 ?? '未知'}时间线，当前）。`;
    const extra = { type: 'narrator', swipeable: false, 回归存档点: true, 存档点时间: 时间, 存档点地点: 地点, 存档点死亡时间: 死亡时间 || null, 时间线序号: 时间线序号 };
    if (手机人物档案.length) extra.手机人物档案 = 手机人物档案;
    if (由发送保存) {
      const context = selectLegacyReturnVisibilityWindow(chat, 激活cp, ctx.chatMetadata?.死亡回归存档);
      if (context) extra.huoxiaquReturnContext = context;
      const 样本 = ctx.chatMetadata?.死亡回归存档?.长跳样本?.['档' + 激活cp?.存档楼层号];
      if (样本) extra.huoxiaquReturnRange = 样本;
    }
    const 投影上下文 = 死亡Ledger?.readProjectionContext();
    if (投影上下文) {
      顶层._派生.回归标记楼层索引 = chat.length;
      顶层._死亡已处理 = false;
      回溯数据.stat_data.顶层._派生.回归标记楼层索引 = chat.length;
      const 标记 = {name:'SillyTavern System',is_user:false,is_system:true,mes:文案,variables:[回溯数据],extra};
      if (投影上下文.旧档回归发送时戳 !== undefined) 标记.send_date = 投影上下文.旧档回归发送时戳;
      chat.push(标记);
      return;
    }
    // —— 归属指纹（进入时捕获）与复核 ——
    // 切换判据：①聊天标识（getCurrentChatId/chatId）②取不到标识时回退 chatMetadata 对象身份
    // ③chat 数组对象身份（本项目酒馆原地 splice 复用同一数组）④目标楼身份（引用或 extra 三字段）
    const 归属聊天id = 取聊天标识(ctx);
    const 归属槽 = ctx?.chatMetadata?.死亡回归存档;
    const 前长 = chat.length;
    let 本次消息 = null;
    let 本次页 = null;
    let 告警已发 = false;
    const 告警 = (原因) => { if (告警已发) return; 告警已发 = true; try { console.warn('[死亡回归] 标记楼异步段归属复核未通过（' + 原因 + '）→ 已跳过写回与保存'); } catch (e) { /* 忽略 */ } };
    const 楼是本次标记 = (m) => {
      const e = (m && m.extra) || {};
      return e.回归存档点 === true && String(e.存档点时间 || '') === String(时间 || '') && String(e.存档点死亡时间 || '') === String(死亡时间 || '');
    };
    const 归属仍成立 = (楼号) => {
      if (!脚本在任()) return false;
      const 现 = 取上下文();
      if (!现 || 现.chatMetadata?.死亡回归存档 !== 归属槽) return false;
      const 现id = 取聊天标识(现);
      if (归属聊天id && 现id) { if (现id !== 归属聊天id) return false; }
      else if (!归属槽 || 现id !== 归属聊天id) return false; // 无标识时须能证明同一存档槽，外壳浅拷贝不改变业务归属
      if (现.chat !== chat) return false;
      if (楼号 != null) {
        const 楼 = chat[楼号];
        if (!楼) return false;
        if (楼 !== 本次消息) return false;
        if (本次页 != null && (楼.swipe_id ?? 0) !== 本次页) return false;
      }
      return true;
    };
    const 完成 = (标记id) => {
      const 认领 = (标记id != null) ? 标记id : null;
      if (!归属仍成立(认领)) { 告警('完成前归属已变化'); return; }
      if (认领 != null) 本次页 = chat[认领].swipe_id ?? 0;
      if (顶层 && typeof 顶层 === 'object') {
        顶层._派生 = 顶层._派生 || {};
        // 插入失败也明确清空索引（防陈旧的旧标记索引让守卫2 误判）
        顶层._派生.回归标记楼层索引 = 认领;
        顶层._死亡已处理 = false;
      }
      if (回溯数据?.stat_data?.顶层 && typeof 回溯数据.stat_data.顶层 === 'object') {
        回溯数据.stat_data.顶层._派生 = 回溯数据.stat_data.顶层._派生 || {};
        回溯数据.stat_data.顶层._派生.回归标记楼层索引 = 认领;
      }
      if (认领 == null || 由发送保存) return; // 标记楼已携带恢复变量，发送前插楼由外层统一保存
      if (!归属仍成立(认领)) { 告警('写回前归属复核未通过'); return; }
      // 双保险：消息已带 variables 后，再向该楼层整块写入（不触发 VARIABLE_UPDATE_ENDED），防 MagVarUpdate 基线初始化覆盖恢复态
      // 写回后轮询校验（150ms×10），确认恢复态真正落楼（开局前端 落变量 同口径）；每步先过归属复核
      try {
        if (typeof Mvu !== 'undefined' && Mvu && typeof Mvu.replaceMvuData === 'function') {
          const 变量指印 = JSON.stringify(chat[认领].variables);
          const 变量仍成立 = () => JSON.stringify(chat[认领]?.variables) === 变量指印;
          (async () => {
            if (typeof Mvu.getMvuData !== 'function') { if (归属仍成立(认领)) await Mvu.replaceMvuData(_.cloneDeep(回溯数据), { type: 'message', message_id: 认领 }); return; }
            for (let i = 0; i < 10; i++) {
              if (!归属仍成立(认领)) { 告警('写回轮询期间归属已变化'); return; }
              if (!变量仍成立()) { 告警('标记楼变量已被更新'); return; }
              try {
                await Mvu.replaceMvuData(_.cloneDeep(回溯数据), { type: 'message', message_id: 认领 });
                if (!归属仍成立(认领)) { 告警('写回期间归属已变化'); return; }
                const chk = await Mvu.getMvuData({ type: 'message', message_id: 认领 });
                if (!归属仍成立(认领)) { 告警('读回期间归属已变化'); return; }
                if (chk && _.isEqual(chk.stat_data, 回溯数据.stat_data)) break;
                告警('读回不是本次恢复态，停止旧快照重写');
                return;
              } catch (e2) { /* 重试 */ }
              await new Promise(res => setTimeout(res, 150));
            }
          })().catch(() => {});
        }
      } catch (e) { /* 忽略 */ }
      try { if (归属仍成立(认领) && ctx && typeof ctx.saveChat === 'function') Promise.resolve(ctx.saveChat()).catch(() => {}); } catch (e) { /* 忽略 */ }
    };
    if (有add) {
      // 主通道：同一同步段内「入数组 → 渲染」——宿主内部没有 await 可供切聊天插入，插入目标恒为捕获到的聊天数组
      // （真实 ST：addOneMessage 只渲染、注释要求调用方先 push；部分宿主/桩会自行 push，故此处按引用去重）
      本次消息 = { name: 'SillyTavern System', is_user: false, is_system: true, send_date: Date.now(), mes: 文案, variables: [回溯数据], extra };
      const 目标 = chat.length;
      chat.push(本次消息);
      try { ctx.addOneMessage(本次消息); } catch (e) { try { console.warn('[死亡回归] 标记楼渲染失败（数据层已插入）：' + String((e && e.message) || e)); } catch (e2) { /* 忽略 */ } }
      for (let k = chat.length - 1; k > 目标; k--) { if (chat[k] === 本次消息) chat.splice(k, 1); }
      完成(chat[目标] === 本次消息 ? 目标 : null);
    } else {
      // 回退通道：TH createChatMessages（宿主内部 await 后才 splice）——只认领已落在本聊天的插入，认不到就不写回、不保存
      try {
        return Promise.resolve(createChatMessages([{ role: 'system', message: 文案, is_hidden: true, data: _.cloneDeep(回溯数据), extra }], { insert_at: 'end', refresh: 'affected' }))
          .then(() => {
            if (typeof 脚本在任 === 'function' && !脚本在任()) return;
            let 认到 = null;
            for (let i = chat.length - 1; i >= 前长; i--) { if (chat[i] === 本次消息 || 楼是本次标记(chat[i])) { 认到 = i; break; } }
            if (!归属仍成立()) { 告警('插入完成时归属已变化'); return; }
            if (认到 != null) 本次消息 = chat[认到];
            完成(认到);
            if (认到 == null) 告警('插入未落在本聊天（宿主 splice 目标可能已切换）');
          })
          .catch(() => {
            if (typeof 脚本在任 === 'function' && !脚本在任()) return;
            完成(null);
          });
      } catch (e) { 完成(null); }
    }
  } catch (e) { 复位(); }
}
// --- 检查点初始化（队列全空：以开局快照重建初始档，恢复至最终回溯终点）---
// 晚加载兜底：开局时存读档缺席 → 从未落过「开局快照」→ 本函数以「当前全量状态」建档。
//   那份档不是开局基线（玩家没在那里存过档），因此**不得**把时间覆写成最终回溯终点——
//   否则会出现「后期装备 + 开局时间」的自相矛盾世界线（时间线与装备对不上）。
//   兜底档：时间＝建档时的当前时间（队列时间/快照时间/回归时间三者一致），备注标注它不是开局基线。
//   当前时间缺失/不可解析时**不做**兜底建档（不伪造固定开局时间），保留下一轮重试机会并告警。
function 检查点初始化(变量, 数据) {
  if (检查点在途()) { console.warn("[死亡回归] 检查点初始化：检查点在途，保留重试"); return false; }
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || {};
  const 回归 = 顶层.死亡回归系统;
  if (!回归) return;
  if (合法下标(回归.当前激活存档下标) == null) return false;
  if (Array.isArray(回归.检查点队列) && 回归.检查点队列.some(q => !!q)) return;
  const 块 = 取后端(变量);
  // 首次初始化：记录开局全量状态；★已开局时若既有快照仍是「展开前」记录（开局配置未开始）→ 一律以当前全量状态重记。
  // 旧快照不含开局展开结果（难度/路线/性别/出生地/初始物品），拿它建初始档会让死亡回归清空开局物品。
  const 已开局 = 数据?.顶层?.开局配置?.是否已开始 === true;
  const 旧快照已开局 = 块.开局快照?.顶层?.开局配置?.是否已开始 === true;
  const 无开局基线 = !块.开局快照;
  if (!有效恢复快照(块.开局快照)) {
    if (!有效恢复快照(数据)) return false;
    块.开局快照 = _.cloneDeep(数据);
  } // ★晚加载兜底标记：从未落过开局快照 → 下面这份是「按当前状态」建的，不是开局基线
  if (无开局基线 && !时间可解析(顶层.时间)) {
    // 不落 开局快照（否则下一轮会走正常路径、把时间改写成终点）→ 保留可重试机会
    console.warn('[死亡回归] 无开局快照且当前时间缺失/不可解析，跳过初始档兜底建档（保留重试）：', 顶层.时间);
    return;
  }
  if (!块.开局快照 || (已开局 && !旧快照已开局)) 块.开局快照 = _.cloneDeep(数据);
  const 快照 = 块.开局快照 ? _.cloneDeep(块.开局快照) : _.cloneDeep(数据);
  if (!快照.顶层) 快照.顶层 = {};
  // 有真正的开局快照（正常路径）：初始档时间＝最终回溯终点（原行为）。
  // 晚加载兜底：保留建档时的当前时间（不伪造终点）。
  if (无开局基线) 快照.顶层.时间 = 顶层.时间;
  else 快照.顶层.时间 = 回归.最终回溯终点 || 最终回溯终点;
  快照.主角 = 快照.主角 || {};
  快照.主角.生命状态 = '存活';
  快照.主角.死亡次数 = 0;
  快照.顶层.死亡回归系统 = null; // 初始档快照不带回归系统自身字段（恢复时以当前为准）
  快照.顶层.跳跃时间 = null;
  const 楼层号 = 写入存档楼层(变量, 快照);
  if (合法档号(楼层号) == null) return false;
  回归.检查点队列 = checkpointQueue([{
    检查点时间: 快照.顶层.时间,
    存档楼层号: 楼层号,
    剧情阶段标记: 快照.顶层._派生?.剧情阶段 || '',
    地点: 快照.顶层.地点 || '',
    场景摘要: 提取场景摘要(快照.顶层, 快照.主角),
    // 备注供小手机「存档回执弹窗」判定用：初始档（含晚加载兜底）都不算存档，不提示。
    // ★同一判据的另一处实现：_小手机.js 是初始档备注()——改这里的文案必须同批改那一处。
    备注: 无开局基线 ? '初始档（晚加载兜底）' : '初始档',
  }]);
  retainReturnedCheckpointNumbers(回归);
  回归.当前激活存档下标 = 0;
  回归.连续死亡窗口截止时间 = null;
  同步会话持久块(变量, 数据); // 初始档建立即同步（激活 0 + 窗口 null）
}

// --- 重复应用已处理死亡时的轻量恢复（防死态滞留：删除最新标记楼后同楼重roll 等）---
function 回归重复跳过(数据, 回归) {
  try {
    const 主角 = 数据.主角 || (数据.主角 = {});
    if (主角.生命状态 && 主角.生命状态 !== '存活' && (Number(回归?.本次死亡记录?.本次轮回次数) || 0) > 0) {
      主角.生命状态 = '存活';
      回归.是否触发回归 = false;
      回归.回归中 = false;
      if (数据.顶层) 数据.顶层._死亡已处理 = false;
    }
  } catch (e) { /* 忽略 */ }
}

function 读取旧档前序状态(chat, index) {
  for (let i = index - 1; i >= 0; i--) {
    const row = chat[i];
    const marker = row?.extra?.回归存档点 === true;
    if (!row || (row.is_system === true && !marker)) continue;
    const state = row.variables?.[row.swipe_id ?? 0]?.stat_data;
    if (合法线号(state?.主角?.死亡次数) != null) return state;
    if (marker) break;
  }
  return null;
}

// --- 死亡回归机械结算 + 全量恢复（死亡回归系统唯一处理入口）---
function 死亡回归投影(变量, 数据, 由发送保存 = false, 本轮申报 = 0) {
  if (!脚本在任() || 回归计算事务 || !['死亡', '感染转化'].includes(数据?.主角?.生命状态)) return;
  const ctx = 取上下文(), chat = ctx?.chat, id = 取聊天标识(ctx), 元 = ctx?.chatMetadata;
  const 原槽 = 元 ? 元.死亡回归存档 : 变量.死亡回归存档;
  const 原快 = 原槽?.快照;
  const 楼页 = Array.isArray(chat) ? chat.map(楼 => ({ 楼, 页: 楼?.swipe_id ?? 0, 变量: 楼?.variables, 值: 楼?.variables?.[楼?.swipe_id ?? 0] })) : [];
  const 数据串 = JSON.stringify(数据), 变量串 = JSON.stringify(变量), 槽串 = JSON.stringify(原槽);
  const 仍有效 = () => {
    const 现 = 取上下文();
    if (!脚本在任() || 现?.chat !== chat || 取聊天标识(现) !== id || 现?.chatMetadata !== 元) return false;
    if ((元 ? 元.死亡回归存档 : 变量.死亡回归存档) !== 原槽 || 原槽?.快照 !== 原快) return false;
    if (Array.isArray(chat) && (chat.length !== 楼页.length || 楼页.some((x, i) => chat[i] !== x.楼 || (chat[i]?.swipe_id ?? 0) !== x.页 || chat[i]?.variables !== x.变量 || chat[i]?.variables?.[x.页] !== x.值))) return false;
    return JSON.stringify(数据) === 数据串 && JSON.stringify(变量) === 变量串 && JSON.stringify(原槽) === 槽串;
  };
  let 果, 待变量, 待数据, 待槽;
  try {
    待变量 = _.cloneDeep(变量); 待数据 = _.cloneDeep(数据); 待变量.stat_data = 待数据;
    待槽 = _.cloneDeep(原槽 || { 快照: {}, 计数: 0, 开局快照: null });
    if (由发送保存 && Array.isArray(chat)) {
      const 前序 = 读取旧档前序状态(chat, chat.length - 1);
      const 前序死次 = 合法线号(前序?.主角?.死亡次数);
      if (前序死次 != null) 待数据.主角.死亡次数 = 前序死次;
    } else {
      const 持久死次 = 合法线号(原槽?.死亡次数);
      if (合法线号(待数据.主角.死亡次数) === 0 && 持久死次 != null && 持久死次 > 0) 待数据.主角.死亡次数 = 持久死次;
    }
    回归计算事务 = { 变量: 待变量, 槽: 待槽, 原生: 由发送保存 || !元?.deathReturnLedger };
    果 = 死亡回归计算(待变量, 待数据, 本轮申报);
  } catch (e) {
    console.warn('[死亡回归] 副本计算失败，保留死态与重试：' + String(e?.message || e));
    throw e;
  } finally { 回归计算事务 = null; }
  if (!果?.已完成 && !果?.已重复) return;
  const 手机人物档案 = 果.已完成 ? 留存手机人物档案(chat, 数据) : [];
  if (!仍有效()) { console.warn('[死亡回归] 提交前归属或内容已变化，放弃旧续体'); return; }
  // 普通数据的同步提交；敌意 getter/Proxy 与外部桥副作用不在原子承诺内。
  if (原槽) 检查点同步叶(原槽, 待槽);
  else if (元) 元.死亡回归存档 = 待槽;
  else 变量.死亡回归存档 = 待槽;
  检查点同步叶(数据, 待数据);
  if (果.已重复) return;
  const 提交槽 = 原槽 || 待槽, 提交快 = 提交槽.快照;
  const 提交归属有效 = (容许标记 = false) => {
    const 现 = 取上下文();
    if (!脚本在任() || 现?.chat !== chat || 取聊天标识(现) !== id || 现?.chatMetadata !== 元
        || (元 ? 元.死亡回归存档 : 变量.死亡回归存档) !== 提交槽 || 提交槽.快照 !== 提交快) return false;
    if (!Array.isArray(chat)) return true;
    if (楼页.some((x, i) => chat[i] !== x.楼 || (chat[i]?.swipe_id ?? 0) !== x.页 || chat[i]?.variables !== x.变量 || chat[i]?.variables?.[x.页] !== x.值)) return false;
    return chat.length === 楼页.length || (容许标记 && chat.length === 楼页.length + 1 && chat[楼页.length]?.extra?.回归存档点 === true);
  };
  const 签名投影 = Boolean(死亡Ledger?.readProjectionContext() && !由发送保存 && 元?.deathReturnLedger);
  if (签名投影) {
    // Existing derivation functions write the supplied tree and read achievement state.
    // Missing state is the real read-only provider's empty unlocked set.
    const 取成就 = 取共享接口('取已解锁集快照');
    const 成就前像 = JSON.stringify(元);
    if (元?.成就状态 !== undefined && !普通对象(元.成就状态) ||
        ['重算派生', '成就同步派生'].some(名 => typeof 取共享接口(名) !== 'function') || typeof 取成就 !== 'function')
      throw Error('restore-derived-source-unavailable');
    const 成就集 = 取成就();
    if (!普通对象(成就集) || JSON.stringify(成就集) !== JSON.stringify(元.成就状态 ?? {}) || JSON.stringify(元) !== 成就前像)
      throw Error('restore-derived-readonly-source-unproven');
  }
  for (const 名 of ['重算派生', '成就同步派生']) {
    if (!提交归属有效()) { console.warn('[死亡回归] 已提交后归属变化，停止派生桥与保存'); return; }
    try {
      const 桥 = 取共享接口(名);
      if (typeof 桥 === 'function' && 提交归属有效()) 桥.call(globalThis, 数据);
    } catch (e) { if (签名投影) throw e; console.warn('[死亡回归] 派生桥失败：' + String(e?.message || e)); }
    if (!提交归属有效()) { console.warn('[死亡回归] 派生桥后归属变化，停止后续外部动作'); return; }
  }
  if (!提交归属有效()) return;
  if (死亡Ledger?.readProjectionContext()) 死亡Ledger.readProjectionContext().__ledgerRestoreSlot = 果.激活cp?.存档楼层号;
  const insertion = 插入回归标记楼层(果.激活cp, 果.死亡类型, 数据.顶层, 变量, 由发送保存, 手机人物档案);
  if (由发送保存) return insertion;
  if (insertion?.then) return insertion.then(() => { if (提交归属有效(true)) 安全保存聊天(); });
  if (提交归属有效(true)) 安全保存聊天();
}
function 死亡回归计算(变量, 数据, 本轮申报 = 0) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  const 回归 = 顶层.死亡回归系统;
  if (!回归) return;
  // 开局未定闸：顶层.开局配置未写（未开局）或已写出但尚未确认开始，一律不触发回归
  if (!顶层.开局配置 || 顶层.开局配置.是否已开始 !== true) return;
  const 死亡记录 = 回归.本次死亡记录 || null;
  // 触发源唯一＝主角.生命状态（变量更新规则口径）：死亡 / 感染转化 结算回归；
  // 仅写 本次死亡记录 而生命状态仍为"存活"时不结算——记录是叙事快照，不是触发信号；
  // 死亡但记录缺失（本轮解析助手漏写）照常结算，死因/地点留给下方兜底。
  if (主角.生命状态 !== '死亡' && 主角.生命状态 !== '感染转化') return;
  if (合法下标(回归.当前激活存档下标) == null) throw Error('激活下标不可证'); // 不在此处复位 _死亡已处理：由 插入回归标记楼层 完成/失败后统一复位（防插入完成前二次回归）
  // —— 防重复结算守卫（重roll 死亡楼层 / 解析助手对同一死亡消息重复应用更新时会再次触发 VARIABLE_UPDATE_ENDED）——
  let ctx = null;
  try {
    ctx = (typeof getContext === 'function' && 死亡Ledger上下文())
      || (typeof SillyTavern === 'object' && SillyTavern.getContext && SillyTavern.getContext());
  } catch (e) { ctx = null; }
  const chat = Array.isArray(ctx?.chat) ? ctx.chat : null;
  const 有楼层 = !!chat && (typeof ctx?.addOneMessage === 'function' || typeof createChatMessages === 'function');
  // 守卫1 楼层锚点：最后楼层若是本脚本插入的"回归存档点"标记，说明其上方死亡已处理过，跳过（新死亡楼层必然排在标记之后）
  if (有楼层 && chat.length) {
    const 末 = chat[chat.length - 1];
    if (末?.extra?.回归存档点 === true) { 回归重复跳过(数据, 回归); return { 已重复: true }; }
    // 末楼非标记楼时继续走守卫2（同死标记 + 楼层锚点双重判据）
  }
  // 守卫2 死亡时间：同一次死亡（同死亡时刻）只结算一次。
  // - 无楼层能力（旧版酒馆）时退化为纯时间比较（重roll 的更新携带同一死亡时间）；
  // - 有楼层能力时：标记索引为 null（首次结算/标记楼层丢失）→ 放行；标记之后已出现新楼层 = 新死亡 → 放行；
  // 标记之后无新楼层 → 仅在"连续死亡窗口有效"（时间循环重演同刻死亡/10 分钟窗口内再次死亡）时放行（可级联回溯）
  // 否则视为已处理过的重复应用 → 跳过（防重复结算）。
  if (回归.本次死亡记录?.死亡时间 && 回归.本次死亡记录.死亡时间 === 顶层.时间) {
    // 判别（删标记楼）：标记楼被删除后绝对下标会失准，改为"同死标记内容 + 索引指向校验"。
    // 标记之后已有新楼层 → 新死亡（时间循环重演同刻/窗口级联）放行；
    // 无同死标记且索引丢失/越界 → 视为已处理过（标记被删且无新楼）→ 跳过并轻量恢复存活性；
    // 索引指向真实标记（不同死亡时刻）→ 之后有新楼=新死亡放行。
    const 轮回 = Number(回归.本次死亡记录?.本次轮回次数) || 0;
    if (!有楼层) {
      if (轮回 > 0) { console.warn('[死亡回归] 同时刻死亡无楼层证据，保留死态'); return; }
    } else {
      const 同死 = [];
      for (let i = 0; i < chat.length; i++) {
        const m = chat[i];
        if (m?.extra?.回归存档点 === true && String(m.extra.存档点死亡时间) === String(顶层.时间)) 同死.push(i);
      }
      const 索引 = 顶层._派生?.回归标记楼层索引;
      const 安全索引 = 合法线号(索引);
      const 索引指向标记 = 安全索引 != null && 安全索引 < chat.length && chat[安全索引]?.extra?.回归存档点 === true;
      if (同死.length) {
        const 末 = 同死[同死.length - 1];
        if (chat.length - 1 <= 末) { 回归重复跳过(数据, 回归); return { 已重复: true }; }
        // 同死标记之后已有新楼层 → 时间循环重演同刻死亡，放行
      } else if (轮回 > 0) {
        if (索引指向标记) {
          if (chat.length - 1 <= Number(索引)) { 回归重复跳过(数据, 回归); return { 已重复: true }; }
        } else if (安全索引 == null || 安全索引 >= chat.length) {
          console.warn('[死亡回归] 同时刻死亡缺少可核楼层锚点，保留死态，不宣称重复回归');
          return;
        } else {
          // 标记被删除、合法新楼占位不能证明重复，允许当前死亡继续。

        }
      }
    }
  }
  // 回归前的可靠旧线号（内部唯一身份基准，三态）：必须在**恢复之前**捕获——应用快照恢复会把 顶层 换成快照副本。
  // ① 时间线状态整体缺失或显式 null ＝从未回归过的正常初线 → 1（冷代码/手机目击链同口径）；
  // ② 普通对象但缺 当前序号 键 → 1（schema 默认值，同样是初线）；
  // ③ 键在但号不可证（显式 null/布尔/空串/小数/负数/超精度）→ null（未知；绝不用留存标记冒充旧线，也不推断抹除号）；
  // ④ 非法状态形状（字符串/数字/布尔/数组等）→ null（**不当初线**：形状非法 ≠ 从未回归）。
  // 初线旧号按 1 捕获、首次回归分配 >1 的新号，否则保留下来的初线目击会在时间推进后重新被当成「当前线」。
  const 旧线号 = 死亡读线三态(顶层._派生 ? 顶层._派生.时间线状态 : undefined);
  // ② 分配水位（只服务「新号不得与保留的脚本标记同号」）：只扫**实际跨回归保留**且参与同线判定的脚本标记。
  //   保留项对照（以 应用快照恢复 的 保留 表为准）：保留＝顶层._派生.主角目击记录（记录时线/证据记录 读口）、
  //   顶层._派生.手机账本待提交（恢复时显式从当前数据搬运，快照旧账本不复活）；chatMetadata 天然保留＝
  //   小手机_羁绊基线.线号/键线号（键级门控）、现场块状态.相遇[].线、小手机_回归锚点.时间线序号。
  //   不参与（随快照恢复，读它只会抬高无谓水位）：角色.登场人物卡片._身份（不在 保留 表）、敌人.人类敌人档案 及其
  //   来源记录.时间线序号、拍照相册、同行档案；日志条目只有布尔「已抹除时间线」。
  const 可核上界 = (() => {
    let 上 = null;
    const 取 = (v) => { const n = 合法线号(v); if (n != null && (上 == null || n > 上)) 上 = n; };
    const 记 = 顶层._派生?.主角目击记录;
    if (Array.isArray(记)) for (const x of 记) 取(x && x.证据时间线序号);
    const 账 = 顶层._派生?.手机账本待提交;
    if (账 && typeof 账 === 'object') 取(账.时间线序号);
    try {
      const ctx = (typeof getContext === 'function' && 死亡Ledger上下文())
        || (typeof SillyTavern === 'object' && SillyTavern.getContext && SillyTavern.getContext());
      const 元 = (ctx && ctx.chatMetadata) || null;
      if (元 && typeof 元 === 'object') {
        const 基 = 元['小手机_羁绊基线'];
        if (基 && typeof 基 === 'object') {
          取(基.线号);
          const 表 = 基.键线号;
          if (表 && typeof 表 === 'object') for (const k of Object.keys(表)) 取(表[k]);
        }
        const 块 = 元['现场块状态'];
        const 遇 = 块 && typeof 块 === 'object' ? 块.相遇 : null;
        if (遇 && typeof 遇 === 'object') for (const k of Object.keys(遇)) { const e = 遇[k]; if (e && typeof e === 'object') 取(e.线); }
        const 锚 = 元['小手机_回归锚点'];
        if (锚 && typeof 锚 === 'object') 取(锚.时间线序号);
      }
    } catch (e) { /* chatMetadata 不可得：只按 stat_data 标记判定 */ }
    // ③ 快照恢复侧（回归后**实际出现**的标记）：档位快照里的同类线号标记会随 应用快照恢复 回到结果里，
    //    必须与保留标记同批纳入水位——扫的是**将被恢复的快照**，不是将被替换掉的当前卡/当前敌档。
    //    路径对照（应用快照恢复）：顶层 整棵换快照 ⇒ 顶层._派生.敌人遭遇证据/敌人证据铸造轮、
    //    敌人.人类敌人档案（来源记录）、角色.登场人物卡片（_身份 里的线号）都会回来；
    //    而 主角目击记录/手机账本待提交 由保留项与账本搬运接管（快照副本不生效）⇒ 已在 ② 侧单独扫描。
    //    级联可能选中任一槽，故逐槽只读扫描（只读存档楼层 不创建键、不落盘；取不到即跳过）。
    const 取快照标记 = (快) => {
      if (!快 || typeof 快 !== 'object') return;
      const 派2 = 快.顶层 && typeof 快.顶层 === 'object' ? 快.顶层._派生 : null;
      if (派2 && typeof 派2 === 'object') {
        if (Array.isArray(派2.敌人遭遇证据)) for (const x of 派2.敌人遭遇证据) { if (x && typeof x === 'object') 取(x.时间线序号); }
        if (派2.敌人证据铸造轮 && typeof 派2.敌人证据铸造轮 === 'object') 取(派2.敌人证据铸造轮.线);
      }
      const 档 = 快.敌人 && typeof 快.敌人 === 'object' ? 快.敌人.人类敌人档案 : null;
      if (档 && typeof 档 === 'object' && !Array.isArray(档)) {
        for (const k of Object.keys(档)) {
          const 源 = 档[k] && typeof 档[k] === 'object' ? 档[k].来源记录 : null;
          if (源 && typeof 源 === 'object' && !Array.isArray(源)) for (const f of Object.keys(源)) { const r = 源[f]; if (r && typeof r === 'object') 取(r.时间线序号); }
        }
      }
      const 卡 = 快.角色 && typeof 快.角色 === 'object' ? 快.角色.登场人物卡片 : null;
      if (Array.isArray(卡)) {
        for (const c of 卡) {
          const m = String((c && c._身份) || '').trim().match(/^[CB]([0-9]+)H/); // 线号编进身份形；X ＝ 未知，不计
          if (m) 取(m[1]);
        }
      }
    };
    const 队列2 = 顶层.死亡回归系统 && Array.isArray(顶层.死亡回归系统.检查点队列) ? 顶层.死亡回归系统.检查点队列 : [];
    for (const 槽 of 队列2) {
      const 号 = 槽 && typeof 槽 === 'object' ? 槽.存档楼层号 : null;
      if (号 == null) continue;
      取快照标记(只读存档楼层(变量, 号));
    }
    return 上;
  })();
  // 正常初线与标记上界分开：缺状态且**无矛盾留存**＝初线 1；但初线若存在更高（可证）的留存标记，
  // 分配水位取二者较大值，保证新号不与任何保留的脚本标记同号（例如状态被清空而账本仍标 7）。
  const 分配水位 = (旧线号 != null || 可核上界 != null) ? Math.max(旧线号 == null ? 0 : 旧线号, 可核上界 == null ? 0 : 可核上界) : null;
  // —— 分配安全闸：必须在**本轮任何副作用之前**（本点之上只有只读判定；快照恢复 / 窗口级联 / 队列自检 / 释放存档楼层 /
  //    扣精神 / 加死亡次数 / 写死亡日志 / 同步会话持久块 / 插楼 全在其后）——
  //    水位已达安全整数上限时 +1 不再可区分（等于发重复号）。此时既不能写坏号，也不能「照常复活、只跳过时间线赋值」
  //    （那是半回归：世界已倒流却复用旧号）。中止＝抛出既有异常通道（事件层记录），本轮原数据/检查点/外部账本零改动；
  //    _死亡已处理 不复位、回归标志不置位，修正保留标记后可重试。
  if (分配水位 != null && !Number.isSafeInteger(分配水位 + 1)) {
    try { console.error('[死亡回归] 时间线号无法安全分配（可证旧号=' + String(旧线号) + '，分配水位=' + String(分配水位) + '，安全上限=' + String(Number.MAX_SAFE_INTEGER) + '）⇒ 本次回归中止：数据/检查点/外部账本零改动'); } catch (e) { /* 忽略 */ }
    throw new Error('[死亡回归] 时间线号无法安全分配（分配水位=' + String(分配水位) + '）⇒ 本次回归中止，未修改任何数据');
  }
  if (顶层._死亡已处理) return;
  const 死次 = 合法线号(主角.死亡次数 ?? 0);
  if (死次 == null || 死次 >= Number.MAX_SAFE_INTEGER) throw Error('死亡次数不可安全递增');
  const 本轮次数 = Number.isSafeInteger(本轮申报) && 本轮申报 > 1 && Number.isSafeInteger(死次 + 本轮申报) ? 本轮申报 : 1;
  顶层._死亡已处理 = true;
  回归.是否触发回归 = true;
  回归.回归中 = true;

  // 捕获死亡时刻信息（恢复前）：死亡时间/地点/类型 + 叙事字段（AI 在本事件已写入直接死因/致伤来源）
  // 优先取 死亡记录.死亡时间/地点（解析助手如实记录死亡时刻）；脚本兜底 顶层.时间/地点
  // （旧规则下解析助手可能已把 顶层.时间 重置回检查点，若用它会记错死亡时刻）
  const 上轮死时 = 顶层._派生?.时间线状态?.上次死亡时间 || null;
  let 死亡时间 = (死亡记录 && 死亡记录.死亡时间) || 顶层.时间;
  // ★R3：记录/日志/记忆属记忆型可保留；但死亡时间会驱动时间回滚与连续死亡窗口（影响推进）→ 旧记录时刻=上一时间线死亡时刻且当前楼层时间已前进时改取当前楼层时间
  if (上轮死时 && 顶层.时间 && String(死亡时间) === String(上轮死时) && String(顶层.时间) !== String(上轮死时)) 死亡时间 = 顶层.时间;
  if (!时间可解析(死亡时间)) 死亡时间 = 顶层.时间;
  if (!时间可解析(死亡时间)) throw Error('死亡时刻不可证');
  // ②：能走到本结算层=守卫2 已放行(第一次死亡 或 标记楼之后出现新楼层=新死亡)。
  // 旧「本次死亡记录」会被基线/投影带到新楼层，其中 死亡地点 是只读字段(解析助手不可写旧值)
  // 若继续优先读旧记录.死亡地点，第二次及以后死亡会一直沿用第一次死亡地点(便利店死亡记成“龙乃中学大门”)。
  // 改为：本次死亡楼层 顶层.地点 优先；仅当前楼层无地点时回退旧记录/空串。
  const 死亡地点 = 顶层.地点 || (死亡记录 && 死亡记录.死亡地点) || '';
  const 死亡类型 = 主角.生命状态 === '感染转化' ? '感染转化' : '死亡';
  const 旧记录 = 回归.本次死亡记录 || {};
  const 直接死因 = 旧记录.直接死因 || '';
  const 致伤来源 = 旧记录.致伤来源 || null;


  // 首次包围真实交付后的首次死亡固定收网时刻；后续死亡与回归均不得重置。
  const 围 = 顶层._派生?.$剧情通知?.决战重围;
  const 首围周期 = JSON.stringify([顶层._派生?.时间线状态?.当前序号, String(顶层.童话事件?.决战重围基准 || '')]);
  if (顶层.童话事件?.阶段 === '决战' && !顶层.童话事件.决战重围死亡锚 && 顶层.童话事件.决战重围基准 && 围?.周期 === 首围周期 &&
      (顶层._派生.$剧情通知.事件 || []).some(e => e?.身份 === 围.认领 && e.已交付 === true) && Number.isFinite(new Date(死亡时间).getTime())) {
    顶层.童话事件.决战重围死亡锚 = 死亡时间;
  }

  // 步骤2：窗口状态检查（优先级最高）
  窗口状态检查(变量, 数据, 死亡时间);
  // 步骤3：窗口内死亡 → 向更旧档位级联回溯
  let 是否连续死亡 = !!回归.连续死亡窗口截止时间 && new Date(死亡时间) <= new Date(回归.连续死亡窗口截止时间);
  if (是否连续死亡) {
    let 新下标 = 合法下标(回归.当前激活存档下标);
    for (let i = 新下标 + 1; i < CHECKPOINT_CAPACITY; i++) { if ((回归.检查点队列 || [])[i]) { 新下标 = i; break; } }
    回归.当前激活存档下标 = 新下标;
  }
  // 步骤4：队列自检与修复 → 读取激活检查点快照并全量恢复（保留项除外）
  队列自检(变量, 数据);
  let idx = 合法下标(回归.当前激活存档下标);
  let cp = (回归.检查点队列 || [])[idx];
  // 防御性级联：激活槽楼层读取失败（自检后竞态删除/隐藏）→ 向后找下一个可读槽；全部失效 → 清空队列重建初始档
  if (cp && !读取存档楼层(变量, cp.存档楼层号)) {
    const 队列 = 回归.检查点队列 || [];
    let 找到 = false;
    for (let i = idx + 1; i < CHECKPOINT_CAPACITY; i++) { if (队列[i] && 读取存档楼层(变量, 队列[i].存档楼层号)) { idx = i; 回归.当前激活存档下标 = i; 找到 = true; break; } }
    if (!找到) {
      (回归.检查点队列 || []).forEach(q => { if (q) 释放存档楼层(变量, q.存档楼层号); });
      回归.检查点队列 = checkpointQueue();
      检查点初始化(变量, 数据);
      idx = 合法下标(回归.当前激活存档下标);
    }
    cp = (回归.检查点队列 || [])[idx];
  }
  if (!cp) throw Error('无有效检查点，保留死态');
  let 激活快照 = null;
  if (cp) {
    const 快照 = 读取存档楼层(变量, cp.存档楼层号);
    激活快照 = 快照;
    if (!有效恢复快照(快照, cp.检查点时间)) throw Error('激活快照校验失败');
    应用快照恢复(数据, 快照);
  }
  // 步骤4.5：给「被抹除区间」的日志打稳定时间线归属（按实际激活检查点快照做多重集核对，只标 true、从不洗白）
  标记被抹除日志(数据, 激活快照);
  // 恢复后重新取引用（应用快照恢复已替换 数据.顶层/主角/角色/敌人）
  let 顶层新 = 数据.顶层 || (数据.顶层 = {});
  let 主角新 = 数据.主角 || (数据.主角 = {});
  let 回归新 = 顶层新.死亡回归系统 || (顶层新.死亡回归系统 = {});
  retainReturnedCheckpointNumbers(回归新, [...(回归.已回溯存档 || []), cp.存档楼层号]);
  // 步骤5~7：生命状态 / 精神 / 死亡次数（在恢复后的数据上进行）
  主角新.生命状态 = '存活';
  const 每次消耗值 = Number(回归新?.每次回归精神消耗);
  const 每次回归消耗 = Number.isFinite(每次消耗值) && 每次消耗值 >= 0 ? 每次消耗值 : 5;
  const 单次精神消耗 = 每次回归消耗 * (1 - Math.max(0, Math.min(100, 成就percent(顶层新.成就系统?.成就库, '主角.回归精神消耗减免'))) / 100);
  主角新.精神 = Math.max(0, (主角新.精神 ?? 0) - 单次精神消耗 * 本轮次数);
  主角新.死亡次数 = 死次 + 本轮次数;
  // 步骤8：写入本次死亡记录
  回归新.本次死亡记录 = {
    死亡时间, 死亡地点, 死亡类型,
    直接死因: 直接死因 || '', 致伤来源, 是否连续死亡,
    本次轮回次数: 主角新.死亡次数,
  };
  // 步骤9：废土日志新增"死亡回归"类型条目（关联死亡记录快照 + 回归目标检查点）
  写死亡日志(数据, 回归新.本次死亡记录, (回归新.检查点队列 || [])[合法下标(回归新.当前激活存档下标)] || null, 本轮次数);
  // 步骤10：连续死亡窗口截止时间 = 本次死亡记录.死亡时间 + 10 分钟（锚定死亡时刻）
  回归新.连续死亡窗口截止时间 = 格式化(new Date(死亡时间).getTime() + 10 * 60000);
  // 持久化会话字段（死亡次数/窗口/激活下标 → chatMetadata 块，防新楼基线归零）：单一出口
  同步会话持久块(变量, 数据);
  // 步骤10.5：回归记忆提示（注入上下文：存档时记录的楼层场景 + 本次死亡信息，供主叙事 AI 衔接主角记忆）
  const 激活cp = (回归新.检查点队列 || [])[合法下标(回归新.当前激活存档下标)];
  const 摘要 = 激活cp?.场景摘要 || 提取场景摘要(顶层新, 主角新);
  const 轮回次数 = 主角新.死亡次数 ?? 0;
  顶层新._派生 = 顶层新._派生 || {};
  // 时间线编号（内部唯一身份，与「死亡次数」分离）：以回归**前**捕获的可靠旧线号为基准单调递增，
  // 有可证水位时，一次恢复只分配一条新线。旧线与留存标记均不可核时沿用至少从 2 起算的退路。
  const 新线号候选 = 分配水位 == null ? Math.max(2, 死次 + 1) : 分配水位 + 1;
  // 分配安全已由入口闸保证（水位和旧次数都可安全递增）。
  // 此处保留一条不可达的末道防线：真越界则宁可不写时间线状态并留告警，也绝不写坏号/重复号。
  if (Number.isSafeInteger(新线号候选) && (分配水位 == null || 新线号候选 > 分配水位)) {
    // 已抹除号＝确切旧号；旧号不可证时为 null（未知），不把最大留存标记冒充本轮旧线
    const 抹除号 = 旧线号 != null ? 旧线号 : null;
    顶层新._派生.时间线状态 = { 当前序号: 新线号候选, 已抹除序号: 抹除号, 回归锚点时间: (激活cp?.检查点时间 || null), 上次死亡时间: 死亡时间 || null };
  } else {
    try { console.warn('[死亡回归] 时间线号无法安全分配（可证旧号=' + String(旧线号) + '，分配水位=' + String(分配水位) + '）⇒ 本轮不更新 时间线状态，保留现值'); } catch (e) { /* 忽略 */ }
  }
  // 主角跨轮回记忆（保留项：求生指北/废土日志/成就/童话事件/莉耶芙/死亡次数；照片随快照恢复）
  const 手机保 = 顶层新.小手机 || {};
  const 记忆段 = [];
  const 图鉴计 = (手机保.求生指北?.特殊感染者图鉴?.filter?.(x => x?.解锁时间)?.length || 0) + (手机保.求生指北?.感染演化图鉴?.filter?.(x => x?.解锁时间)?.length || 0) + (手机保.求生指北?.感染者情报?.filter?.(x => x?.解锁时间)?.length || 0) + (手机保.求生指北?.殃尘传播途径?.filter?.(x => x?.解锁时间)?.length || 0);
  if (图鉴计) 记忆段.push(`图鉴已解锁 ${图鉴计} 条`);
  if (Array.isArray(手机保?.废土日志?.日志条目) && 手机保.废土日志.日志条目.length) 记忆段.push(`废土日志 ${手机保.废土日志.日志条目.length} 条`);
  const 桥已解锁 = 取共享接口('已解锁成就列表');
  const 成就数 = (顶层新?._派生?.已解锁成就列表?.length) || ((typeof 桥已解锁 === 'function') ? ((桥已解锁.call(globalThis, 顶层新) || []).length) : 0);
  if (成就数) 记忆段.push(`成就已解锁 ${成就数} 个`);
  if (顶层新.童话事件?.阶段 && 顶层新.童话事件.阶段 !== '未触发') 记忆段.push(`童话事件：${顶层新.童话事件.阶段}`);
  if (数据.角色?.重要角色?.['莉耶芙']?.角色羁绊) 记忆段.push(`莉耶芙羁绊：${数据.角色.重要角色['莉耶芙'].角色羁绊}`);
  记忆段.push(`死亡次数：${轮回次数}`);
  顶层新._派生.回归记忆提示 = [
    '【回归记忆】主角记得旧线。除玛丽·安与莉耶芙外，其他人不知道旧线经历。',
    '【旧线记忆】' + (旧线号 ? '第' + 旧线号 + '时间线，' : '') + 死亡时间 + (死亡地点 ? '，' + 死亡地点 : '') + '，' + 死亡类型 +
      (直接死因 ? '，' + 直接死因 : '') + (本轮次数 > 1 ? '。当轮共死亡' + 本轮次数 + '次' : '') + '。存档之后到这次死亡的行动已失效。',
    '【回溯时刻】' + (激活cp?.检查点时间 || 顶层新.时间) + '，' + (激活cp?.地点 || 顶层新.地点) + '。',
    '【当前事实】第' + 顶层新._派生.时间线状态.当前序号 + '时间线。回溯后已经发生的事继续有效。按本轮玩家输入从最新情景接着写。',
    记忆段.join('，')
  ].join('\n');
  // 身体状态随快照恢复（回归不额外治愈，身体回溯到存档点并继承存档点状态，不做任何清零）
  // 跳跃时间整块立即重置；时钟重置（防止冷代码按死亡前时钟重复扣减）
  if (顶层新.跳跃时间) 重置跳跃(顶层新.跳跃时间);
  顶层新._上次结算时间 = 顶层新.时间;
  顶层新._上次结算日期 = 顶层新.时间 ? String(顶层新.时间).slice(0, 10) : null;
  // 步骤10.6：绝望童话事件·决战重围基准（神级例外：玛丽·安是神，事件进度不随世界倒流）
  // 童话事件中的首次包围死亡时刻已由快照保留例外承接，只复位本条时间线的交付状态。
  if (顶层新.童话事件?.阶段 === '决战') {
    顶层新._派生 = 顶层新._派生 || {};
    顶层新._派生.决战重围待触发 = false;
    顶层新._派生.决战重围已消费 = false;
    顶层新._派生.决战重围已消费基准 = ''; // 新回归周期重新武装；即使基准时间相同也必须清账
  }
  // 步骤11：回归结束（_死亡已处理 保持 true 直到回溯楼插入完成/失败，由 插入回归标记楼层 复位；
  // 防 queueMicrotask 安全网在插入完成前重复触发回归——曾导致 双楼/死亡次数双结算）
  回归新.回归中 = false;
  回归新.是否触发回归 = false;
  // 步骤11.5：回归存档点楼层（死亡楼与回溯楼分开两楼：回溯楼携带恢复后的完整 MvuData，当前世界线以它为权威）
  return { 已完成: true, 激活cp, 死亡类型 };
}

// --- 时间线归属：死亡回归后给「被抹除区间」的日志打稳定标记（只标 true、永不洗白；不用时间比较）---
// 判据＝用实际激活检查点快照里的日志做多重集核对：身份＝去重键（可为空）+ 时间 + 事件类型 + 内容，四项全同才算「基线里那一条」
//   → 扣掉基线里那一份配额并保持它已有的归属；扣不到配额的条目＝检查点之后新增或改动过（含只改内容）→ 标 已抹除时间线=true。
//   配额逐份扣、且已标 true 的条目优先扣：否则同键的新增条目会误借那份配额而漏标（两遍处理，结果与条目顺序无关）。
// 本次死亡事件日志由 写死亡日志 直接带 true。快照里没有日志基线（字段缺失/非数组）时无从证明归属 → 不猜、不改。
// 旧存档无本字段：schema 兜底 false（不凭当前钟点反复翻转标签；迁移限制见报告）。
function 标记被抹除日志(数据, 快照) {
  try {
    const 列 = 数据?.顶层?.小手机?.废土日志?.日志条目;
    if (!Array.isArray(列)) return;
    const 基 = 快照?.顶层?.小手机?.废土日志?.日志条目;
    if (!Array.isArray(基)) return;
    const 键 = (x) => {
      const k = (x && typeof x.去重键 === 'string') ? x.去重键.trim() : '';
      return 'K|' + k + '|' + String(x?.时间 || '') + '|' + String(x?.事件类型 || '') + '|' + String(x?.内容 || '');
    };
    const 余 = new Map();
    for (const x of 基) { const k = 键(x); 余.set(k, (余.get(k) || 0) + 1); }
    const 扣 = (k) => { const n = 余.get(k) || 0; if (n > 0) { 余.set(k, n - 1); return true; } return false; };
    // 第一遍：已标 true 的条目先扣掉自己的那份基线配额——它们是确凿的旧线条目，不能被后来的同键条目借走
    for (const x of 列) { if (x && typeof x === 'object' && x.已抹除时间线 === true) 扣(键(x)); }
    // 第二遍：其余条目按剩余配额判定；扣不到配额＝抹除区间新增/改动过 → 标旧线
    for (const x of 列) {
      if (!x || typeof x !== 'object') continue;
      if (x.已抹除时间线 === true) continue; // 已标 true 的一律保持 true，永不洗白
      if (扣(键(x))) continue;
      x.已抹除时间线 = true;
    }
  } catch (e) { /* 标记失败不影响回归主流程 */ }
}

function 写死亡日志(数据, 记录, 目标cp, 本轮次数) {
  const 顶层 = 数据.顶层;
  if (!记录 || !顶层?.小手机?.废土日志) return;
  const 日志 = 顶层.小手机.废土日志.日志条目 || (顶层.小手机.废土日志.日志条目 = []);
  const 键 = '死亡回归|' + (记录.死亡时间 || '') + '|' + (目标cp?.存档楼层号 ?? '') + '|' + (记录.本次轮回次数 ?? '');
  if (日志.some(x => x.去重键 === 键)) return; // 幂等防重roll：同一次死亡/同档重复写回跳过
  日志.push({
    去重键: 键,
    时间: 记录.死亡时间,
    已抹除时间线: true, // 本次死亡事件属于被抹除的旧时间线
    来源: '脚本已核实', // 正文由本脚本按权威死亡记录确定性构造，非模型自由文本
    事件类型: '死亡回归',
    内容: `触发${记录.死亡类型 === '感染转化' ? '感染转化' : '死亡'}回归${记录.直接死因 ? '：' + 记录.直接死因 : ''}`,
    关联死亡记录: {
      死亡时间: 记录.死亡时间,
      死亡地点: 记录.死亡地点 || '',
      死亡类型: 记录.死亡类型,
      直接死因: 记录.直接死因 || '',
      致伤来源: 记录.致伤来源 || null,
      本次轮回次数: 记录.本次轮回次数,
    },
    关联储存点位置: 目标cp ? { 检查点时间: 目标cp.检查点时间 || null, 存档楼层号: 目标cp.存档楼层号 ?? null } : null,
  });
  if (本轮次数 > 1) 日志.push({
    去重键: 键 + '|本轮其余死亡',
    时间: 记录.死亡时间,
    已抹除时间线: true,
    来源: '脚本已核实',
    事件类型: '死亡回归',
    内容: `本轮另确认 ${本轮次数 - 1} 次死亡，具体时间和死因未知。`,
    关联死亡记录: null,
    关联储存点位置: null,
  });
}

// --- 跳跃时间整块瞬态重置（冷代码同一实现，独立副本）---
function 重置跳跃(跳跃) {
  跳跃.跳跃状态 = '未跳跃';
  跳跃.目标时间 = null;
  跳跃.跳跃前时间 = null;
  跳跃.跳跃打断原因 = null;
  跳跃.可安全跳跃至 = null;
  跳跃.限制因素列表 = [];
  跳跃.最小限制因素 = '';
  跳跃.跳跃前位置快照 = {};
  跳跃.跳跃分钟数 = 0;
}

// --- 暴露全局存储接口（供冷代码结算脚本的"检查点生成"、开局初始化脚本的"初始检查点重建"调用；模块级函数不可跨脚本访问）---
globalThis.写入存档楼层 = 写入存档楼层;
globalThis.读取存档楼层 = 读取存档楼层;
globalThis.释放存档楼层 = 释放存档楼层;
globalThis.提取场景摘要 = 提取场景摘要;
globalThis.检查点初始化 = 检查点初始化;
globalThis.同步会话持久块 = 同步会话持久块;
// 开局初始化脚本调用：开局确认 = 游戏从零开始——作废既有开局快照（可能为展开前的空状态）后以当前（已展开）数据重建初始档
function 重建初始档(变量, 数据) {
  if (检查点在途()) { console.warn("[死亡回归] 重建初始档：检查点在途，保留重试"); return false; }
  // 检查点时间契约：重建即「本局尚未真写入新检查点」→ 清空父对象字段（与 检查点生成 的写入端配对）
  try { const _回 = _.get(_.get(变量, 'stat_data') || {}, '顶层.死亡回归系统'); if (_回 && typeof _回 === 'object') _回.最后写入检查点时间 = null; } catch (e) { /* 忽略 */ }
  const 块 = 取后端(变量);
  if (块) 块.开局快照 = null;
  // ★重新开局＝全新游戏：会话持久字段必须由脚本侧一并归零（前端「归零按聊天状态」只是兜底，旧版前端载荷里没有它）
  //   —— 只清 开局快照 会让「重roll 后死亡次数/连续死亡窗口/激活下标」原样保留下来。
  if (块) { 块.死亡次数 = 0; 块.连续死亡窗口截止时间 = null; 块.当前激活存档下标 = 0; }
  try {
    if (数据?.主角) 数据.主角.死亡次数 = 0;
    const 回归 = 数据?.顶层?.死亡回归系统;
    if (回归) { 回归.连续死亡窗口截止时间 = null; 回归.当前激活存档下标 = 0; 回归.本次死亡记录 = null; delete 回归.已回溯存档; }
  } catch (e) { /* 忽略 */ }
  检查点初始化(变量, 数据);
}
globalThis.重建初始档 = 重建初始档;

// --- 挂载：每次 MVU 变量更新后执行 ---
// ---- 跨脚本桥接（TH 各脚本独立 iframe、globalThis 不共享：提供方登记 + 实例令牌判活）----
const 桥接成功 = {};
let 桥接重试轮 = 0;
/* TH 的 waitGlobalInitialized **只 resolve()、返回 void**（见 function/global.ts），不能靠它的返回值取接口；
 initializeGlobal 把接口写在顶页，且卸载时无人清理 —— 顶页残留的旧函数（悬垂）不能证明提供方还在。
 跨脚本接口一律经 取共享接口 现取：提供方装载时在父页 <html> 的登记表写一条带本实例令牌的记录，
 读取方按该令牌比对该脚本候选表里「最后一个未销毁候选」判活 —— 提供方退场/销毁即判缺席（悬垂函数不冒充），
 重新装载即取到新实例的函数。真实宿主页（能读到顶页 <html>，含顶页不可读的保守判定）内只认登记：
 无登记即判缺席，不回退读任何全局；只有取不到顶页文档的受控环境（node 桩）才允许帧内显式注入与旧式全局链。 */
function 桥表() {
  try {
    const 书 = 热重载书;
    let 表 = 书['桥'];
    if (!表 || typeof 表 !== 'object') 表 = 书['桥'] = {};
    return 表;
  } catch (e) { return null; }
}
function 桥提供方在任(记) {
  try {
    if (!记 || !记.令牌 || !记.键) return false;
    const 表 = 热重载书[记.键 + '__候选'];
    if (!Array.isArray(表)) return false;
    for (let i = 表.length - 1; i >= 0; i--) {
      const 条 = 表[i];
      if (!条 || 条.已销毁) continue;
      return 条.令牌 === 记.令牌;
    }
  } catch (e) { /* 忽略 */ }
  return false;
}
function 桥记录(名) {
  try { const 表 = 桥表(); return (表 && 表[名]) || null; } catch (e) { return null; }
}
// 登记法取用（真实宿主页唯一通道）：无登记 → 缺席；有登记 → 令牌须是该脚本候选表里「最后一个未销毁候选」。
function 桥按登记取(名) {
  const 记 = 桥记录(名);
  if (!记) return null;
  return 桥提供方在任(记) ? (记.值 === undefined ? null : 记.值) : null;
}
// 真实宿主页判定（fail-closed）：能读到顶页 <html> → 真实宿主；
// 顶页不可读（跨域/沙箱）或读取抛错时无法证明是受控桩，同样按真实宿主对待——只认登记，绝不回退读全局。
function 有真实宿主页() {
  try {
    const 顶 = (typeof window !== 'undefined') ? window.top : null;
    if (顶 && 顶.document && 顶.document.documentElement) return true;
    return false;
  } catch (e) { return true; }
}
// 帧内显式注入：只认「自有数据属性」（非 accessor）——仅受控环境（node 桩）使用，真实宿主页内不走此路。
function 桥显式注入(名) {
  try {
    const d = Object.getOwnPropertyDescriptor(globalThis, 名);
    if (d && !d.get && !d.set) return { 有: true, 值: d.value };
  } catch (e) { /* 忽略 */ }
  return { 有: false };
}
function 取共享接口(名) {
  if (有真实宿主页()) return 桥按登记取(名);
  // —— 以下分支只在受控环境（取不到顶页文档，如 node 桩）生效 ——
  const 注 = 桥显式注入(名);
  if (注.有) return 注.值 === undefined ? null : 注.值;
  const 记 = 桥记录(名);
  if (记) return 桥提供方在任(记) ? (记.值 === undefined ? null : 记.值) : null;
  const 候选 = [];
  try { 候选.push(globalThis); } catch (e) { /* 无 */ }
  try { if (typeof window !== 'undefined' && window.top) 候选.push(window.top); } catch (e) { /* 跨域 */ }
  try { if (typeof window !== 'undefined' && window.parent) 候选.push(window.parent); } catch (e) { /* 跨域 */ }
  for (const w of 候选) {
    try { if (w && w[名] != null) return w[名]; } catch (e) { /* 未就绪 */ }
  }
  return null;
}
async function 桥接全局(名s, 超时ms = 2500) {
  const 需 = 名s.filter(名 => !桥接成功[名]);
  if (!需.length) return;
  await Promise.all(需.map(async 名 => {
    try {
      if (取共享接口(名) != null) { 桥接成功[名] = true; return; }
      if (typeof waitGlobalInitialized === 'function') {
        await Promise.race([
          Promise.resolve(waitGlobalInitialized(名)).catch(() => {}),
          new Promise(res => setTimeout(res, 超时ms)),
        ]);
      }
      if (取共享接口(名) != null) 桥接成功[名] = true;
    } catch (e) { /* 接口缺失：调用点已有 typeof 兜底 */ }
  }));
  const 缺 = 名s.filter(名 => !桥接成功[名]);
  if (缺.length && 桥接重试轮 < 6) {
    桥接重试轮 += 1;
    setTimeout(() => { if (!脚本在任()) return; try { 桥接全局(缺, 800); } catch (e) {} }, 5000);
  }
}
function 归还实例桥() {
  const 表 = 桥表(), 候选 = 候选表();
  if (!表) return;
  const 前任 = [...候选].reverse().find(x => x && !x.已销毁);
  for (const 名 of Object.keys(表)) {
    if (表[名]?.令牌 !== 本实例令牌) continue;
    const 记 = 前任?.桥记录?.[名];
    if (记 && 桥提供方在任(记)) {
      表[名] = 记;
      try { if (typeof initializeGlobal === 'function') initializeGlobal(名, 记.值); } catch { /* 登记仍可用 */ }
    } else delete 表[名];
  }
}
function 桥注册(名, 值) {
 const 表 = 桥表(), 自 = 候选表().find(x => x?.令牌 === 本实例令牌);
 const 记 = { 令牌: 本实例令牌, 键: 热重载键名, 值: 值, 时刻: Date.now() };
 if (!表 || !自) throw Error('OWN_BRIDGE_REGISTRATION_REQUIRED');
 表[名] = 记; (自.桥记录 || (自.桥记录 = {}))[名] = 记;
 if (typeof initializeGlobal === 'function') initializeGlobal(名, 值);
 return () => {if (表[名] === 记) delete 表[名];if (自.桥记录?.[名] === 记) delete 自.桥记录[名];};
}
// ---- 跨脚本共享注册 ----
桥注册('检查点事务', 检查点事务);
桥注册('随机排期日志事务', 随机排期日志事务);
桥注册('写入存档楼层', 写入存档楼层);
桥注册('读取存档楼层', 读取存档楼层);
桥注册('释放存档楼层', 释放存档楼层);
桥注册('提取场景摘要', 提取场景摘要);
桥注册('检查点初始化', 检查点初始化);
桥注册('原生随机存档批', 原生随机存档批);
桥注册('重建初始档', 重建初始档);
桥注册('同步会话持久块', 同步会话持久块);

/* ★Mvu 是对象、不会被 waitGlobalInitialized 投递到脚本 iframe（脚本 iframe 内 typeof Mvu === undefined），
   于是本脚本所有 typeof Mvu !== 'undefined' 分支静默降级（插楼后的 replaceMvuData 双保险与回读校验失效）。
   对策＝启动时把父页/顶层的 Mvu 对象挂到 globalThis（与 取共享接口 同一思路，只是对象不走函数桥）。 */
function 取Mvu对象() {
  try { if (typeof globalThis.Mvu !== 'undefined' && globalThis.Mvu && typeof globalThis.Mvu.getMvuData === 'function') return globalThis.Mvu; } catch (e) { /* 无 */ }
  const 候选 = [];
  try { if (typeof window !== 'undefined' && window.top) 候选.push(window.top); } catch (e) { /* 跨域 */ }
  try { if (typeof window !== 'undefined' && window.parent) 候选.push(window.parent); } catch (e) { /* 跨域 */ }
  for (const w of 候选) { try { const m = w && w.Mvu; if (m && typeof m.getMvuData === 'function') return m; } catch (e) { /* 未就绪 */ } }
  return null;
}
let Mvu桥接轮 = 0;
function 桥接Mvu() {
  try {
    if (typeof globalThis.Mvu !== 'undefined' && globalThis.Mvu && typeof globalThis.Mvu.getMvuData === 'function') return true;
    const m = 取Mvu对象();
    if (m) { globalThis.Mvu = m; return true; }
  } catch (e) { /* 忽略 */ }
  if (Mvu桥接轮 < 8) { Mvu桥接轮 += 1; setTimeout(() => { if (!脚本在任()) return; try { 桥接Mvu(); } catch (e) {} }, 800); }
  return false;
}
void 桥接全局(['成就聚合', '记史', '成就同步派生', '重算派生']);
void 桥接Mvu(); // ★对象类全局必须单独补挂，否则插楼后的 Mvu 写回/回读全失效
try { console.info('[死亡回归] 桥接自检：' + JSON.stringify(Object.keys(桥接成功).filter(k => 桥接成功[k]))); } catch (e) {}

/* waitGlobalInitialized('Mvu') 在部分环境永不 resolve（TH 桥握手失败， 2.5s 超时仍无返回）
 → 原本 await 卡在注册之前，主处理器从未挂载（冷代码/存读档/小手机/成就/开局/世界书开关 全链路静默失效）。
 改为限时等待（1.5s）+ 事件名兜底（Mvu 缺失时直接用 MVU 官方事件字符串）。 */
async function 死亡回归结算(变量, 数据) {
  const ctx = 死亡Ledger上下文();
  if (!死亡Ledger?.alive() || 原生回归路径(ctx, window.top.document)
      || !['死亡', '感染转化'].includes(数据?.主角?.生命状态)) return;
  const 楼 = ctx.chat.length - 1;
  if (Number.isFinite(数据.主角.健康) && 数据.主角.健康 <= 0 && !本楼已确认死亡(ctx.chat[楼], 楼)) return;
  const source = 死亡Ledger.noteSettlement(变量);
  const result = await 死亡Ledger.signReceived(source.index, 'normal');
  if (!result.ok) console.warn('[死亡回归] 死亡楼尚未保存：' + result.reason);
  return result;
}
死亡Ledger = createProductionLedger({
  host:window.top,element:window.top.document.documentElement,getContext,isAlive:脚本在任,confirm:写卡保存确认,
  on:(name,fn)=>name==='message_received'?eventMakeLast(name,fn):eventOn(name,fn),onFirst:eventMakeFirst,
  pagehide:fn=>{$(window).on('pagehide',fn);return ()=>$(window).off('pagehide',fn);},
  projectRestore:死亡回归投影,
  projectOpening:(variable,state)=>{const fn=取共享接口('死亡回归Ledger开局投影V1');if(typeof fn!=='function')throw Error('opening-projection-owner-unavailable');return fn(variable,state);},
  render:message=>死亡Ledger上下文().addOneMessage(message),
  verifySnapshotProof:proof=>{const fn=取共享接口('死亡回归完整快照证明V1');return typeof fn==='function'&&fn(proof)===true;}
});
登记退场(死亡Ledger.dispose);
const 发送前回归键 = Symbol.for('huoxiaqu.return-on-user-send.v1');
const 模块规则键 = Symbol.for('rolecard.module-rule-pool.v1');
function 读取同楼死亡申报(index) {
  try {
    const 数 = window.top.document.documentElement[模块规则键]?.readRoundDeathCount?.(index);
    return Number.isSafeInteger(数) && 数 > 0 ? 数 : 0;
  } catch { return 0; }
}
function 读取当页死亡补报(text) {
  const result = { 记录: {}, 次数: 0, 确认: false };
  const body = String(text ?? '').split(/<UpdateVariable\b[^>]*>/iu);
  if (body.length < 2) return result;
  const patch = body.at(-1).split(/<\/UpdateVariable>/iu)[0].split(/<JSONPatch\b[^>]*>/iu);
  if (patch.length < 2) return result;
  let ops;
  try { ops = JSON.parse(patch.at(-1).split(/<\/JSONPatch>/iu)[0]); } catch { return result; }
  return 读取死亡操作(ops);
}
function 读取死亡操作(ops) {
  const result = { 记录: {}, 次数: 0, 确认: false };
  if (!Array.isArray(ops)) return result;
  const prefix = '/顶层/死亡回归系统/本次死亡记录';
  for (const op of ops) {
    if (op?.op !== 'replace' && op?.op !== 'add') continue;
    if ((op.path === '/主角/生命状态' || op.path === prefix + '/死亡类型') && ['死亡', '感染转化'].includes(op.value)
        || op.path === prefix && ['死亡', '感染转化'].includes(op.value?.死亡类型)) result.确认 = true;
    if (op.path === '/主角/本轮死亡次数') {
      const n = 合法线号(op.value);
      if (n != null) result.次数 = n;
    }
    for (const key of ['死亡时间', '直接死因', '致伤来源']) {
      const value = op.path === prefix ? op.value?.[key] : op.path === prefix + '/' + key ? op.value : undefined;
      if (typeof value === 'string' || key === '致伤来源' && value === null) result.记录[key] = value;
    }
  }
  return result;
}
const 旧档回归等待保存 = new WeakMap();
export function 本楼已确认死亡(row, index, observations = []) {
  if (!row || row.is_user || row.is_system || !String(row.mes ?? '').trim()) return false;
  const 正文 = String(row.mes).replace(/<(think[\w~:-]*|analysis|reasoning)(?:\s[^>]*)?>[\s\S]*?<\/\1>/giu, '');
  if (!正文.replace(/<UpdateVariable\b[^>]*>[\s\S]*?(?:<\/UpdateVariable>|$)/giu, '').replace(/<[^>]+>/gu, '').trim()) return false;
  const 补报 = 读取当页死亡补报(正文);
  if (补报.确认 || 补报.次数 > 0 || 读取同楼死亡申报(index) > 0) return true;
  return observations.some(({ command }) => {
    if (!command?.full_match) return false;
    let op;
    try { op = JSON.parse(command.full_match); } catch { return false; }
    const 报告 = 读取死亡操作([op]);
    return 报告.确认 || 报告.次数 > 0;
  });
}
// 恢复时只记住本次标记。真正的回归正文是它之后第一条角色回复。
let 待播回溯 = null;
// 只记聊天摘要和正文楼号。重生成、切换候选及重建回归标记不会获得新的播放机会。
const 本页回归音楼 = new Set();
function 首次回归正文(键, 楼) {
  const 项 = 键 + ':' + 楼;
  if (本页回归音楼.has(项)) return false;
  本页回归音楼.add(项);
  try {
    const 存储 = window.top.localStorage;
    const 旧 = JSON.parse(存储.getItem(键) || '[]');
    const 楼号 = Array.isArray(旧) ? 旧 : [];
    if (楼号.includes(楼)) return false;
    楼号.push(楼);
    存储.setItem(键, JSON.stringify(楼号));
  } catch { /* 禁用本机存储时仍在当前实例内去重 */ }
  return true;
}
function 取消回溯音等待() { 待播回溯 = null; }
登记退场(取消回溯音等待);
eventOn('chat_id_changed', 取消回溯音等待);
eventOn('generation_started', (类型, 选项, 预演) => {
  if (!待播回溯 || 预演 || 类型 === 'quiet' || 类型 === 'impersonate') return;
  待播回溯.中止 = false;
  待播回溯.候选 = null;
});
eventMakeFirst('generation_stopped', 生成号 => {
  if (待播回溯 && !生成号) 待播回溯.中止 = true;
});
function 回归音流已完成(流, 楼) {
  return !流 || (流.messageId === 楼 && 流.isFinished === true &&
    !流.isStopped && !流.abortController?.signal?.aborted);
}
function 观察回归正文(楼, 类型, 已渲染) {
  const 待 = 待播回溯;
  if (!待 || 待.中止 || !脚本在任() || 类型 === 'quiet' || 类型 === 'impersonate' || 类型 === 'first_message') return;
  const ctx = getContext(), 聊 = ctx?.chat;
  if (聊 !== 待.聊天 || 取聊天标识(ctx) !== 待.聊天名 || 聊[待.序号] !== 待.标记) return 取消回溯音等待();
  if (!Number.isInteger(楼) || 楼 <= 待.序号 || 楼 !== 聊.length - 1) return;
  const 回复 = 聊[楼];
  if (!回复 || 回复.is_user || 回复.is_system) return;
  for (let i = 待.序号 + 1; i < 楼; i++) {
    if (!聊[i]?.is_user && !聊[i]?.is_system) return 取消回溯音等待();
  }
  // 酒馆在流式报错时也可能发送接收、渲染事件，不能只看事件名称。
  if (!回归音流已完成(ctx.streamingProcessor, 楼)) { 待.候选 = null; return; }
  if (!已渲染) {
    待.候选 = { 回复, 页: 回复.swipe_id ?? 0, 流: ctx.streamingProcessor };
    return;
  }
  const 候选 = 待.候选;
  if (候选?.回复 !== 回复 || 候选.页 !== (回复.swipe_id ?? 0) || !回归音流已完成(候选.流, 楼)) return;
  const 正文 = String(回复.mes ?? '')
    .replace(/<(think[\w~:-]*|analysis|reasoning|UpdateVariable|更新主题|制作单)(?:\s[^>]*)?>[\s\S]*?(?:<\/\1>|$)/giu, '')
    .replace(/<[^>]+>/gu, '').trim();
  if (!正文 || 正文 === '...' || 正文 === '…') return;
  取消回溯音等待();
  if (首次回归正文(待.音效键, 楼)) void 取共享接口('播放回溯音')?.(待.标记, 待.序号);
}
for (const 事件 of ['message_received', 'character_message_rendered']) {
  eventMakeFirst(事件, (楼, 类型) => {
    try { 观察回归正文(楼, 类型, 事件 === 'character_message_rendered'); }
    catch (错误) { console.warn('[死亡回归] 回归正文提示音不可用', 错误?.message); }
  });
}

function 发送前提交回归(scope) {
  const 序号 = scope?.chat?.length;
  const 结果 = 执行发送前回归(scope);
  if (!结果) return 结果;
  return Promise.resolve(结果).then(回执 => {
    // 等待正文确认也可能返回成功。只有这次恢复写出的新楼可以触发声音。
    try {
      const 标记 = scope.chat[序号], ctx = 死亡Ledger上下文();
      if (回执?.ok === true && 标记?.extra?.回归存档点 === true && 标记.extra.存档点死亡时间 &&
          脚本在任() && ctx?.chat === scope.chat && ctx.chatMetadata === scope.metadata && 取聊天标识(ctx) === scope.chatId)
        待播回溯 = { 聊天:scope.chat, 聊天名:scope.chatId, 标记, 序号, 中止:false, 候选:null,
          音效键:'huoxiaqu.return-story-sound.v1:' + digest(String(scope.chatId)) };
    } catch (错误) { console.warn('[死亡回归] 回溯音不可用', 错误?.message); }
    return 回执;
  });
}
function 执行发送前回归(scope) {
  const ctx = 死亡Ledger上下文(), chat = ctx?.chat, metadata = ctx?.chatMetadata;
  if (!脚本在任() || !chat || chat !== scope?.chat || metadata !== scope?.metadata || 取聊天标识(ctx) !== scope.chatId) return;
  const index = chat.length - 1, row = chat[index], page = row?.swipe_id ?? 0;
  const variable = row?.variables?.[page], state = variable?.stat_data;
  if (!row || row.is_user || row.is_system || !['死亡', '感染转化'].includes(state?.主角?.生命状态)) return;
  const text = row.mes;
  const 本轮申报 = 读取同楼死亡申报(index);
  const still = () => {
    const current = 死亡Ledger上下文();
    return 脚本在任() && current?.chat === chat && current?.chatMetadata === metadata
      && 取聊天标识(current) === scope.chatId && chat.length === index + 1 && chat[index] === row
      && !row.is_system && row.mes === text && (row.swipe_id ?? 0) === page && row.variables?.[page] === variable
      && variable.stat_data === state && 读取同楼死亡申报(index) === 本轮申报;
  };
  if (!原生回归路径(ctx, window.top.document)) return 死亡Ledger.restoreDeathOnSend({ index, state, still, roundDeathCount:本轮申报 });
  if (state.顶层?.开局配置?.是否已开始 !== true) return;
  if (Number.isFinite(state.主角.健康) && state.主角.健康 <= 0 && !本楼已确认死亡(row, index)) return;
  return (async () => {
    if (!still()) return { ok: false, reason: 'RETURN_SEND_SOURCE_CHANGED' };
    const 待保存 = 旧档回归等待保存.get(row);
    const 旧档回归发送时戳 = 待保存?.chat === chat && 待保存.metadata === metadata
      && 待保存.page === page && 待保存.variable === variable && 待保存.state === state
      && 待保存.text === text && 待保存.count === 本轮申报 ? 待保存.time : Date.now();
    旧档回归等待保存.set(row, { chat, metadata, page, variable, state, text, count: 本轮申报, time: 旧档回归发送时戳 });
    const 投影 = { ...ctx, chat: _.cloneDeep(chat), chatMetadata: _.cloneDeep(metadata), 旧档回归发送时戳 };
    const staged = 投影.chat[index].variables[page];
    const 补报 = 读取当页死亡补报(text);
    const 回归 = staged.stat_data.顶层?.死亡回归系统;
    if (回归 && Object.keys(补报.记录).length) {
      const 旧录 = 回归.本次死亡记录;
      const 承接旧录 = 旧录?.本次轮回次数 > 0 && _.isEqual(旧录, 读取旧档前序状态(chat, index)?.顶层?.死亡回归系统?.本次死亡记录);
      回归.本次死亡记录 = 承接旧录 ? 补报.记录 : { ...补报.记录, ...旧录 };
    }
    死亡Ledger.withProjection(投影, () => 死亡回归投影(staged, staged.stat_data, true, 本轮申报 || 补报.次数));
    const marker = 投影.chat[index + 1];
    if (投影.chat.length !== index + 2 || marker?.extra?.回归存档点 !== true || !marker.extra.存档点死亡时间)
      return { ok: false, reason: 'RETURN_SEND_MARKER_NOT_INSERTED' };
    const restoredFloors = matchReturnContextFloors(chat, marker.extra.huoxiaquReturnContext)
      .filter(({ row: floor }) => floor.is_system).map(({ index: floorIndex }) => floorIndex);
    const expectedMarker = JSON.parse(JSON.stringify(marker));
    const saved = await 写卡保存确认({
      取上下文: 死亡Ledger上下文,
      根窗口: 检查点根窗口(),
      仍有效: still,
      准备(records) {
        records[0].chat_metadata = 投影.chatMetadata;
        for (const floorIndex of restoredFloors) records[floorIndex + 1].is_system = false;
        records.push(expectedMarker);
      },
      验证历史恢复: records => records.length === index + 3 && _.isEqual(records.at(-1), expectedMarker),
      提交(records) {
        const now = 死亡Ledger上下文(), publishedMarker = records.at(-1);
        检查点同步叶(metadata, records[0].chat_metadata);
        for (const floorIndex of restoredFloors) chat[floorIndex].is_system = false;
        chat.push(publishedMarker);
        旧档回归等待保存.delete(row);
        try {
          now.addOneMessage?.(publishedMarker);
          for (let i = chat.length - 1; i > index + 1; i--) if (chat[i] === publishedMarker) chat.splice(i, 1);
          for (const floorIndex of restoredFloors) {
            for (const node of window.top.document.querySelectorAll('#chat > .mes[mesid="' + floorIndex + '"]'))
              node.setAttribute('is_system', 'false');
          }
          if (restoredFloors.length) now.swipe?.refresh?.();
        } catch (error) {
          console.warn('[死亡回归] 已保存回归，当前界面刷新失败：' + String(error?.message || error));
        }
      },
    });
    return saved.confirmed === true ? { ok: true } : { ok: false, reason: saved.reason || 'RETURN_SEND_NOT_CONFIRMED' };
  })();
}
const 发送前回归宿主 = window.top || window;
发送前回归宿主[发送前回归键] = 发送前提交回归;
登记退场(() => {
  if (发送前回归宿主[发送前回归键] === 发送前提交回归) delete 发送前回归宿主[发送前回归键];
});
桥注册('死亡回归Ledger开局V1',死亡Ledger.opening);
桥注册('死亡回归开场白创建V1',死亡Ledger.createOpeningMessage);
桥注册('死亡回归开局重选V1',死亡Ledger.reselectOpening);
桥注册('死亡回归Ledger实例V1',()=>死亡Ledger);
桥注册('本楼已确认死亡',本楼已确认死亡);
桥注册('死亡回归完整快照证明V1',死亡Ledger.verifyCompleteSnapshot);
桥注册('死亡回归Ledger上下文V1',死亡Ledger.readProjectionContext);
桥注册('死亡回归Ledger来源租约V1',死亡Ledger.acquireSourceLease);
桥注册('死亡回归Ledger复核来源租约V1',死亡Ledger.checkSourceLease);
桥注册('死亡回归Ledger原文来源证明V1',死亡Ledger.readLiveSourceProof);
桥注册('死亡回归Ledger输入基线证明V1',死亡Ledger.readInputBaselineReceipt);
桥注册('死亡回归Ledger复核输入基线证明V1',死亡Ledger.verifyInputBaselineReceipt);
桥注册('死亡回归Ledger待生成重生前缀V1',死亡Ledger.readRegeneratePrefixProof);
桥注册('验证随机排期',死亡Ledger.verifyRestoreSchedule);
桥注册('死亡回归Ledger已提交目标档V1',死亡Ledger.readCommittedArchive);
桥注册('死亡回归Ledger复核目标档提交V1',死亡Ledger.verifyArchiveCommitReceipt);
桥注册('死亡回归存档视图V1',死亡Ledger.readArchiveViewV1);
桥注册('死亡回归消费者提交V1',死亡Ledger.commitConsumerResultV1);
桥注册('死亡回归消费者回执V1',死亡Ledger.readConsumerResultV1);
桥注册('死亡回归消费者接口V1',死亡Ledger.getConsumerApiV1);

// 手动重roll/持久化楼层回写兜底：merged runtime 是唯一权威。
// 仅读取当前聊天末楼的已提交 active-page variables；不监听 standalone，不创建第二套结算器。
eventOn((typeof tavern_events !== 'undefined' && tavern_events.MESSAGE_UPDATED) || 'message_updated', async index => {
  if (!脚本在任()) return;
  const ctx = 取上下文(), chat = ctx?.chat;
  if (!脚本在任() || !ctx?.chatMetadata?.deathReturnLedger || !Array.isArray(chat) || index !== chat.length - 1) return;
  const row = chat[index], page = row?.swipe_id ?? 0;
  const variables = row?.variables?.[page], data = variables?.stat_data;
  if (!row || row.is_user === true || !variables
      || !['死亡', '感染转化'].includes(data?.主角?.生命状态)) return;
  if (row.is_system === true) {
    let proof;
    try { proof = 死亡Ledger.readLiveSourceProof(index); } catch { return; }
    if (proof.isSystem || proof.isUser) return;
  }

  const target = 检查点捕获(variables);
  if (!target?.仍有效() || target.楼 !== row || target.楼号 !== index || target.页 !== page) return;
  await 死亡回归结算(variables, data);
});
eventOn((typeof Mvu !== 'undefined' && Mvu && Mvu.events && Mvu.events.VARIABLE_UPDATE_ENDED) || 'mag_variable_update_ended', async (变量, 旧变量) => {
  if (!脚本在任()) return;
  if (检查点在途()) return;
  const 定时入口=取共享接口('死亡回归定时结算入口V1');
  const 定时桥=(window.top||window).deathReturnTimedInputV1;
  if (typeof 定时桥==='function' && 定时桥('scope',{variables:变量})) {
    if(typeof 定时入口!=='function')return {ok:false,code:'UNIMPLEMENTED',reason:'MERGED_TIMED_SETTLEMENT_ENTRY_MISSING'};
    定时入口(变量,旧变量); return;
  }
  const 检查点目标 = 检查点捕获(变量, 旧变量);
  // The timed private bridge above owns authenticated assistant Yt shadows.
  // A passive user Yt clone is not a native settlement object; accept an equal
  // persisted envelope, then continue with the canonical chat-floor object.
  if (!检查点目标) {console.info('[死亡回归] NON_NATIVE_SETTLEMENT_SOURCE');return {ok:false,code:'NON_NATIVE_SETTLEMENT_SOURCE'};}
  if (检查点目标.值 !== 变量) {
    try { if (!_.isEqual(检查点目标.值, 变量)) {console.info('[死亡回归] NON_NATIVE_SETTLEMENT_SOURCE');return {ok:false,code:'NON_NATIVE_SETTLEMENT_SOURCE'};} }
    catch { console.info('[死亡回归] NON_NATIVE_SETTLEMENT_SOURCE'); return {ok:false,code:'NON_NATIVE_SETTLEMENT_SOURCE'}; }
    变量 = 检查点目标.值;
  }
  if (!脚本在任()) return; // 热重载：旧实例已退场
  void 桥接Mvu(); // 对象类全局晚就位时自愈：插楼后的 Mvu 写回/回读不能永久失效
  const 数据 = _.get(变量, 'stat_data');
  if (!数据) return;
  if (['死亡', '感染转化'].includes(数据.主角?.生命状态)) return await 死亡回归结算(变量, 数据);
  const 事件ctx = 取上下文();
  const 事件chat = 事件ctx?.chat;
  const 事件id = 取聊天标识(事件ctx);
  const 事件楼 = Array.isArray(事件chat) ? 事件chat[事件chat.length - 1] : null;
  const 事件页 = 事件楼?.swipe_id ?? 0;
  const 事件仍成立 = () => {
    const 现 = 取上下文();
    if (!现 || 现.chat !== 事件chat || 现.chatMetadata?.死亡回归存档 !== 事件槽) return false;
    if (取聊天标识(现) !== 事件id) return false;
    return !Array.isArray(事件chat) || (事件chat[事件chat.length - 1] === 事件楼 && (事件楼?.swipe_id ?? 0) === 事件页);
  };
  数据.顶层 = 数据.顶层 || {};
  数据.主角 = 数据.主角 || {};
  数据.顶层.死亡回归系统 = 数据.顶层.死亡回归系统 || {};
  // 0. 基线覆盖防御：当前楼 检查点队列/激活下标/时间线 被清成默认时，先从旧变量恢复（旧队列非空才恢复）
  try {
    const 旧档 = 原生回归路径(事件ctx, window.top.document);
    const 旧档前序 = 旧档 && 检查点目标.楼.is_system !== true
      ? 读取旧档前序状态(检查点目标.chat, 检查点目标.楼号) : null;
    const 前序死次 = 合法线号(旧档前序?.主角?.死亡次数);
    if (前序死次 != null) 数据.主角.死亡次数 = 前序死次;
    const 旧顶 = 旧档前序?.顶层 ?? _.get(旧变量, 'stat_data.顶层');
    const 旧回归 = 旧顶?.死亡回归系统;
    const 现回归 = 数据.顶层.死亡回归系统;
    // 「本楼是基线覆盖产物」的判据＝检查点队列被清成默认（空）。只有这种楼层才允许用旧值/持久块反灌
    // 激活档与连续死亡窗口：否则新档建立（激活归 0）、队列重整、窗口关闭后的合法 0/null 会被旧值顶掉
    //（长休新档被降级、已关闭窗口被重新打开——两个权威源同步不完整的老问题）
    const 现空 = (Array.isArray(现回归?.检查点队列) ? 现回归.检查点队列.every(x => !x) : !现回归?.检查点队列);
    if (旧回归 && 现回归) {
      const 旧有 = (Array.isArray(旧回归.检查点队列) ? 旧回归.检查点队列.some(x => !!x) : !!旧回归.检查点队列);
      if (现空 && 旧有) 现回归.检查点队列 = JSON.parse(JSON.stringify(旧回归.检查点队列));
      if (现回归.已回溯存档 === undefined && Array.isArray(现回归.检查点队列))
        retainReturnedCheckpointNumbers(现回归, 旧回归.已回溯存档);
      if (现空) {
        if ((Number(现回归.当前激活存档下标) || 0) === 0 && (Number(旧回归.当前激活存档下标) || 0) > 0) 现回归.当前激活存档下标 = 旧回归.当前激活存档下标;
        if (!现回归.本次死亡记录 && 旧回归.本次死亡记录) 现回归.本次死亡记录 = JSON.parse(JSON.stringify(旧回归.本次死亡记录));
      }
    }
    const 旧派 = 旧顶?._派生, 现派 = 数据.顶层._派生;
    if (旧派 && 现派) {
      if (!现派.时间线状态 && 旧派.时间线状态) 现派.时间线状态 = JSON.parse(JSON.stringify(旧派.时间线状态));
      // 索引 0 是合法值：不能写 Number(x) || -1（会把「标记楼在 0 楼」当成没有标记）；
      // 显式判空 + 非负有限校验，缺键/非法值不参与反灌
      const 现索引原 = 现派.回归标记楼层索引;
      const 现索引有效 = 合法线号(现索引原) != null;
      if (!现索引有效) {
        const 旧索引原 = 旧派.回归标记楼层索引;
        if (合法线号(旧索引原) != null) 现派.回归标记楼层索引 = 合法线号(旧索引原);
      }
      if (!现派.回归记忆提示 && 旧派.回归记忆提示) 现派.回归记忆提示 = 旧派.回归记忆提示;
    }
    const 持久块 = 旧档 ? 旧档前序?.顶层?.死亡回归系统 : 取后端(变量);
    if (持久块 && 现回归) {
      if (!旧档 && (Number(数据.主角?.死亡次数) || 0) === 0 && Number(持久块.死亡次数) > 0) 数据.主角.死亡次数 = Number(持久块.死亡次数);
      if (现空 && !现回归.连续死亡窗口截止时间 && 持久块.连续死亡窗口截止时间) 现回归.连续死亡窗口截止时间 = 持久块.连续死亡窗口截止时间;
      if (现空 && (Number(现回归.当前激活存档下标) || 0) === 0 && Number(持久块.当前激活存档下标) > 0) 现回归.当前激活存档下标 = Number(持久块.当前激活存档下标);
    }
  } catch (e) {}
  // 1. 检查点初始化（队列全空时以开局快照重建）
  检查点初始化(变量, 数据);
  if (!脚本在任() || (检查点目标 && !检查点目标.仍有效())) return;
  // 3. 死亡回归（生命状态非存活且未处理）
  死亡回归结算(变量, 数据);
  const 事件槽 = 取上下文()?.chatMetadata?.死亡回归存档;
  // 4. 安全网：若本事件内由冷代码结算中途引发死亡（健康/感染归零），在所有处理器完成后补检一次
  queueMicrotask(() => {
    if (typeof 脚本在任 === 'function' && !脚本在任()) return;
    if (!事件仍成立()) return;
    const 数据2 = _.get(变量, 'stat_data');
    if (!数据2) return;
    const 顶层2 = 数据2.顶层 || (数据2.顶层 = {});
    数据2.主角 = 数据2.主角 || {};
    顶层2.死亡回归系统 = 顶层2.死亡回归系统 || {};
    死亡回归结算(变量, 数据2);
  });
});

export { 检查点初始化, 死亡回归结算, 应用快照恢复, 队列自检, 队列重整, 窗口状态检查, 写入存档楼层, 读取存档楼层, 释放存档楼层, 提取场景摘要, 插入回归标记楼层, 重建初始档, 写死亡日志 };

export function readMergedDeathRuntime(){return {ledger:死亡Ledger,isAlive:脚本在任,context:死亡Ledger上下文,bridge:取共享接口,register:桥注册,checkpoint:检查点事务,confirmNative:写卡保存确认,captureCheckpoint:检查点捕获,journal:随机排期日志事务,scheduleBatch:随机目标批事务,projectRestore:死亡回归投影};}
