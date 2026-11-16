function 目击对象(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function 目击自有(o, k) { return 目击对象(o) && Object.prototype.hasOwnProperty.call(o, k); }
function 目击整数(v) {
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) v = Number(v);
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
}
function 目击正线120(v) { const n = 目击整数(v); return n != null && n > 0 ? n : null; }
function 目击游戏时(v) {
  if (typeof v !== 'string') return null;
  const m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const a = m.slice(1).map(x => Number(x || 0)), t = Date.UTC(a[0], a[1]-1, a[2], a[3], a[4], a[5]), d = new Date(t);
  return d.getUTCFullYear() === a[0] && d.getUTCMonth()+1 === a[1] && d.getUTCDate() === a[2] && d.getUTCHours() === a[3] && d.getUTCMinutes() === a[4] && d.getUTCSeconds() === a[5] ? t : null;
}
function 目击当前线120(数据) {
  if (!目击对象(数据?.顶层)) return null;
  const s = 数据.顶层._派生?.时间线状态;
  if (s == null) return null;
  if (!目击对象(s)) return null;
  return 目击自有(s, '当前序号') ? 目击正线120(s.当前序号) : null;
}
function 目击上下文120() {
  try {
    const st = typeof SillyTavern !== 'undefined' ? SillyTavern : null;
    if (typeof st?.getContext === 'function') return st.getContext();
    if (目击对象(st?.chatMetadata) && Array.isArray(st?.chat)) return st;
    return window.top?.SillyTavern?.getContext?.() ?? null;
  } catch { return null; }
}
function 目击目标120(数据, 类型, 键, 身份) {
  if (!['重要角色', '路人角色', '人类敌人'].includes(类型) || typeof 键 !== 'string' || !键 || ['__proto__', 'constructor', 'prototype'].includes(键)) return null;
  if (类型 === '人类敌人') {
    const 战 = 数据?.敌人?.人类敌人, 档 = 数据?.敌人?.人类敌人档案;
    if (身份 !== 键 || (!目击自有(战, 键) && !目击自有(档, 键))) return null;
    return { 身份: 键, 对象: 目击自有(战, 键) ? 战[键] : 档[键] };
  }
  const 表 = 数据?.角色?.[类型];
  if (!目击自有(表, 键) || !目击对象(表[键])) return null;
  const 卡们 = Array.isArray(数据?.角色?.登场人物卡片) ? 数据.角色.登场人物卡片 : [];
  const 同名 = 卡们.filter(x => x && x.NPC识别名 === 键);
  const 同身 = 卡们.filter(x => x && x._身份 === 身份);
  if (typeof 身份 !== 'string' || !/^[CB](?:\d+|X)H(?:[0-9a-z]{1,8}|X)F(?:\d+|X)P(?:\d+|X)N\d{1,4}$/.test(身份) || 同名.length !== 1 || 同身.length !== 1 || 同名[0] !== 同身[0]) return null;
  const 另 = 类型 === '重要角色' ? '路人角色' : '重要角色';
  if (目击自有(数据?.角色?.[另], 键)) return null;
  return { 身份, 对象: 表[键] };
}
function 目击依据键120(类型, 键) { return JSON.stringify([类型, 键]); }
function 目击签名120(文) {
  if (typeof 文 !== 'string' || !文.length) return '';
  let h = 5381;
  for (let i = 0; i < 文.length; i++) h = ((h * 33) ^ 文.charCodeAt(i)) >>> 0;
  return 文.length + '-' + h.toString(36);
}
function 目击平台正文120(文) {
  if (typeof 文 !== 'string') return '';
  let 结果 = 文;
  if (!结果.includes('<StatusPlaceHolderImpl/>')) 结果 += '\n\n<StatusPlaceHolderImpl/>';
  if (结果.includes('<status_current_variable>')) 结果 = 结果.replaceAll(/<(status_current_variable)>(?:(?!<\1>).)*<\/\1?>/gis, '');
  return 结果;
}
function 目击消息签名120(m) {
  const 原 = m?.send_date;
  if (!((typeof 原 === 'string' && 原.trim()) || (typeof 原 === 'number' && Number.isFinite(原)))) return '';
  return 目击签名120(JSON.stringify([原, m.name, m.is_user, m.is_system]));
}
function 目击捕源120(楼号, 原文, ctx = 目击上下文120()) {
  const 楼 = 目击整数(楼号), m = 楼 == null ? null : ctx?.chat?.[楼];
  const 页 = 目击整数(m?.swipe_id ?? 0), 签 = 目击签名120(m?.mes);
  if (!m || m.is_user || m.is_system || 页 == null || !签 || !目击消息签名120(m) || (原文 !== undefined && 原文 !== m.mes)) return null;
  return { 楼, 页, 正文签名: 签, 消息签名: 目击消息签名120(m), 消息: m };
}
function 目击记录签名120(r) {
  return 目击对象(r) ? 目击签名120(JSON.stringify([r.对象, r.名称, r.值, r.时间, r.来源, r.置信度, r.证据时间线序号, r.证据记录时刻])) : '';
}
function 目击源仍在120(e, ctx = 目击上下文120()) {
  const 楼 = 目击整数(e?.楼), 页 = 目击整数(e?.页);
  const m = 楼 == null ? null : ctx?.chat?.[楼];
  if (!m || m.is_user || m.is_system || 页 == null || 目击整数(m.swipe_id ?? 0) !== 页 || !e.正文签名) return false;
  const 签 = 目击签名120(m.mes);
  if (e.正文签名 !== 签 && !(e.来源 === '变量' && e.平台正文签名 && e.平台正文签名 === 签)) return false;
  // 同进程按实际消息对象复核；重载后只有平台原生发送标记可作身份依据，缺失则未证。
  if (e._来源消息120) { if (e._来源消息120 !== m) return false; }
  else if (!e.消息签名) return false;
  if (!e.消息签名 || e.消息签名 !== 目击消息签名120(m)) return false;
  if (e.来源 === '变量') {
    const 列 = m.variables?.[页]?.stat_data?.顶层?._派生?.主角目击记录;
    const 命 = (Array.isArray(列) ? 列 : []).filter(r => r?.对象 === '人物接触' && r?.名称 === e.证据名称 && 目击记录签名120(r) === e.证据签名);
    if (!e.证据名称 || 命.length !== 1 || !命[0].证据ID) return false;
  }
  return true;
}
function 目击接触校验120(数据, x) {
  if (!目击对象(x) || !['见面', '持续同场', '远程', '未知'].includes(x.接触)) return '接触方式未证';
  if (!目击目标120(数据, x.类型, x.键, x.身份)) return '人物身份未证或冲突';
  if (目击当前线120(数据) == null || 目击正线120(x.线) !== 目击当前线120(数据)) return '接触时间线未证';
  if (目击游戏时(x.时) == null || 目击游戏时(x.时) !== 目击游戏时(数据?.顶层?.时间)) return '接触时刻不等于本轮游戏时刻';
  return '';
}
function 记可靠相遇120(数据, 列, 来源, 取证源, ctx = 目击上下文120()) {
  if (!ctx || !目击对象(ctx.chatMetadata) || !Array.isArray(ctx.chat) || !ctx.chat.length) return [];
  const 源 = 取证源;
  if (!源 || !['现场', '变量'].includes(来源) || !目击源仍在120({ ...源, _来源消息120: 源.消息 }, ctx)) return ['取证来源已变或未证'];
  const { 楼, 页 } = 源, m = 源.消息;
  const 出 = [], 有效 = [];
  for (const x of Array.isArray(列) ? 列 : []) {
    const 拒 = 目击接触校验120(数据, x);
    if (拒) { 出.push(拒); continue; }
    if (!['见面', '持续同场'].includes(x.接触)) continue;
    if (来源 === '变量' && (!x._取证ID120 || !x._取证签名120)) { 出.push('接触记录依据未证'); continue; }
    有效.push(x);
  }
  const 冲突 = new Set();
  for (const x of 有效) if (有效.some(y => y !== x && y.类型 === x.类型 && y.键 === x.键 && JSON.stringify(y) !== JSON.stringify(x))) 冲突.add(目击依据键120(x.类型,x.键));
  let 变 = false;
  const 块 = 目击对象(ctx.chatMetadata['现场块状态']) ? ctx.chatMetadata['现场块状态'] : {};
  const 表 = 目击对象(块.可靠相遇) ? 块.可靠相遇 : {};
  for (const x of 有效) {
    const k = 目击依据键120(x.类型, x.键);
    if (冲突.has(k)) { 出.push('同轮接触冲突'); continue; }
    const 旧 = 表[k];
    if (旧 && 目击整数(旧.线) === 目击整数(x.线) && 目击游戏时(旧.时) > 目击游戏时(x.时)) { 出.push('接触逆序'); continue; }
    const 新 = { 身份: x.身份, 接触: x.接触, 时: x.时, 线: 目击整数(x.线), 楼, 页, 来源, 正文签名: 源.正文签名, 消息签名: 源.消息签名 };
    if (来源 === '变量') { 新.证据名称 = k; 新.证据签名 = x._取证签名120; 新.平台正文签名 = 目击签名120(目击平台正文120(m.mes)); }
    Object.defineProperty(新, '_来源消息120', { value: m, enumerable: false });
    if (JSON.stringify(旧) === JSON.stringify(新)) continue;
    表[k] = 新; 变 = true;
  }
  if (变) {
    块.可靠相遇 = 表; ctx.chatMetadata['现场块状态'] = 块;
    if (typeof ctx.saveMetadata === 'function') ctx.saveMetadata();
  }
  return 出;
}
function 绑定同源新接触120(数据, 列, 新登场) {
  return (Array.isArray(列) ? 列 : []).map(x => {
    if (!目击对象(x) || 目击自有(x, '身份') || !['重要角色', '路人角色'].includes(x.类型)) return x;
    const 命 = 新登场.filter(n => n.名 === x.键);
    if (命.length !== 1) return x;
    const n = 命[0], 卡们 = 数据?.角色?.登场人物卡片;
    const 卡 = (Array.isArray(卡们) ? 卡们 : []).filter(c => c?._身份 === n.身 && c.NPC识别名 === n.名 && c.简要信息 === n.息);
    if (卡.length !== 1 || !目击目标120(数据, x.类型, x.键, n.身)) return x;
    return { ...x, 身份: n.身 };
  });
}
// 现场变量解析：解析主叙事回复末尾的 <现场> 块，写入该楼变量
// 原则：只做赋值、逐字段校验、未通过的行丢弃并记账、绝不写非法值（防护整层结构校验失败）
// 两次解析：message_received 全量写入；mag_variable_update_ended 把补丁写进事件载荷（同步段内先行），并重放上一次被拒的行
// ============================================================
// 热重载安全：同一页面内本脚本被替换/重复导入（含双份脚本树）时，旧实例退场，不留双份监听与残留
//   · 代次登记挂在父页 <html> 的 __DSH热重载（不写 window.top 直属性，免被框架还原清掉）
//   · 先登记新代次 → 再调旧实例退场；退场只摘自己订阅的事件与注入
// ============================================================
const 热重载键名 = '现场变量解析';
const 热重载书 = (function () {
  const 取书 = function (宿主) { try { return 宿主.__DSH热重载 || (宿主.__DSH热重载 = {}); } catch (e) { return null; } };
  try { const 书 = 取书(window.top.document.documentElement); if (书) return 书; } catch (e) { }
  try { const 书 = 取书(globalThis); if (书) return 书; } catch (e) { }
  return {};
})();
let 本脚本代次 = null, 解析已在任 = false;
function 脚本在任() { try { return 解析已在任 && 热重载书[热重载键名]?.代 === 本脚本代次; } catch (e) { return false; } }

const 反斜 = String.fromCharCode(92);
const 块开模式 = new RegExp('<' + 反斜 + 's*(现场|现场变量)' + 反斜 + 's*>', 'g');
const 块闭模式 = new RegExp('<' + 反斜 + 's*/' + 反斜 + 's*(现场|现场变量)' + 反斜 + 's*>', 'g');
function 取最后现场块(文) {
  const s = String(文 == null ? '' : 文).replace(/<(thinking|think|analysis)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, '');
  const 开们 = Array.from(s.matchAll(块开模式)), 闭们 = Array.from(s.matchAll(块闭模式));
  if (!开们.length || !闭们.length) return null;
  const 末闭 = 闭们[闭们.length - 1];
  for (let i = 开们.length - 1; i >= 0; i--) {
    const 开 = 开们[i];
    if (开.index < 末闭.index && 开[1] === 末闭[1]) {
      return { 全文: s.slice(开.index, 末闭.index + 末闭[0].length), 内文: s.slice(开.index + 开[0].length, 末闭.index), 对数: Math.min(开们.length, 闭们.length) };
    }
  }
  return null;
}
const 允许键 = ['人物接触', '地点', '关键标记', '角色心情', '登场人物', '冲击', '敌人冲击', '警戒等级', '潜行状态', '敌人战术',
  '响度', '环境音', '敌人位置', '经过', '状态', '羁绊', '关键决策', '持有手机', '手机开机', '目击物品',
  '气温', '附加环境', '情境标志', '最近感染者距离', '最近感染者方向', '角色状态目击'];
const 单条上限 = { 地点: 30, 标记: 12, 心情: 8, 人物: 24, 人名: 12, 战术: 50, 状态: 12, 目击: 24 };
const 标记上限 = 12;
const 人物上限 = 6;
const 部位枚举 = ['头', '胸', '心肺', '腹', '腹部内脏', '左上臂', '右上臂', '左下臂', '右下臂', '左大腿', '右大腿', '左小腿', '右小腿', '全身'];
const 羁绊枚举 = ['冰点戒备', '浅层契约', '稳态可靠', '深厚战友', '绝对托付'];
const 软标记兜底 = ['饥饿', '缺水', '寒冷', '月经期', '排卵期'];
/** 临时状态软标记：优先取冷代码桥（单一来源），取不到时用兜底表（旧版脚本/桥未就绪） */
function 取软标记() {
  try {
    const w = (typeof window !== 'undefined') ? window : null;
    const 顶 = w ? (w.top || w) : null;
    const v = 顶 ? 顶.临时状态软标记 : null;
    if (Array.isArray(v) && v.length) return v.map(String);
  } catch (e) { }
  return 软标记兜底;
}
/** 绝对时间串 + 秒 → 'YYYY-MM-DD HH:mm:ss'；格式不合法、算后无效或年份超出四位可表示范围 → null（不猜测、不写非法值） */
function 加秒(时间串, 秒) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(时间串 == null ? '' : 时间串).trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0));
  if (!Number.isFinite(d.getTime())) return null;
  d.setSeconds(d.getSeconds() + Number(秒 || 0));
  if (!Number.isFinite(d.getTime())) return null; // 加后越界（Invalid Date）
  const 年 = d.getFullYear();
  if (!(年 >= 1000 && 年 <= 9999)) return null; // 时间格式固定四位年，超出即视为无效
  const p = n => String(n).padStart(2, '0');
  return 年 + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}
/** 人类敌人专用查找（目击物品只对人类敌人生效） */
function 找人类敌人(数据, 名) {
  const 表 = (数据 && 数据.敌人 && 数据.敌人.人类敌人) || {};
  if (对象.hasOwn(表, 名) && 表[名] && typeof 表[名] === 'object') return { 键: 名, 条: 表[名] };
  for (const [k, v] of 对象.entries(表)) {
    if (!对象.hasOwn(表, k) || !v || typeof v !== 'object') continue;
    if (同名(k, 名) || 同名(v.敌人名称, 名)) return { 键: k, 条: v };
  }
  return null;
}
function 是(v) { return /^(是|有|true|1|开|开机|持有|拿着|yes|on)$/i.test(String(v == null ? '' : v).trim()); }
function 否(v) { return /^(否|无|false|0|关|关机|没有|不在|no|off)$/i.test(String(v == null ? '' : v).trim()); }
const 警戒枚举 = ['未警戒', '轻度警戒', '高度警戒'];
const 响度枚举 = ['无声', '微声', '可闻', '响亮', '轰鸣'];
const 环境音枚举 = ['无声', '微声', '可闻', '响亮'];
const 现场环境固定属性 = new Set(['光照充足', '无光照', '水边', '火边', '无气味', '浓烈气味', '工作台', '烹饪设施', '金属加工台', '熔炉']);
const 现场环境音级 = ['无声', '微声', '可闻', '响亮'];
function 现场环境规范(raw) {
  const bad = 原因 => ({ ok: false, 原因 });
  if (!Array.isArray(raw)) return bad('附加环境须为JSON对象数组');
  const value = [];
  for (const row of raw) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.名称 !== 'string' || !row.名称.trim() || !Array.isArray(row.属性) || !row.属性.length) return bad('每个环境因素须有名称和至少一个有效属性');
    if (Object.keys(row).some(key => !['名称', '属性'].includes(key))) return bad('环境因素仅申报名称与属性');
    const seen = new Set(), attrs = [];
    for (const attr of row.属性) {
      let key, value;
      if (typeof attr === 'string' && 现场环境固定属性.has(attr)) { key = attr; value = attr; }
      else if (attr && typeof attr === 'object' && !Array.isArray(attr) && Object.keys(attr).length === 1) {
        if (Object.hasOwn(attr, '临界值因素') && typeof attr.临界值因素 === 'number' && Number.isFinite(attr.临界值因素)) { key = '临界值因素'; value = { 临界值因素: attr.临界值因素 }; }
        else if (Object.hasOwn(attr, '环境音') && 现场环境音级.includes(attr.环境音)) { key = '环境音'; value = { 环境音: attr.环境音 }; }
      }
      if (!key || seen.has(key)) return bad('环境属性未知、畸形或同因素重复');
      seen.add(key); attrs.push(value);
    }
    value.push({ 名称: row.名称.trim(), 属性: attrs });
  }
  return { ok: true, value };
}

function 保护现场环境因素归属(value, current) {
  const old = Array.isArray(current) ? current : [];
  const owned = old.filter(row => row?._来源 === '篝火');
  const stable = value => value && typeof value === 'object' ? (Array.isArray(value) ? value.map(stable) : Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]))) : value;
  const signature = row => {
    if (!row || !Array.isArray(row.属性)) return null;
    const clean = { 名称: '环境因素', 属性: row.属性 };
    if (!现场环境规范([clean]).ok) return null;
    return JSON.stringify(row.属性.map(attr => JSON.stringify(stable(attr))).sort());
  };
  const assignments = new Map(), skipped = new Set(), placed = new Set();
  let blocked = false;
  for (const row of owned) {
    const sourcePeers = owned.filter(item => item._来源 === row._来源);
    const explicit = value.flatMap((item, i) => item?._来源 === row._来源 ? [i] : []);
    const sig = signature(row);
    const peers = owned.filter(item => signature(item) === sig);
    const implicit = value.flatMap((item, i) => !item?._来源 && sig !== null && signature(item) === sig ? [i] : []);
    const matches = explicit.length ? explicit : implicit;
    if (sourcePeers.length === 1 && matches.length === 1 && (explicit.length || peers.length === 1)) {
      assignments.set(matches[0], row); placed.add(row);
    } else {
      for (const i of matches) skipped.add(i);
      blocked ||= matches.length > 0;
    }
  }
  const out = [];
  for (let i = 0; i < value.length; i++) {
    if (assignments.has(i)) { out.push(assignments.get(i)); blocked = true; continue; }
    if (skipped.has(i)) { blocked = true; continue; }
    const row = value[i];
    if (row && typeof row === 'object' && !Array.isArray(row) && Object.hasOwn(row, '_来源')) {
      const clean = { ...row }; delete clean._来源; out.push(clean); blocked = true;
    } else out.push(row);
  }
  for (const row of owned) if (!placed.has(row)) { out.push(row); blocked = true; }
  return { 值: out, 有拦: blocked };
}

const 情境标志枚举 = ['战斗中', '潜行中', '处于庇护所'];
const 目击键枚举 = ['健康', '能量', '水分', '精神', '体力', '状态', '疾病', '感染', '周期', '效果'];
const 方向表 = ['前', '后', '左', '右', '上', '下', '前左', '前右', '后左', '后右', '前上', '前下', '后上', '后下', '左上', '左下', '右上', '右下', '前左上', '前右上', '前左下', '前右下', '后左上', '后右上', '后左下', '后右下'];
const 方向别名 = { 正前: '前', 前方: '前', 正前方: '前', 正后: '后', 后方: '后', 正后方: '后', 左侧: '左', 左方: '左', 左边: '左', 右侧: '右', 右方: '右', 右边: '右', 上方: '上', 正上方: '上', 头顶: '上', 下方: '下', 正下方: '下', 脚下: '下', 前侧: '前', 后侧: '后' };
const 规范方向 = v => {
  const 原 = String(v == null ? '' : v).replace(/[\s·・,，。、]/g, '');
  if (!原) return '';
  if (方向表.includes(原)) return 原;
  if (方向别名[原]) return 方向别名[原];
  const 去尾 = 原.replace(/(方向|方位|位置|一侧|边上|侧|面|方|边|角|处)+$/g, '');
  if (方向表.includes(去尾)) return 去尾;
  if (方向别名[去尾]) return 方向别名[去尾];
  const 字 = Array.from(去尾);
  const 前后 = 字.find(c => c === '前' || c === '后') || '';
  const 左右 = 字.find(c => c === '左' || c === '右') || '';
  const 上下 = 字.find(c => c === '上' || c === '下') || '';
  const 组合 = 前后 + 左右 + 上下;
  return 组合 && 方向表.includes(组合) ? 组合 : '';
};
const 命中枚举 = (表, 文) => {
  const 等 = 表.find(x => x === 文);
  if (等) return 等;
  for (const x of 表) {
    const i = 文.indexOf(x);
    if (i < 0) continue;
    const 周 = 文.slice(0, i) + 文.slice(i + x.length);
    if (/[不没非未否]/.test(周)) continue;
    return x;
  }
  return '';
};
const 潜行枚举 = ['未潜行', '正常潜行', '高度隐蔽', '已暴露'];
const 数字 = v => { const s = 归一字面(v).replace(/[−–—－]/g, '-').replace(/零下|负/g, '-'); const m = s.match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };
const 四舍五入 = (n, 位) => { const p = Math.pow(10, 位); return Math.round(n * p) / p; };
/** 名字归一比较（剥离零宽字符/空白后相等；空名永不相等） */
const 同名 = (a, b) => { const x = 干净(a), y = 干净(b); return x !== '' && x === y; };

/** 按 敌人名称 或 唯一ID 在 人类敌人/感染者敌人 里找条目 */
const 找敌人 = (数据, 名) => {
  const 敌 = (数据 && 数据.敌人) || {};
  for (const 表 of [敌.人类敌人,敌.感染者敌人]) {
    if (!表 || typeof 表 !== 'object') continue;
    if (对象.hasOwn(表, 名) && 表[名] && typeof 表[名] === 'object') return { 键: 名, 条: 表[名] };
    for (const [k, v] of 对象.entries(表)) {
      if (!对象.hasOwn(表, k) || !v || typeof v !== 'object') continue;
      if (同名(k, 名) || 同名(v.敌人名称, 名)) return { 键: k, 条: v };
    }
  }
  return null;
};

/** 按 名 在 角色.重要角色 / 角色.路人角色 里找条目 → { 表名, 条 } | null */
const 找角色 = (数据, 名) => {
  const 角 = (数据 && 数据.角色) || {};
  for (const 表名 of ['重要角色', '路人角色']) {
    const 表 = 角[表名];
    if (!表 || typeof 表 !== 'object') continue;
    if (对象.hasOwn(表, 名) && 表[名] && typeof 表[名] === 'object') return { 表名, 条: 表[名] };
    for (const [k, v] of 对象.entries(表)) {
      if (!对象.hasOwn(表, k) || !v || typeof v !== 'object') continue;
      if (同名(k, 名)) return { 表名, 条: v };
    }
  }
  return null;
};

/** 从楼层正文里取出 <现场> 块 → { 有块, 行: [{键, 值, 行号}] } */
export function 解析现场块(文本) {
  const 文 = String(文本 == null ? '' : 文本);
  const 命中 = 取最后现场块(文);
  if (!命中) return { 有块: false, 行: [] };
  const 行 = [];
  const 原始行们 = 命中.内文.split('\n');
  for (let i = 0; i < 原始行们.length; i++) {
    const 原 = 原始行们[i];
    const 半 = 原.indexOf(':'), 全 = 原.indexOf('：');
    const 位 = 半 < 0 ? 全 : (全 < 0 ? 半 : Math.min(半, 全));
    if (位 < 0) continue;
    const 键 = 原.slice(0, 位).trim();
    const 值 = 原.slice(位 + 1).trim();
    if (!键) continue;
    行.push({ 键, 值, 行号: i + 1 });
  }
  return { 有块: true, 行, 原文: 命中.全文, 对数: 命中.对数 };
}

