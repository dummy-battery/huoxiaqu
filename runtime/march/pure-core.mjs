const minutesBetween = (t1, t2) => (t1 && t2 ? (new Date(t1) - new Date(t2)) / 60000 : 0);
const asArr = v => Array.isArray(v) ? v : [];
const 有效时间 = t => { if (t == null) return ''; const ms = new Date(t).getTime(); return Number.isFinite(ms) ? t : ''; };
const 格式化 = ms => {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
const addMin = (ms, m) => 格式化(ms + m * 60000);
const 时间基准ms = t => {
  if (t == null) return NaN;
  const 直 = new Date(t).getTime();
  if (Number.isFinite(直)) return 直;
  const m = String(t).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}))?)?/);
  if (!m) return NaN;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)).getTime();
};
const 感染度门槛 = 顶层 => {
  if (String(顶层?.当前难度) === '天灾') return false;
  const t = String(顶层?.时间 || '');
  const m = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return true; // 时间缺失不拦截（防御性放行）
  return t.slice(0, 10) < '2025-09-08' ? false : true;
};
function 算当前时段(时间) {
  if (!时间 || !有效时间(时间)) return '上半天';
  const d = new Date(时间);
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 6 && h < 12) return '上半天';
  if (h >= 12 && h < 18) return '下半天';
  return '晚上';
}
function 算下一时段边界(时间) {
  if (!时间 || !有效时间(时间)) return '';
  const d = new Date(时间);
  const 段 = 算当前时段(时间);
  if (段 === '上半天') return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0).getTime());
  if (段 === '下半天') return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 0, 0).getTime());
  return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 6, 0, 0).getTime());
}
function 算6小时边界(时间) {
  if (!时间 || !有效时间(时间)) return '';
  const d = new Date(时间);
  const 下一个 = (Math.floor(d.getHours() / 6) + 1) * 6;
  // hour=24 自动进位到次日 0 点
  return 格式化(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 下一个, 0, 0, 0).getTime());
}
function 白天分钟数(t1, t2) {
  const a = new Date(t1), b = new Date(t2);
  if (!(a.getTime() > 0 && b.getTime() > 0) || b <= a) return 0;
  let 总 = 0;
  // 逐日累加白天窗口 [06:00, 18:00) 与 [a, b] 的交集
  const 日 = new Date(a.getFullYear(), a.getMonth(), a.getDate(), 0, 0, 0);
  for (; 日 < b; 日.setDate(日.getDate() + 1)) {
    const 日始 = new Date(日.getFullYear(), 日.getMonth(), 日.getDate(), 6, 0, 0);
    const 日终 = new Date(日.getFullYear(), 日.getMonth(), 日.getDate(), 18, 0, 0);
    const 起 = a > 日始 ? a : 日始;
    const 止 = b < 日终 ? b : 日终;
    if (止 > 起) 总 += (止 - 起) / 60000;
  }
  return 总;
}
function 加成聚合(成就库, 目标) {
  let add = 0, percent = 0, mult = [], div = [];
  Object.values(成就库 || {}).forEach(a => {
    if (!a || !a.是否解锁 || !a.加成效果) return;
    const 列表 = Array.isArray(a.加成效果) ? a.加成效果 : [a.加成效果];
    列表.forEach(e => {
      if (!e || e.目标变量 !== 目标) return;
      const 数值 = Number(e.数值) || 0;
      if (e.类型 === 'add') add += 数值;
      else if (e.类型 === 'subtract') add -= 数值;
      else if (e.类型 === 'percent') percent += 数值;
      else if (e.类型 === 'multiply') mult.push(数值);
      else if (e.类型 === 'divide') div.push(数值);
    });
  });
  return { add, percent, mult, div };
}
function 环境修正(附加环境, 天气, 遮蔽) {
  let mod = 0;
  const env = Array.isArray(附加环境) ? 附加环境 : [];
  const 有 = s => env.includes(s);
  // 淋雨/淋雪修正以附加环境条目为唯一加算依据：天气为雨/雪不代表身体被淋湿（室内/有遮蔽不淋雨）
  // 仅当玩家实际暴露于雨雪中（AI 在附加环境登记"淋雨/淋雪"）时才提高临界值模拟体温降低；不按天气字符串自动加算
  // 遮蔽物防雨（雨伞/雨衣）：即使已登记淋雨也视为未淋湿（容错；正常流程解析助手有遮蔽时不登记）
  if ((有('淋雨') || 有('淋雪')) && !遮蔽?.防雨) mod += 5;
  if (有('大风')) mod += 遮蔽?.防风 ? 2 : 5; // 雨衣/斗篷等防风：大风 +5 降为 +2
  if (有('落水')) mod += 5;
  if (有('篝火')) mod -= 10;
  if (有('室内')) mod -= 5;
  if (有('被窝') || 有('毛毯')) mod -= 10;
  return mod;
}
function 装备保暖(装备) {
  let sum = 0;
  Object.values((装备 || {}).服装槽位 || {}).forEach(item => {
    if (item && item.服装专属 && item.服装专属.保暖值) sum += Number(item.服装专属.保暖值);
  });
  return sum;
}
function 算温差(数据) {
  const 气温 = Number(数据.顶层?.气温) || 0;
  const 保暖 = 装备保暖(数据.主角?.装备);
  const 成就修正 = Number(加成聚合(数据.顶层?.成就系统?.成就库, '主角.温差临界值修正').add) || 0; // 成就 焚天余烬：临界值恒久 -5
  const 效果修正 = Number(效果加成聚合(数据.主角, '主角.温差临界值修正').add) || 0; // 物品效果：暖贴 -5 / 烈酒 -3
  const 遮蔽 = 算遮蔽状态(数据.主角);
  const 临界值 = 10 + 环境修正(数据.顶层?.附加环境, 数据.顶层?.天气, 遮蔽) + 成就修正 + 效果修正;
  return Math.round((气温 + 保暖 - 临界值) * 10) / 10;
}
function 恶化触发(触发条件, 数据) {
  const 条件 = String(触发条件 || '');
  if (!条件) return false;
  const 温差v = 算温差(数据);
  if (条件.includes('寒冷')) return 温差v < -3; // 冻伤：寒冷条件下（温差 < -3）
  // 当前机械层只定义「持续」与「寒冷」两类可执行触发。
  // 未知字符串不能默认为持续，否则 AI 写入任意条件都会无条件扣血。
  return 条件.includes('持续');
}
function 剧情通知仓(顶层) {
  const p = 顶层._派生 || (顶层._派生 = {});
  if (!p.$剧情通知 || typeof p.$剧情通知 !== 'object' || Array.isArray(p.$剧情通知)) p.$剧情通知 = { 序号: 0, 生产序号: {}, 旧提示: [], 事件: [], 行军: null };
  const w = p.$剧情通知;
  if (!Array.isArray(w.事件)) w.事件 = [];
  if (!w.生产序号 || typeof w.生产序号 !== 'object' || Array.isArray(w.生产序号)) w.生产序号 = {};
  return w;
}
function 疾病每次健康损失(明细) {
  const n = Number(明细.每次减少健康值);
  return n === 0 ? 0 : (n || 1);
}
function 效果加成聚合(主角, 目标) {
  let add = 0, percent = 0;
  asArr(主角?.效果状态 || 主角?.角色效果状态).forEach(e => {
    if (!e || e.目标变量 !== 目标) return;
    const 数值 = Number(e.数值) || 0;
    if (e.类型 === 'add') add += 数值;
    else if (e.类型 === 'subtract') add -= 数值;
    else if (e.类型 === 'percent') percent += 数值;
  });
  return { add, percent };
}
function 算遮蔽状态(主角) {
  const 装备 = 主角?.装备;
  const 槽 = [...(装备?.装备槽位 || []), ...Object.values(装备?.服装槽位 || {})].filter(Boolean);
  const 遮蔽们 = 槽.filter(it => it?.遮蔽专属);
  if (!遮蔽们.length) return null;
  // 多件遮蔽（雨衣+雨伞等）聚合：防雨/防风 任一具备即生效；手持=任一手持；物品名=第一件
  return {
    防雨: 遮蔽们.some(it => !!it.遮蔽专属.防雨),
    防风: 遮蔽们.some(it => !!it.遮蔽专属.防风),
    手持: 遮蔽们.some(it => !!it.遮蔽专属.是否手持),
    物品名: 遮蔽们[0].物品名 || '',
  };
}
function 可安全跳跃至计算(数据) {
  const 顶层 = 数据.顶层 || (数据.顶层 = {});
  const 主角 = 数据.主角 || (数据.主角 = {});
  // 非对象（null/字符串/数组）一律重置为对象：schema 还原前的脏数据不得让写入静默失败
  const 跳跃 = (顶层.跳跃时间 && typeof 顶层.跳跃时间 === 'object' && !Array.isArray(顶层.跳跃时间)) ? 顶层.跳跃时间 : (顶层.跳跃时间 = {});
  const 派 = (顶层._派生 && typeof 顶层._派生 === 'object' && !Array.isArray(顶层._派生)) ? 顶层._派生 : (顶层._派生 = {});
  // 时间基准：Date 解析失败时按数字正则提取（兼容"2025年9月5日 10:00"等写法）；仍失败则不计算（防 NaN 时刻）
  const now = 时间基准ms(顶层.时间);
  if (!Number.isFinite(now)) return;
  // 数值净化：非有限值（NaN/null 字符串等）一律按 0 计——宁可保守低估安全窗口，也不产出 NaN 时刻
  const 数 = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  // 消耗速度效果（percent，正=加速）：预估与实际结算同口径（跳跃期间无战斗/制作标签）
  const 能量消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.能量消耗速度').percent || 0));
  const 水分消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.水分消耗速度').percent || 0));
  const 精神消耗效果 = Math.max(-100, (效果加成聚合(主角, '主角.精神消耗速度').percent || 0));
  // 能量安全 = 当前时间 + 当前能量÷(2×能效)分钟 + 60 分钟（饥饿缓冲）；能效下限 0.02 防 -100% 减免除零（预估保守偏早，无害）
  const 能量安全 = addMin(now, (数(主角.能量) / (2 * Math.max(0.02, 1 + 能量消耗效果 / 100))) + 60);
  // 水分安全 = 当前时间 + 当前水分÷(2×水效)分钟 + 60 分钟（缺水缓冲）
  const 水分安全 = addMin(now, (数(主角.水分) / (2 * Math.max(0.02, 1 + 水分消耗效果 / 100))) + 60);
  // 精神安全 = 当前时间 + 当前精神×12÷精效分钟 + 120 分钟（恍惚缓冲）
  const 精神安全 = addMin(now, (数(主角.精神) * 12 / Math.max(0.02, 1 + 精神消耗效果 / 100)) + 120);
  // 健康风险 = 当前时间 + 按当前已激活恶化条件与健康损失速率推算的健康归零时间
  let 速率 = 0;
  if (数(主角.能量) <= 0) 速率 += 1 / 60;
  if (数(主角.水分) <= 0) 速率 += 1 / 60;
  if (数(主角.精神) <= 0) 速率 += 1 / 120;
  const 温差v = 算温差(数据);
  if (温差v >= -3 && 温差v < 0) 速率 += 1 / 10;
  if (主角.感染倒计时?.是否感染) 速率 += 1;
  Object.values(主角.疾病 || {}).forEach(d => {
    if (d && d.状态 === '未治愈' && d.健康损失明细 && 恶化触发(d.健康损失明细.触发条件, 数据) && d.健康损失明细.间隔分钟 > 0)
      速率 += 疾病每次健康损失(d.健康损失明细) / d.健康损失明细.间隔分钟;
  });
  const 健康安全 = 速率 > 0 ? addMin(now, 数(主角.健康) / 速率) : null;
  const 条目 = [
    { 因素: '能量饥饿', 预计安全至: 能量安全, 说明: `能量将在 ${能量安全.slice(11, 16)} 耗尽，60 分钟后开始扣健康` },
    { 因素: '水分缺失', 预计安全至: 水分安全, 说明: `水分将在 ${水分安全.slice(11, 16)} 耗尽，60 分钟后开始扣健康` },
    { 因素: '精神恍惚', 预计安全至: 精神安全, 说明: `精神将在 ${精神安全.slice(11, 16)} 耗尽，120 分钟后开始扣健康` },
  ];
  if (健康安全) 条目.push({ 因素: '健康风险', 预计安全至: 健康安全, 说明: '按当前恶化/感染速率推算的健康归零时刻' });
  // 环境威胁 / 事件打断因素由 AI 判定提供（并入排序）
  asArr(跳跃.限制因素列表).forEach(e => {
    if (e && e.预计安全至 && (e.因素 === '环境威胁' || e.因素 === '事件打断')) 条目.push({ 因素: e.因素, 预计安全至: e.预计安全至, 说明: e.说明 || '' });
  });
  条目.sort((a, b) => new Date(a.预计安全至) - new Date(b.预计安全至));
  跳跃.可安全跳跃至 = 条目.length ? 条目[0].预计安全至 : null;
  跳跃.限制因素列表 = 条目;
  跳跃.最小限制因素 = 条目.length ? `${条目[0].因素}（${条目[0].预计安全至}）` : '';
  // 镜像到 _派生 供前端/状态栏（_ 前缀字段 AI 只读）
  派.可安全跳跃至 = 跳跃.可安全跳跃至;
  派.限制因素 = 条目;
  派.最小限制因素 = 跳跃.最小限制因素;
}
function 移动线号(派) {
  const n = 派?.时间线状态 == null ? 1 : 派.时间线状态.当前序号;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function 移动代次(派) {
  const n = 派?.移动取消代次 ?? 0;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
export function readPureDependencies(){return {可安全跳跃至计算,移动线号,移动代次,剧情通知仓,效果加成聚合,时间基准ms,addMin,minutesBetween,白天分钟数,算6小时边界,算下一时段边界,格式化,感染度门槛,asArr};}