const 归一字面 = v => {
  if (v == null) return '';
  const t = typeof v;
  if (t === 'string') return v;
  if (t === 'number' || t === 'boolean') return String(v);
  if (Array.isArray(v)) return v.map(归一字面).filter(Boolean).join(' ');
  if (t === 'object') { for (const k of ['名称', '名', '值', '描述', '内容', '文本', '物品名']) { if (v[k] != null) return 归一字面(v[k]); } return ''; }
  return '';
};
const 干净 = s => 归一字面(s).replace(/[\u200b-\u200f\ufeff]/g, '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s{2,}/g, ' ').trim();

/** 新增键的取值校验：命中返回 { 键, 取值 } | { 键, 拒绝原因 }；非新增键返回 null */
function 校验新增键(键, 文) {
  if (键 === '人物接触') {
    try { const a = JSON.parse(文); if (!Array.isArray(a) || a.length > 24) return { 键, 拒绝原因: '人物接触须为至多24项的JSON数组' }; return { 键, 取值: a }; }
    catch { return { 键, 拒绝原因: '人物接触JSON非法' }; }
  }
  if (键 === '经过') {
    const m = /^(\d+(?:\.\d+)?)(.*)$/.exec(文.replace(/\s+/g, ''));
    if (!m) return { 键, 拒绝原因: '经过不是数值：' + 文.slice(0, 12) };
    const 数v = Number(m[1]);
    if (!Number.isFinite(数v)) return { 键, 拒绝原因: '经过不是有限数：' + 文.slice(0, 12) };
    if (数v < 0) return { 键, 拒绝原因: '经过为负数' };
    const 单 = String(m[2] || '').toLowerCase();
    let 秒 = null;
    if (单 === '' || 单 === '分钟' || 单 === '分' || 单 === 'min') 秒 = Math.round(数v * 60); // 裸数字＝分钟（兼容旧口径）
    else if (单 === '秒' || 单 === 's') 秒 = Math.round(数v);
    else return { 键, 拒绝原因: '经过单位非法（只接受 秒/分钟）：' + 文.slice(0, 12) };
    if (!Number.isFinite(秒)) return { 键, 拒绝原因: '经过不是有限数：' + 文.slice(0, 12) };
    return { 键, 取值: 秒 }; // 不设上限：睡一整天、连赶数日都按实际时长申报；跳跃请求的上限由跳跃既有路径负责
  }
  if (键 === '关键决策') {
    if (/关键抉择/.test(文)) return { 键, 取值: '关键抉择' };
    if (/日常/.test(文)) return { 键, 取值: '日常' };
    return { 键, 拒绝原因: '关键决策取值应为 关键抉择|日常：' + 文.slice(0, 10) };
  }
  if (键 === '持有手机' || 键 === '手机开机') {
    if (是(文)) return { 键, 取值: true };
    if (否(文)) return { 键, 取值: false };
    return { 键, 拒绝原因: '取值应为 是|否：' + 文.slice(0, 10) };
  }
  if (键 === '状态') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 出 = {};
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const i = t.indexOf('=');
      if (i <= 0) return { 键, 拒绝原因: '状态格式应为 部位=条目：' + t.slice(0, 14) };
      const 部位 = t.slice(0, i).trim(), 值串 = t.slice(i + 1).trim();
      if (!部位枚举.includes(部位)) return { 键, 拒绝原因: '未知部位：' + 部位.slice(0, 10) };
      const 条 = [];
      if (!/^(无|没有|暂无|清空|已愈合|none|-)$/i.test(值串)) {
        for (const 项 of 值串.split(/[、,，;；\/]/)) {
          const s = 干净(项).replace(/^[-•·]\s*/, '').trim();
          if (!s) continue;
          if ([...s].length > 单条上限.状态) return { 键, 拒绝原因: '状态条目过长：' + s.slice(0, 14) };
          if (!条.includes(s)) 条.push(s);
        }
      }
      if (条.length > 4) return { 键, 拒绝原因: '部位条目超上限（≤4）：' + 部位 };
      出[部位] = 条;
    }
    if (!对象.keys(出).length) return { 键, 拒绝原因: '空值' };
    if (对象.keys(出).length > 6) return { 键, 拒绝原因: '部位数超上限（≤6）' };
    return { 键, 取值: 出 };
  }
  if (键 === '羁绊') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 表 = [];
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const i = t.indexOf('=');
      if (i <= 0) return { 键, 拒绝原因: '羁绊格式应为 角色名=羁绊：' + t.slice(0, 14) };
      const 名 = t.slice(0, i).trim(), 值 = t.slice(i + 1).trim();
      if (!名) return { 键, 拒绝原因: '羁绊缺角色名' };
      if (!羁绊枚举.includes(值)) return { 键, 拒绝原因: '羁绊非枚举值：' + 值.slice(0, 10) };
      表.push({ 名: 名, 值: 值 });
    }
    if (!表.length) return { 键, 拒绝原因: '空值' };
    return { 键, 取值: 表 };
  }
  if (键 === '目击物品') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 表 = [];
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const i = t.indexOf('=');
      if (i <= 0) return { 键, 拒绝原因: '目击物品格式应为 角色名=物品名：' + t.slice(0, 14) };
      const 名 = t.slice(0, i).trim(), 值串 = t.slice(i + 1).trim();
      if (!名) return { 键, 拒绝原因: '目击物品缺角色名' };
      const 件 = [];
      for (const 项 of 值串.split(/[、,，;；]/)) {
        const s = 干净(项).replace(/^[-•·]\s*/, '').trim();
        if (!s) continue;
        const m = /^(.+?)\s*[×xX*]\s*(\d+)$/.exec(s);
        const 物品名 = (m ? m[1] : s).trim();
        const 数量 = m ? Number(m[2]) : 1;
        if (!物品名) continue;
        if ([...物品名].length > 单条上限.目击) return { 键, 拒绝原因: '目击物品名过长：' + 物品名.slice(0, 14) };
        if (!(数量 > 0) || 数量 > 999) return { 键, 拒绝原因: '目击数量非法：' + s.slice(0, 14) };
        if (!件.some(x => x.物品名 === 物品名)) 件.push({ 物品名: 物品名, 数量: 数量 });
      }
      if (!件.length) return { 键, 拒绝原因: '目击物品列表为空：' + 名 };
      if (件.length > 6) return { 键, 拒绝原因: '单次目击物品超 6 件：' + 名 };
      表.push({ 名: 名, 件: 件 });
    }
    if (!表.length) return { 键, 拒绝原因: '空值' };
    if (表.length > 6) return { 键, 拒绝原因: '目击对象超 6 个' };
    return { 键, 取值: 表 };
  }
  return null;
}
/** 单行校验 → { 键, 取值 } | { 键, 拒绝原因 } */
export function 校验行({ 键, 值 }) {
  if (!允许键.includes(键)) return { 键, 拒绝原因: '未知键' };
  const 原值 = 干净(值);
  // 登场人物 的 JSON 形式必须保留结构字符：下面的「去包裹括号/引号」归一只服务「名=值」类标量写法
  const 文 = (['登场人物', '人物接触', '附加环境'].includes(键) && /^[\[{]/.test(原值)) ? 原值 : 原值.replace(/^[「\["']+|[」\]"']+$/g, '').trim();
  if (文.includes('${') || 文.includes('本轮结束时') || 文.includes('增删后的完整清单') || 文.includes('用 | 分隔')) return { 键, 拒绝原因: '疑似契约模板占位符' };
  { const 新 = 校验新增键(键, 文); if (新) return 新; }
  if (键 === '地点') {
    if (!文) return { 键, 拒绝原因: '空值' };
    if (/^(原地|同上|不变|未变|无变化|无|未知|未确定|不明|—+|-)$/.test(文)) return { 键, 拒绝原因: '占位词' };
    if ([...文].length > 单条上限.地点) return { 键, 拒绝原因: '地点过长' };
    return { 键, 取值: 文 };
  }
  if (键 === '关键标记') {
    if (/^(无|没有|暂无|none)$/i.test(文)) return { 键, 取值: [] };
    if (!文) return { 键, 拒绝原因: '空值' };
    const 条 = [];
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段).replace(/^[-•·]\s*/, '').trim();
      if (!t) continue;
      if ([...t].length > 单条上限.标记) return { 键, 拒绝原因: '标记过长：' + t.slice(0, 14) };
      if (!条.includes(t)) 条.push(t);
    }
    if (!条.length) return { 键, 拒绝原因: '空值' };
    if (条.length > 标记上限) return { 键, 拒绝原因: '标记超上限' };
    return { 键, 取值: 条 };
  }
  if (键 === '气温') {
    const n = 数字(文);
    if (n === null) return { 键, 拒绝原因: '气温不是数值：' + 文.slice(0, 12) };
    if (n < -60 || n > 60) return { 键, 拒绝原因: '气温超出常识范围' };
    return { 键, 取值: 四舍五入(n, 1) };
  }
  if (键 === '附加环境') {
    if (/^(无|没有|暂无|none)$/i.test(文)) return { 键, 取值: [] };
    let raw; try { raw = JSON.parse(文); } catch { return { 键, 拒绝原因: '附加环境须为JSON对象数组' }; }
    const checked = 现场环境规范(raw);
    return checked.ok ? { 键, 取值: checked.value } : { 键, 拒绝原因: checked.原因 };
  }
  if (键 === '情境标志') {
    if (/^(无|没有|暂无|none)$/i.test(文)) return { 键, 取值: [] };
    if (!文) return { 键, 拒绝原因: '空值' };
    const 条 = [];
    for (const 段 of 文.split(/[|｜、,，]/)) {
      const t = 干净(段).replace(/^[-•·]\s*/, '').trim();
      if (!t) continue;
      const 命中 = 命中枚举(情境标志枚举, t);
      if (!命中) return { 键, 拒绝原因: '情境标志不在枚举内：' + t.slice(0, 10) };
      if (!条.includes(命中)) 条.push(命中);
    }
    if (!条.length) return { 键, 拒绝原因: '空值' };
    return { 键, 取值: 条 };
  }
  if (键 === '最近感染者距离') {
    if (/^(无|没有|暂无|未知|none)$/i.test(文)) return { 键, 取值: null };
    const n = 数字(文);
    if (n === null) return { 键, 拒绝原因: '距离不是数值：' + 文.slice(0, 12) };
    if (n < 0 || n > 9999) return { 键, 拒绝原因: '距离超出范围' };
    return { 键, 取值: 四舍五入(n, 0) };
  }
  if (键 === '最近感染者方向') {
    if (/^(无|没有|暂无|未知|none)$/i.test(文)) return { 键, 取值: '' };
    const d = 规范方向(文);
    if (!d) return { 键, 拒绝原因: '方位不在 26 向内：' + 文.slice(0, 12) };
    return { 键, 取值: d };
  }
  if (键 === '角色状态目击') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 表 = [];
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const m = t.match(/^(.*?)\s*[=＝]\s*(.+)$/);
      if (!m) return { 键, 拒绝原因: '目击格式应为 角色名=状态键:值：' + t.slice(0, 14) };
      const 名 = 干净(m[1]);
      const 右 = 干净(m[2]);
      const 冒 = 右.search(/[:：]/);
      if (冒 < 0) return { 键, 拒绝原因: '目击缺少状态键：' + t.slice(0, 14) };
      const 状态键 = 干净(右.slice(0, 冒));
      let 值 = 干净(右.slice(冒 + 1));
      let 置信度 = '确认', 来源 = '目击';
      /* 尾部标记可组合、顺序不限：@坦白（被坦白，来源=坦白；缺省＝目击）/ @推测（置信度=推测；缺省＝确认）。
         写法错误的标记不产生确认级目击：整行拒收（进未采纳），绝不把「未知标记」当成亲眼确认。 */
      for (let 轮 = 0; 轮 < 3; 轮++) {
        const mk = /@\s*(坦白|推测|目击)\s*$/.exec(值);
        if (!mk) break;
        if (mk[1] === '坦白') 来源 = '坦白';
        else if (mk[1] === '推测') 置信度 = '推测';
        值 = 值.slice(0, mk.index).trim();
      }
      if (/@[^\s@]{0,4}\s*$/.test(值)) return { 键, 拒绝原因: '目击标记无法识别（只认 @坦白 / @推测 / @目击）：' + t.slice(0, 14) };
      if (!目击键枚举.includes(状态键)) return { 键, 拒绝原因: '状态键不在枚举内：' + 状态键.slice(0, 10) };
      if (!值) return { 键, 拒绝原因: '目击缺值：' + 名 + '/' + 状态键 };
      if ([...值].length > 24) return { 键, 拒绝原因: '目击值过长：' + 名 + '/' + 状态键 };
      表.push({ 名, 状态键, 值, 置信度, 来源 });
    }
    if (!表.length) return { 键, 拒绝原因: '空值' };
    return { 键, 取值: 表 };
  }
  if (键 === '响度' || 键 === '环境音') {
    const 表 = 键 === '响度' ? 响度枚举 : 环境音枚举;
    const 命中 = 命中枚举(表, 文);
    if (!命中) return { 键, 拒绝原因: '取值不在枚举内：' + 文.slice(0, 12) };
    return { 键, 取值: 命中 };
  }
  if (键 === '敌人位置') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 表 = [];
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const m = t.match(/^(.*?)\s*[=＝:]\s*(.+)$/);
      if (!m) return { 键, 拒绝原因: '敌人位置格式应为 敌人名=距离米/方向：' + t.slice(0, 14) };
      const 名 = 干净(m[1]);
      const 值 = 干净(m[2]);
      if (!名 || !值) return { 键, 拒绝原因: '敌人位置缺敌人名或缺值' };
      if ([...名].length > 单条上限.人名) return { 键, 拒绝原因: '敌人名过长：' + 名.slice(0, 12) };
      const 段值 = 值.split(/[\/／]/).map(s => 干净(s)).filter(Boolean);
      const 距离 = 段值.map(数字).find(n => n !== null);
      const 方向 = 段值.map(规范方向).find(s => s);
      if (距离 == null && !方向) return { 键, 拒绝原因: '敌人位置既无距离也无方位：' + 值.slice(0, 12) };
      if (距离 !== null && 距离 <= 0) return { 键, 拒绝原因: '敌人距离须大于 0（贴身写 0.5）' };
      if (距离 !== null && 距离 > 9999) return { 键, 拒绝原因: '敌人距离超出范围' };
      表.push({ 名, 距离: 距离 === undefined ? null : 距离, 方向: 方向 || '' });
    }
    if (!表.length) return { 键, 拒绝原因: '空值' };
    if (表.length > 6) return { 键, 取值: 表.slice(0, 6), 补正: '敌人位置超过 6 条，已取前 6 条' };
    return { 键, 取值: 表 };
  }
  if (键 === '冲击') {
    const n = 数字(文);
    if (n === null) return { 键, 拒绝原因: '冲击不是数值：' + 文.slice(0, 12) };
    if (n < 0 || n > 999) return { 键, 拒绝原因: '冲击超出范围' };
    return { 键, 取值: n };
  }
  if (键 === '警戒等级' || 键 === '潜行状态') {
    const 表 = 键 === '警戒等级' ? 警戒枚举 : 潜行枚举;
    const 命中 = 表.find(x => x === 文) || 表.find(x => 文.includes(x));
    if (!命中) return { 键, 拒绝原因: '取值不在枚举内：' + 文.slice(0, 12) };
    return { 键, 取值: 命中 };
  }
  if (键 === '敌人冲击' || 键 === '敌人战术') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 表 = [];
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const m = t.match(/^(.*?)\s*[=＝:]\s*(.+)$/);
      if (!m) return { 键, 拒绝原因: 键 + '格式应为 敌人名=值：' + t.slice(0, 14) };
      const 名 = 干净(m[1]);
      const 原值 = 干净(m[2]);
      if (!名 || !原值) return { 键, 拒绝原因: 键 + '缺敌人名或缺值' };
      if ([...名].length > 单条上限.人名) return { 键, 拒绝原因: '敌人名过长：' + 名.slice(0, 12) };
      if (键 === '敌人冲击') {
        const n = 数字(原值);
        if (n === null) return { 键, 拒绝原因: '敌人冲击不是数值：' + 原值.slice(0, 12) };
        if (n < 0 || n > 999) return { 键, 拒绝原因: '敌人冲击超出范围' };
        表.push({ 名, 值: n });
      } else {
        if ([...原值].length > 单条上限.战术) return { 键, 拒绝原因: '战术过长：' + 名 };
        表.push({ 名, 值: 原值 });
      }
    }
    if (!表.length) return { 键, 拒绝原因: '空值' };
    return { 键, 取值: 表 };
  }
  if (键 === '登场人物') {
    if (!文) return { 键, 拒绝原因: '空值' };
    const 表 = [];
    const 整 = 干净(文);
    // 语法一：整行 JSON（每项显式 新建 或 引用身份）——先整体解析，不按内部 |／ 与标点切
    if (/^[\[{]/.test(整)) {
      let 解 = null;
      try { 解 = JSON.parse(整); } catch (e) { return { 键, 拒绝原因: '登场人物 JSON 无法解析：' + 整.slice(0, 24) }; }
      const 列 = Array.isArray(解) ? 解 : [解];
      if (!列.length) return { 键, 拒绝原因: '空值' };
      for (const it of 列) {
        if (!it || typeof it !== 'object' || Array.isArray(it)) return { 键, 拒绝原因: '登场人物 JSON 每项必须是对象' };
        const 名 = 干净(it.识别名 != null ? it.识别名 : it.NPC识别名);
        const 息 = 干净(it.信息 != null ? it.信息 : it.简要信息);
        const 引 = 干净(it.引用);
        const 新 = (it.新建 === true || ['true', '是'].includes(String(it.新建 == null ? '' : it.新建).trim()));
        if (新 && 引) return { 键, 拒绝原因: '登场人物 新建 与 引用 互斥：' + 名.slice(0, 12) };
        if (!新 && !引) return { 键, 拒绝原因: '登场人物 JSON 需给出 新建:true 或 引用' };
        if (!名 || !息) return { 键, 拒绝原因: '登场人物缺名或缺信息' };
        if ([...名].length > 单条上限.人名) return { 键, 拒绝原因: '识别名过长：' + 名.slice(0, 12) };
        if ([...息].length > 单条上限.人物) return { 键, 拒绝原因: '人物信息过长：' + 名 };
        if ([...引].length > 40) return { 键, 拒绝原因: '身份引用过长' };
        表.push({ 名, 息, 新, 引 });
      }
      if (表.length > 人物上限) return { 键, 拒绝原因: '登场人物超上限' };
      return { 键, 取值: 表 };
    }
    // 语法二（兼容）：识别名=信息，用 |／ 分隔；能否按名认领同一人由 构建补丁 按当前卡片与档案键判定
    for (const 段 of 文.split(/[|｜]/)) {
      const t = 干净(段);
      if (!t) continue;
      const m = t.match(/^(.*?)\s*[=＝:]\s*(.+)$/);
      if (!m) return { 键, 拒绝原因: '登场人物格式应为 识别名=信息：' + t.slice(0, 14) };
      const 名 = 干净(m[1]);
      const 息 = 干净(m[2]);
      if (!名 || !息) return { 键, 拒绝原因: '登场人物缺名或缺信息' };
      if ([...名].length > 单条上限.人名) return { 键, 拒绝原因: '识别名过长：' + 名.slice(0, 12) };
      if ([...息].length > 单条上限.人物) return { 键, 拒绝原因: '人物信息过长：' + 名 };
      表.push({ 名, 息, 新: false, 引: '' });
    }
    if (!表.length) return { 键, 拒绝原因: '空值' };
    if (表.length > 人物上限) return { 键, 拒绝原因: '登场人物超上限' };
    return { 键, 取值: 表 };
  }
  // 角色心情
  if (!文) return { 键, 拒绝原因: '空值' };
  const 表 = [];
  for (const 段 of 文.split(/[|｜]/)) {
    const t = 干净(段);
    if (!t) continue;
    const m = t.match(/^(.*?)\s*[=＝:]\s*(.+)$/);
    if (!m) return { 键, 拒绝原因: '心情格式应为 角色名=心情：' + t.slice(0, 14) };
    const 名 = 干净(m[1]);
    const 心 = 干净(m[2]);
    if (!名 || !心) return { 键, 拒绝原因: '心情缺名或缺值' };
    if ([...心].length > 单条上限.心情) return { 键, 拒绝原因: '心情过长' };
    表.push({ 名, 心 });
  }
  if (!表.length) return { 键, 拒绝原因: '空值' };
  return { 键, 取值: 表 };
}

/** 本轮新增的现场块键（经过/关键决策/持有手机/手机开机/状态/羁绊/目击物品）：命中即处理并返回 true */
function 新增键处理(r, 数据, 补丁, 未采纳, 源) {
  if (r.键 === '经过') {
    const 跳 = (数据.顶层 && 数据.顶层.跳跃时间) || null;
    if (跳 && 跳.跳跃状态 === '请求中') { 未采纳.push({ 键: '经过', 原因: '跳跃进行中，时间由跳跃结算推进', 行号: 源.行号 }); return true; }
    if (!加秒(数据.顶层 && 数据.顶层.时间, r.取值)) { 未采纳.push({ 键: '经过', 原因: '当前时间缺失，或经过过大导致日期无效，无法累加', 行号: 源.行号 }); return true; }
    补丁.经过 = r.取值;
    return true;
  }
  if (r.键 === '关键决策') {
    if (String((数据.顶层 && 数据.顶层.关键决策) || '') !== r.取值) 补丁.关键决策 = r.取值;
    return true;
  }
  if (r.键 === '持有手机' || r.键 === '手机开机') {
    const 键名 = r.键 === '持有手机' ? '是否持有手机' : '是否开机';
    const 设备 = 数据.顶层 && 数据.顶层.小手机 ? 数据.顶层.小手机.设备状态 : null;
    const 旧 = 设备 ? 设备[键名] : undefined;
    if (旧 !== r.取值) 补丁[r.键] = r.取值;
    return true;
  }
  if (r.键 === '状态') {
    const 旧 = (数据.主角 && 数据.主角.状态) || {};
    const 软 = 取软标记();
    const 新 = {};
    let 变 = false;
    for (const [部位, 条] of 对象.entries(r.取值)) {
      const 旧条 = Array.isArray(旧[部位]) ? 旧[部位].map(String).filter(x => x.trim() !== '') : [];
      const 保留 = 部位 === '全身' ? 旧条.filter(x => 软.includes(x)) : [];
      const 合 = 保留.concat(条.filter(x => !保留.includes(x)));
      if (合.length !== 旧条.length || !合.every((v, i) => v === 旧条[i])) 变 = true;
      新[部位] = 合;
    }
    if (变) 补丁.状态 = 新;
    return true;
  }
  if (r.键 === '羁绊') {
    const 库 = (数据.角色 && 数据.角色.重要角色) || {};
    const 留 = [];
    for (const { 名, 值 } of r.取值) {
      const 条 = 对象.hasOwn(库, 名) ? 库[名] : Object.values(库).find(v => v && typeof v === 'object' && 同名(v.称呼, 名));
      if (!条 || typeof 条 !== 'object') { 未采纳.push({ 键: '羁绊', 原因: '重要角色不存在：' + 名, 名: 名, 行号: 源.行号 }); continue; }
      if (String(条.角色羁绊 || '') === 值) continue;
      留.push({ 名: 名, 值: 值 });
    }
    if (留.length) 补丁.羁绊 = 留;
    return true;
  }
  if (r.键 === '目击物品') {
    const 现在 = String((数据.顶层 && 数据.顶层.时间) || '');
    const 出 = [];
    for (const { 名, 件 } of r.取值) {
      const 角 = 找角色(数据, 名);
      if (角) {
        const 旧 = Array.isArray(角.条.角色目击物品) ? 角.条.角色目击物品 : [];
        const 新 = 旧.slice();
        let 增 = 0;
        for (const it of 件) {
          if (新.some(x => x && String(x.物品名 || '').trim() === it.物品名)) continue;
          新.push({ 物品名: it.物品名, 数量: it.数量, 外观与状态: '', 得知场景: '', 得知时间: 现在 });
          增++;
        }
        if (增) 出.push({ 名: 名, 条: 新 });
        continue;
      }
      const 敌 = 找人类敌人(数据, 名);
      if (敌) {
        const 旧 = Array.isArray(敌.条.敌人目击物品) ? 敌.条.敌人目击物品 : [];
        const 新 = 旧.slice();
        let 增 = 0;
        for (const it of 件) {
          if (新.some(x => x && String(x.物品名 || '').trim() === it.物品名)) continue;
          新.push({ 物品名: it.物品名, 数量: it.数量, 外观与状态: '', 得知场景: '', 得知时间: 现在 });
          增++;
        }
        if (增) 出.push({ 名: 名, 条: 新 });
        continue;
      }
      未采纳.push({ 键: '目击物品', 原因: '角色/人类敌人不存在：' + 名, 名: 名, 行号: 源.行号 });
    }
    if (出.length) 补丁.目击物品 = 出;
    return true;
  }
  return false;
}
/** 由块文本构建补丁 → { 有块, 行, 补丁, 未采纳: [{键,原因,名?}], 补正: [{键,原因}], 原文 }；只读，不改数据（行＝原始行，供相遇时间等按行消费） */
export function 构建补丁(块文本, 当前数据, 身份上下文) {
  const 数据 = 当前数据 || {};
  const 顶层 = 数据.顶层 || {};
  const { 有块, 行, 原文, 对数 } = 解析现场块(块文本);
  const 补丁 = {};
  const 未采纳 = [];
  const 补正 = [];
  const 同源新登场120 = [];
  const 人物键 = []; // 本块可归属的登场人物（身份键；含信息未变化的重逢，供相遇记账）
  if (对数 > 1) 补正.push({ 键: '块', 原因: '检测到多对现场标签，已取最后一对' });
  if (!有块) return { 有块: false, 行: [], 补丁, 未采纳, 补正, 人物键, 同源新登场120, 原文: '' };
  for (const 源 of 行) {
    const r = 校验行(源);
    if (r.补正) 补正.push({ 键: r.键, 原因: r.补正, 行号: 源.行号 });
    if (r.拒绝原因) { 未采纳.push({ 键: r.键, 原因: r.拒绝原因, 行号: 源.行号 }); continue; }
    if (新增键处理(r, 数据, 补丁, 未采纳, 源)) continue;
    if (r.键 === '人物接触') { 补丁.人物接触 = r.取值; continue; }
    if (r.键 === '地点') {
      if (String(顶层.地点 || '') === r.取值) continue;
      补丁.地点 = r.取值;
    } else if (r.键 === '关键标记') {
      const 旧 = Array.isArray(顶层.关键标记) ? 顶层.关键标记.map(String) : [];
      if (旧.length === r.取值.length && 旧.every((v, i) => v === r.取值[i])) continue;
      补丁.关键标记 = r.取值;
    } else if (r.键 === '气温') {
      const 基准 = (数据.顶层 && 数据.顶层._派生 && 数据.顶层._派生.今日天气基准) || null;
      let 值 = r.取值;
      if (基准 && typeof 基准.最高温 === 'number' && typeof 基准.最低温 === 'number') {
        值 = Math.min(Math.max(值, 基准.最低温), 基准.最高温);
      }
      const 旧 = 数字(数据.顶层 && 数据.顶层.气温);
      if (旧 === 值) continue;
      补丁.气温 = 值;
    } else if (r.键 === '附加环境') {
      const 旧 = Array.isArray(数据.顶层?.附加环境) ? 数据.顶层.附加环境 : [];
      const 取值 = 保护现场环境因素归属(r.取值, 旧).值;
      if (JSON.stringify(旧) === JSON.stringify(取值)) continue;
      补丁.附加环境 = 取值;
    } else if (r.键 === '情境标志') {
      const 旧 = (数据.顶层 && 数据.顶层.情境标志) || {};
      const 潜 = (数据.顶层 && 数据.顶层.潜行与索敌状态) || {};
      const 潜行态 = String((补丁.潜行状态 !== undefined ? 补丁.潜行状态 : 潜.当前潜行状态) || '未潜行');
      const 允许潜行 = 潜行态 === '正常潜行' || 潜行态 === '高度隐蔽';
      const 新 = {
        战斗中: r.取值.includes('战斗中'),
        潜行中: r.取值.includes('潜行中') && 允许潜行,
        处于庇护所: r.取值.includes('处于庇护所'),
      };
      if (r.取值.includes('潜行中') && !允许潜行) 未采纳.push({ 键: '情境标志', 原因: '与 当前潜行状态 不一致，潜行中=true 已忽略' });
      const 同 = 情境标志枚举.every(k => Boolean(旧[k]) === 新[k]);
      if (同) continue;
      补丁.情境标志 = 新;
    } else if (r.键 === '最近感染者距离' || r.键 === '最近感染者方向') {
      const 潜 = (数据.顶层 && 数据.顶层.潜行与索敌状态) || {};
      const 旧 = r.键 === '最近感染者距离' ? (数字(潜.最近感染者距离) === null ? null : 数字(潜.最近感染者距离)) : String(潜.最近感染者方向 || '');
      if (旧 === r.取值) continue;
      补丁[r.键] = r.取值;
    } else if (r.键 === '角色状态目击') {
      const 项 = [];
      for (const { 名, 状态键, 值, 置信度, 来源 } of r.取值) {
        const 命 = 找角色(数据, 名);
        if (!命) { 未采纳.push({ 键: '角色状态目击', 原因: '角色不存在：' + 名, 名 }); continue; }
        const 旧 = (命.条.角色状态目击 || {})[状态键];
        if (旧 && 旧.值 === 值 && 旧.置信度 === 置信度 && 旧.来源 === 来源) continue;
        项.push({ 名, 状态键, 值, 置信度, 来源 });
      }
      if (项.length) 补丁.目击 = (补丁.目击 || []).concat(项);
    } else if (r.键 === '响度' || r.键 === '环境音') {
      const 潜 = (数据.顶层 && 数据.顶层.潜行与索敌状态) || {};
      const 听 = 潜.听觉状态 || {};
      // 主字段与镜像都相同才跳过：只写一处会让前端（先读镜像）滞留旧值
      const 旧主 = r.键 === '响度' ? String((数据.主角 && 数据.主角.响度) || '') : String((数据.顶层 && 数据.顶层.环境音) || '');
      const 旧镜 = String((r.键 === '响度' ? 听.当前响度 : 听.环境音) || '');
      if (旧主 === r.取值 && 旧镜 === r.取值) continue;
      补丁[r.键] = r.取值;
    } else if (r.键 === '敌人位置') {
      const 项 = [];
      for (const { 名, 距离, 方向 } of r.取值) {
        const 命 = 找敌人(数据, 名);
        if (!命) { 未采纳.push({ 键: '敌人位置', 原因: '敌人不存在：' + 名, 名 }); continue; }
        const 旧距 = 数字(命.条.敌人距离);
        const 旧向 = String(命.条.敌人方向 || '');
        if ((距离 == null || 旧距 === 距离) && (!方向 || 旧向 === 方向)) continue;
        项.push({ 键: 命.键, 名, 距离, 方向 });
      }
      if (项.length) 补丁.位置 = (补丁.位置 || []).concat(项);
    } else if (r.键 === '冲击') {
      const 旧 = 数字(数据.主角 && 数据.主角.冲击);
      if ((旧 === null ? 0 : 旧) === r.取值) continue;
      补丁.冲击 = r.取值;
    } else if (r.键 === '警戒等级' || r.键 === '潜行状态') {
      const 潜 = (数据.顶层 && 数据.顶层.潜行与索敌状态) || {};
      const 字段名 = r.键 === '警戒等级' ? '警戒等级' : '当前潜行状态';
      if (String(潜[字段名] || '') === r.取值) continue;
      补丁[r.键] = r.取值;
    } else if (r.键 === '敌人冲击' || r.键 === '敌人战术') {
      const 字段名 = r.键 === '敌人冲击' ? '敌人冲击' : '敌人战术';
      const 项 = [];
      for (const { 名, 值 } of r.取值) {
        const 命 = 找敌人(数据, 名);
        if (!命) { 未采纳.push({ 键: r.键, 原因: '敌人不存在：' + 名, 名 }); continue; }
        const 旧 = 字段名 === '敌人冲击' ? (数字(命.条.敌人冲击) === null ? 0 : 数字(命.条.敌人冲击)) : String(命.条.敌人战术 || '');
        if (旧 === 值) continue;
        项.push({ 键: 命.键, 名, 字段: 字段名, 值 });
      }
      if (项.length) 补丁.敌人 = (补丁.敌人 || []).concat(项);
    } else if (r.键 === '登场人物') {
      const 卡们 = Array.isArray(数据.角色 && 数据.角色.登场人物卡片) ? 数据.角色.登场人物卡片 : [];
      const 线 = (身份上下文 && 身份上下文.线 != null) ? 身份上下文.线 : 目击线(数据);
      const 坐标 = (身份上下文 && 身份上下文.坐标) || { 楼: 'X', 页: '0' };
      const 档 = 档案归一名(数据);
      const 计名 = new Map();
      for (const it of r.取值) { const k = 归一卡名(it && it.名); if (k) 计名.set(k, (计名.get(k) || 0) + 1); }
      const 人物 = [];
      let 新序 = 0;
      for (const it of r.取值) {
        const 名 = 干净(it && it.名), 息 = 干净(it && it.息);
        const 归 = 归一卡名(名);
        if (it && it.新) {
          // 显式新建：身份＝确定性坐标；同源重放幂等；来源内容冲突且未给引用身份 ⇒ 保留原卡并明确拒绝
          新序++;
          const 身 = 铸身份(线, 坐标, 新序);
          const 已 = 卡们.find(x => x && String(x._身份 || '').trim() === 身);
          人物键.push({ 键: 身 });
          if (已) {
            if (String(已.NPC识别名 || '').trim() === 名 && String(已.简要信息 || '').trim() === 息) { 同源新登场120.push({ 名, 身, 息 }); continue; }   // 同源重放：逐字相同 ⇒ 幂等（不新增、不改动）
            未采纳.push({ 键: '登场人物', 原因: '同源身份内容冲突（未给引用身份），保留原卡：' + 身, 名, 行号: 源.行号 });
            continue;
          }
          同源新登场120.push({ 名, 身, 息 });
          人物.push({ 名, 息, 建: true, 身 });
          continue;
        }
        if (it && it.引) {
          // 身份引用：必须唯一命中当前卡片（不按名兜底、不做部分匹配）
          const 命 = 卡们.filter(x => x && String(x._身份 || '').trim() === it.引);
          if (命.length !== 1) { 未采纳.push({ 键: '登场人物', 原因: '身份引用无法唯一指向当前卡片：' + String(it.引).slice(0, 24), 名, 行号: 源.行号 }); continue; }
          人物键.push({ 键: it.引 });
          if (String(命[0].简要信息 || '').trim() !== 息) 人物.push({ 名, 息, 建: false, 身: it.引 });
          continue;
        }
        // 旧语法兼容：只兼容「唯一非占位名 + 本轮不重名 + 档案键不冲突」；无法证明同一人则拒更新留原卡
        const 命中 = 卡们.filter(x => x && String(x.NPC识别名 || '').trim() === 名);
        if (命中.length === 0) {
          新序++;
          const 身 = 铸身份(线, 坐标, 新序);
          人物键.push({ 键: 身 });
          人物.push({ 名, 息, 建: true, 身 });
          continue;
        }
        if (命中.length > 1) { 未采纳.push({ 键: '登场人物', 原因: '同名不唯一（' + 命中.length + ' 张卡），无法证明同一人：' + 名, 名, 行号: 源.行号 }); continue; }
        if (占位识别名(名)) { 未采纳.push({ 键: '登场人物', 原因: '占位名无法证明同一人，需用 引用 或 新建：' + 名, 名, 行号: 源.行号 }); continue; }
        if ((计名.get(归) || 0) > 1) { 未采纳.push({ 键: '登场人物', 原因: '本轮同名出现 ' + 计名.get(归) + ' 条，无法证明同一人：' + 名, 名, 行号: 源.行号 }); continue; }
        if ((档.get(归) || []).length > 1) { 未采纳.push({ 键: '登场人物', 原因: '同名持久档案键冲突（' + (档.get(归) || []).length + ' 个），不能按名认领：' + 名, 名, 行号: 源.行号 }); continue; }
        const 卡 = 命中[0];
        const 身 = String(卡._身份 || '').trim();
        人物键.push({ 键: 身 || 归 });
        if (String(卡.简要信息 || '').trim() !== 息) 人物.push({ 名, 息, 建: false, 身 });
      }
      if (人物.length) 补丁.人物 = 人物;
    } else {
      const 心情 = {};
      for (const { 名, 心 } of r.取值) {
        const 命 = 找角色(数据, 名);
        if (!命 || 命.表名 !== '重要角色') { 未采纳.push({ 键: '角色心情', 原因: '重要角色不存在：' + 名, 名 }); continue; }
        if (String(命.条.角色心情 || '') === 心) continue;
        心情[名] = 心;
      }
      if (Object.keys(心情).length) 补丁.心情 = 心情;
    }
  }
  if (补丁.潜行状态 !== undefined && 补丁.情境标志 === undefined) {
    const 旧标 = (数据.顶层 && 数据.顶层.情境标志) || {};
    const 允许潜行 = 补丁.潜行状态 === '正常潜行' || 补丁.潜行状态 === '高度隐蔽';
    const 新标 = { 战斗中: !!旧标.战斗中, 潜行中: 允许潜行, 处于庇护所: !!旧标.处于庇护所 };
    if (Boolean(旧标.潜行中) !== 新标.潜行中) {
      补丁.情境标志 = 新标;
      补正.push({ 键: '情境标志', 原因: '随 潜行状态 联动重算 潜行中=' + (新标.潜行中 ? 'true' : 'false') });
    }
  }
  const 可选条目 = new Set(['角色心情', '目击物品', '角色状态目击']);
  const 分型未采纳 = 未采纳.map(条 => ({ ...条, 类型: !允许键.includes(条.键) ? '未知扩展字段' : 可选条目.has(条.键) ? '可选条目' : '原子字段' }));
  return { 有块: true, 行, 补丁, 未采纳: 分型未采纳, 补正, 人物键, 同源新登场120, 原文 };
}

/** 应用补丁（原地改传入的 stat_data）→ 返回本次真正写入的字段名 */
export function 应用补丁(数据, 补丁) {
  const 写 = [];
  if (!数据 || !补丁) return 写;
  应用新增键(数据, 补丁, 写);
  if (补丁.地点 !== undefined) { (数据.顶层 = 数据.顶层 || {}).地点 = 补丁.地点; 写.push('地点'); }
  if (补丁.关键标记 !== undefined) { (数据.顶层 = 数据.顶层 || {}).关键标记 = 补丁.关键标记; 写.push('关键标记'); }
  if (补丁.心情) {
    const 表 = (数据.角色 = 数据.角色 || {}).重要角色 || {};
    for (const [名, 心] of Object.entries(补丁.心情)) {
      if (!对象.hasOwn(表, 名) || !表[名] || typeof 表[名] !== 'object') continue;
      表[名].角色心情 = 心;
      写.push('角色心情:' + 名);
    }
  }
  if (补丁.气温 !== undefined) { (数据.顶层 = 数据.顶层 || {}).气温 = 补丁.气温; 写.push('气温'); }
  if (补丁.附加环境 !== undefined) { (数据.顶层 = 数据.顶层 || {}).附加环境 = 保护现场环境因素归属(补丁.附加环境, 数据.顶层?.附加环境).值; 写.push('附加环境'); }
  if (补丁.情境标志 !== undefined) {
    const 顶 = (数据.顶层 = 数据.顶层 || {});
    const 标 = (顶.情境标志 = 顶.情境标志 || {});
    for (const k of 情境标志枚举) 标[k] = 补丁.情境标志[k];
    写.push('情境标志');
  }
  if (补丁.最近感染者距离 !== undefined || 补丁.最近感染者方向 !== undefined) {
    const 顶 = (数据.顶层 = 数据.顶层 || {});
    const 潜 = (顶.潜行与索敌状态 = 顶.潜行与索敌状态 || {});
    if (补丁.最近感染者距离 !== undefined) { 潜.最近感染者距离 = 补丁.最近感染者距离; 写.push('最近感染者距离'); }
    if (补丁.最近感染者方向 !== undefined) { 潜.最近感染者方向 = 补丁.最近感染者方向; 写.push('最近感染者方向'); }
  }
  if (补丁.目击) {
    const 现在 = String((数据.顶层 && 数据.顶层.时间) || '');
    for (const { 名, 状态键, 值, 置信度, 来源 } of 补丁.目击) {
      const 命 = 找角色(数据, 名);
      if (!命) continue;
      const 视 = (命.条.角色状态目击 = 命.条.角色状态目击 || {});
      视[状态键] = { 值, 得知时间: 现在, 来源: 来源 === '坦白' ? '坦白' : '目击', 置信度 };
      写.push('角色状态目击:' + 名 + '.' + 状态键);
    }
  }
  if (补丁.响度 !== undefined || 补丁.环境音 !== undefined) {
    const 顶 = (数据.顶层 = 数据.顶层 || {});
    const 潜 = (顶.潜行与索敌状态 = 顶.潜行与索敌状态 || {});
    const 设 = (组, 键, 值) => { 潜[组] = 潜[组] || {}; 潜[组][键] = 值; };
    if (补丁.响度 !== undefined) { (数据.主角 = 数据.主角 || {}).响度 = 补丁.响度; 设('听觉状态', '当前响度', 补丁.响度); 写.push('响度'); }
    if (补丁.环境音 !== undefined) { 顶.环境音 = 补丁.环境音; 设('听觉状态', '环境音', 补丁.环境音); 写.push('环境音'); }
  }
  if (补丁.位置) {
    for (const { 键, 距离, 方向 } of 补丁.位置) {
      const 命 = 找敌人(数据, 键);
      if (!命) continue;
      if (距离 != null) 命.条.敌人距离 = 距离;
      if (方向) 命.条.敌人方向 = 方向;
      写.push('敌人位置:' + 键);
    }
  }
  if (补丁.冲击 !== undefined) { (数据.主角 = 数据.主角 || {}).冲击 = 补丁.冲击; 写.push('冲击'); }
  if (补丁.警戒等级 !== undefined) { (数据.顶层 = 数据.顶层 || {}).潜行与索敌状态 = 数据.顶层.潜行与索敌状态 || {}; 数据.顶层.潜行与索敌状态.警戒等级 = 补丁.警戒等级; 写.push('警戒等级'); }
  if (补丁.潜行状态 !== undefined) { (数据.顶层 = 数据.顶层 || {}).潜行与索敌状态 = 数据.顶层.潜行与索敌状态 || {}; 数据.顶层.潜行与索敌状态.当前潜行状态 = 补丁.潜行状态; 写.push('潜行状态'); }
  if (补丁.敌人) {
    for (const { 键, 字段, 值 } of 补丁.敌人) {
      const 命 = 找敌人(数据, 键);
      if (!命) continue;
      命.条[字段] = 值;
      写.push(字段 + ':' + 键);
    }
  }
  if (补丁.人物) {
    const 角 = (数据.角色 = 数据.角色 || {});
    const 卡们 = Array.isArray(角.登场人物卡片) ? 角.登场人物卡片 : (角.登场人物卡片 = []);
    for (const { 名, 息, 建, 身 } of 补丁.人物) {
      if (建) {
        if (卡们.some(x => x && String(x._身份 || '').trim() === 身)) continue; // 预占：身份已被占用即不重复铸造
        卡们.push({
          NPC识别名: 名, 简要信息: 息, 背景故事: '', 外表描述: '', 当前行动目标: '',
          登场时间: String((数据.顶层 && 数据.顶层.时间) || ''), 是否已加入档案: false, _身份: 身,
        });
        写.push('登场人物:' + 名 + '(新)');
      } else {
        const 卡 = (身 ? 卡们.find(x => x && String(x._身份 || '').trim() === 身) : null)
          || 卡们.find(x => x && String(x.NPC识别名 || '').trim() === 名);
        if (卡) { 卡.简要信息 = 息; 写.push('登场人物:' + 名); }
      }
    }
  }
  return 写;
}

/** 应用新增键（经过/关键决策/持有手机/手机开机/状态/羁绊/目击物品）→ 记入 写 列表 */
function 应用新增键(数据, 补丁, 写) {
  if (补丁.经过 !== undefined) {
    const 顶 = (数据.顶层 = 数据.顶层 || {});
    const 新 = 加秒(顶.时间, 补丁.经过);
    if (新) { 顶.时间 = 新; 写.push('经过'); }
    if (!补丁.经过) 写.push('经过(未推进)');
  }
  if (补丁.关键决策 !== undefined) { const 顶 = (数据.顶层 = 数据.顶层 || {}); 顶.关键决策 = 补丁.关键决策; 写.push('关键决策'); }
  if (补丁.持有手机 !== undefined || 补丁.手机开机 !== undefined) {
    const 顶 = (数据.顶层 = 数据.顶层 || {});
    const 小 = (顶.小手机 = 顶.小手机 || {});
    const 设备 = (小.设备状态 = 小.设备状态 || {});
    if (补丁.持有手机 !== undefined) { 设备.是否持有手机 = 补丁.持有手机; 写.push('持有手机'); }
    if (补丁.手机开机 !== undefined) { 设备.是否开机 = 补丁.手机开机; 写.push('手机开机'); }
  }
  if (补丁.状态) {
    const 主 = (数据.主角 = 数据.主角 || {});
    const 状 = (主.状态 = (主.状态 && typeof 主.状态 === 'object') ? 主.状态 : {});
    for (const [部位, 条] of 对象.entries(补丁.状态)) { 状[部位] = 条; 写.push('状态:' + 部位); }
  }
  if (补丁.羁绊) {
    const 角 = (数据.角色 = 数据.角色 || {});
    const 库 = (角.重要角色 = 角.重要角色 || {});
    for (const { 名, 值 } of 补丁.羁绊) {
      const 条 = 对象.hasOwn(库, 名) ? 库[名] : Object.values(库).find(v => v && typeof v === 'object' && 同名(v.称呼, 名));
      if (!条 || typeof 条 !== 'object') continue;
      条.角色羁绊 = 值;
      写.push('羁绊:' + 名);
    }
  }
  if (补丁.目击物品) {
    for (const { 名, 条 } of 补丁.目击物品) {
      const 角 = 找角色(数据, 名);
      if (角) { 角.条.角色目击物品 = 条; 写.push('目击物品:' + 名); continue; }
      const 敌 = 找人类敌人(数据, 名);
      if (敌) { 敌.条.敌人目击物品 = 条; 写.push('目击物品:' + 名); }
    }
  }
}
// ============ 运行时（酒馆内） ============
const 记账键 = '现场块状态';
const 快照注入ID = '现场快照告知';
const 破坏性键 = ['冲击', '敌人冲击']; // 同一事件里由冷代码结算后清零，重放即重复结算
const 改写预期键 = ['地点', '附加环境', '位置', '响度', '环境音', '冲击', '敌人', '状态', '羁绊']; // 冷代码在同一事件里按机制改写（状态：疾病治愈/软标记同步；羁绊：±1 级与关键抉择校验），值变化属预期

function 取Mvu() {
  try { if (typeof Mvu !== 'undefined' && Mvu && Mvu.getMvuData) return Mvu; } catch (e) { }
  try { const t = window.top; if (t && t.Mvu && t.Mvu.getMvuData) return t.Mvu; } catch (e) { }
  try { const p = window.parent; if (p && p.Mvu && p.Mvu.getMvuData) return p.Mvu; } catch (e) { }
  return null;
}

/* ---------- 归属（跨聊天防串写）：一次操作只允许作用于它开始时所在的那一个聊天 ---------- */
/** 当前聊天标识：优先 getCurrentChatId()，其次 chatId；两者都取不到时用 chatMetadata 对象身份兜底（切聊天时该对象会被换掉） */
function 当前聊天属性() {
  try {
    const ctx = SillyTavern.getContext();
    let id = null;
    try { if (typeof ctx.getCurrentChatId === 'function') id = ctx.getCurrentChatId(); } catch (e) { }
    if (id === undefined || id === null || id === '') id = (ctx.chatId === undefined || ctx.chatId === null || ctx.chatId === '') ? null : ctx.chatId;
    return { 聊天: id === null ? null : String(id), 账: (ctx && ctx.chatMetadata) || null };
  } catch (e) { return { 聊天: null, 账: null }; }
}
/** 抓一次归属：够证「同一个聊天」的两条凭据（聊天标识 / chatMetadata 对象身份）＋本脚本代次 */
function 抓归属() {
  const a = 当前聊天属性();
  return { 聊天: a.聊天, 账: a.账, 代: 本脚本代次 };
}
/** 归属是否仍是抓取时那一个：脚本退场/换任、聊天标识或 chatMetadata 身份变化都算「已离开」；两条都证不了时保守按已离开处理 */
function 归属仍在(归) {
  if (!归) return false;
  if (!脚本在任()) return false; // 热重载被接管/退场：旧代次协程一律不再动手
  if (归.代 !== undefined && 归.代 !== 本脚本代次) return false;
  const a = 当前聊天属性();
  if (归.聊天 != null && a.聊天 != null) return 归.聊天 === a.聊天;
  if (归.账 && a.账) return 归.账 === a.账;
  return false;
}

/** 末楼 = 消息楼层号与正文同源（不再出现「读的楼 ≠ 写的楼」） */
function 读末楼() {
  try {
    const 楼 = getChatMessages(-1);
    if (Array.isArray(楼) && 楼.length) {
      const 末 = 楼[楼.length - 1];
      if (末 && 末.message_id !== undefined && 末.message_id !== null) return { id: 末.message_id, 文: String(末.message || ''), 用户: !!末.is_user };
    }
  } catch (e) { }
  try {
    const ctx = SillyTavern.getContext();
    const 末 = ctx.chat && ctx.chat[ctx.chat.length - 1];
    return { id: 'latest', 文: String((末 && 末.mes) || ''), 用户: !!(末 && 末.is_user) };
  } catch (e) { return { id: 'latest', 文: '', 用户: false }; }
}

function 读楼层数据(id) {
  const mvu = 取Mvu();
  if (!mvu) return null;
  try { const d = mvu.getMvuData({ type: 'message', message_id: id === undefined ? 'latest' : id }); return d && d.stat_data ? d : null; } catch (e) { return null; }
}

// 生成读源选择：与冷代码 同步待办注入 的读口同一规则（同一测试表证明契约一致）。
//   排除末楼＝类型属于 regenerate/swipe 且末楼确为 AI 楼（is_user !== true）；平台在末条为玩家消息时保留该楼（真实酒馆/public/script.js:4345-4350）。
//   上界＝期望回复楼号-1；期望回复楼为 0 时取 0（对齐平台 vn(0===e?1:e)）。
//   命中条件与平台 vn/gn 一致：候选楼「当前 swipe 页」同时具备 stat_data 与 schema；合法 system 恢复标记楼保留为可用来源。
//   可辨项：quiet / impersonate 由 type 携带（真实酒馆/public/script.js:4249 isImpersonate = type == 'impersonate'）、dryRun 是事件第三参数（script.js:4240 显式传递）；三者平台都不删末楼（script.js:4348），quiet/impersonate 因不在排除集合内而读末楼当前快照，与平台一致。
//   不可辨项：depth（script.js:4231 解构选项、4240 载荷不含它）与 forceMesId 不在载荷内 ⇒ depth>0（平台同样不删末楼）无法区分，一律按末楼规则处理。
//   regenerate + dryRun 时平台保留末楼；本读口按重生成预期排除末 AI 楼（基线早一楼）。
// 与 MVU gn 的有效性契约对齐：stat_data 与 schema 均 !== undefined（显式 undefined / 继承键同一判据）
const 页有基线 = v => !!(v && typeof v === 'object' && v.stat_data && typeof v.stat_data === 'object' && v.schema !== undefined);
function 页指纹(页对象) {
  let s = '';
  try { s = JSON.stringify(页对象 && 页对象.stat_data); } catch (e) { s = ''; }
  const t = String(s == null ? '' : s);
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return t.length + '-' + h.toString(36);
}
// 页号规范（平台口径 variables[swipe_id ?? 0]）：消息在场而 swipe_id 缺省（undefined/null）＝第 0 页（合法，不是缺页）；
//   显式给值必须是 >=0 的整数（数字或数字串），否则＝页号非法（拒绝，不得回退第 0 页）；消息对象缺失由调用方先行拒绝。
function 规范页号(m) {
  if (!m || typeof m !== 'object') return { ok: false, 页: null };
  const 原 = m.swipe_id;
  if (原 === undefined || 原 === null) return { ok: true, 页: 0 };
  const n = (typeof 原 === 'number') ? 原 : (typeof 原 === 'string' && 原.trim() !== '' ? Number(原) : NaN);
  if (!Number.isInteger(n) || n < 0) return { ok: false, 页: null };
  return { ok: true, 页: n };
}
// 读基线页：先捕获消息对象与页号（缺省＝第 0 页），再读该页变量（禁止读后才取页号——否则会把旧页对象贴到新页号）
//   chat 数组直读（零克隆权威数据）优先，Mvu 仅作回退——与冷代码 读楼层页对象 同一读取顺序；消息缺失或页号非法一律不读。
function 读基线页(楼) {
  let ctx = null;
  try { ctx = SillyTavern.getContext(); } catch (e) { return null; }
  const m = (ctx && Array.isArray(ctx.chat) && typeof 楼 === 'number' && 楼 >= 0 && 楼 < ctx.chat.length) ? ctx.chat[楼] : null;
  if (!m) return null;
  const 页判 = 规范页号(m);
  if (!页判.ok) return null;
  const 页 = 页判.页;
  try {
    const v = Array.isArray(m.variables) ? m.variables[页]
      : (m.variables && typeof m.variables === 'object' ? (m.variables[页] ?? null) : null);
    if (v && typeof v === 'object') return { 消息: m, 页: 页, 页对象: v, 来源: 'chat' };
  } catch (e) { /* 回退 Mvu */ }
  try {
    const mvu = 取Mvu();
    if (mvu && typeof mvu.getMvuData === 'function') {
      const v = mvu.getMvuData({ type: 'message', message_id: 楼 });
      if (v && typeof v === 'object') return { 消息: m, 页: 页, 页对象: v, 来源: 'mvu' };
    }
  } catch (e) { /* 两条路径都不可用：按无合法基线处理 */ }
  return null;
}
function 生成需排除末楼(type, 干跑) {
  if (干跑 === true) return false; // dryRun 时平台不删末楼（script.js:4348）⇒ 不排除末 AI 楼
  if (type !== 'regenerate' && type !== 'swipe') return false;
  let ctx = null;
  try { ctx = SillyTavern.getContext(); } catch (e) { return false; }
  const 末 = (ctx && Array.isArray(ctx.chat) && ctx.chat.length) ? ctx.chat[ctx.chat.length - 1] : null;
  return !!(末 && 末.is_user !== true);
}
function 选生成基线楼(type, 干跑) {
  let ctx = null;
  try { ctx = SillyTavern.getContext(); } catch (e) { return null; }
  if (!ctx || !Array.isArray(ctx.chat) || !ctx.chat.length) return null;
  const 期望 = 生成需排除末楼(type, 干跑) ? ctx.chat.length - 1 : ctx.chat.length;
  let 上界 = 期望 - 1;
  if (期望 === 0) 上界 = 0;
  if (上界 > ctx.chat.length - 1) 上界 = ctx.chat.length - 1;
  for (let i = 上界; i >= 0; i--) {
    const r = 读基线页(i);
    if (r && 页有基线(r.页对象)) return { 楼号: i, 页: r.页, 页对象: r.页对象, 消息: r.消息, 来源: r.来源, 指纹: 页指纹(r.页对象) };
  }
  return null;
}
// 楼页复核：重新取上下文复核「消息对象身份 + 页号 + 页对象身份/指纹」（聊天标识由 归属仍在 一并复核）
//   同楼号同页号不等于同一消息对象；楼层缺失或页号非法一律不放行（缺楼不得当第 0 页）；消息在场而 swipe_id 缺省＝平台第 0 页（合法）；被替换的页对象不放行。
function 基线页仍在(基) {
  try {
    const ctx = SillyTavern.getContext();
    const m = (ctx && Array.isArray(ctx.chat)) ? ctx.chat[基.楼号] : null;
    if (!m || m !== 基.消息) return false;
    const 页判 = 规范页号(m);
    if (!页判.ok || !Number.isInteger(基.页) || 页判.页 !== 基.页) return false;
    const 页 = 页判.页;
    const v = Array.isArray(m.variables) ? m.variables[页]
      : (m.variables && typeof m.variables === 'object' ? (m.variables[页] ?? null) : null);
    if (v && typeof v === 'object' && v === 基.页对象) return true;
    return 基.来源 === 'mvu' && 页指纹(v) === 基.指纹;
  } catch (e) { return false; }
}
const 指纹 = 文 => {
  const s = String(文 == null ? '' : 文);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return s.length + '-' + h.toString(36);
};

/** 卡片名归一（与小手机 _小手机.js 的 卡片名归一 同口径：剥零宽字符与空白） */
const 归一卡名 = v => String(干净(v)).replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, '').trim();
/** 非负整数（数值/数字串）：空串、null、布尔、容器、负数、小数、非数字串一律 null（未知；不得当成 0） */
function 非负整数(v) {
  if (typeof v === 'number') return (Number.isInteger(v) && v >= 0) ? v : null;
  if (typeof v === 'string') { const t = v.trim(); return /^\d+$/.test(t) ? Number(t) : null; }
  return null;
}
/** 读线号（严格）：{ 有: 字段是否存在, 值: 非负整数|null }——显式 0 有效；有字段但非法/缺值＝未知；字段缺省才是首线兼容 */
function 读线号严格(派生) {
  if (!派生 || typeof 派生 !== 'object') return { 有: false, 值: null };
  const 时 = 派生.时间线状态;
  if (!时 || typeof 时 !== 'object' || !('当前序号' in 时)) return { 有: false, 值: null };
  return { 有: true, 值: 非负整数(时.当前序号) };
}
/** 聊天短哈希（已核聊天的确定性指纹；不可证时 'X'；不含随机成分） */
function 聊天短哈希(聊天) {
  const s = String(聊天 == null ? '' : 聊天).trim();
  if (!s) return 'X';
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(-6);
}
/** 页号（严格）：缺省（undefined/null＝平台 swipe_id ?? 0）→ 0；显式须为非负整数（数值/数字串）→ 值；非法 → null（未知，不猜 0） */
function 页号严格(m) {
  if (!m || typeof m !== 'object') return null;
  const 原 = m.swipe_id;
  if (原 === undefined || 原 === null) return 0;
  return 非负整数(原);
}
/** 占位识别名（不能作为同一人的证明）：？？？/未知/不明/未详/不详一类 */
function 占位识别名(名) {
  const t = 归一卡名(名).replace(/[?？*＊·・\s]/g, '');
  return !t || ['未知', '不明', '未详', '不详', '未知名', '未知人物', '某人'].includes(t);
}
/** 脚本铸造的卡片身份形（不接受自造/部分匹配）：C 现场建立 / B 脚本补铸 */
const 身份形 = /^[CB](?:[0-9]+|X)H(?:[0-9a-z]{1,8}|X)F(?:[0-9]+|X)P(?:[0-9]+|X)N[0-9]{1,4}$/;
function 是身份(v) { return 身份形.test(String(v == null ? '' : v).trim()); }
/** 持久档案键 → 归一名索引（同名多键＝冲突，不能按名认领） */
function 档案归一名(数据) {
  const 表 = new Map();
  for (const 角 of [数据 && 数据.角色 && 数据.角色.重要角色, 数据 && 数据.角色 && 数据.角色.路人角色]) {
    if (!角 || typeof 角 !== 'object') continue;
    for (const 键 of Object.keys(角)) { const 归 = 归一卡名(键); if (!归) continue; if (!表.has(归)) 表.set(归, []); 表.get(归).push(键); }
  }
  return 表;
}
/** 卡片身份铸造（脚本拥有、确定性、无随机数、不含简介哈希）：C<线号|X>H<聊天哈希|X>F<楼号|X>P<页号|X>N<序号> */
function 铸身份(线, 坐标, 序号) {
  const 线v = (线 === 0) ? 0 : 非负整数(线);
  const 线s = (线v == null) ? 'X' : String(线v);
  const 聊 = (坐标 && 坐标.聊天) ? String(坐标.聊天) : 'X';
  const 楼s = (坐标 && 坐标.楼 != null && String(坐标.楼) !== '') ? String(坐标.楼) : 'X';
  const 页s = (坐标 && 坐标.页 != null && String(坐标.页) !== '') ? String(坐标.页) : 'X';
  return 'C' + 线s + 'H' + 聊 + 'F' + 楼s + 'P' + 页s + 'N' + String(序号);
}
/** 身份坐标：已核聊天哈希 + 合法楼页（楼号非非负整数记 X；页号缺省才是合法 0，显式非法记 X） */
function 身份坐标(归属, 楼) {
  const 聊天 = 聊天短哈希(归属 && 归属.聊天);
  const 楼号 = (楼 && 楼.id !== undefined && 楼.id !== null && /^\d+$/.test(String(楼.id))) ? String(楼.id) : 'X';
  let 页 = null;
  try {
    const ctx = SillyTavern.getContext();
    const i = Number(楼号);
    const m = (ctx && Array.isArray(ctx.chat) && Number.isInteger(i) && i >= 0 && i < ctx.chat.length) ? ctx.chat[i] : null;
    页 = 页号严格(m);
  } catch (e) { /* 读不到上下文：坐标未知（记 X），不猜 0 */ }
  return { 聊天: 聊天, 楼: 楼号, 页: 页 == null ? 'X' : String(页) };
}
/** 数据当前线号（目击归属口径）：字段缺省（无时间线状态/无当前序号键）→ 1（框架首线兼容）；
 *  显式值须为非负整数（0 有效）；有字段但 null/布尔/容器/空串/非法 → null＝未知（不污染为 1）。 */
function 目击线(数据) {
  try { const r = 读线号严格(数据 && 数据.顶层 && 数据.顶层._派生); return r.有 ? r.值 : 1; } catch (e) { return 1; }
}
/** 记录「本轮现场块提到的 NPC 最近相遇时间」（含信息未变化的重逢；chatMetadata 持久，小手机据此判断多久没见）
 *  键＝卡片身份（无身份卡退回归一识别名）；值＝{ 时, 线 }，线号取目击归属口径。
 *  归属失效即不记（零写入），不写任何「当前线在场」的伪证据。 */
function 记相遇(键列, 时刻, 归属, 线号) {
  if (!Array.isArray(键列) || !键列.length) return;
  if (归属 && !归属仍在(归属)) { console.warn('[现场块] 已离开原聊天，跳过相遇记账'); return; }
  const 线 = (线号 === 0) ? 0 : 非负整数(线号); // null/非法＝未知（记 null，不污染为 1）
  const 键们 = [];
  for (const x of 键列) { const k = 干净(x && x.键); if (k) 键们.push(k); }
  if (!键们.length) return;
  try {
    const ctx = SillyTavern.getContext();
    const 账 = (ctx.chatMetadata && ctx.chatMetadata[记账键]) || {};
    const 表 = (账.相遇 && typeof 账.相遇 === 'object') ? 账.相遇 : (账.相遇 = {});
    键们.forEach(k => { 表[k] = { 时: String(时刻 || ''), 线: 线 }; });
    ctx.chatMetadata[记账键] = 账;
    if (typeof ctx.saveMetadata === 'function') ctx.saveMetadata();
  } catch (e) { }
}
const 对象 = Object;
function 读记账() { try { const ctx = SillyTavern.getContext(); return (ctx.chatMetadata && ctx.chatMetadata[记账键]) || {}; } catch (e) { return {}; } }
function 记一笔(条目) {
  try {
    const ctx = SillyTavern.getContext();
    const 旧 = (ctx.chatMetadata && ctx.chatMetadata[记账键]) || {};
    对象.assign(旧, 条目);
    ctx.chatMetadata[记账键] = 旧;
    if (typeof ctx.saveMetadata === 'function') ctx.saveMetadata();
  } catch (e) { }
}

/** 第二次解析只重放「上一次被拒的行」：按 源键（+名）精确匹配；已写入的行一律不重放 */
export function 过滤重试(补丁, 失败) {
  const 补丁到源 = { 位置: '敌人位置', 人物: '登场人物', 心情: '角色心情', 目击: '角色状态目击' };
  const 名集 = new Map();
  const 取集 = k => { let o = 名集.get(k); if (!o) { o = { 整键: false, 名: new Set() }; 名集.set(k, o); } return o; };
  for (const f of 失败 || []) {
    if (!f || !f.键) continue;
    const o = 取集(f.键);
    if (f.名) o.名.add(f.名);
    else o.整键 = true;
  }
  const 出 = {};
  for (const [键, 值] of 对象.entries(补丁)) {
    if (键 === '敌人') {
      const 留 = 值.filter(it => { const o = 名集.get(it.字段); if (!o) return false; return o.整键 || o.名.has(it.名); });
      if (留.length) 出.敌人 = 留;
      continue;
    }
    const 源 = 补丁到源[键] || 键;
    const o = 名集.get(源);
    if (!o) continue;
    if (键 === '心情') {
      const m = {};
      for (const [名, v] of 对象.entries(值)) if (o.整键 || o.名.size === 0 || o.名.has(名)) m[名] = v;
      if (对象.keys(m).length) 出.心情 = m;
      continue;
    }
    if (Array.isArray(值)) { const 留 = 值.filter(it => o.整键 || o.名.has(it.名)); if (留.length) 出[键] = 留; continue; }
    if (破坏性键.includes(源) && !o.整键 && o.名.size === 0) continue;
    出[键] = 值;
  }
  return 出;
}

/** 破坏性申报（冷代码在同一事件里结算清零）在重复触发时不得复活 */
function 去破坏性(补丁, 键s) {
  const 出 = {};
  for (const [k, v] of 对象.entries(补丁)) {
    if ((破坏性键.includes(k) || k === '经过') && 键s.includes(k)) continue; // 经过＝时间累加，同楼重放会双算
    if (k === '敌人') { const 留 = v.filter(it => !(it.字段 === '敌人冲击' && 键s.includes('敌人冲击'))); if (留.length) 出.敌人 = 留; continue; }
    出[k] = v;
  }
  return 出;
}

/** 本楼变量还没落盘时的补跑：每 2 秒一次、最多 120 秒；成功或退场即停 */
let 补跑定时器 = null, 补跑剩余 = 0;
function 停补跑() { try { if (补跑定时器) { clearInterval(补跑定时器); 补跑定时器 = null; } } catch (e) { } }
function 安排补跑() {
  if (补跑定时器) return;
  补跑剩余 = 60;
  补跑定时器 = setInterval(() => {
    if (!脚本在任()) { 停补跑(); return; }
    if (--补跑剩余 <= 0) { 停补跑(); return; }
    Promise.resolve().then(() => 跑一轮('补跑')).catch(() => { });
  }, 2000);
}

/** 主流程：解析末楼 → 构建补丁 → 写入该楼 stat_data；选项.只重试=true 时只重放上一次被拒的行 */
async function 跑一轮(来源, 选项) {
  const 定时桥 = (window.top || window).deathReturnTimedInputV1;
  if (typeof 定时桥 === 'function') {
    if (!脚本在任()) throw Error('SCENE_OWNER_EXPIRED');
    const 定时归属 = (选项 && 选项.归属) || 抓归属();
    if (!归属仍在(定时归属)) throw Error('STALE_REQUEST');
    const 定时楼 = 读末楼();
    if (定时楼.用户) return null;
    if (选项 && 选项.楼 != null && String(选项.楼) !== String(定时楼.id)) throw Error('SCENE_MESSAGE_CHANGED');
    if (定时桥('scope', { index: Number(定时楼.id) })) return 定时桥('scene', { text: 定时楼.文, buildPatch: 构建补丁, applyPatch: 应用补丁,
      identityContext: { 坐标: 身份坐标(定时归属, 定时楼) } });
  }
  const 只重试 = !!(选项 && 选项.只重试);
  // 事件载荷路径：直接改「将要落盘的对象」，不再另写一次（避免双写与平台回写竞态）
  const 载荷 = (选项 && 选项.载荷 && 选项.载荷.stat_data && typeof 选项.载荷.stat_data === 'object') ? 选项.载荷 : null;
  const mvu = 取Mvu();
  if (!mvu) { console.warn('[现场块] 未取到 Mvu 对象，跳过'); return null; }
  // 归属：事件触发时抓的那一份优先（过期事件直接放弃）；否则以本次进入时为准。
  const 归属 = (选项 && 选项.归属) || 抓归属();
  if (!归属仍在(归属)) { console.warn('[现场块] 已离开原聊天，跳过过期协程（来源：' + 来源 + '）'); return null; }
  const 楼 = 读末楼();
  if (楼.用户) return null; // 玩家消息不会有现场块：静默跳过
  // 有事件楼号时只处理同一末楼；回退读口用当前 chat 下标证明 latest，证明不了则跳过。
  if (选项 && 选项.楼 !== undefined && 选项.楼 !== null) {
    let 末楼号 = 楼.id;
    if (末楼号 === 'latest') {
      try {
        const chat = SillyTavern.getContext().chat;
        末楼号 = Array.isArray(chat) && chat.length ? chat.length - 1 : null;
      } catch (e) { 末楼号 = null; }
    }
    if (末楼号 === null || String(选项.楼) !== String(末楼号)) {
      console.warn('[现场块] 事件楼（' + 选项.楼 + '）已不是可证末楼（' + String(末楼号) + '），跳过过期事件（来源：' + 来源 + '）');
      return null;
    }
  }
  const 当前 = 载荷 ? { stat_data: 载荷.stat_data } : 读楼层数据(楼.id);
  const 身份上下文 = { 坐标: 身份坐标(归属, 楼), 线: 目击线(当前 && 当前.stat_data) };
  const 解析 = 构建补丁(楼.文, 当前 && 当前.stat_data, 身份上下文);
  if (!解析.有块) { console.info('[现场块] 本楼无现场块（来源：' + 来源 + '）'); return null; }
  const 本次指纹 = 指纹(解析.原文);
  const 记账0 = 读记账();
  const 上轮 = 记账0.本轮 || null;
  const 同块 = !!(上轮 && 上轮.指纹 === 本次指纹 && String(上轮.楼) === String(楼.id));
  // 事件载荷路径的准入（保持既有语义：事件里只做「首次写入」与「重放被拒行」，不重放整块）：
  //   · 本轮该楼尚无记录 → 首次：全量写进载荷；
  //   · 同块且上轮有被拒行 → 只重放被拒行；
  //   · 其余（同块无失败 / 换块/文本微调）→ 不在事件里重放，直接退出。
  const 同楼本轮早 = !!(上轮 && String(上轮.楼) === String(楼.id));
  const 载荷首用 = !!载荷 && !同楼本轮早;
  const 载荷重试 = !!载荷 && 同楼本轮早 && 同块 && Array.isArray(上轮.失败) && 上轮.失败.length > 0;
  if (载荷 && !载荷首用 && !载荷重试) return null;
  const 重试模式 = 只重试 || 载荷重试;
  if (!当前) {
    // 直播下本楼变量比正文晚落盘（额外模型解析）：留凭据 + 补跑，绝不静默丢弃
    const 旧补 = 记账0.待补 || null;
    const 同补 = !!(旧补 && 旧补.指纹 === 本次指纹 && String(旧补.楼) === String(楼.id));
    记一笔({ 待补: { 楼: 楼.id, 指纹: 本次指纹, 首见: (同补 && 旧补.首见) || Date.now(), 试: (同补 && 旧补.试) || 0 } });
    安排补跑();
    console.warn('[现场块] 本楼变量未就绪，已登记补跑（来源：' + 来源 + '）');
    return null;
  }
  const 待补 = 记账0.待补 || null;
  const 补跑 = !!(待补 && String(待补.楼) === String(楼.id) && 待补.指纹 === 本次指纹);
  if (补跑) { 记一笔({ 待补: null }); 停补跑(); }
  const 旧已写键 = (同块 && Array.isArray(上轮.已写键)) ? 上轮.已写键 : [];
  const 旧已写 = (同块 && Array.isArray(上轮.已写)) ? 上轮.已写 : [];
  const 记键 = a => Array.from(new Set(旧已写键.concat(a)));
  const 记写 = a => Array.from(new Set(旧已写.concat(a)));
  let 补丁 = 解析.补丁, 未采纳 = 解析.未采纳, 补正 = 解析.补正, 冲突 = [];
  if (重试模式 && 同块) {
    let 过滤 = {};
    try { 过滤 = 过滤重试(补丁, 上轮.失败); }
    catch (e) { console.warn('[现场块] 重试映射异常，本轮跳过重放：' + (e && e.message)); return null; }
    补丁 = 过滤;
    const 失败键 = new Set((上轮.失败 || []).map(x => x.键));
    未采纳 = 解析.未采纳.filter(x => 失败键.has(x.键));
    补正 = [];
    // 已写入的声明值若与当前值不一致（且不是冷代码按机制改写的量），说明有别的写入方在同一事件里覆盖过 → 记账告警，不抢写
    冲突 = 旧已写键.filter(k => (k in 解析.补丁) && !改写预期键.includes(k));
    if (冲突.length) console.warn("[现场块] 声明值被其它写入方改写：" + 冲突.join("、"));
  } else if (重试模式) {
    if (!补跑) { console.info('[现场块] 无同块待重试记录（来源：' + 来源 + '）'); return null; }
  } else if (同块) {
    // 同一楼同一块重复触发：已写过的破坏性申报不得重写（冷代码已在同一事件里结算清零）
    const 不复写 = [];
    if (旧已写键.includes('冲击') || 旧已写.includes('冲击')) 不复写.push('冲击');
    if (旧已写键.includes('敌人') || 旧已写.some(x => String(x).indexOf('敌人冲击') === 0)) 不复写.push('敌人冲击');
    if (旧已写键.includes('经过')) 不复写.push('经过'); // 时间已在本楼推进过：重入不重放
    if (不复写.length) 补丁 = 去破坏性(补丁, 不复写);
  }
  const 时刻 = String((当前.stat_data.顶层 && 当前.stat_data.顶层.时间) || '');
  // 幂等锚：本楼本轮已算过的「绝对目标时刻」。重入/文本微调一律复用它，绝不再累加一次经过。
  const 先前经过 = (记账0.本轮经过 && String(记账0.本轮经过.楼) === String(楼.id)) ? String(记账0.本轮经过.结果 || '') : '';
  const 同楼本轮 = !!(记账0.本轮 && String(记账0.本轮.楼) === String(楼.id));
  if (先前经过 && 补丁.经过 !== undefined) delete 补丁.经过;
  if (!重试模式 && 同楼本轮) { try { 补丁 = 去破坏性(补丁, ['冲击', '敌人冲击']); } catch (e) { } }
  const 目标时刻 = 先前经过 || (补丁.经过 !== undefined ? (加秒(时刻, 补丁.经过) || '') : '');
  // 记相遇：用「本块有效推进后」的时刻（经过 已累加的末端），跨午夜不会落到前一日
  const 相遇时刻 = (补丁.经过 ? (加秒(时刻, 补丁.经过) || 时刻) : 时刻);
  记相遇(解析.人物键, 相遇时刻, 归属, 身份上下文.线); // 本轮现场块提到的 NPC 最近相遇（含信息未变化的重逢；键＝卡片身份，值带目击线号；离开原聊天则不记）
  if (!对象.keys(补丁).length) {
    记一笔({ 本轮: { 楼: 楼.id, 指纹: 本次指纹, 已写: 旧已写, 已写键: 记键(对象.keys(补丁)), 失败: 未采纳, 补正: 补正, 冲突: 冲突, 时间: 时刻 }, 最近: { 来源, 写: [], 未采纳, 补正, 冲突, 时间: 时刻 } });
    console.info('[现场块] 无有效变更；未采纳 ' + 未采纳.length + ' 条' + (补正.length ? '；补正 ' + 补正.length + ' 条' : ''));
    return { 写: [], 未采纳, 补正 };
  }
  let 数据 = null;
  // 载荷路径：就地改（该对象即将由平台落盘，冷代码随后在同事件里看到它）；非载荷路径：克隆后独立写回
  if (载荷) 数据 = 载荷.stat_data;
  else {
    try { 数据 = JSON.parse(JSON.stringify(当前.stat_data)); } catch (e) { console.warn('[现场块] 本楼数据无法克隆，跳过：' + (e && e.message)); return null; }
  }
  const 写 = 应用补丁(数据, 补丁);
  if (目标时刻) { 数据.顶层 = 数据.顶层 || {}; 数据.顶层.时间 = 目标时刻; } // 绝对赋值：重复触发/文本微调都不再累加
  if (!载荷) {
    // 写回前复核归属：离开原聊天即放弃本笔（零落盘）
    if (!归属仍在(归属)) { console.warn('[现场块] 写回前已离开原聊天，放弃本笔（来源：' + 来源 + '）'); return null; }
    try {
      await mvu.replaceMvuData({ ...当前, stat_data: 数据 }, { type: 'message', message_id: 楼.id });
    } catch (e) { console.warn('[现场块] 写回失败：' + (e && e.message)); return null; }
    // 写回期间若切了聊天：本笔的楼号/指纹/失败账一律不记进新聊天（新聊天的账必须干净、可正常重试）
    if (!归属仍在(归属)) { console.warn('[现场块] 写回期间已切聊天，本轮不记账（来源：' + 来源 + '）'); return null; }
  }
  if (目标时刻) 记一笔({ 本轮经过: { 楼: 楼.id, 结果: 目标时刻 } });
  记一笔({ 本轮: { 楼: 楼.id, 指纹: 本次指纹, 已写: 记写(写), 已写键: 记键(对象.keys(补丁)), 失败: 未采纳, 补正: 补正, 冲突: 冲突, 时间: 时刻 }, 最近: { 来源, 写, 未采纳, 补正, 冲突, 时间: 时刻 } });
  console.info('[现场块] 写入 ' + (写.join('、') || '（无）')
    + (补正.length ? '；补正 ' + 补正.map(x => x.键 + '(' + x.原因 + ')').join('、') : '')
    + (未采纳.length ? '；未采纳 ' + 未采纳.length + ' 条：' + 未采纳.map(x => x.键 + '(' + x.原因 + ')').join('、') : ''));
  return { 写, 未采纳, 补正 };
}

/** 生成前注入当前值快照（本卡判据不成立则撤销注入，防串台到别的角色卡）
 *  完整投影先按宿主 tokenizer 计量；超过 4000 后才逐级省略旧历史与次要信息，必要当前状态保留整行。
 *  清单与 正式版/规则世界书条目/现场变量输出（三渠道）[mvu_plot].txt 同源维护。 */
const 感知类型距离表 = Object.freeze({
  秽行: Object.freeze({ 听觉: 10, 红外: 3, 嗅觉: 0, 气味决定: 0 }),
  灾殃: Object.freeze({ 听觉: 30, 红外: 10, 嗅觉: 0, 气味决定: 0 }),
  凶搏: Object.freeze({ 听觉: 20, 红外: 0, 嗅觉: 20, 气味决定: 5 }),
});
const 感知难度距离表 = Object.freeze({
  天灾: Object.freeze({ ...感知类型距离表, 普通视觉: false, 红外限暗: false }),
  浩劫: Object.freeze({ ...感知类型距离表, 普通视觉: '直视', 红外限暗: true }),
  厄难: Object.freeze({ ...感知类型距离表,
    秽行: Object.freeze({ ...感知类型距离表.秽行, 嗅觉: 5 }),
    灾殃: Object.freeze({ ...感知类型距离表.灾殃, 嗅觉: 10 }),
    普通视觉: '直视', 红外限暗: true }),
});
function 感知环境事实(顶) {
  const 属性 = new Set();
  for (const row of Array.isArray(顶?.附加环境) ? 顶.附加环境 : []) {
    if (!row || typeof row !== 'object' || !Array.isArray(row.属性)) continue;
    for (const attr of row.属性) if (typeof attr === 'string') 属性.add(attr);
  }
  const 派 = 顶?._派生, 天 = 派?.今日天气基准;
  const 当日 = typeof 顶?.时间 === 'string' && /^\d{4}-\d{2}-\d{2}[ T]/.test(顶.时间) ? 顶.时间.slice(0, 10) : null;
  const 大风 = !!当日 && 天?.日期 === 当日 && Array.isArray(天.附加天气) && 天.附加天气.some(x => x === '大风' || x === '大风(全天)');
  return { 有光: 属性.has('光照充足') && !属性.has('无光照'),
    无光: 属性.has('无光照') && !属性.has('光照充足'), 晚上: 派?.当前时段 === '晚上', 大风 };
}
function 感染者感知范围(数据, 敌) {
  const 顶 = 数据?.顶层, 难度 = 顶?.当前难度;
  if (!Object.hasOwn(感知难度距离表, 难度) || !敌 || typeof 敌 !== 'object' ||
    !Object.hasOwn(敌, '敌人距离') || typeof 敌.敌人距离 !== 'number' || !Number.isFinite(敌.敌人距离) || 敌.敌人距离 < 0 ||
    ['死亡', '已死亡'].includes(敌.敌人生命状态)) return [];
  const 表 = 感知难度距离表[难度], 距 = 敌.敌人距离, 环 = 感知环境事实(顶);
  const 名 = typeof 敌.敌人名称 === 'string' ? 敌.敌人名称.replace(/\s/g, '') : '';
  if (敌.敌人类型 === '灾殃' && 名.includes('贯魁')) return 环.有光 && 距 <= 100 ? ['可见光距离范围'] : [];
  if (!Object.hasOwn(表, 敌.敌人类型) || !Object.hasOwn(感知类型距离表, 敌.敌人类型)) return [];
  const 型 = 表[敌.敌人类型], 出 = [];
  if (型.听觉 > 0 && 距 <= 型.听觉) 出.push('听觉范围');
  if (型.红外 > 0 && 距 <= 型.红外 && (!表.红外限暗 || 环.晚上 || 环.无光)) 出.push('红外范围');
  if (!环.大风) {
    if (型.嗅觉 > 0 && 距 <= 型.嗅觉) 出.push('嗅觉范围');
    if (型.气味决定 > 0 && 距 <= 型.气味决定) 出.push('气味决定范围');
  }
  return 出;
}
function 感染者感知句(数据, 敌, 名称) {
  const 范围 = 感染者感知范围(数据, 敌);
  return 范围.length ? '当前{{user}}位于' + 名称 + '的' + 范围.join('、') + '内。' : '';
}

const 快照地图索引 = {"n2":["龙乃中学操场",53.3,69.4,["n3","n1","n4"]],"n1":["龙乃中学教学楼",50.8,68.8,["n3","n2","n4"]],"n3":["龙乃中学",52,68.9,["n2","n1"]],"n4":["龙乃中学校南大门",52.2,72,["n1","n2","n34","n5","n264"]],"n5":["龙乃中学东南路口",54.3,72,["n4","n260","n261"]],"n6":["龙乃中学东北路口",54.3,67.1,["n7","n121","n40"]],"n7":["龙乃中学东路入河口",54.3,68.6,["n8","n6","n261"]],"n8":["开阳河边",56.2,68.7,["n7","n91"]],"n9":["贪狼峰",14.5,3.7,[]],"n10":["巨门山",37,27.4,["n220","n218","n328"]],"n11":["禄存丘",17.7,36,["n609"]],"n12":["文曲岗",17.1,48.2,[]],"n13":["廉贞岭",35.3,59.9,["n217","n216","n219"]],"n14":["破军崖",10,87.8,[]],"n15":["武曲坡",21.5,74.8,[]],"n16":["天枢泊",30.8,45.4,[]],"n17":["天璇河",56.9,18,[]],"n18":["天权川",57.7,34.2,[]],"n19":["玉衡堰",36.2,44.3,["n326","n284"]],"n20":["摇光溪",62.8,64.5,[]],"n21":["开阳河",56.5,80.1,[]],"n22":["天玑渠",43.7,65.7,[]],"n23":["黑岩监狱",18.6,86.8,["n25","n24"]],"n24":["黑岩监狱南入口",18.6,90.9,["n23","n296","n297"]],"n25":["黑岩监狱北入口",18.8,83.4,["n23","n26"]],"n26":["武军谷",18,77.6,["n25","n27"]],"n28":["路口",23,33.8,["n301","n311","n312","n325"]],"n29":["浣能村",16.5,24.6,["n309","n307","n308"]],"n30":["不死人中药园",14.4,63.7,["n27"]],"n31":["怡人山谷",27.8,40.5,["n325"]],"n32":["看火人瞭望塔",10.3,43.3,["n303"]],"n33":["米诺陶斯养殖厂",47.9,43.9,["n279","n282"]],"n35":["豆沙包批发知识有限公司",52.5,83,["n249","n36"]],"n36":["轻工业园区",51.2,84.1,["n140","n35","n136","n137","n138","n142","n139","n141"]],"n37":["中出大学",62.8,83.6,["n228","n230","n229","n232","n231","n233"]],"n38":["定魂医院",70,80.7,["n239","n238","n235","n237","n234","n236","n131","n129"]],"n39":["龙乃中学西南路口",49.3,70.3,["n44","n41","n34","n259"]],"n40":["龙乃中学北路口",51.1,66.5,["n122","n123","n6","n259"]],"n41":["路口",48,68.8,["n45","n123","n39","n42"]],"n42":["路口",46.7,67.2,["n46","n124","n41","n43"]],"n43":["路口",45.2,65.5,["n47","n125","n42"]],"n44":["路口",47.2,74.7,["n39","n45","n135","n256"]],"n45":["路口",45.9,73.1,["n49","n41","n44","n46"]],"n46":["路口",44.6,71.7,["n50","n42","n45","n47"]],"n47":["路口",43.2,69.9,["n51","n43","n46","n145"]],"n48":["路口",45.4,78.5,["n49","n65","n256","n257"]],"n49":["路口",44.2,76.8,["n53","n45","n48","n50"]],"n50":["路口",42.9,75.2,["n54","n46","n49","n51"]],"n51":["路口",41.4,73.6,["n55","n47","n50"]],"n52":["路口",43.6,82.5,["n59","n53","n64","n257"]],"n53":["路口",42.3,80.9,["n58","n49","n52","n54"]],"n54":["路口",41,79.4,["n57","n50","n53","n55"]],"n55":["路口",39.5,77.8,["n56","n51","n54"]],"n56":["路口",37.5,81.9,["n60","n55","n57","n152"]],"n57":["路口",39.1,83.7,["n54","n56","n58","n93"]],"n58":["路口",40.3,85.2,["n53","n57","n59","n93"]],"n59":["路口",41.6,86.8,["n52","n58","n63","n93"]],"n60":["路口",35,87.5,["n61","n56","n258","n143"]],"n61":["出城南路",30.4,97.3,["n60"]],"n62":["路口",42.1,92.9,["n73","n93","n258"]],"n63":["路口",44.4,89.3,["n59","n73","n64"]],"n64":["路口",45.3,84.7,["n52","n63","n65","n251"]],"n65":["路口",47.3,80.2,["n48","n64","n135","n255"]],"n66":["路口",50.6,92.8,["n72","n73","n252"]],"n67":["路口",50.8,75.2,["n68","n34","n135","n254"]],"n68":["路口",54.3,75.2,["n69","n67","n253","n260"]],"n69":["路口",58.4,75.2,["n70","n87","n68","n265"]],"n70":["中出大学西大门",58.4,82.2,["n69","n134","n88","n242"]],"n71":["路口",58.4,92.8,["n75","n111","n134","n72"]],"n72":["路口",54.3,93,["n74","n71","n66","n92"]],"n73":["路口",44.5,92.9,["n66","n62","n63"]],"n74":["出城南路",54.2,98,["n72"]],"n75":["出城南路",58.4,98.3,["n71"]],"n76":["离城小道",14.8,97.4,["n297"]],"n77":["出城南路",67.9,98.4,["n79"]],"n78":["出城南路",78,98.1,["n82"]],"n79":["路口",67.9,93,["n77","n110","n111","n80"]],"n80":["双入口路口",67.9,86.1,["n81","n79","n131","n245"]],"n81":["路口",65.8,75.1,["n86","n80","n85","n272"]],"n82":["路口",76.7,92.9,["n78","n110","n83"]],"n83":["定魂医院东大门",74.1,82.1,["n131","n84","n82"]],"n84":["路口",71.8,72.4,["n85","n83","n271","n334"]],"n85":["定魂医院北大门",69,73.7,["n129","n81","n84","n105"]],"n86":["中出大学北大门",62.8,75.2,["n81","n97","n244","n268"]],"n87":["路口",60.9,75.2,["n69","n98","n268"]],"n88":["开阳河边",56.9,82,["n70","n103","n90"]],"n89":["希望沙滩",74.2,70.7,["n334"]],"n90":["开阳河边",56.9,85.2,["n134","n88"]],"n91":["开阳河边",56.2,85.3,["n8","n92"]],"n92":["路口",54.3,85.3,["n72","n253","n249","n91"]],"n95":["路口",60.9,69.3,["n98","n119","n96","n267"]],"n96":["路口",62.8,69.3,["n97","n118","n101","n95"]],"n97":["路口",62.8,72,["n86","n96","n98","n102"]],"n98":["路口",60.9,72,["n87","n95","n97","n99"]],"n99":["路口",58.4,72,["n98","n103","n265","n266"]],"n100":["路口",58.7,69.3,["n116","n104","n266","n267"]],"n101":["路口",65.3,69.3,["n102","n115","n96","n106"]],"n102":["路口",65.4,71.6,["n101","n97","n105","n272"]],"n103":["开阳河边",56.9,72.1,["n99","n88","n104"]],"n104":["开阳河边",56.9,69.1,["n100","n103"]],"n105":["路口",68.1,70.2,["n102","n109","n85","n106","n159"]],"n106":["路口",67.8,67.9,["n105","n107","n101","n117"]],"n107":["小巷",68.9,67.7,["n109","n106"]],"n108":["路口",70.8,68.2,["n114","n109","n271"]],"n109":["路口",69.3,69.3,["n105","n108","n107"]],"n110":["定魂医院南大门",72.1,92.9,["n82","n79","n132"]],"n111":["中出大学南大门",62,92.8,["n79","n71","n240"]],"n112":["路口",50.8,80.2,["n255","n254"]],"n113":["路口",50.6,85.4,["n249","n250","n252"]],"n114":["路口",69.8,64.2,["n108","n117","n402"]],"n115":["路口",65.1,66.5,["n101","n269","n270","n400"]],"n116":["路口",59.1,66.3,["n119","n100","n120","n121","n413"]],"n117":["路口",67.3,65.5,["n114","n106","n270"]],"n118":["路口",62.8,66.5,["n119","n96","n269"]],"n119":["路口",60.9,66.5,["n118","n116","n95"]],"n120":["河间地大草坪",57.7,63.6,["n116"]],"n121":["路口",54.6,64.3,["n6","n116","n263","n335"]],"n122":["路口",52.8,62.7,["n40","n126","n263","n336"]],"n123":["路口",49.8,65.1,["n41","n126","n40","n124"]],"n124":["路口",48.5,63.5,["n42","n127","n123","n125"]],"n125":["路口",47,61.8,["n43","n124","n262"]],"n126":["路口",51.6,61.2,["n123","n122","n127","n337"]],"n127":["路口",50.3,59.7,["n124","n126","n128","n361"]],"n128":["路口",48.8,58,["n127","n262","n151","n339"]],"n34":["路口",50.9,72.1,["n4","n67","n39"]],"n129":["路口",69.5,75.8,["n130","n85","n239","n38"]],"n130":["路口",70.3,79.4,["n131","n129","n235","n238"]],"n131":["定魂医院中心路口",71.4,83.9,["n80","n83","n133","n130","n235","n38"]],"n132":["路口",72,91,["n133","n110","n236","n234"]],"n133":["路口",71.7,86.1,["n131","n132","n234","n237"]],"n134":["路口",58.4,85.2,["n70","n71","n90"]],"n135":["路口",49.1,75.3,["n67","n44","n65"]],"n136":["农家白酒厂",52.6,78,["n253","n254","n36"]],"n137":["温澜卷烟厂",48.9,82.8,["n255","n250","n36"]],"n138":["屠宰场",48.9,87.3,["n250","n36"]],"n139":["皮革厂",46.1,87.2,["n251","n36"]],"n140":["建材厂",52.4,87.6,["n249","n36"]],"n141":["唐太宗制糖厂",55.1,77.6,["n253","n36"]],"n142":["服装厂",48.8,91,["n252","n36"]],"n143":["路口",29.1,81.3,["n60","n144","n147","n293","n294"]],"n144":["路口",34.6,76.1,["n143","n146","n152","n305"]],"n145":["路口",40.7,67,["n273","n150","n47"]],"n146":["公路",38.5,71.4,["n144","n273"]],"n147":["山道",28.7,73.1,["n143","n148"]],"n148":["山道",29.8,67.3,["n147","n219"]],"n149":["山道",38.6,60.1,["n150","n216"]],"n150":["路口",41.4,64.9,["n145","n276","n149"]],"n151":["路口",45.7,53.7,["n274","n128","n277","n280"]],"n152":["路口",36.1,80.3,["n56","n144"]],"n153":["山道",39.6,53,["n216","n280"]],"n154":["阿敏服装店",57.6,70.5,["n266"]],"n155":["警察局",67,72.6,["n272"]],"n93":["工地",40.3,89.1,["n59","n62","n58","n57","n258"]],"n94":["图书馆之梦",54.3,61.9,["n263"]],"n156":["奶龙乐园",57.9,56.4,["n429","n431","n433","n430","n432"]],"n157":["电影院",59.3,30.6,["n549"]],"n158":["太平百货",64.4,26.3,["n494"]],"n159":["小诊所",68.5,68.7,["n105"]],"n160":["警察局",56.4,41.1,["n408"]],"n161":["诊所",65.8,53.1,["n407"]],"n162":["诊所",60.5,24.9,["n552"]],"n163":["药店",53.8,31.1,["n550"]],"n164":["五金店",62,54.8,["n414"]],"n165":["长沙人刀具店",62.3,32.3,["n548"]],"n166":["动物园",52.5,35.3,["n452"]],"n167":["哈基米猫罐厂",47.8,19.8,["n603"]],"n168":["警察局",69.2,34.9,["n546"]],"n169":["修心箭馆",70.3,27.2,["n555"]],"n170":["射击场",65.2,31.3,["n547"]],"n171":["银行",59.3,40.1,["n363"]],"n172":["超市",51.8,58.8,["n361"]],"n173":["水族馆",63.8,59.5,["n404"]],"n174":["乃哇学校",59.1,50,["n426","n425","n424","n423"]],"n175":["八足超市",61.9,73.6,["n268"]],"n176":["五金店",45.3,81.5,["n257"]],"n177":["政府东大楼",64.2,44.5,["n369","n368","n371"]],"n178":["政府西大楼",60.8,42.8,["n368","n369"]],"n179":["文具店",55.3,73.6,["n260"]],"n180":["超市",40.4,70.2,["n273"]],"n181":["超市",67.5,58.6,["n405"]],"n182":["菜市场",47.2,77.2,["n256"]],"n183":["书店",61.6,57.9,["n397"]],"n184":["少县小吃",49.5,67.6,["n259"]],"n185":["酒店",48.7,60.9,["n262"]],"n186":["力斯来斯专卖店",63.9,68.1,["n269"]],"n187":["蜜穴冰城",54,49.9,["n359"]],"n188":["一醉方休网吧",60,68,["n267"]],"n189":["齐齐哈尔烤肉",66.2,47.1,["n380"]],"n190":["花生二手车",66.5,67.5,["n270"]],"n191":["化石加油站",69.9,71,["n271"]],"n192":["阿诺健身房",67.3,51,["n383"]],"n193":["第八公厕",43.5,56.4,["n274"]],"n194":["科技馆",63.5,51.8,["n427","n428"]],"n195":["化石加油站",56.6,25.4,["n455"]],"n196":["体育场",53.7,56.5,["n349","n337"]],"n197":["钩牌运动鞋专卖店",56.4,45.7,["n410"]],"n198":["鹿头咖啡店",52.9,51.8,["n360"]],"n199":["农副产品批发市场",49.2,51.1,["n278"]],"n200":["消防站",57.6,73.4,["n265"]],"n201":["自来水厂",53.4,24.9,["n448"]],"n202":["消防站",68,43.4,["n379"]],"n203":["消防站",67.4,21.8,["n554"]],"n204":["体育中心",60.8,23.1,["n477"]],"n205":["广播电视台",54.9,43.6,["n409"]],"n206":["冷链物流基地",70,45.5,["n415","n378","n422"]],"n207":["危险品仓库",46.5,11.5,["n585"]],"n208":["钢材加工厂",46.8,8.4,["n582"]],"n209":["居民区",42.6,77.9,[]],"n210":["航运港口",49.3,14.8,["n585"]],"n211":["航运港口",60.7,13.8,["n586","n587"]],"n212":["服装店",65.5,55.7,["n406"]],"n213":["兵击俱乐部",70.7,23.2,["n528"]],"n214":["向日葵田",30.9,16.4,["n330","n215"]],"n215":["向日葵小屋",29.7,19.2,["n214","n330"]],"n216":["古寺",36.9,56.6,["n149","n153","n217","n13"]],"n217":["信号发射塔",34.5,58.7,["n216","n219","n292","n13"]],"n218":["气象站",34.8,27.9,["n318","n319","n10"]],"n219":["居住区",32,63,["n148","n217","n13"]],"n220":["居住区",39.4,27.8,["n319","n322","n323","n10"]],"n221":["机车库",70.2,8,["n572"]],"n222":["火车站",75.5,10.3,["n571"]],"n223":["装货卸货区",73.8,12.9,["n566","n570"]],"n224":["危险品仓库",77,14.1,["n562"]],"n225":["储煤场",68.5,12.5,["n570"]],"n226":["橡胶厂",50.8,13.6,["n584"]],"n227":["海关大楼",74.4,61.2,["n417"]],"n228":["教学区",60.3,87.4,["n240","n37"]],"n229":["运动区",66.6,89.1,["n245","n230","n37"]],"n230":["生活区",63.7,90.2,["n229","n240","n37"]],"n231":["试验区",65.6,79.1,["n243","n37"]],"n232":["图书馆",63.9,81.9,["n247","n37"]],"n233":["后勤区",60.1,78.1,["n246","n37"]],"n234":["住院楼",69.9,89.1,["n38","n132","n133"]],"n235":["门诊楼",69.2,82.4,["n38","n131","n130"]],"n236":["外科楼",73.8,90.7,["n38","n132"]],"n237":["内科楼",73,84.6,["n38","n133"]],"n238":["中医楼",71.9,78.7,["n38","n130"]],"n239":["后勤楼",67.5,76.9,["n38","n129"]],"n240":["路口",62.1,88.2,["n111","n241","n230","n228"]],"n241":["路口",63.9,84.9,["n240","n245","n242","n247"]],"n242":["路口",60.8,82.2,["n241","n70","n246"]],"n243":["试验区入口",64.9,80.3,["n244","n231","n247"]],"n244":["路口",62.8,78.2,["n243","n86","n246"]],"n245":["路口",66.1,86.3,["n241","n80","n229"]],"n246":["后勤区入口",61.3,79.4,["n242","n244","n233"]],"n247":["图书馆入口",64.8,82.8,["n241","n243","n232"]],"n248":["家",55.1,69.7,["n261"]],"n249":["路口",52.5,85.4,["n92","n113","n35","n140"]],"n250":["路口",48.8,85.3,["n113","n251","n137","n138"]],"n251":["路口",46.3,85.3,["n250","n64","n139"]],"n252":["路口",50.6,90.7,["n113","n66","n142"]],"n253":["路口",54.3,77.7,["n92","n68","n141","n136"]],"n254":["路口",50.8,78,["n112","n67","n136"]],"n255":["路口",49,80.2,["n65","n112","n137"]],"n256":["路口",46.4,76.5,["n182","n44","n48"]],"n257":["路口",44.6,80.3,["n176","n48","n52"]],"n258":["路口",38.3,90.6,["n62","n60","n93"]],"n259":["路口",50.2,68.4,["n39","n40","n184"]],"n260":["路口",54.3,73.6,["n179","n5","n68"]],"n261":["路口",54.3,69.8,["n248","n5","n7"]],"n262":["路口",47.9,59.9,["n185","n125","n128"]],"n263":["路口",53.7,63.6,["n94","n121","n122"]],"n264":["超市",52.2,73.3,["n4"]],"n265":["路口",58.4,73.5,["n200","n69","n99"]],"n266":["路口",58.5,70.6,["n154","n99","n100"]],"n267":["路口",60,69.3,["n95","n100","n188"]],"n268":["路口",61.9,75.2,["n86","n87","n175"]],"n269":["路口",63.9,66.6,["n186","n115","n118"]],"n270":["路口",66.2,66,["n190","n115","n117"]],"n271":["路口",71.3,70.2,["n191","n84","n108"]],"n272":["警局门口",65.6,73.2,["n155","n81","n102"]],"n273":["路口",39.6,69.1,["n146","n145","n180"]],"n274":["路口",44.2,57.3,["n151","n193","n276"]],"n275":["草料厂",44,60.8,["n276"]],"n276":["路口",43.2,60.1,["n150","n275","n274"]],"n277":["路口",47.5,50.9,["n151","n278"]],"n278":["路口",48.4,49.5,["n277","n279","n199"]],"n279":["路口",49.3,48.5,["n278","n283","n33"]],"n280":["路口",44.4,48.2,["n153","n151","n291"]],"n281":["路口",41,44.2,["n282","n291","n284","n327"]],"n282":["路口",47.4,40.9,["n33","n281","n601"]],"n283":["路口",53.5,43.6,["n279","n350","n351","n353"]],"n284":["路口",36.8,47.1,["n281","n285","n19"]],"n285":["公路",35.2,49.8,["n284","n286","n331"]],"n286":["公路",32.6,51.1,["n285","n287","n292"]],"n287":["公路",29.9,54.9,["n286","n288","n332"]],"n288":["公路",27.2,57.1,["n287","n289"]],"n289":["路口",22.7,63.9,["n288","n293","n27","n299"]],"n290":["谷仓",43.5,44.3,["n291"]],"n291":["路口",42.8,46.5,["n280","n281","n290"]],"n292":["山道",33.4,54.3,["n217","n286"]],"n293":["路口",25,73.2,["n143","n289"]],"n294":["小路",26.7,83.1,["n143","n295"]],"n295":["小路",24.2,87.2,["n294","n296"]],"n296":["小路",20.2,91,["n295","n24"]],"n297":["小路",16.8,93.3,["n24","n76"]],"n27":["路口",15.7,71.3,["n26","n30","n289","n298"]],"n298":["出城西路",9.4,78.7,["n27"]],"n299":["公路",21.2,56.6,["n289","n300"]],"n300":["公路",20.9,50.5,["n299","n301","n302"]],"n301":["公路",21.4,44.6,["n300","n28","n304"]],"n302":["小径",14.4,55,["n300","n303"]],"n303":["看火人的花田",10.8,49.6,["n302","n304","n32"]],"n304":["小径",14.4,44.2,["n301","n303"]],"n305":["廉贞小镇",34.3,73.2,["n144"]],"n306":["浣能村出城公路",9.2,24.6,["n310"]],"n307":["东侧农田",20.6,27.5,["n311","n312","n309","n29"]],"n308":["西侧农田",11.8,22.9,["n309","n310","n29"]],"n309":["浣能村聚居地",16.7,25.3,["n307","n308","n316","n29"]],"n310":["路口",13.2,27.3,["n306","n314","n316","n308"]],"n311":["路口",19.5,31.9,["n28","n307","n316"]],"n312":["路口",23.7,28.6,["n307","n28","n313","n317"]],"n313":["路口",25.4,20.3,["n312","n330"]],"n314":["小道",12.3,32.1,["n310","n315"]],"n315":["小道",10.5,36.7,["n314"]],"n316":["路口",15.8,29.4,["n309","n311","n310","n609"]],"n317":["山道",27.9,29.4,["n312","n318"]],"n318":["山道",32.4,29.6,["n317","n218"]],"n319":["巨门山鞍部",36.8,28.6,["n218","n220","n320"]],"n320":["山道",36.8,31.8,["n319","n321"]],"n321":["山道",37,37.2,["n320","n326"]],"n322":["山道",42.2,28.9,["n220","n328"]],"n323":["山道",40.6,24,["n220","n324"]],"n324":["山道",41.4,20.1,["n323","n607"]],"n325":["路口",28.1,37.1,["n28","n329","n31"]],"n326":["路口",36,41.3,["n321","n329","n19","n327"]],"n327":["路口",40.4,40.7,["n326","n281","n602"]],"n328":["观景台",44.8,30,["n322","n10","n604"]],"n329":["公路",32,39.7,["n325","n326"]],"n330":["路口",28.7,15.3,["n313","n214","n215","n594"]],"n331":["钓鱼小屋",35.5,52.1,["n285"]],"n332":["钓鱼小屋",31.3,56.5,["n287"]],"n333":["热气球基地",73.6,74.1,["n334"]],"n334":["路口",73,71.9,["n84","n89","n333"]],"n335":["路口",55.5,61.3,["n336","n348","n121"]],"n336":["路口",54.2,59.6,["n337","n335","n122"]],"n337":["路口",53,58,["n338","n336","n126","n196"]],"n338":["路口",51.7,56.5,["n341","n339","n361","n337"]],"n339":["路口",50.4,54.9,["n128","n340","n338"]],"n340":["路口",51.6,52.4,["n339","n360","n341"]],"n341":["路口",52.8,53.7,["n340","n342","n349","n338"]],"n342":["路口",53.8,51.5,["n343","n341","n345","n347"]],"n343":["路口",52.8,50.2,["n360","n359","n342"]],"n344":["路口",54,47.9,["n359","n350","n345"]],"n345":["路口",55.1,49.2,["n344","n342","n346"]],"n346":["河边路口",56.1,50.4,["n365","n345","n347"]],"n347":["河边路口",55.2,53.5,["n366","n348","n342","n346"]],"n348":["河边小路",54.7,56.3,["n335","n347"]],"n349":["路口",53.7,54.9,["n341","n196"]],"n350":["路口",54.9,46.1,["n344","n358","n283","n410"]],"n351":["路口",54.9,41.6,["n409","n283","n356","n354"]],"n352":["路口",56.4,43.5,["n364","n410","n409","n408"]],"n353":["路口",52.8,38.9,["n354","n283"]],"n354":["路口",54.1,38,["n355","n353","n351","n444"]],"n355":["路口",56.3,36,["n356","n354","n443"]],"n356":["路口",58,37.4,["n351","n357","n355","n442"]],"n357":["路口",59,38.2,["n363","n356","n362","n441"]],"n358":["开阳河边",56.6,48.1,["n350"]],"n359":["路口",53.4,49,["n343","n344","n187"]],"n360":["路口",52.2,51.2,["n340","n343","n198"]],"n361":["路口",51.1,58.1,["n338","n127","n172"]],"n362":["路口",60.4,39.1,["n357","n364","n367"]],"n363":["路口",58.4,39.4,["n357","n408","n171"]],"n364":["路口",58.1,45.8,["n352","n362","n365","n370"]],"n365":["河边路口",56.8,51.2,["n346","n364","n366","n395"]],"n366":["奶龙乐园西门",56,54.1,["n347","n365","n411","n434"]],"n367":["路口",63,39.5,["n368","n362","n374","n440"]],"n368":["路口",62.7,41.7,["n369","n367","n178","n177"]],"n369":["路口",62,46,["n370","n368","n178","n177"]],"n370":["路口",61.8,48.1,["n393","n369","n364","n371"]],"n371":["路口",63.8,48.6,["n370","n372","n177","n427","n428"]],"n372":["路口",65.5,49,["n371","n373","n381","n386"]],"n373":["路口",65.9,44.8,["n372","n374","n377"]],"n374":["路口",66.3,40.5,["n367","n373","n375","n439"]],"n375":["路口",67.6,41.2,["n374","n376","n377"]],"n376":["路口",69.2,42.2,["n375","n379","n438"]],"n377":["路口",67.2,45.2,["n378","n373","n375","n380"]],"n378":["路口",68.8,45.6,["n379","n377","n382","n206"]],"n379":["路口",69,43.9,["n376","n378","n202"]],"n380":["路口",67,47.3,["n377","n381","n189"]],"n381":["路口",66.8,49.3,["n380","n372","n382","n383"]],"n382":["路口",68.4,49.7,["n378","n381","n384","n415"]],"n383":["路口",66.7,50.9,["n192","n381","n385"]],"n384":["路口",68.1,52.6,["n382","n403","n385","n418"]],"n385":["路口",66.5,52.3,["n383","n388","n386","n384"]],"n386":["路口",65.2,51.8,["n372","n407","n385"]],"n387":["路口",64.9,54.2,["n392","n407","n406","n388"]],"n388":["路口",66.3,54.5,["n385","n389","n387"]],"n389":["路口",66.1,57.2,["n390","n388","n403","n405"]],"n390":["路口",64.6,57.4,["n406","n391","n389","n400"]],"n391":["路口",63.1,56.9,["n414","n392","n390","n404"]],"n392":["路口",63.4,53.9,["n393","n387","n391","n427","n428"]],"n393":["路口",61.1,53.2,["n394","n370","n392"]],"n394":["路口",60.6,56,["n397","n393","n395","n414"]],"n395":["奶龙乐园北门",58.4,52.8,["n365","n394","n425","n426","n434"]],"n396":["奶龙乐园东门",60.2,58.9,["n398","n397","n404","n436"]],"n397":["路口",60.4,57.5,["n396","n394","n183"]],"n398":["路口",59.9,61,["n396","n413","n399"]],"n399":["路口",62.7,61.5,["n398","n404","n400"]],"n400":["路口",64.8,61.9,["n115","n401","n390","n399"]],"n401":["路口",66.8,61.1,["n405","n402","n400"]],"n402":["路口",68.8,60,["n114","n403","n401","n416"]],"n403":["路口",68,56.5,["n384","n402","n389"]],"n404":["路口",62.8,59.6,["n396","n391","n399","n173"]],"n405":["路口",66.4,59.2,["n181","n389","n401"]],"n406":["路口",64.8,55.7,["n387","n390","n212"]],"n407":["路口",65.1,53,["n386","n387","n161"]],"n408":["路口",57.2,41.8,["n352","n363","n160"]],"n409":["路口",55.6,42.6,["n205","n352","n351"]],"n410":["路口",55.6,44.7,["n350","n352","n197"]],"n411":["奶龙乐园南门",55.8,57.3,["n366","n412","n437"]],"n412":["河边小路",56.7,61.1,["n411","n413"]],"n413":["路口",59.7,62.5,["n116","n398","n412"]],"n414":["路口",61.8,56.4,["n394","n391","n164"]],"n415":["路口",69.8,48.8,["n382","n418","n206","n560"]],"n416":["港口堆场",69.9,58.1,["n402","n417","n418"]],"n417":["路口",71.2,62.4,["n416","n227"]],"n418":["路口",69.3,53,["n384","n416","n415"]],"n420":["港区调度中心",72,31.4,["n520"]],"n421":["旧灯塔",74.1,44.8,["n422"]],"n422":["路口",70.8,43.7,["n206","n421","n556"]],"n419":["市区公园",68,32.1,["n546","n502","n509","n511"]],"n423":["乃哇学校中学区",58.5,48,["n174","n424","n426","n425"]],"n424":["乃哇学校小学区",60.5,49.1,["n174","n423","n425","n426"]],"n425":["乃哇学校后勤区",59.9,52.1,["n174","n424","n426","n395","n423"]],"n426":["乃哇学校宿舍区",58.1,50.8,["n174","n425","n423","n395","n424"]],"n427":["科技馆现代区",62.5,51,["n194","n371","n392","n428"]],"n428":["科技馆古代区",64.5,51.3,["n194","n371","n392","n427"]],"n429":["游乐园冒险区",57.9,59.3,["n156","n436","n437"]],"n430":["游乐园卡通区",59.6,56.3,["n156","n435"]],"n431":["游乐园水上区",57.9,56.8,["n156","n435","n437"]],"n432":["游乐园表演区",57.2,53.3,["n156","n434"]],"n433":["游乐园商业区",56.7,55.7,["n156","n437","n434"]],"n434":["路口",57.8,55.2,["n435","n437","n366","n395","n433","n432"]],"n435":["路口",58.7,56.6,["n436","n434","n430","n431"]],"n436":["路口",58.8,58.1,["n429","n435","n396"]],"n437":["路口",56.9,57.5,["n434","n411","n429","n433","n431"]],"n438":["路口",70.4,38.8,["n376","n518","n519","n556"]],"n439":["路口",66.5,37.6,["n374","n508","n545","n507"]],"n440":["路口",63.4,37.2,["n367","n507","n471","n469"]],"n441":["路口",60.8,34.6,["n357","n469","n465","n442"]],"n442":["路口",59.5,33.3,["n356","n464","n441","n549"]],"n443":["路口",55,31.7,["n355","n450","n456","n550"]],"n444":["路口",53.2,33.1,["n354","n550","n449","n452"]],"n445":["路口",51.3,34.4,["n446","n452","n600"]],"n446":["路口",51.3,29.7,["n447","n449","n445"]],"n447":["路口",51.8,26.2,["n463","n448","n446","n599"]],"n448":["路口",53.3,26.7,["n447","n201","n449","n612"]],"n449":["路口",53,29.9,["n448","n446","n450","n444"]],"n450":["路口",55,30.1,["n451","n449","n443"]],"n451":["路口",54.9,26.8,["n453","n455","n450","n612"]],"n453":["路口",54.9,23.8,["n462","n454","n451"]],"n454":["路口",57.2,23.7,["n482","n460","n453","n457"]],"n455":["路口",56.7,27.2,["n451","n457","n195","n456"]],"n456":["路口",57.2,30.2,["n458","n455","n443"]],"n457":["路口",57.6,27.3,["n455","n454","n459","n458"]],"n458":["路口",58.2,29.6,["n549","n461","n456","n457"]],"n459":["路口",59.8,26.6,["n552","n461","n460","n457"]],"n460":["路口",59.7,23.9,["n480","n478","n459","n454"]],"n461":["路口",60,28.4,["n551","n459","n483","n458"]],"n462":["路口",54.8,22.2,["n472","n463","n453","n568"]],"n463":["路口",52.8,23.7,["n462","n447"]],"n464":["路口",60.1,31.6,["n442","n465","n551"]],"n465":["路口",61.3,32.8,["n468","n441","n464","n548"]],"n466":["路口",61.6,30,["n548","n551","n467","n483"]],"n467":["路口",63,31.8,["n466","n468","n470"]],"n468":["路口",62.5,34,["n469","n471","n465","n467"]],"n469":["路口",62,35.7,["n440","n468","n441"]],"n470":["路口",64.1,32.8,["n471","n504","n467","n505"]],"n471":["路口",63.7,34.8,["n506","n440","n468","n470"]],"n472":["路口",56.8,20.9,["n473","n462"]],"n473":["路口",59.1,18.3,["n474","n472"]],"n474":["路口",61,17.7,["n491","n475","n473"]],"n475":["路口",61.1,19.1,["n489","n474","n476","n481"]],"n476":["路口",61.3,21.5,["n488","n477","n475","n480"]],"n477":["路口",61.5,22.8,["n478","n486","n476","n204"]],"n478":["路口",61.6,24.5,["n553","n477","n460"]],"n479":["路口",61.6,26,["n483","n553","n552"]],"n480":["路口",60.2,22.2,["n476","n460"]],"n481":["路口",59.4,20,["n475","n482"]],"n482":["路口",58.3,21.5,["n481","n454"]],"n483":["路口",61.6,27.5,["n466","n484","n479","n461"]],"n484":["路口",62.6,27.8,["n494","n485","n483"]],"n485":["路口",62.7,25.3,["n484","n553","n486"]],"n486":["路口",63,24,["n485","n477","n498","n487"]],"n487":["路口",63.7,21.7,["n500","n490","n486","n488"]],"n488":["路口",62.6,21.5,["n487","n476","n489"]],"n489":["路口",62.7,19.3,["n490","n475","n488"]],"n490":["路口",64.1,19.3,["n492","n491","n487","n489"]],"n491":["路口",64.3,18,["n493","n490","n474"]],"n492":["路口",67.3,20,["n500","n530","n493","n490"]],"n493":["路口",67.3,18,["n492","n543","n491"]],"n494":["路口",64.1,28.1,["n505","n484","n158"]],"n495":["路口",67.8,28.9,["n502","n499","n496"]],"n496":["路口",66.4,27.9,["n497","n495","n505"]],"n497":["路口",67,25.6,["n515","n496","n499","n498"]],"n498":["路口",65.9,24.8,["n486","n497","n500"]],"n499":["路口",68.4,28,["n495","n511","n513","n497"]],"n500":["路口",66.5,22.8,["n498","n515","n492","n487"]],"n501":["路口",66.4,30.4,["n547","n502","n505"]],"n502":["路口",67.4,30.9,["n503","n501","n495","n419"]],"n503":["路口",66.5,35,["n545","n508","n504","n502"]],"n504":["路口",65.7,33.7,["n506","n503","n470","n547"]],"n505":["路口",64.8,28.9,["n496","n494","n501","n470"]],"n506":["路口",65.1,36,["n507","n545","n504","n471"]],"n507":["路口",65,37.3,["n439","n440","n506"]],"n508":["路口",67.7,36.2,["n519","n546","n439","n503"]],"n509":["路口",69,32.3,["n517","n546","n544","n419"]],"n510":["路口",70.6,30.7,["n544","n512","n516","n522"]],"n511":["路口",69.2,30,["n499","n544","n512","n419"]],"n512":["路口",70,29.2,["n510","n511","n513","n526"]],"n513":["路口",69.1,27,["n512","n499","n514","n555"]],"n514":["路口",68.5,25.5,["n515","n528","n513"]],"n515":["路口",67.6,23.8,["n497","n514","n500","n554"]],"n516":["路口",71,32.4,["n510","n517"]],"n517":["路口",70.9,34.1,["n518","n519","n509","n516"]],"n518":["路口",71.9,35.1,["n438","n520","n517","n556"]],"n519":["路口",69.4,37.9,["n438","n517","n508"]],"n520":["路口",72.8,32.8,["n518","n521","n420"]],"n521":["路口",73.5,30.8,["n520","n524","n522","n558"]],"n522":["路口",72.4,28.8,["n521","n510","n526","n523"]],"n523":["路口",73.5,27.5,["n522","n525","n533"]],"n524":["路口",75.1,27.5,["n521","n542","n525"]],"n525":["路口",74.6,26.2,["n523","n536","n537","n524"]],"n526":["路口",71.6,27.2,["n512","n527","n522","n533"]],"n527":["路口",70.6,25.2,["n526","n532","n528","n555"]],"n528":["路口",69.9,23.9,["n527","n529","n213","n514"]],"n529":["路口",69.4,22.9,["n531","n528","n530"]],"n530":["路口",68.9,20.6,["n543","n531","n529","n492","n554"]],"n531":["路口",70.5,21.6,["n534","n532","n529","n530"]],"n532":["路口",71.6,24,["n533","n527","n535","n531"]],"n533":["路口",72.6,25.9,["n523","n536","n526","n532"]],"n534":["路口",71.6,20.2,["n540","n535","n531"]],"n535":["路口",72.7,22.5,["n532","n536","n538","n534"]],"n536":["路口",73.8,24.5,["n525","n533","n535","n537"]],"n537":["路口",74.9,23.1,["n536","n538","n525"]],"n538":["路口",73.9,21.1,["n537","n535","n539"]],"n539":["路口",74.1,20.1,["n541","n538","n540"]],"n540":["路口",71.9,19.2,["n534","n539","n543"]],"n541":["路口",76.1,21.3,["n542","n539"]],"n542":["路口",76.6,23.2,["n524","n541","n565"]],"n543":["路口",69.3,18.1,["n530","n540","n493","n567"]],"n544":["路口",69.7,31.3,["n511","n509","n510"]],"n545":["路口",66.5,36.4,["n439","n503","n506"]],"n546":["路口",68.2,34.1,["n509","n508","n168","n419"]],"n547":["路口",66.1,32,["n504","n501","n170"]],"n548":["路口",61.6,31.5,["n465","n466","n165"]],"n549":["路口",58.7,31.3,["n442","n458","n157"]],"n550":["路口",54.1,32.4,["n443","n163","n444"]],"n452":["路口",52.2,33.8,["n444","n445","n166"]],"n551":["路口",60.2,29.8,["n464","n466","n461"]],"n552":["路口",60.6,26.1,["n479","n459","n162"]],"n553":["路口",61.6,25.2,["n485","n479","n478"]],"n554":["路口",68.2,22.2,["n515","n530","n203"]],"n555":["路口",69.8,26.2,["n169","n513","n527"]],"n556":["路口",72.4,38.4,["n422","n438","n518","n557","n558"]],"n557":["码头",77.8,43,["n556","n561"]],"n558":["路口",74.7,31.8,["n521","n559","n556"]],"n559":["码头",81.6,38.9,["n558","n561"]],"n560":["码头",75.9,49.8,["n415","n561"]],"n561":["海上",82.7,49.1,["n559","n557","n560"]],"n562":["路口",78.4,14.7,["n563","n224","n565"]],"n563":["路口",79.4,10,["n562","n564","n571"]],"n564":["出城北路",82.5,1.4,["n563"]],"n565":["路口",78,17,["n562","n542","n566"]],"n566":["路口",73.8,15.6,["n565","n567","n223"]],"n567":["路口",70,14.4,["n543","n566","n586","n570"]],"n568":["路口",54.6,15.2,["n462","n587","n584"]],"n569":["路口",72.4,6,["n571","n573","n572","n588"]],"n570":["路口",70.5,12.4,["n225","n567","n223","n572"]],"n571":["公路",75.7,7.9,["n222","n563","n569"]],"n572":["路口",71.8,8,["n569","n570","n221"]],"n573":["公路",67.7,4.3,["n569","n574"]],"n574":["公路",64.2,5.5,["n573","n575"]],"n575":["公路",61.2,8.2,["n574","n576"]],"n576":["公路",57.3,10.3,["n575","n577","n587"]],"n577":["公路",53.3,9.2,["n576","n578"]],"n578":["公路",49,5.6,["n577","n579"]],"n579":["出城北路",44.7,0.9,["n578","n580"]],"n580":["路口",42.8,4,["n581","n579","n592","n593"]],"n581":["路口",45.8,5.1,["n582","n580"]],"n582":["路口",47.6,6.8,["n583","n581","n208"]],"n583":["路口",49.4,9,["n584","n582","n585"]],"n584":["路口",51.9,11.7,["n568","n583","n226"]],"n585":["路口",47.7,12.7,["n583","n210","n207","n597"]],"n586":["路口",65.9,13.7,["n567","n211"]],"n587":["路口",56.7,13.8,["n576","n211","n568"]],"n588":["出城北路",74,1,["n569"]],"n589":["垃圾分拣场",37.1,13.2,["n596"]],"n590":["手工酿酒坊",43.9,16.2,["n608"]],"n591":["手工皂工坊",44.8,37.2,["n602"]],"n592":["路口",39,12.5,["n580","n606","n596"]],"n593":["出城北路",40.2,1.8,["n594","n580"]],"n594":["路口",34.8,7.4,["n593","n596","n595","n330"]],"n595":["出城北路",30.2,1.4,["n594"]],"n596":["路口",37.8,11.2,["n592","n589","n594"]],"n597":["路口",44.7,19,["n585","n603","n608"]],"n598":["猫罐头仓库",46.3,23.1,["n603"]],"n599":["路口",50.5,25.4,["n447","n603","n605"]],"n600":["路口",50.1,35.3,["n445","n601","n611"]],"n601":["路口",46.7,37.7,["n282","n602","n600"]],"n602":["路口",44.9,38.7,["n601","n327","n591"]],"n603":["路口",47,21.7,["n599","n598","n167","n597"]],"n604":["路口",48.1,32.1,["n328","n605"]],"n605":["路口",50.1,32.3,["n604","n599","n611"]],"n606":["路口",42.3,16.3,["n608","n607","n592"]],"n607":["路口",41.9,18,["n606","n324"]],"n608":["路口",43.5,17.6,["n597","n606","n590"]],"n609":["禄存丘聚居地",15.1,33.4,["n316","n11"]],"n610":["烟花厂",49.4,33.7,["n611"]],"n611":["路口",50.1,33.9,["n605","n600","n610"]],"n612":["路口",54.1,26.8,["n451","n448","n613"]],"n613":["照相馆",54,28.4,["n612"]]};
function 快照地图方位(起点ID, 终点ID) {
  const a = Object.hasOwn(快照地图索引, 起点ID) ? 快照地图索引[起点ID] : null, b = Object.hasOwn(快照地图索引, 终点ID) ? 快照地图索引[终点ID] : null;
  if (!a || !b) return '';
  const dx = (b[1] - a[1]) / 0.837083, dy = (b[2] - a[2]) * (3584 / 4800);
  if (dx === 0 && dy === 0) return '';
  return ['东', '东南', '南', '西南', '西', '西北', '北', '东北'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}
function 快照节点情报(节点ID, 参照ID) {
  const n = Object.hasOwn(快照地图索引, 节点ID) ? 快照地图索引[节点ID] : null;
  return n ? { 节点名: n[0], 方向: 快照地图方位(参照ID, 节点ID) } : null;
}
function 快照相邻节点情报(节点ID) {
  const n = Object.hasOwn(快照地图索引, 节点ID) ? 快照地图索引[节点ID] : null;
  return n ? n[3].map(id => 快照节点情报(id, 节点ID)) : [];
}

let 快照轮次 = 0;
async function 注入快照(type, 干跑) {
  const 本轮 = ++快照轮次;
  const 撤销 = () => { try { if (typeof uninjectPrompts === 'function') uninjectPrompts([快照注入ID]); } catch (e) { console.warn('[现场块] 快照注入撤销失败：' + (e && e.message)); } };
  try {
    if (typeof injectPrompts !== 'function') return;
    const 在任 = 脚本在任();
    const 归 = 抓归属();
    const 基 = 选生成基线楼(type, 干跑);
    const 当前 = 基 && 基.页对象;
    const 数据 = 当前 && 当前.stat_data;
    if (!数据 || !数据.主角 || !数据.角色 || !数据.顶层) { 撤销(); return; }
    if (!归属仍在(归) || !基线页仍在(基)) {
      // 本轮读取已失效：在任实例撤销自己的固定 ID（旧串不留）；已退场实例不撤销接任实例的注入
      if (在任) { 撤销(); console.warn('[现场块] 生成前归属/楼页已变，已撤销本轮现场快照注入（type=' + String(type) + '）'); }
      else { console.warn('[现场块] 已退场实例不撤销接任实例的现场快照注入'); }
      return;
    }
    const 四舍五入 = (n, 位) => { const p = Math.pow(10, 位); return Math.round(n * p) / p; };
    const 净化 = 干净; // 与全局同源：非字符串归一 + 全控制字符折叠 + 零宽剔除
    const 对象值 = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
    const 数组 = v => (Array.isArray(v) ? v : []);
    const 取键 = v => String(v == null ? '' : v).trim();
    const 拒绝键 = ['__proto__', 'constructor', 'prototype'];
    const 数 = (v, d) => {
      if (v === null || v === undefined) return d === undefined ? null : d;
      const s = String(v).trim();
      if (s === '') return d === undefined ? null : d;
      const n = Number(s);
      return Number.isFinite(n) ? n : (d === undefined ? null : d);
    };
    const 顶 = 对象值(数据.顶层), 主角 = 对象值(数据.主角), 角色表 = 对象值(数据.角色), 敌人表 = 对象值(数据.敌人);
    const 潜 = 对象值(顶.潜行与索敌状态), 派 = 对象值(顶._派生), 标 = 对象值(顶.情境标志), 基准 = 对象值(派.今日天气基准);
    const 地图 = 对象值(顶.地图系统), 到达 = 对象值(派.移动结果);

    const 截 = v => 净化(v);
    const 截标 = 截;
    const 历史短文 = new Map();
    const 收历史 = (全文, 短文) => { if (全文 !== 短文) 历史短文.set(全文, 短文); return 全文; };
    const 数显 = v => { const n = 数(v); return n === null ? '—' : String(四舍五入(n, 1)); };
    const 时长 = m => { const n = 数(m); return n === null ? '' : (n < 120 ? Math.round(n) + '分' : 四舍五入(n / 60, 1) + '小时'); };
    const 时毫 = s => {
      const t = String(s == null ? '' : s).trim();
      if (!t) return null;
      const a = new Date(t.replace(/年|月/g, '-').replace(/日/g, ' ').replace(/\//g, '-')).getTime();
      if (Number.isFinite(a)) return a;
      const m = t.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*(\d{1,2})?\D*(\d{1,2})?/);
      if (!m) return null;
      const b = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0)).getTime();
      return Number.isFinite(b) ? b : null;
    };
    const 现在毫 = 时毫(顶.时间);
    const 时间线可用 = 现在毫 !== null;
    const 已发生 = s => { const ms = 时毫(s); return 时间线可用 && ms !== null && ms <= 现在毫; };
    const 按时间 = (a, b) => {
      const x = 时毫(a), y = 时毫(b);
      if (x === null && y === null) return String(a == null ? '' : a).localeCompare(String(b == null ? '' : b));
      if (x === null) return 1;
      if (y === null) return -1;
      return x - y;
    };
    const 算阶段 = d => { const n = 数(d); if (!Number.isInteger(n) || n < 1 || n > 28) return ''; if (n <= 4) return '月经期'; if (n <= 13) return '卵泡期'; if (n <= 17) return '排卵期'; return '黄体期'; };
    const 天数差 = (止, 起) => { const a = 时毫(起), b = 时毫(止); return (a === null || b === null) ? null : Math.round((b - a) / 86400000); };
    const 值档 = (v, 满) => {
      const n = 数(v); if (n === null) return '';
      const f = 数(满); const r = f !== null && f > 0 ? n / f : 0;
      const 档 = r <= 0 ? '枯竭' : r <= 0.15 ? '严重匮乏' : r <= 0.35 ? '匮乏' : r <= 0.6 ? '偏低' : r <= 0.85 ? '正常' : '充足';
      return 四舍五入(n, 1) + '/' + (f === null ? '—' : 四舍五入(f, 1)) + '(' + 档 + ')';
    };
    const 条目列 = (a, 条数, 条长) => {
      const 出 = 数组(a).map(x => 截(x, 条长)).filter(Boolean);
      if (!出.length) return '（无）';
      return 出.join('|');
    };
    const 部位行 = t => {
      const 对 = 对象.entries(对象值(t)), 出 = [];
      for (const [k, a] of 对) {
        const 名 = 截(k, 12);
        const 项 = (Array.isArray(a) ? a : []).map(x => 截(x, 24)).filter(Boolean);
        if (名 && 项.length) 出.push(名 + ':' + 项.join(','));
      }
      return 出.join(' ') || '无';
    };
    const 可见 = (v, k) => {
      const 视 = 对象值(v && v.角色状态目击);
      if (!对象.keys(视).length) return true;
      const x = 视[k];
      const 值 = (x && typeof x === 'object') ? x.值 : x;
      return 值 !== undefined && 值 !== null && String(值).trim() !== '';
    };
    const 目击标记 = x => {
      if (!x || typeof x !== 'object') return '[未知]';
      const 来源 = String(x.来源 || '').trim(), 置信度 = String(x.置信度 || '').trim();
      return (来源 === '坦白' || 来源 === '小手机' ? '(' + 来源 + ')' : '')
        + (置信度 === '确认' && ['目击', '坦白', '小手机'].includes(来源) ? '' : '[未知]');
    };
    const 标可 = ok => ok ? '' : '[未知]';
    const 保质 = it => {
      const f = 对象值(it && it.食物专属), y = 对象值(it && it.药物专属);
      const s = 截(f.食物保质期, 16) || 截(y.保质期, 16);
      if (!s) return '';
      const 今 = String(顶.时间 == null ? '' : 顶.时间).slice(0, 10).replace(/[年/月]/g, '-').replace(/日/g, '');
      const d = 天数差(s.slice(0, 10), 今);
      if (d === null) return '·保质期' + s;
      return d < 0 ? '·已过期' + Math.abs(d) + '天' : (d === 0 ? '·今日到期' : '·剩' + d + '天');
    };
    const 物品名量 = (x, 级 = 0) => {
      const n = 截(x && x.物品名, 20); if (!n) return '';
      const q = 数(x.物品数量, 1), m = 数(x.物品质量), 成 = 截(x.物品状态, 10);
      const 次 = (数(x.可使用次数) !== null) ? 数(x.可使用次数) : 数(对象值(x.药物专属).使用次数);
      return n + '×' + (q === null ? 1 : q)
        + (m !== null && m > 0 ? '(' + 四舍五入(m * (q === null ? 1 : q), 1) + 'kg)' : '')
        + (成 && (级 < 1 || /半成品/.test(成)) ? '·' + 成 : '') + 保质(x)
        + (次 !== null ? '·剩' + 次 + '次' : '')
        + (级 < 2 && 截(x.物品描述) ? '〔' + 截(x.物品描述) + '〕' : '');
    };

    const 装备文 = (级 = 0) => {
      const 槽 = 对象值(主角.装备), 出 = [];
      const 装槽 = 数组(槽.装备槽位);
      for (const it of 装槽) {
        const n = 物品名量(it, 级); if (!n) continue;
        const 名 = 截(it && it.装备槽位, 6);
        出.push(名 ? n + '(' + 名 + ')' : n);
      }
      for (const [k, it] of 对象.entries(对象值(槽.服装槽位))) {
        const n = 物品名量(it, 级); if (!n) continue;
        let 缀 = '';
        if (取键(k) === '口罩' && it && 对象值(it.口罩专属) && Object.keys(对象值(it.口罩专属)).length) {
          const 余 = it.口罩专属.口罩可用剩余时长;
          const n2 = 数(余);
          缀 = (余 === null ? '(已耗尽)' : (n2 === null ? '' : '(剩' + 四舍五入(n2, 0) + '分)'));
        }
        出.push(截(k, 8) + ':' + n + 缀);
      }
      return 出.length ? 出.join(' ｜ ') : '（无）';
    };
    const 装备行 = 装备文();

    const 敌人行 = (() => {
      const 出 = [];
      let 敌数 = 0;
      for (const [表, 表名] of [[敌人表.人类敌人, "人类"], [敌人表.感染者敌人, "感染"]]) {
        for (const [id, v] of 对象.entries(对象值(表))) {
          if (!v || typeof v !== 'object') continue;
          const 名 = 截(v.敌人名称, 16) || ('敌人' + 截(id, 8));
          if (!名) continue;
          敌数++;
          const 部0 = 部位行(v.敌人状态);
          const 部 = 部0 !== '无' ? 部0 : 截(v.敌人状态 && v.敌人状态.整体状态, 24);
          const 冷 = 对象值(v.技能冷却), 用 = 对象值(v.技能使用记录), 技名 = [];
          const 技表 = 对象值(对象值(对象值(派.灾殃技能范围)[id]).技能);
          for (const k of 对象.keys(技表).concat(对象.keys(冷), 对象.keys(用))) { const n = 截(k, 12); if (n && !技名.includes(n) && !拒绝键.includes(n)) 技名.push(n); }
          const 技 = 技名.length ? ('幕后技能资料 ' + 技名.map(k => {
            const 参 = 对象值(技表[k]), 有冷却 = 数(参.冷却秒) !== null || Object.hasOwn(冷, k);
            const 状态 = 有冷却 ? (数(冷[k], 0) > 0 ? '：冷却未结束，不能再次使用' : '：冷却已结束，尚未发动') : '';
            const 说明 = 截(参.说明).split('；再次发动间隔')[0];
            return k + 状态 + (说明 ? '（' + 说明 + '）' : '') + (数(参.冷却秒) !== null ? '；再次发动间隔' + 数(参.冷却秒) / 60 + '分钟' : '');
          }).join('|')) : '';
          const 感知句 = 表名 === '感染' ? 感染者感知句(数据, v, 名) : '';
          const 架 = 对象值(v.敌人架势);
          const 架文 = (数(架.当前) === null && 数(架.上限) === null) ? '' : '架势 ' + 数显(架.当前) + '/' + 数显(架.上限);
          const 距 = 数(v.敌人距离);
          出.push(名 + '(' + (截(v.敌人类型, 8) || 表名) + ') ' + (距 === null ? '距离未知' : 四舍五入(距, 1) + '米') + '/' + (截(v.敌人方向, 8) || '方位未定')
            + (架文 ? ' ' + 架文 : '') + (部 ? ' ' + 部 : '')
            + (截(v.敌人体力, 12) ? ' 体力:' + 截(v.敌人体力, 12) : '')
            + (截(v.敌人生命状态, 8) && 截(v.敌人生命状态, 8) !== '存活' ? ' ' + 截(v.敌人生命状态, 8) : '')
            + (技 ? ' ' + 技 : '') + (截(v.敌人战术, 50) ? ' 战术:' + 截(v.敌人战术, 50) : '') + (感知句 ? ' ｜ ' + 感知句 : ''));
        }
      }
      if (!出.length) return '（无）';
      return 出.join(' ｜ ') + (敌数 > 出.length ? '…+' + (敌数 - 出.length) : '');
    })();

    const 暴露度 = 对象值(主角.暴露度), 饮食 = 对象值(主角.饮食);
    const 主角行 = ([截(主角.生命状态, 8) ? '主角 生命状态:' + 截(主角.生命状态, 8) : '', 截(主角.体力, 12) ? '体力:' + 截(主角.体力, 12) : ''].filter(Boolean).join(' ') || '主角')
      + (['男', '女'].includes(主角.性别) ? ' ｜ 性别 ' + 主角.性别 : '')
      + (主角.性别 === '女' && 算阶段(对象值(主角.生理周期).周期第几天) ? ' ｜ 周期第' + 数(主角.生理周期.周期第几天) + '天·' + 算阶段(主角.生理周期.周期第几天) : '')
      + ' ｜ 架势 ' + 数显(主角.当前架势) + '/' + 数显(派.架势上限)
      + ' ｜ ' + [['能量', 主角.能量, 派.能量上限, 3000], ['水分', 主角.水分, 派.水分上限, 3000], ['精神', 主角.精神, 派.精神上限, 100], ['健康', 主角.健康, null, 100]]
        .map(([名, v, 满, 缺省]) => { const t = 值档(v, 数(满) === null ? 缺省 : 满); return t ? 名 + ' ' + t : ''; }).filter(Boolean).join(' ｜ ')
      + (截(暴露度.等级, 8) ? ' ｜ 暴露 ' + 截(暴露度.等级, 8) + (数(暴露度.累计暴露时长) ? '(累计' + 数显(暴露度.累计暴露时长) + ')' : '') : '')
      + (截(饮食.营养状态, 8) ? ' ｜ 营养 ' + 截(饮食.营养状态, 8) : '')
      + (数(派.温差) === null ? '' : ' ｜ 温差 ' + 数显(派.温差) + '℃（' + (数(派.温差) > 0 ? '无寒冷影响' : 数(派.温差) >= -3 ? '寒冷' : '有冻伤风险') + '）');

    const 疾病文 = d => {
      const v = 对象值(d), 名 = 截(v.疾病名) || '病名未记录';
      const 态 = ['未治愈', '治愈中'].includes(v.状态) ? v.状态 : '状态未记录';
      const 原分 = v.治愈剩余时间;
      const 分 = typeof 原分 === 'number' || typeof 原分 === 'string' ? 数(原分) : null;
      return 名 + '（' + 态 + '，' + (分 === null ? '治愈剩余时间未记录' : '治愈剩余' + Math.ceil(Math.max(0, 分) / 60) + '小时') + '）';
    };
    const 疾病列 = v => 对象.values(对象值(v)).map(疾病文).join('/');

    const 身体行 = ['状态(部位) ' + 部位行(主角.状态),
      '疾病 ' + (对象.keys(对象值(主角.疾病)).length
        ? 疾病列(主角.疾病)
        : '无'),
      '感染 ' + (对象值(主角.感染倒计时).是否感染 ? '感染中(剩' + 数显(对象值(主角.感染倒计时).剩余分钟) + '分)' : '无'),
      '效果 ' + (数组(主角.效果状态).length
        ? 数组(主角.效果状态).map(e => { const n = 截(e && e.效果名称, 12); return n ? n + (数(e && e.剩余分钟) === null ? '' : '(' + 时长(e && e.剩余分钟) + ')') : ''; }).filter(Boolean).join('/')
        : '无')].join(' ｜ ');

    const 饮食行 = (() => {
      const 录 = 对象值(饮食.最近三天饮食);
      const 键s = 对象.keys(录).sort();
      if (!键s.length) return '';
      const 饮食们 = 键s.map(k => {
        const v = 对象值(录[k]);
        const 食 = 数组(v.摄入食物).map(x => 截(x, 12)).filter(Boolean);
        const 覆 = 数组(v.覆盖营养).map(x => 截(x, 8)).filter(Boolean);
        return 截(k, 12) + ' ' + (食.join(',') || '—') + (覆.length ? '(覆盖 ' + 覆.join(',') + ')' : '');
      });
      return 收历史('饮食 ' + 饮食们.join(' ｜ '), '饮食 ' + 饮食们.slice(-1).join(' ｜ ') + (饮食们.length > 1 ? '（旧饮食记录省略）' : ''));
    })();

    const 火光行 = (() => {
      const 光 = (标.光源可用 === true) || (派.光源可用 === true);
      const 火 = 数(派.篝火剩余分钟);
      const 料们 = 数组(派.火堆燃料);
      const 料文 = 料们.map(x => {
        const n = 截(x && x.物品名, 12); if (!n) return '';
        const c = 数(x.可燃烧时间);
        return n + '×' + (数(x.数量, 1) || 1) + (c === null ? '' : '(可烧' + 四舍五入(c, 0) + '分/份)');
      }).filter(Boolean).join('、');
      const 段 = ['光照 ' + (光 ? '有光源' : '无光源')];
      if (火 !== null && 火 > 0) {
        段.push('篝火 剩余' + 四舍五入(火, 0) + '分'
          + (截(派.点火时间, 20) ? '(点火 ' + 截(派.点火时间, 20) + ')' : '')
          + (料文 ? ' ｜ 燃料 ' + 料文 : ''));
      } else 段.push('篝火 无');
      return 段.join(' ｜ ');
    })();

    const 地图叙事文 = v => 截(v).replace(/[（(]?\s*(?:坐标\s*[:：]?\s*)?[xX]\s*[:=：]\s*-?\d+(?:\.\d+)?\s*[,，;； ]+\s*[yY]\s*[:=：]\s*-?\d+(?:\.\d+)?\s*[）)]?/g, '').replace(/坐标\s*[:：]?\s*[（(]\s*-?\d+(?:\.\d+)?\s*[,，]\s*-?\d+(?:\.\d+)?\s*[）)]/g, '').replace(/([，,；;])\s*[，,；;]/g, '$1').trim();
    let 地图标记行们 = [];
    const 地图行们 = (() => {
      const 出 = [];
      const 节点ID = 截(地图.当前节点ID, 12);
      const 情 = 对象值(派.移动路线情报), 途经 = 数组(情.途经节点);
      const 首 = 对象值(途经[0]);
      const 当前名 = (截(到达.到达节点ID, 12) && 截(到达.到达节点ID, 12) === 节点ID && 截(到达.到达节点名, 16))
        ? 截(到达.到达节点名, 16)
        : (截(首.节点ID, 12) === 节点ID ? 截(首.节点名, 16) : '');
      const 头 = ['地图', 当前名 || 截(快照节点情报(节点ID)?.节点名) || 截(顶.地点)].filter(Boolean).join(' ');
      if (节点ID || 当前名) {
        const 本库 = 数组(地图.储藏点).filter(x => x && 截(x.节点ID, 12) === 节点ID);
        const 库文 = 本库.map(x => 截(x.储藏点名, 16) + '(' + 数组(x.物品栏).length + '件)').filter(Boolean).join('·');
        出.push(头 + (截(地图.移动状态 && 地图.移动状态.目标节点名, 16) ? ' ｜ 目标 ' + 截(地图.移动状态 && 地图.移动状态.目标节点名, 16) : '')
          + (库文 ? ' ｜ 储藏点 ' + 库文 : ''));
      }
      const 节点行 = (() => {
        if (!节点ID) return '';
        const 顶页 = (typeof window !== 'undefined' && window.top) ? window.top : null;
        
        // 跨脚本活接口：父页 <html> 的桥登记（__DSH桥，或桥脚本写入的 __DSH热重载['桥']）
        // + 提供方候选表的活令牌判定；提供方退场/销毁/未登记一律判缺席（顶页残留旧函数不冒充），
        // 由调用点走原有空描述/空列表降级。
        const 活接口 = (名) => {
          try {
            const 根 = 顶页.document && 顶页.document.documentElement;
            if (!根) return null;
            const 书 = 根.__DSH热重载 || null;
            const 桥 = (根.__DSH桥 && typeof 根.__DSH桥 === 'object') ? 根.__DSH桥 : ((书 && 书['桥'] && typeof 书['桥'] === 'object') ? 书['桥'] : null);
            const 记 = 桥 ? 桥[名] : null;
            if (!书 || !记 || typeof 记.值 !== 'function' || !记.键 || !记.令牌) return null;
            const 表 = 书[记.键 + '__候选'];
            if (!Array.isArray(表)) return null;
            for (let i = 表.length - 1; i >= 0; i--) {
              const 条 = 表[i];
              if (!条 || 条.已销毁) continue;
              return 条.令牌 === 记.令牌 ? 记.值 : null;
            }
            return null;
          } catch (e) { return null; }
        };
        const 情报 = 活接口('节点情报');
        let 述 = '';
        try { 述 = 地图叙事文((对象值(情报 ? 情报.apply(顶页, [节点ID]) : null)).描述); } catch (e) { 述 = ''; }
        const 邻情 = 活接口('相邻节点情报');
        let 名 = [];
        try {
          const 活邻 = 数组(邻情 ? 邻情.apply(顶页, [节点ID]) : null);
          const 邻们 = 活邻.length ? 活邻 : 快照相邻节点情报(节点ID);
          名 = 邻们.map(x => {
            const 名字 = 截(x && x.节点名); if (!名字) return '';
            const 方 = /^(?:东|西|南|北|东北|东南|西北|西南)$/.test(x.方向) ? x.方向 : 快照节点情报(x.节点ID, 节点ID)?.方向;
            return (方 || '方向未明') + '：' + 名字;
          }).filter(Boolean);
        } catch (e) { 名 = []; }
        return [述 ? '节点情况 ' + 述 : '', 名.length ? '相邻 ' + 名.join('·') : ''].filter(Boolean).join(' ｜ ');
      })();
      if (节点行) 出.push(节点行);
      // 标记是玩家自建记录；只按完整位置与本轮可追溯地名关联，名称/备注不作匹配依据。
      const 移 = 对象值(地图.移动状态), 规划 = 对象值(地图.剩余规划), 链 = 数组(移.途经节点链);
      const 原ID = typeof 地图.当前节点ID === 'string' ? 地图.当前节点ID : '';
      const ID们 = new Set([原ID, 移.目标节点ID, 到达.到达节点ID, ...链, ...途经.map(x => x && x.节点ID)].filter(x => typeof x === 'string' && x !== ''));
      const 地名 = v => {
        if (typeof v !== 'string') return '';
        const 名 = 净化(v).trim();
        return [...名].length >= 2 && !ID们.has(名) && !['未知', '未记录', '未命名', '名称未知'].includes(名) ? 名 : '';
      };
      const 活移动 = !!原ID && Number.isFinite(数(移.剩余分钟)) && 数(移.剩余分钟) > 0
        && 链.length >= 2 && 链.every(id => typeof id === 'string' && id.trim() !== '')
        && 链[0] === 原ID && 链[链.length - 1] === 移.目标节点ID && !净化(规划.失效原因).trim();
      const 下标 = 非负整数(情.当前路段下标), 当前段 = 对象值(情.当前路段);
      const 唯一节点 = id => { const 命中 = 途经.filter(x => x && x.节点ID === id); return 命中.length === 1 ? 命中[0] : null; };
      const 核对链 = 活移动 && Number.isSafeInteger(下标) && 下标 + 1 < 链.length
        && 当前段.起点ID === 链[下标] && 当前段.终点ID === 链[下标 + 1]
        && 情.路线名 === 移.路线名 && 情.行军模式 === 移.行军模式 && 情.剩余分钟 === 移.剩余分钟
        && 链.every(id => 唯一节点(id) && 地名(唯一节点(id).节点名))
        && 当前段.起点名 === 唯一节点(链[下标]).节点名 && 当前段.终点名 === 唯一节点(链[下标 + 1]).节点名
        && 移.目标节点名 === 唯一节点(链[链.length - 1]).节点名;
      const 地名们 = [];
      const 加地名 = (名, 级) => { const 文 = 地名(名); if (文 && !地名们.some(x => x.名 === 文)) 地名们.push({名: 文, 级}); };
      加地名(顶.地点, 0);
      if (到达.成功 === true && 原ID && 到达.到达节点ID === 原ID) 加地名(到达.到达节点名, 0);
      else if (核对链) 加地名(唯一节点(原ID).节点名, 0);
      if (活移动) 加地名(移.目标节点名, 1);
      if (核对链) for (const id of 链.slice(下标)) 加地名(唯一节点(id).节点名, 2);
      const 位置匹配 = (位置, 名) => typeof 位置 === 'string' && 位置.split(/[，,。；;、|｜\r\n]/).some(段 => {
        const 文 = 净化(段).trim();
        return 文 === 名 || (文.startsWith(名) && /^(?:的)?(?:东北侧|西北侧|东南侧|西南侧|东侧|西侧|南侧|北侧|门口|入口|出口|附近|旁边|内部|外侧)(?:$|[\s：:（(])/.test(文.slice(名.length)));
      });
      const 相关 = [];
      数组(地图.标记位置列表).forEach((条, 序) => {
        const v = 对象值(条), 匹配 = 地名们.filter(x => 位置匹配(v.位置描述, x.名));
        if (匹配.length) 相关.push({v, 序, 级: Math.min(...匹配.map(x => x.级))});
      });
      相关.sort((a, b) => a.级 - b.级 || a.序 - b.序);
      地图标记行们 = 相关.map(({v}) => '【主角所知·玩家地图标记】名称 ' + (截标(v.标记名, 24) || '未命名')
        + ' ｜ 时间 ' + (截(v.标记时间) || '未记录') + ' ｜ 位置 ' + (截标(v.位置描述, 64) || '未记录') + ' ｜ 备注 ' + (截标(v.备注, 80) || '未记录')
        + '；玩家自建已知记录，不保证当前实况。');
      if (对象.keys(情).length) {
        const 链 = 途经.filter(x => x && 截(x.节点ID, 12) !== 节点ID)
          .map(x => 截(x.节点名, 16) + (快照节点情报(x.节点ID, 节点ID)?.方向 ? '（' + 快照节点情报(x.节点ID, 节点ID).方向 + '）' : '（方向未明）') + (地图叙事文(x.描述) ? '(' + 地图叙事文(x.描述) + ')' : ''));
        出.push('行军 ' + (截(情.行军模式, 8) || '常行军') + (截(情.路线名, 16) ? '·' + 截(情.路线名, 16) : '')
          + (链.length ? ' ｜ 途经 ' + 链.join(' → ') : ''));
      }
      return 出;
    })();

    /* 制作条件展示（只读投影）：直接复用冷代码 结构化环境汇总 / 结构化环境需求 两只纯函数（逐字同源，
       见 _冷代码_source.js:13719-13748），不另写第二套判定；格式不可证时按「条件未核实」显示，不写 ✓。
       只认 附加环境 里显式申报的属性，不从环境名称推导光照、设施或温度等其它因素。 */
    const 环境结构属性白名单 = new Set(['光照充足', '无光照', '水边', '火边', '无气味', '浓烈气味', '工作台', '烹饪设施', '金属加工台', '熔炉']);
    const 环境结构音级 = ['无声', '微声', '可闻', '响亮'];
    function 结构化环境汇总(raw) {
      const 空 = () => ({ 有效: false, 属性: [], 临界值因素: 0, 环境音: null });
      if (!Array.isArray(raw)) return 空();
      const 属性 = new Set(); let 临界值因素 = 0, 音级 = -1;
      for (const row of raw) {
        if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.名称 !== 'string' || !row.名称.trim() || !Array.isArray(row.属性) || !row.属性.length) return 空();
        const seen = new Set();
        for (const attr of row.属性) {
          let key;
          if (typeof attr === 'string' && 环境结构属性白名单.has(attr)) { key = attr; 属性.add(attr); }
          else if (attr && typeof attr === 'object' && !Array.isArray(attr) && Object.keys(attr).length === 1) {
            if (Object.hasOwn(attr, '临界值因素') && typeof attr.临界值因素 === 'number' && Number.isFinite(attr.临界值因素)) { key = '临界值因素'; 临界值因素 += attr.临界值因素; }
            else if (Object.hasOwn(attr, '环境音') && 环境结构音级.includes(attr.环境音)) { key = '环境音'; 音级 = Math.max(音级, 环境结构音级.indexOf(attr.环境音)); }
          }
          if (!key || seen.has(key)) return 空();
          seen.add(key);
        }
      }
      return { 有效: true, 属性: [...属性], 临界值因素, 环境音: 音级 < 0 ? null : 环境结构音级[音级] };
    }
    function 结构化环境需求(raw, whitelist) {
      if (raw == null) return [];
      if (!Array.isArray(raw)) return null;
      const seen = new Set();
      for (const x of raw) { if (typeof x !== 'string' || !whitelist.has(x) || seen.has(x)) return null; seen.add(x); }
      return [...seen];
    }
    const 制作工具持有 = 工 => {
      const 需 = 数组(工);
      if (!需.length) return true;
      const 装 = 对象值(主角.装备);
      const 池 = [...数组(装.装备槽位), ...对象.values(对象值(装.服装槽位)), ...数组(对象值(主角.背包).物品栏)];
      return 需.some(t => 池.some(it => it && it.物品名 === t));
    };
    const 制作行 = (() => {
      const 出 = [];
      const 池 = 数组(对象值(主角.背包).物品栏).concat(数组(对象值(主角.装备).装备槽位));
      let 总 = 0;
      for (const it of 池) {
        const z = 对象值(it && it.制作专属); if (!对象.keys(z).length) continue;
        const n = 截(z.目标物品名, 16) || 截(it && it.物品名, 16); if (!n) continue;
        总++;
        const 在制 = z.是否在制作 === true, 手停 = z.手动暂停 === true;
        const 环 = 结构化环境需求(z.所需环境, 环境结构属性白名单);
        const 设 = 结构化环境需求(z.所需设施, new Set(['工作台', '烹饪设施', '金属加工台', '熔炉']));
        const 工 = 数组(z.所需工具).filter(x => typeof x === 'string' && x);
        // 需求格式非法＝null（结构化环境需求 的失败出口）：仍算「有需求但不可核」，不得当成无需求
        const 有需求 = 环 === null || 设 === null || 环.length > 0 || 设.length > 0;
        const 汇总 = 有需求 ? 结构化环境汇总(顶.附加环境) : null;
        const 可核 = !!汇总 && 汇总.有效 && 环 !== null && 设 !== null; // 与冷代码 结构化制作环境判定 同源：格式无效不判定
        const 满足 = x => 可核 && 汇总.属性.includes(x);
        const 缺 = 可核 ? 设.filter(x => !满足(x)).concat(环.filter(x => !满足(x))) : [];
        const 工有 = 制作工具持有(工);
        const 段 = [n + ' ' + (数(z.已用时间, 0) || 0) + '/' + (数(z.总时间, 0) || 0) + '分(' + (手停 ? '已暂停' : (在制 ? '进行中' : '待推进')) + ')'];
        // 制作专属 不含材料明细（schema 无该字段）：只陈述开工时已投入，不虚构材料名称与数量。
        段.push('材料 已投入');
        // 工具口径＝任一候选持有即满足（冷代码 制作工具满足），措辞不得读成全部必备。
        if (工.length) 段.push('工具 任选其一：' + 工.join('/') + (工有 ? '（已有）' : '（都没有）'));
        if (有需求 && !可核) {
          if (设 === null) 段.push('设施要求未核实');
          else if (设.length) 段.push('设施 ' + 设.map(x => x + '（未核实）').join('、'));
          if (环 === null) 段.push('环境要求未核实');
          else if (环.length) 段.push('环境 ' + 环.map(x => x + '（未核实）').join('、'));
        }
        else {
          const 设列 = 设 || [], 环列 = 环 || [];
          if (设列.length) 段.push('设施 ' + 设列.map(x => x + (满足(x) ? '✓' : '✗')).join('、'));
          if (环列.length) 段.push('环境 ' + 环列.map(x => x + (满足(x) ? '✓' : '✗')).join('、'));
        }
        const 全缺 = 可核 ? 缺.concat(工.length && !工有 ? ['工具'] : []) : (工.length && !工有 ? ['工具'] : []);
        if (全缺.length) 段.push('缺少 ' + 全缺.join('、'));
        出.push(段.join('，'));
      }
      return 出.length ? '制作 ' + 出.join(' ｜ ') + (总 > 出.length ? '…+' + (总 - 出.length) : '') : '';
    })();

    const 轮回行们 = (() => {
      const 出 = [];
      const 回 = 对象值(顶.死亡回归系统), 记 = 对象值(回.本次死亡记录);
      const 段 = [];
      const 次 = 数(主角.死亡次数);
      if (次 !== null && 次 > 0) 段.push('死亡次数 ' + 次);
      const 轮 = 数(记.本次轮回次数);
      if (轮 !== null && 轮 > 0) 段.push('第 ' + 轮 + ' 时间线');
      if (记.是否连续死亡 === true) 段.push('连续死亡');
      if (段.length) 出.push('轮回 ' + 段.join(' ｜ '));
      const 提 = 归一字面(派.回归记忆提示).trim(); // 归一但保留换行：四段结构不能先被折叠成一行
      if (提) {
        const 行们 = 提.split('\n').map(s => 净化(s)).filter(Boolean);
        if (行们.length) 行们[0] = 行们[0].replace(/^【回归记忆】/, '').trim();
        const 非空 = 行们.filter(Boolean);
        const 文 = 非空.join(' ｜ ');
        出.push('【回归记忆】' + 文);
      }
      return 出;
    })();

    const 同伴块 = [];
    const 同行 = 对象.entries(对象值(角色表.重要角色));
    for (const [名, v] of 同行) {
      if (!v || typeof v !== 'object') continue;
      const 装 = 对象值(v.角色装备), 装出 = [];
      for (const it of 数组(装.装备槽位)) { const n = 截(it && it.物品名, 16); if (n) 装出.push(n); }
      for (const [k, it] of 对象.entries(对象值(装.服装槽位))) { const n = 截(it && it.物品名, 16); if (n) 装出.push(截(k, 6) + ':' + n); }
      /* 已知名称/数量只取 角色目击物品 快照：快照额度逐件扣（同名多实例不得用一个名字把其余真实数量全变已知），
         超出快照额度的实时件数逐件标 [未知] */
      const 目额 = new Map();
      for (const y of 数组(v.角色目击物品)) { const n = 截(y && y.物品名, 16); if (!n) continue; 目额.set(n, (目额.get(n) || 0) + Math.max(1, 数(y && y.数量, 1) || 1)); }
      const 背全 = 数组(对象值(v.角色背包).物品栏).map(x => {
        const n = 截(x && x.物品名, 16); if (!n) return '';
        const 真量 = Math.max(1, 数(x.物品数量, 1) || 1);
        if (!目额.has(n)) return n + '×' + 真量 + '[未知]';
        const 可 = Math.max(0, Math.min(真量, 目额.get(n)));
        目额.set(n, 目额.get(n) - 可);
        if (可 <= 0) return n + '×' + 真量 + '[未知]';
        return n + '×' + 可 + (真量 > 可 ? '（另有 ' + (真量 - 可) + ' 件[未知]）' : '');
      }).filter(Boolean);
      const 背 = 背全;
      const 实 = [], 标记段 = [];
      const 保标 = (文, 标) => { if (文 && 标) 标记段.push([文 + 标, 标]); return 文 + 标; };
      const 截目击 = 文 => 净化(文);
      /* 已目击项的无标记内容只用 角色状态目击[键].值；未目击项的实时值一律带 [未知]（只作后台推演材料，不得当作主角所知） */
      const 快值 = (键) => { const x = 对象值(v.角色状态目击)[键]; const 值 = (x && typeof x === 'object') ? x.值 : x; return (值 === undefined || 值 === null || String(值).trim() === '') ? null : 值; };
      /* 三态：已目击→只用快照值；视图未建立（旧档兼容）→实时值即可知（无标记）；视图非空但该项未目击→实时值带 [未知] */
      /* 已目击快照按类型渲染：结构型键与实时渲染同形（周期/疾病/感染/状态），标量直接截断。
         不能用 归一字面 兜底结构型快照——它只认 名称/值/描述 等键，会把结构型快照整条丢成空串（主叙事因此看不到已目击的疾病/感染/周期/状态）。 */
      const 档案性别 = 对象值(v.人物档案).性别;
      const 同伴男性 = (档案性别 == null || 档案性别 === '' ? v.性别 : 档案性别) === '男';
      const 快文 = (键, 快) => {
        if (键 === '周期') { if (同伴男性) return ''; const 天 = 数(对象值(快).周期第几天); return 算阶段(天) ? 算阶段(天) + '第' + 天 + '天' : (typeof 快 === 'string' ? 截(快) : ''); }
        if (键 === '疾病') return 疾病列(快);
        if (键 === '感染') { const 感2 = 对象值(快); return 感2.是否感染 ? ('感染' + (数(感2.剩余分钟) === null ? '' : '(剩' + 数显(感2.剩余分钟) + '分)')) : ''; }
        if (键 === '状态') return 部位行(快);
        return 截(快, 24);
      };
      const 实况 = (键, 实时文) => { const 快 = 快值(键); if (快 !== null) { const 文 = 快文(键, 快); return 文 ? 保标(文, 目击标记(对象值(v.角色状态目击)[键])) : ''; } return 实时文 ? 保标(实时文, 键 !== '疾病' && 可见(v, 键) ? '' : '[未知]') : ''; };
      const 加 = (名2, 文本) => { if (!文本) return; 实.push(名2 + ' ' + 文本); };
      加('健康', 实况('健康', 数(v.角色健康) === null ? '' : String(四舍五入(数(v.角色健康), 0))));
      加('能量', 实况('能量', 数(v.角色能量) === null ? '' : 数显(v.角色能量) + '/3000'));
      加('水分', 实况('水分', 数(v.角色水分) === null ? '' : 数显(v.角色水分) + '/3000'));
      加('精神', 实况('精神', 数(v.角色精神) === null ? '' : 数显(v.角色精神) + '/100'));
      加('疾病', 实况('疾病', 疾病列(v.角色疾病)));
      const 感 = 对象值(v.角色感染倒计时);
      加('感染', 实况('感染', 感.是否感染 ? ('感染' + (数(感.剩余分钟) === null ? '' : '(剩' + 数显(感.剩余分钟) + '分)')) : ''));
      const 周 = 对象值(v.生理周期);
      if (对象.keys(周).length && !同伴男性) {
        const 天 = 数(周.周期第几天);
        加('周期', 实况('周期', 算阶段(天) ? 算阶段(天) + '第' + 天 + '天' : ''));
      }
      const 状态显 = 对象.keys(对象值(v.角色状态)).length ? 实况('状态', 部位行(v.角色状态)) : '';
      const 视 = 对象值(v.角色状态目击), 观 = [];
      for (const [k, x] of 对象.entries(视)) {
        const 值 = x && typeof x === 'object' ? x.值 : x;
        const s = 快文(k, 值); if (!s) continue;
        const 信 = x && typeof x === 'object' ? 截(x.置信度, 4) : '';
        观.push(截(k, 12) + ':' + 保标(s + (信 && 信 !== '确认' ? '(' + 信 + ')' : ''), 目击标记(x)));
      }
      同伴块.push(截目击('同伴 ' + 截(名, 12) + ' ' + (截(v.角色生命状态, 8) || '—') + ' 体力 ' + (实况('体力', 截(v.角色体力, 12)) || '—') + ' 羁绊 ' + (截(v.角色羁绊, 12) || '—')
        + ' 心情 ' + (截(v.角色心情, 8) || '—') + (状态显 ? ' 状态 ' + 状态显 : '')
        + (实.length ? ' ｜ 实况 ' + 实.join(' ') : '')
        + (装出.length ? ' ｜ 装备(可观测) ' + 装出.join(' ') : '')
        + (背.length ? ' ｜ 背包 ' + 背.join(' ') : '')
        + (观.length ? ' ｜ 目击 ' + 观.join(' ') : ''), 460));
    }
    const 卡名 = 数组(角色表.登场人物卡片).map(x => { const n = 截(x && x.NPC识别名, 12); if (!n) return ''; const 身 = 是身份(x && x._身份) ? String(x._身份).trim() : ''; const 首 = 身 ? n + '#' + 身 : n; const j = 截(x && x.简要信息, 24); return j ? 首 + '=' + j : 首; }).filter(Boolean);
    同伴块.push('登场人物 ' + (卡名.length ? 卡名.join('|') : '（无）'));
    const 路 = [];
    for (const [名, v] of 对象.entries(对象值(角色表.路人角色))) {
      const 视 = 对象值(对象值(v).角色状态目击), 段2 = [];
      for (const [k, x] of 对象.entries(视)) { const 值 = x && typeof x === 'object' ? x.值 : x; const s = k === '疾病' ? 疾病列(值) : 截(值, 24); if (!s) continue; const 信 = x && typeof x === 'object' ? 截(x.置信度, 4) : ''; 段2.push(截(k, 12) + ':' + s + (信 && 信 !== '确认' ? '(' + 信 + ')' : '') + 目击标记(x)); }
      if (段2.length) 路.push(截(名, 12) + '[' + 段2.join(',') + ']');
    }
    if (路.length) 同伴块.push('路人目击 ' + 路.join(' '));

    const 背原 = 数组(对象值(主角.背包).物品栏);
    const 背 = 背原.map(x => 物品名量(x)).filter(Boolean);

    const 场景行 = [
      '时间 ' + (截(顶.时间, 24) || '未记录') + ' ｜ 地点 ' + (截(顶.地点, 24) || '未记录') + ' ｜ 气温 ' + (顶.气温 == null ? '—' : 数显(顶.气温) + '℃')
        + (基准.最低温 != null || 基准.最高温 != null ? '（今日范围 ' + 数显(基准.最低温) + '~' + 数显(基准.最高温) + (截(基准.主天气, 8) ? ' ' + 截(基准.主天气, 8) : '') + (数组(基准.附加天气).length ? ' ｜ 附加天气 ' + 条目列(基准.附加天气, 3, 8) : '') + '）' : (截(顶.天气, 8) ? '（当前 ' + 截(顶.天气, 8) + '）' : '')),
      火光行,
      '潜伏 警戒 ' + (截(潜.警戒等级, 8) || '—') + ' ｜ 潜行 ' + (截(潜.当前潜行状态, 8) || '—') + ' ｜ 响度 ' + (截(潜.听觉状态 && 潜.听觉状态.当前响度, 8) || 截(主角.响度, 8) || '—') + ' ｜ 环境音 ' + (截(潜.听觉状态 && 潜.听觉状态.环境音, 8) || 截(顶.环境音, 8) || '—') + ' ｜ 最近感染者 ' + (数(潜.最近感染者距离) === null ? '—' : 四舍五入(数(潜.最近感染者距离), 0) + '米/' + (截(潜.最近感染者方向, 8) || '—')),
      '环境感染度 ' + (截(顶.环境感染度) || '—') + ' ｜ 关键标记 ' + 条目列(顶.关键标记),
    ].filter(Boolean);
    const 手机行们 = (() => {
      const 小 = 对象值(顶.小手机);
      if (!对象.keys(小).length) return [];
      const 出 = [], 设 = 对象值(小.设备状态), 持 = 设.是否持有手机 === true;
      出.push('小手机: ' + (持 ? (设.是否开机 ? '持有并开机' : '持有但关机') : '未持有') + (持 && 数(主角.电量) !== null ? ' ｜ 电量 ' + 数显(主角.电量) + '%' + (数(主角.电量) <= 0 ? '（已耗尽）' : '') : '') + (持 && 主角.充电中 === true && (!主角.充电目标 || 主角.充电目标 === '手机') ? ' ｜ 充电中' : ''));
      if (!持) return 出;
      if (!设.是否开机) { 出.push('（关机，天气/日志/照片不可查）'); return 出; }
      const 天 = 数组(对象值(小.天气预报).近期天气记录);
      if (天.length) 出.push('天气 ' + 天.map(x => 截(x && x.日期, 12) + ' ' + 截(x && x.天气, 8) + ' ' + 截(x && x.温度范围, 12)).filter(Boolean).join(' ｜ '));
      const 日志原 = 数组(对象值(小.废土日志).日志条目), 照片原 = 数组(对象值(小.拍照相册).照片列表);
      if (时间线可用) {
        const 短时 = s => [...截(s, 16)].slice(5, 16).join('');
        // 死亡回归保留的旧线日志：存读档 标记 已抹除时间线=true；时间在存档点之后，已发生() 会挡掉，须按「记忆」单列
        const 旧线 = x => !!(x && x.已抹除时间线 === true);
        const 日志已核实 = x => { const s = String((x && x.来源) || '').trim(); return s === '脚本已核实' || s === '玩家编辑'; };
        const 记 = 日志原.filter(x => x && !旧线(x) && 已发生(x.时间) && 日志已核实(x)).sort((a, b) => 按时间(a.时间, b.时间));
        const 记文 = 记.map(x => (String((x && x.来源) || '').trim() === '玩家编辑' ? '[玩家笔记]' : '') + 短时(x.时间) + ' ' + 截(x.事件类型, 8) + ':' + 截(x.内容, 24));
        出.push(收历史('日志 ' + (记文.join(' ｜ ') || '（无）'), '日志 ' + (记文.slice(-2).join(' ｜ ') || '（无）') + (记文.length > 2 ? '（旧日志省略 ' + (记文.length - 2) + ' 条）' : '')));
        const 旧记 = 日志原.filter(x => 旧线(x) && 日志已核实(x)).sort((a, b) => 按时间(a.时间, b.时间));
        const 旧文 = 旧记.map(x => (String((x && x.来源) || '').trim() === '玩家编辑' ? '[玩家笔记]' : '') + 短时(x.时间) + ' ' + 截(x.事件类型, 8) + ':' + 截(x.内容, 24));
        const 旧头 = '已抹除时间线记忆（主角保有的旧线见闻，只可作主角记忆、绝非当前线既成事实，不得据它判断当前地点·人物·物资现状）：';
        if (旧文.length) 出.push(收历史(旧头 + 旧文.join(' ｜ '), 旧头 + 旧文.slice(-2).join(' ｜ ') + (旧文.length > 2 ? '（旧线记忆省略 ' + (旧文.length - 2) + ' 条）' : '')));
        const 照 = 照片原.filter(x => x && 已发生(x.拍摄时间)).sort((a, b) => 按时间(a.拍摄时间, b.拍摄时间));
        const 照文 = 照.map(x => 短时(x.拍摄时间) + '@' + 截(x.拍摄地点, 16));
        出.push(收历史('照片 ' + (照文.join(' ｜ ') || '（无）'), '照片 ' + (照文.slice(-2).join(' ｜ ') || '（无）') + (照文.length > 2 ? '（旧照片省略 ' + (照文.length - 2) + ' 条）' : '')));
      } else if (日志原.length || 照片原.length) 出.push('日志/照片 （时间未记录，未纳入）');
      return 出;
    })();

    const 负重头 = '负重 ' + 数显(派.负重) + '/' + 数显(派.负重上限) + 'kg ｜ 背包 ' + 背.length + ' 件: ';
    const 背包文 = 负重头 + (背.length ? 背.join(' ') : '（空）');
    const 设备行们 = [];
    const 设备池 = 数组(对象值(主角.装备).装备槽位).concat(对象.values(对象值(对象值(主角.装备).服装槽位)), 背原);
    for (const it of 设备池) {
      if (!it || !截(it.物品名)) continue;
      const 电 = 对象值(it.电器专属), 池 = 对象值(it.电池专属), 宝 = 对象值(it.充电宝专属);
      const 充 = 主角.充电中 === true && 主角.充电目标 === it.物品名;
      if (对象.keys(电).length) 设备行们.push('电器 ' + 截(it.物品名) + '：' + (电.是否开启 === true ? '开启' : '关闭') + (数(电.当前电量) === null ? '' : ' ｜ 电量 ' + 数显(电.当前电量) + '%' + (数(电.当前电量) <= 0 ? '（已耗尽）' : '')) + (充 ? ' ｜ 充电中' : ''));
      else if (对象.keys(池).length && 数(池.剩余电量) !== null) 设备行们.push('电池 ' + 截(it.物品名) + (截(池.电池规格) ? '（' + 截(池.电池规格) + '）' : '') + '：剩余 ' + 数显(池.剩余电量) + '%');
      else if (对象.keys(宝).length && 数(宝.剩余电量) !== null) 设备行们.push('充电宝 ' + 截(it.物品名) + '：剩余 ' + 数显(宝.剩余电量) + '%');
    }
    const 模块 = (名, 行) => 行.filter(Boolean).length ? ['【' + 名 + '】', ...行.filter(Boolean)] : [];
    let 段 = [
      ...模块('优先执行', ['变量代表：温差是气温与衣物保暖合算后相对当前保暖临界值的余量；[未知]是幕后实况，只供推演可察觉的表现，不能当作主角已知。']),
      ...模块('当前场景', 场景行),
      ...模块('人物与敌情', [敌人行 !== '（无）' ? '敌人 ' + 敌人行 : '', 敌人行 !== '（无）' ? '技能使用条件：按本轮敌人资料列出的冷却状态判断。冷却未结束不能再次使用；冷却已结束只表示该项时间条件满足，不等于已经发动，仍须满足前后摇、蓄力、体能、伤势与其他使用条件。幕后技能与时限不自动成为主角已知。蓄力与冷却分别判断：尚未开始时不能直接释放；蓄力中按剩余实际时长继续，未完成不能释放；蓄力已完成可释放本次攻击，仍须满足冷却与身体条件；释放或真实中断后重新蓄力。重复叙述不重置开始时间，不按对话轮数代替分钟。前后摇、蓄力和持续时间各按所列时限，不当作冷却。没有固定冷却的技能不另加冷却。' : '', ...同伴块.filter(文 => 文 !== '登场人物 （无）')]),
      ...模块('身体与资源', [主角行, 身体行, 饮食行, 制作行, '装备 ' + 装备行, 背包文]),
      ...模块('地图与行动', [...地图行们, ...地图标记行们]),
      ...模块('设备与历史', [...手机行们, ...设备行们, ...轮回行们]),
    ];
    const 完整内容 = 段.join('\n'), 压缩级 = [];
    const 计量上下文 = SillyTavern.getContext();
    let 初始计量 = null, 最终计量 = null, 计量失败 = '';
    try {
      if (typeof 计量上下文.getTokenCountAsync !== 'function') throw Error('TOKEN_COUNTER_UNAVAILABLE');
      const 计数 = async 文 => {
        const n = await 计量上下文.getTokenCountAsync(文);
        if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) throw Error('TOKEN_COUNTER_INVALID');
        return n;
      };
      初始计量 = 最终计量 = await 计数(完整内容);
      const 省略 = async (名, 判) => {
        if (最终计量 <= 4000) return;
        const 要压 = 文 => 判(文) && (名 !== '旧历史' || 历史短文.has(文));
        const 数量 = 段.filter(要压).length;
        const 留 = 段.flatMap(文 => !要压(文) ? [文] : 名 === '旧历史' ? [历史短文.get(文)] : []);
        if (!数量) return;
        段 = 留.concat('…（' + 名 + '省略 ' + 数量 + ' 行）');
        压缩级.push(名); 最终计量 = await 计数(段.join('\n'));
      };
      for (const [级, 名] of [[1, '物品成色'], [2, '物品描述']]) {
        if (最终计量 <= 4000) break;
        const i = 段.findIndex(文 => 文.startsWith(负重头)), j = 段.findIndex(文 => 文.startsWith('装备 '));
        const 新背 = 负重头 + (背.length ? 背原.map(x => 物品名量(x, 级)).filter(Boolean).join(' ') : '（空）');
        const 新装 = '装备 ' + 装备文(级);
        if ((i >= 0 && 段[i] !== 新背) || (j >= 0 && 段[j] !== 新装)) {
          if (i >= 0) 段[i] = 新背;
          if (j >= 0) 段[j] = 新装;
          压缩级.push(名); 最终计量 = await 计数(段.join('\n'));
        }
      }
      await 省略('旧历史', 文 => /^(?:饮食 |日志 |照片 |已抹除时间线记忆)/.test(文));
      await 省略('次要地图细节', 文 => /^节点情况 |^相邻 /.test(文));
    } catch (e) {
      计量失败 = String(e && e.message || 'TOKEN_COUNTER_FAILED');
      段 = 完整内容.split('\n'); 压缩级.length = 0; 最终计量 = null;
      console.warn('[现场块] 快照未计量，保留完整投影：' + 计量失败);
    }
    if (本轮 !== 快照轮次 || !归属仍在(归) || !基线页仍在(基)) {
      if (本轮 === 快照轮次 && 脚本在任()) 撤销();
      return { injected: false, reason: 'SNAPSHOT_OWNER_CHANGED' };
    }
    const content = 段.join('\n');
    injectPrompts([{ id: 快照注入ID, position: 'in_chat', depth: 1, role: 'system', should_scan: false, content }], { once: false });
    const budget = { limit: 4000, meter: 计量失败 ? 'unavailable' : 'host-getTokenCountAsync', initial: 初始计量, measured: 最终计量, compressed: 压缩级.length > 0, stages: 压缩级, overBudgetAfterCompression: 最终计量 === null ? null : 最终计量 > 4000, error: 计量失败 };
    if (budget.overBudgetAfterCompression) console.warn('[现场块] 必要现场信息保留，快照仍超过预算：' + 最终计量);
    return { injected: true, budget };

  } catch (e) { console.warn('[现场块] 快照注入失败：' + (e && e.message)); if (本轮 === 快照轮次 && 脚本在任()) 撤销(); }
}

let 已挂 = false;
const 订阅们 = [];
// 退订：本机 TH 的 eventOn/eventMakeFirst 返回 { stop }，但其内部按「包装器」查映射表（表键是原回调）→ stop 空转；
// 全局 eventRemoveListener(事件, 原回调) 才真摘除。两条都试，都不可用才告警。
function 退订一条(条) {
  let 已摘 = false;
  try { if (typeof eventRemoveListener === 'function') { eventRemoveListener(条.事件, 条.回调); 已摘 = true; } } catch (e) { }
  try {
    const 退 = 条.退;
    if (typeof 退 === 'function') { 退(); 已摘 = true; }
    else if (退 && typeof 退.stop === 'function') { 退.stop(); 已摘 = true; }
  } catch (e) { }
  if (!已摘) console.warn('[现场块] 订阅无法退订（无 eventRemoveListener 与退订句柄）：' + 条.事件);
}
function 订阅(事件, 回调, 置前) { const 注 = (置前 && typeof eventMakeFirst === 'function') ? eventMakeFirst : eventOn; 订阅们.push({ 事件, 回调, 退: 注(事件, 回调) }); }
export function 退场() {
  const 登记 = 热重载书[热重载键名];
  解析已在任 = false; 已挂 = false;
  停补跑();
  if (typeof $ === 'function') $(window).off('pagehide', 退场);
  try { for (const 条 of 订阅们.slice()) { 退订一条(条); } } catch (e) { }
  订阅们.length = 0;
  if (登记?.退场 === 退场 && 登记.代 === 本脚本代次 && 热重载书[热重载键名] === 登记) {
    if (typeof uninjectPrompts !== 'function') throw Error('SCENE_PARSER_PROMPT_CLEANUP_REQUIRED');
    uninjectPrompts([快照注入ID]);
    if (热重载书[热重载键名] === 登记) delete 热重载书[热重载键名];
  }
}
export function 安装现场变量解析() {
 if (已挂 && 脚本在任()) return { retire: 退场, current: 脚本在任 };
 const 旧 = 热重载书[热重载键名];
 if (旧 && 旧.退场 !== 退场) throw Error('SCENE_PARSER_FOREIGN_OWNER');
 const 键 = '__代次_' + 热重载键名;
 本脚本代次 = (Number(热重载书[键]) || 0) + 1; 热重载书[键] = 本脚本代次;
 热重载书[热重载键名] = { 代: 本脚本代次, 退场 }; 解析已在任 = true;
 try {
  if (typeof eventOn !== 'function') throw Error('SCENE_PARSER_EVENT_API_REQUIRED');
  {
    订阅('message_received', (_id, type) => {
      if (!脚本在任()) return;
      if (type && !['normal', 'regenerate', 'continue', 'swipe'].includes(type)) return;
      // 事件触发时抓归属与楼号：本回调只把 跑一轮 推到微任务，期间切聊天则由 跑一轮 入口复核拦下（不做跨聊天解析/记账）
      const 归 = 抓归属();
      const 事件楼 = (_id === undefined || _id === null) ? null : _id;
      return Promise.resolve().then(() => 跑一轮('message_received', { 归属: 归, 楼: 事件楼 })).catch(e => console.warn('[现场块] ' + e));
    });
    订阅('mag_variable_update_ended', (变量, 旧变量) => {
      if (!脚本在任()) return;
      // 载荷先行：把本轮补丁写进「将要落盘的对象」（事件第 1 参数），冷代码在同一事件里按之结算；
      // 置前（eventMakeFirst）使结果与两个脚本的装载顺序无关；
      // 载荷路径在同步段内跑完：同步发射不等待监听器返回值，任何微任务都会排在后续监听器之后；
      // 事件没带载荷（旧调用/无参触发）时退回既有语义：只重放上一轮被拒的行。
      const 有载荷 = !!(变量 && 变量.stat_data && typeof 变量.stat_data === 'object');
      if (有载荷) return 跑一轮('variable_update_ended', { 载荷: 变量, 旧载荷: 旧变量 }).catch(e => console.warn('[现场块] ' + e));
      return Promise.resolve().then(() => 跑一轮('variable_update_ended', { 只重试: true })).catch(e => console.warn('[现场块] ' + e));
    }, true);
    订阅('generation_started', (type, options, dryRun) => { if (!脚本在任()) return; return 注入快照(type, dryRun); });
    已挂 = true;
    console.info('[现场块] 已挂载：message_received / variable_update_ended(载荷先行＋重试被拒行) / generation_started');
  }
  $(window).on('pagehide', 退场);
  return { retire: 退场, current: 脚本在任 };
 } catch (e) { 退场(); throw e; }
}
export { 已挂 as 已挂载 };
export { 跑一轮, 注入快照 };
export const 现场常量 = { 记账键, 快照注入ID, 破坏性键, 改写预期键 };

export function 提交可靠相遇批次V1(records, index, chatId, { deriveCards = false } = {}) {
  if (!Array.isArray(records) || !records[0]?.chat_metadata || !Number.isSafeInteger(index) || index < 0) return [];
  const ctx = { chat: records.slice(1), chatMetadata: records[0].chat_metadata };
  const m = ctx.chat[index], 页 = 目击整数(m?.swipe_id ?? 0), 数据 = m?.variables?.[页]?.stat_data;
  if (!数据 || 页 == null) return [];
  const 源 = 目击捕源120(index, m.mes, ctx);
  if (!源) { if (deriveCards) throw Error('scene-derived-source-unproven'); return []; }
  const 坐标 = { 聊天: 聊天短哈希(chatId), 楼: String(index), 页: String(页) };
  const 解析 = 构建补丁(m.mes, 数据, { 坐标, 线: 目击当前线120(数据) });
  if (!解析.有块) return [];
  if (解析.未采纳.some(x => ['人物接触', '登场人物'].includes(x.键))) {
    if (deriveCards) throw Error('scene-derived-person-input-rejected');
    return [];
  }
  if (deriveCards && 解析.补丁.人物) 应用补丁(数据, { 人物: 解析.补丁.人物 });
  const 接触 = 绑定同源新接触120(数据, 解析.补丁.人物接触, 解析.同源新登场120);
  const 拒绝 = 记可靠相遇120(数据, 接触, '现场', 源, ctx);
  if (deriveCards && 拒绝.length) throw Error('scene-derived-contact-rejected');
  return 拒绝;
}
