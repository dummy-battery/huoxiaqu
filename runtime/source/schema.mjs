import { z } from '../vendor/zod.mjs';
import { CHECKPOINT_CAPACITY } from './modules/sol-ledger/checkpoint-queue.mjs';
const 联合入口有效 = globalThis.window?.[Symbol.for('huoxiaqu.runtime-frame-current.v1')];
if (联合入口有效 && !联合入口有效()) throw Error('CARD_RUNTIME_RETIRED');
// 内联 mvu_zod.js（StageDog/tavern_resource util/mvu_zod 副本）：官方 CDN 版把任一 _ 前缀路径段判为只读
// ============================================================
// 热重载安全：同一页面内本脚本被替换/重复导入（含双份脚本树）时，旧实例退场，不留双份监听与残留
//   · 代次登记挂在父页 <html> 上（不写 window.top 直属性，免被框架卸载时的还原动作清掉）
//   · 新实例装载先调旧实例 退场()；只按原回调身份摘除本模块的 4 个监听
//     同一 iframe 内的开局、存读档等其他模块监听不受影响
// ============================================================
const 热重载键名 = '变量结构';
const 热重载书 = (function () {
    const 取书 = function (宿主) { try {
        return 宿主.__DSH热重载 || (宿主.__DSH热重载 = {});
    }
    catch (e) {
        return null;
    } };
    try {
        const 书 = 取书(window.top.document.documentElement);
        if (书)
            return 书;
    }
    catch (e) { /* 无父页 */ }
    // 不把 window.top 当权威宿主：框架的清理保护器会在本 iframe 卸载时还原它记录过的父页属性，
    // 用它会出现「注册表被清空 → 所有实例都判在任」；父页 <html> 上的 expando 不受该还原影响。
    try {
        const 书 = 取书(globalThis);
        if (书)
            return 书;
    }
    catch (e) { /* 忽略 */ }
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
    }
    catch (e) {
        return 1;
    }
})();
// 每次装载的唯一身份：在任判定只认令牌 —— 不认代次，也不认 DOM 存在性
// （热替换时旧文档 pagehide 触发的那一刻 frameElement 仍 isConnected=true）
const 本实例令牌 = (function () { try {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
catch (e) {
    return 'tok-' + Math.random().toString(36).slice(2, 10);
} })();
const 退场栈 = [];
let 本脚本已销毁 = false;
let 结构已注册 = false; // registerMvuSchema 是否已由本实例注册（让位/销毁时置回 false，供常驻巡检重注册）
const 结构监听 = [];
function 监听结构(事件, 回调) {
    const 本卡回调 = (...参数) => { if (脚本在任()) return 回调(...参数); };
    eventOn(事件, 本卡回调);
    结构监听.push({ 事件, 回调: 本卡回调 });
}
function 清理结构监听() {
    while (结构监听.length) {
        const 项 = 结构监听[结构监听.length - 1];
        eventRemoveListener(项.事件, 项.回调);
        结构监听.pop();
    }
}
function 登记退场(函数) { try {
    if (typeof 函数 === 'function')
        退场栈.push(函数);
}
catch (e) { /* 忽略 */ } }
// 候选表（父页 <html> expando，同一脚本的历次装载共用）：每条记录自己的令牌与「已销毁」标记。
// 「已销毁」只由实例自身的 pagehide/unload 写入 —— 别的实例只读它，不代它复活（退场后无心跳、无事件回调、无人接管）。
function 候选表() { try {
    const 书 = 热重载书;
    let 表 = 书[热重载键名 + '__候选'];
    if (!Array.isArray(表))
        表 = 书[热重载键名 + '__候选'] = [];
    return 表;
}
catch (e) {
    return [];
} }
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
    if (本脚本已销毁)
        return false;
    try {
        const 表 = 候选表();
        for (let i = 表.length - 1; i >= 0; i--) {
            const 条 = 表[i];
            if (!条 || 条.已销毁)
                continue;
            return 条.令牌 === 本实例令牌;
        }
    }
    catch (e) {
        return false;
    }
    return false;
}
// 让位：由新实例装载时调用 —— 只清自己的产物，保留事件监听（本实例若仍存活，新实例日后被移除时可自动复位）
function 脚本退场() {
    for (let i = 退场栈.length - 1; i >= 0; i--) {
        try {
            退场栈[i]();
        }
        catch (e) { /* 忽略 */ }
    }
    退场栈.length = 0;
    // 变量结构特例：registerMvuSchema 注册的 4 个监听由库内部持有、没有在任守卫，让位时也必须摘除（否则新旧两份同时 safeParse/回写）；复活由常驻巡检重注册。
    结构已注册 = false;
    try {
        清理结构监听();
    }
    catch (e) { /* 忽略 */ }
}
// 销毁：绑定自身的 pagehide/unload —— 不可逆退出（标已销毁 + 清产物 + 摘掉本 iframe 的监听）
function 脚本销毁() {
    if (本脚本已销毁)
        return;
    本脚本已销毁 = true;
    for (let i = 退场栈.length - 1; i >= 0; i--) {
        try {
            退场栈[i]();
        }
        catch (e) { /* 忽略 */ }
    }
    退场栈.length = 0;
    try {
        const 表 = 候选表();
        for (const 条 of 表)
            if (条 && 条.令牌 === 本实例令牌)
                条.已销毁 = true;
    }
    catch (e) { /* 忽略 */ }
    结构已注册 = false;
    try {
        清理结构监听();
    }
    catch (e) { /* 忽略 */ }
}
try {
    候选表().push({ 令牌: 本实例令牌, 代: 本脚本代次, 时间: Date.now(), 已销毁: false });
}
catch (e) { /* 忽略 */ }
热重载书[热重载键名] = { 代: 本脚本代次, 令牌: 本实例令牌, 退场: 脚本退场 };
// 让位顺序：先登记自己 → 再叫旧实例让位（旧实例只清产物、保留监听，其自身 pagehide 到来时才标记已销毁）
try {
    if (热重载旧 && typeof 热重载旧.退场 === 'function')
        热重载旧.退场();
}
catch (e) { /* 忽略 */ }
try {
    if (typeof $ === 'function') {
        $(window).on('un' + 'load', 脚本销毁);
        $(window).on('page' + 'hide', 脚本销毁);
    }
}
catch (e) { /* 忽略 */ }
// ===== 共享枚举常量 =====
const 严格部位枚举 = z.enum(['头', '胸', '心肺', '腹', '腹部内脏', '左上臂', '右上臂', '左下臂', '右下臂', '左大腿', '右大腿', '左小腿', '右小腿', '全身']);
const 部位枚举 = 严格部位枚举.catch('全身');
const 生命状态枚举 = z.enum(['存活', '死亡', '感染转化']).catch('存活');
const 羁绊枚举 = z.enum(['冰点戒备', '浅层契约', '稳态可靠', '深厚战友', '绝对托付']).catch('冰点戒备');
const 体力枚举 = z.enum(['体能充沛', '轻度疲劳', '中度疲劳', '严重疲劳', '力竭']).catch('体能充沛');
const 暴露等级枚举 = z.enum(['高暴露', '中暴露', '低暴露', '无暴露']).catch('高暴露');
const 环境感染度枚举 = z.enum(['清朗', '灰霾', '暗雾', '瘴流']).catch('清朗'); // 各难度均可随区域取值（天灾亦存在灰霾/暗雾/瘴流区，仅作环境呈现）；殃尘感染结算（暴露/口罩/气载水源）仅浩劫/厄难生效，天灾绝不因殃尘感染
const 生理周期阶段枚举 = z.enum(['月经期', '卵泡期', '排卵期', '黄体期']).catch('卵泡期');
const 环境属性结构枚举 = ['光照充足', '无光照', '水边', '火边', '无气味', '浓烈气味', '工作台', '烹饪设施', '金属加工台', '熔炉'];
const 环境属性结构Schema = z.enum(环境属性结构枚举);
const 设施结构枚举 = ['工作台', '烹饪设施', '金属加工台', '熔炉'];
const 设施结构Schema = z.enum(设施结构枚举);
const 环境有值属性Schema = z.union([环境属性结构Schema, z.strictObject({ 临界值因素: z.number() }), z.strictObject({ 环境音: z.enum(['无声', '微声', '可闻', '响亮']) })]);
const 环境条目结构Schema = z.object({ 名称: z.string().trim().min(1), _来源: z.literal('篝火').optional(), 属性: z.array(环境有值属性Schema).min(1).superRefine((xs, ctx) => { const seen = new Set(); for (const x of xs) {
        const key = typeof x === 'string' ? x : Object.keys(x)[0];
        if (seen.has(key))
            ctx.addIssue({ code: 'custom', message: '重复属性：' + key });
        seen.add(key);
    } }) });
function 清理环境申报(rows) {
    return rows.flatMap(row => {
        if (!row || typeof row !== 'object' || Array.isArray(row) || !Array.isArray(row.属性)) return [];
        const seen = new Set();
        const 属性 = row.属性.flatMap(raw => {
            const parsed = 环境有值属性Schema.safeParse(raw);
            if (!parsed.success) return [];
            const value = parsed.data;
            const key = typeof value === 'string' ? value : Object.keys(value)[0];
            if (seen.has(key)) return [];
            seen.add(key);
            return [value];
        });
        const parsed = 环境条目结构Schema.safeParse({ ...row, 属性 });
        return parsed.success ? [parsed.data] : [];
    });
}
const 附加环境结构Schema = z.preprocess(v => { if (v == null || !Array.isArray(v))
    return []; for (const x of v)
    if (!x || typeof x !== 'object' || Array.isArray(x))
        return []; return v; }, z.array(环境条目结构Schema)).prefault([]);
const 固定环境属性数组Schema = z.array(环境属性结构Schema).superRefine((xs, ctx) => { if (new Set(xs).size !== xs.length)
    ctx.addIssue({ code: 'custom', message: '重复环境需求' }); }).prefault([]);
const 固定设施数组Schema = z.array(设施结构Schema).superRefine((xs, ctx) => { if (new Set(xs).size !== xs.length)
    ctx.addIssue({ code: 'custom', message: '重复设施需求' }); }).prefault([]);
function 保护环境因素归属(value, current) {
  const old = Array.isArray(current) ? current : [];
  const cleaned = 清理环境申报(value);
  if (value.length && !cleaned.length) return { 值: old, 有拦: true };
  value = cleaned;
  const owned = old.filter(row => row?._来源 === '篝火');
  const stable = value => value && typeof value === 'object' ? (Array.isArray(value) ? value.map(stable) : Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]))) : value;
  const signature = row => {
    if (!row || !Array.isArray(row.属性)) return null;
    const clean = { 名称: '环境因素', 属性: row.属性 };
    if (!环境条目结构Schema.safeParse(clean).success) return null;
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


// ===== 敌人方位（26 立体方向）=====
/* 26 立体方向（6 面 + 12 棱 + 8 角）；枚举外输入规范或丢弃（不抛错），防近义写法连带整条更新被拒 */
const 方向表 = ['前', '后', '左', '右', '上', '下', '前左', '前右', '后左', '后右', '前上', '前下', '后上', '后下', '左上', '左下', '右上', '右下', '前左上', '前右上', '前左下', '前右下', '后左上', '后右上', '后左下', '后右下'];
const 方向集 = new Set(方向表);
const 方向别名 = {
    正前: '前', 前方: '前', 正前方: '前', 正后: '后', 后方: '后', 正后方: '后',
    左侧: '左', 左方: '左', 左边: '左', 右侧: '右', 右方: '右', 右边: '右',
    上方: '上', 正上方: '上', 头顶: '上', 头上: '上', 下方: '下', 正下方: '下', 脚下: '下',
    左前: '前左', 右前: '前右', 左后: '后左', 右后: '后右',
    上左: '左上', 上右: '右上', 下左: '左下', 下右: '右下',
    上前: '前上', 上后: '后上', 下前: '前下', 下后: '后下',
};
function 规范方向(v) {
    const 原 = String(v ?? '').replace(/[\s·・,，。、]/g, '');
    if (!原)
        return '';
    if (方向集.has(原))
        return 原;
    const 直 = 方向别名[原];
    if (直)
        return 直;
    const 去尾 = 原.replace(/(方向|方位|位置|一侧|边上|侧|面|方|边|角|处)+$/g, '');
    if (方向集.has(去尾))
        return 去尾;
    if (方向别名[去尾])
        return 方向别名[去尾];
    /* 任意语序兜底：面（前/后）+ 横（左/右）+ 竖（上/下）→ 前左上 口径 */
    const 字 = Array.from(去尾);
    const 前后 = 字.find(c => c === '前' || c === '后') ?? '';
    const 左右 = 字.find(c => c === '左' || c === '右') ?? '';
    const 上下 = 字.find(c => c === '上' || c === '下') ?? '';
    const 组合 = 前后 + 左右 + 上下;
    return 组合 && 方向集.has(组合) ? 组合 : '';
}
/* 字段容错原先只做点状补丁——`热量: '200kcal'` / `数量: '2份'` 经 z.coerce.number() 变 NaN
 命中即**整条变量更新被拒**（比不容错更糟）；而冷代码早已写空名兜底（环境名=物品名||'场外食物'），两层口径矛盾。
 统一为「取串内首个数字」的宽松数值：非法/缺省 → 默认值（不拒整条）。幂等：parse(parse(x)) === parse(x)。 */
function 取首个数字(v) {
    if (v === null || v === undefined || v === '')
        return null;
    if (typeof v === 'number')
        return Number.isFinite(v) ? v : null;
    if (typeof v === 'boolean')
        return v ? 1 : 0;
    const m = String(v).match(/-?\d+(?:\.\d+)?/);
    if (!m)
        return null;
    const n = Number(m[0]);
    return Number.isFinite(n) ? n : null;
}
/** 宽松数值：默认为 null 时可空；给默认值则缺省/非法取默认（替代 z.coerce.number()） */
const 宽松数 = (默 = null) => z.preprocess((v) => { const n = 取首个数字(v); return n === null ? 默 : n; }, 默 === null ? z.number().nullable().prefault(null) : z.number().prefault(默));
/* 宽松布尔（同根因连带）：解析助手常把 boolean 写成文本，z.coerce.boolean() 会把 "false" 判成 true
 写成非法值时 z.boolean() 又会**整条拒绝**变量更新。统一为显式枚举：真值表命中→对应布尔，其余→默认。幂等。 */
const 宽松布尔 = (默 = false) => z.preprocess((v) => {
    if (typeof v === 'boolean')
        return v;
    if (typeof v === 'number')
        return v !== 0;
    const t = String(v == null ? '' : v).trim().toLowerCase();
    if (['true', '是', '已', '已阻拦', '被阻拦', 'yes', 'y', '1', '真', '开', '开启', '打开', '有', 'on', 'enable', 'enabled', '有效', '成立', '√', '✓'].includes(t))
        return true;
    if (['false', '否', '无', '未', '未阻拦', 'no', 'n', '0', '假', '关', '关闭', '没有', 'off', 'disable', 'disabled', '无效', '不成立', '×', '✗'].includes(t))
        return false;
    return 默;
}, z.boolean().prefault(默));
/** 严格线号（脚本序号：时间线编号 当前序号/已抹除序号）：只认「可安全区分」的非负整数——number 或纯数字串；0 合法且可区分。
  boolean/空串/容器/小数/负数/超精度（Number.isSafeInteger 之外，如 1e30）/NaN/Infinity 一律归一为 null（未知），
  绝不用 coerce 造出已证号（Number(true)===1、Number('')===0、Number([])===0）；幂等（number 与 null 都是不动点）。 */
const 严格线号 = z.preprocess((v) => {
    let n = null;
    if (typeof v === 'number')
        n = v;
    else if (typeof v === 'string') {
        const s = v.trim();
        if (!/^\d+$/.test(s))
            return null;
        n = Number(s);
    }
    else
        return null;
    return (Number.isSafeInteger(n) && n >= 0) ? n : null;
}, z.union([z.null(), z.number()]));
/** 账本事务线号（手机账本待提交 / 手机事务冲突：脚本区只读，roundtrip 也要保住原类型）：
  只认「可安全区分」的非负整数——number 或纯数字串；0 合法且可区分。
  显式 null 与一切非法形状（boolean/空串/容器/小数/负数/超精度/NaN/Infinity）一律取 null（不可证），
  绝不用 coerce 把异常原类型洗成合法线号（Number(true)===1、Number([])===0、Number('1e2')===100）；
  缺键仍取原默认（账本 0 / 冲突 null）以兼容旧数据缺字段；幂等（number 与 null 都是不动点）。 */
const 账本线号 = (默) => z.preprocess((v) => {
    if (v === undefined)
        return undefined;
    let n = null;
    if (typeof v === 'number')
        n = v;
    else if (typeof v === 'string') {
        const s = v.trim();
        if (!/^\d+$/.test(s))
            return null;
        n = Number(s);
    }
    else
        return null;
    return (Number.isSafeInteger(n) && n >= 0) ? n : null;
}, z.union([z.null(), z.number()]).prefault(默));
/** 宽松数组（同根因连带）：数组被写成标量/字典时，同一份数据的校验会整体失败 → 该批命令全部停摆。
 只做可无损还原的还原（标量→单元素、字典→字典值、单条目对象→单元素、空对象→空数组），
 判断不出原意时原样返回（仍按原行为被拒，绝不擅自丢数据）。 */
const 宽松数组 = (元素) => z.preprocess((v) => {
    if (Array.isArray(v))
        return v;
    if (v === null || v === undefined || v === '')
        return [];
    if (typeof v !== 'object')
        return [v];
    const 值们 = Object.values(v);
    const 单条键 = ['物品名', '名称', '姓名', '角色名', '疾病名', '事件类型', '成就名称', '因素', '内容'];
    if (单条键.some(k => typeof v[k] === 'string' && v[k]))
        return [v];
    if (值们.length && 值们.every(x => x && typeof x === 'object' && !Array.isArray(x)))
        return 值们;
    if (值们.every(x => typeof x === 'string' || typeof x === 'number'))
        return 值们;
    // 未知形状：原样返回，交由外层 z.array(元素) 校验拒绝——不伪造空数组、不静默丢数据
    return v;
}, z.array(元素).prefault([]));
const 方向Schema = z.coerce.string().prefault('').transform(v => 规范方向(v)); // 未确定=空串；近义/任意语序自动归一
// ===== 公共子 schema =====

function 建疾病Schema(部位结构 = 部位枚举) {
    return z
        .record(z.string().describe('疾病唯一ID，格式：疾病名_时间戳_随机后缀'), z.object({
        疾病名: z.string(),
        获得时间: z.string().prefault(''), // 解析助手写入患病时刻（顶层.时间格式）；脚本自建疾病由冷代码补写
        危急度: z.preprocess(v => { const n = typeof v === 'boolean' ? null : 取首个数字(v); return n !== null && n >= 1 && n <= 10 ? n : null; }, z.number().min(1).max(10).nullable().prefault(null)), // 新病伤必须申报；历史缺失保持未知，供后续补正，不伪造最重级别
        获得方式: z.enum(['免疫力低下致病因', '外部致病因']).catch('免疫力低下致病因'),
        部位: 部位结构,
        状态: z.enum(['未治愈', '治愈中', '抑制中']).catch('未治愈'),
        治愈方式: z.enum(['药物治疗', '自然自愈']).catch('药物治疗'),
        治愈剩余时间: z.coerce.number().prefault(0),
        自然自愈计时: z.boolean().prefault(false), // 冷代码自建疾病：保持未治愈并持续恶化，倒计时归零后自动清理
        描述: z.string().prefault(''),
        健康损失明细: z
            .object({
            触发条件: z.string(),
            间隔分钟: 宽松数(0),
            每次减少健康值: 宽松数(0),
            作用部位: z.string(),
        })
            .nullable()
            .prefault(null),
        病情恶化明细: z.object({
          间隔分钟: 宽松数(0).refine(n => n > 0),
          每次降低危急度: 宽松数(0).refine(n => Number.isSafeInteger(n) && n > 0),
        }).nullable().optional().catch(null),
        _病情恶化累加: z.number().nonnegative().optional().catch(undefined),
        状态栏提示: z.string().prefault(''),
        _恶化累加: z.coerce.number().prefault(0), // 冷代码疾病恶化累计时钟（_ 开头 AI 只读）
    }))
        .prefault({});
}
const 疾病Schema = 建疾病Schema();
const 感染倒计时Schema = z
    .object({
    是否感染: z.boolean().prefault(false),
    感染时间: z.string().prefault(''),
    感染来源: z.enum(['创伤', '空气暴露']).nullable().catch(null).prefault(null),
    受伤部位: 严格部位枚举.nullable().catch(null).prefault(null),
    健康已扣除: z.coerce.number().prefault(0),
    治愈窗口剩余: z.coerce.number().prefault(0),
    是否可救治: z.boolean().prefault(true),
})
    .prefault({});
/* 部位键归一：主角.状态/角色状态 是以部位名为键的 z.record——键不在 14 值枚举内时 zod 抛 Unrecognized key
   → **整条变量更新被拒**（时间/资源/物品一起陪葬）。改为键宽松：可无歧义归一的近义词归一，其余原样保留
   （前端 态图标() 有「?? 全身图标」兜底，既不炸也不丢伤情记录）；非数组值补成数组并去重。幂等。 */
const 部位别名 = { 头部: '头', 脑袋: '头', 颅: '头', 胸部: '胸', 胸腔: '胸', 腹部: '腹', 肚子: '腹', 内脏: '腹部内脏', 身体: '全身', 躯体: '全身', 周身: '全身' };
const 部位集 = new Set(['头', '胸', '心肺', '腹', '腹部内脏', '左上臂', '右上臂', '左下臂', '右下臂', '左大腿', '右大腿', '左小腿', '右小腿', '全身']);
function 规范部位名(v) {
    const 原 = String(v ?? '').trim().replace(/[\s·・]/g, '');
    if (!原)
        return '';
    if (部位集.has(原))
        return 原;
    const 直 = 部位别名[原];
    if (直)
        return 直;
    const 去尾 = 原.replace(/(部位|位置|处)+$/g, '');
    if (部位集.has(去尾))
        return 去尾;
    if (部位别名[去尾])
        return 部位别名[去尾];
    return 原; // 未知部位：原样保留（不猜、不丢）
}
/* 状态条目净化（条目＝损伤/疾病名；非损伤类不入库）：
   规则层已定「只登记有机械后果的创伤」，但解析助手仍会写 物品衣物（衣物破损）、动作姿势（拖拽/紧握美工刀）、
   处置（绷带包扎/消毒）、外观（淤青/畸变）与一过性感受（酸痛/疲惫/右臂热痛）——它们会变成状态卡片与 健康缺失原因。
   分层顺序：派生条目 → 真创伤/疾病词根 → 空语义 → 非损伤类词根 → 超长描述；前两类放行，后三类丢弃并 console.warn
   （按值去重，不静默），未命中任何清单的保留（新创伤名不误杀）；非字符串条目取名称字段，修「[object Object]」。幂等。 */
const 派生状态条目 = new Set(['饥饿', '缺水', '寒冷', '月经期', '排卵期']);
const 状态功能后缀 = ['治愈中'];
const 状态感受后缀 = ['剧痛', '疼痛', '刺痛', '酸痛', '胀痛', '热痛', '灼痛', '锐痛', '钝痛', '隐痛', '麻痛', '绞痛', '痛感', '麻木', '酸麻', '酥麻', '麻感'];
const 创伤词根 = ['出血', '流血', '渗血', '骨折', '骨裂', '碎裂', '脱臼', '错位', '扭伤', '拉伤', '烧伤', '烫伤', '冻伤', '撕裂', '撕脱', '创口', '伤口', '裂伤', '咬伤', '割伤', '刺伤', '枪伤', '刀伤', '抓伤', '划伤', '刮伤', '擦伤', '挫伤', '钝伤', '砸伤', '撞伤', '撞击', '磕碰', '压伤', '挤压', '穿刺', '贯穿', '内伤', '损伤', '震荡', '感染', '断裂'];
const 非损伤词根 = ['衣物', '衣服', '外套', '衬衫', '上衣', '内衣', '裤', '裙', '鞋', '靴', '袜', '口罩', '手套', '帽子', '背包', '行囊', '装备', '武器', '美工刀', '刀柄', '绷带', '纱布', '敷料', '夹板', '绳索', '绳子', '带子', '拖拽', '拖行', '被拖', '拉扯', '束缚', '捆绑', '被绑', '倒地', '压制', '挣扎', '握', '抓', '攀', '跪', '蹲', '爬', '奔跑', '逃跑', '拥抱', '包扎', '消毒', '换药', '涂药', '涂抹', '缝合', '冰敷', '热敷', '止血', '处理', '红肿', '泛红', '红印', '淤青', '瘀青', '瘀痕', '疤痕', '畸变', '畸形', '变形', '扭曲', '破损', '裂口', '裂痕', '破裂', '脏污', '湿透', '肿胀', '压痕', '勒痕', '磨破', '擦破', '发白', '发青', '发紫', '酸痛', '胀痛', '热痛', '疼痛', '痛感', '刺痛', '疲惫', '疲劳', '困倦', '倦怠', '乏力', '无力', '喘息', '气喘', '颤抖', '发抖', '发苦', '口苦', '口渴', '口干', '干渴', '干裂', '干痒', '僵硬', '麻木', '发麻', '眩晕', '头晕', '恶心', '痉挛', '绞痛', '酸胀', '心慌', '盗汗', '出汗', '脱水', '精神', '污染', '碘伏', '染色', '烧灼', '灼痛', '锐痛', '钝痛', '隐痛', '磕破', '划破', '碰破', '淤血', '瘀血', '发痒', '酸麻', '酥麻', '麻感', '虚脱', '疲软', '昏沉'];
const 空语义条目 = new Set(['完整', '完好', '正常', '无', '空', '健康', '无异常', '无伤', '—', '-']);
const 状态已告警 = new Set();
function 状态告警(原文, 原因) {
    const 键 = 原因 + '｜' + 原文;
    if (状态已告警.has(键))
        return;
    状态已告警.add(键);
    try {
        console.warn('[变量结构] 状态条目按损伤口径净化：' + 原因 + '「' + 原文 + '」');
    }
    catch (e) { /* 无控制台 */ }
}
function 净状态条目(原) {
    let 文本 = '';
    if (typeof 原 === 'string')
        文本 = 原;
    else if (typeof 原 === 'number' || typeof 原 === 'boolean')
        文本 = String(原);
    else if (原 && typeof 原 === 'object') {
        const 候选 = [原.名称, 原.名, 原.条目, 原.标签, 原.状态名, 原.描述, 原.值, 原.内容];
        let 取值 = 候选.find(v => typeof v === 'string' && v.trim());
        // 结构兜底：解析助手偶见把数组追加写成「只含一个占位键的对象」（如 {"-":"木刺扎伤"}），
        // 此时键名无语义、值才是条目名；只认「单键 + 唯一非空字符串值」这一种形状，不做语义猜测
        if (!取值) {
            const 串值 = Object.values(原).filter(v => typeof v === 'string' && v.trim());
            if (Object.keys(原).length === 1 && 串值.length === 1)
                取值 = 串值[0];
        }
        if (!取值) {
            状态告警(JSON.stringify(原).slice(0, 24), '非字符串且无名可用，丢弃');
            return '';
        }
        文本 = 取值;
    }
    else
        return '';
    let t = String(文本).replace(/[\s\u3000]+/g, ' ').trim();
    if (!t)
        return '';
    t = t.replace(/[（(【\[]([^）)】\]]*)[）)】\]]/g, (整, 内) => (状态功能后缀.includes(String(内).trim()) ? '（' + String(内).trim() + '）' : ''));
    t = t.replace(/^[\s，,、；;。.]+/, '').replace(/[\s，,、；;。.]+$/, '');
    if (!t)
        return '';
    if (t === '[object Object]') {
        状态告警(t, '对象被字符串化的残留');
        return '';
    }
    /* 感受后缀（…痛/…麻）剥除：剥后前段仍含损伤词根 → 保留前段（后腰撞击剧痛 → 后腰撞击）；
       否则整条按一过性感受丢弃（肌肉酸痛 / 胃部绞痛 / 腹痛）。 */
    const 感受 = 状态感受后缀.find(w => t.length > w.length && t.endsWith(w)) ||
        (t.length > 1 && t.endsWith('痛') ? '痛' : '');
    if (感受) {
        const 前段 = t.slice(0, t.length - 感受.length).trim();
        if (前段 && 创伤词根.some(w => 前段.includes(w)))
            t = 前段;
        else {
            状态告警(t, '一过性感受（后缀「' + 感受 + '」且前段无损伤词根）');
            return '';
        }
    }
    if (派生状态条目.has(t))
        return t;
    if (创伤词根.some(w => w !== '' && t.includes(w)))
        return t;
    if (空语义条目.has(t)) {
        状态告警(t, '空语义条目');
        return '';
    }
    if (/感$/.test(t)) {
        状态告警(t, '一过性感受（…感）');
        return '';
    }
    /* 体感外观类词根（类级，非逐词补丁）：汗液/湿渍/温度感这类外观词永远不是损伤名，
       含之且无创伤词根者一律丢弃（创伤词根已在上面放行，故「汗腺感染」这类仍保留）。 */
    if (/汗|湿透|浸透|浸湿/.test(t)) {
        状态告警(t, '体感外观类（命中 汗/湿）');
        return '';
    }
    const 命中 = 非损伤词根.find(w => t.includes(w));
    if (命中) {
        状态告警(t, '非损伤类（命中「' + 命中 + '」）');
        return '';
    }
    if (t.length > 8) {
        状态告警(t, '超长描述（>8 字）');
        return '';
    }
    if (t.length > 4)
        状态告警(t, '条目超 4 字（保留）');
    return t;
}
function 拆状态条目(t) {
    if (!t)
        return [];
    return String(t).split(/[，,、；;/]+/).map(x => x.trim()).filter(Boolean);
}
function 归一状态记录(输入) {
    if (输入 === null || 输入 === undefined || 输入 === '')
        return {};
    if (typeof 输入 !== 'object' || Array.isArray(输入))
        return 输入;
    const 出 = {};
    for (const [k, v] of Object.entries(输入)) {
        const 键 = 规范部位名(k);
        if (!键)
            continue;
        const 列 = Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
        const 合 = (出[键] || []).concat(列.flatMap(x => 拆状态条目(净状态条目(x))).filter(x => x));
        if (合.length)
            出[键] = Array.from(new Set(合));
    }
    return 出;
}
const 状态Schema = z.preprocess(归一状态记录, z.record(z.string(), z.array(z.string()).prefault([])).prefault({}));
const 暴露度Schema = z
    .object({
    等级: 暴露等级枚举.prefault('高暴露'),
    累计暴露时长: z.coerce.number().prefault(0),
})
    .prefault({});
// 当前阶段（月经期/卵泡期/排卵期/黄体期）为派生值，不存储
const 生理周期Schema = z.object({
    周期第几天: z.coerce.number().prefault(1).transform(v => _.clamp(v, 1, 28)), // 缺省补 1：对象可能被整体置空/只写部分字段，裸 coerce 会把缺失键变成 NaN 并让本轮全部命令被拒
});
/* 物品主类型（10 类）：枚举外取值不再静默改写成「武器」，而是归一为 特殊 并留一次告警（按值去重）。
   旧主类型与常见近义写法在此归一，保证同一物品在类型页签、图标与装备判定上表现一致。 */
const 物品类型十类 = ['武器', '弹药', '装备', '服装', '工具', '食物', '药物', '消耗品', '材料', '特殊'];
const 物品类型别名 = { 道具: '特殊', 子弹: '弹药', 药品: '药物' };
const 物品类型已告警 = new Set();
const 规整物品类型 = (v) => {
    const t = String(v ?? '').trim();
    if (t === '')
        return undefined;
    if (物品类型十类.includes(t))
        return t;
    const 归 = 物品类型别名[t] || '特殊';
    if (!物品类型已告警.has(t)) {
        物品类型已告警.add(t);
        try {
            console.warn('[变量结构] 物品类型归一：' + t + ' → ' + 归);
        }
        catch (e) { /* 无控制台 */ }
    }
    return 归;
};
const 物品类型字段 = z.preprocess(规整物品类型, z.enum(物品类型十类).catch('特殊').prefault('特殊'));
// 物品对象（不同物品类型共用此结构；专属子结构为可选正交组合——物品现实具备对应属性即可填，不因主类型受限，不需要的为 null；子弹口径类（子弹/枪械武器专属）仍仅用于对应弹药/枪械）
/** 物品引用（请求/待办 的 实例ID）：只接字符串或 null。缺省与显式空串/null → null（旧协议：按 物品名/序号 定位）；
  非字符串（true/数字/对象/数组）一律取「不可命中哨兵」——消费者在指定容器内按身份查不到该串 ⇒ 明确失败、零副作用，
  既不被 coerce 洗成合法 ID，也不降级成 null 走按名/序号（防无声改抓别的件）。原样保留传入字符串。 */
const 引用实例ID = z.preprocess((v) => {
    if (v === undefined || v === null)
        return null;
    if (typeof v === 'string')
        return v.trim() === '' ? null : v;
    return '\u0000非法实例ID';
}, z.string().nullable().prefault(null));

const 效果结束条件Schema = z.object({
    变量路径: z.array(z.string().min(1).refine(v => !['__proto__', 'prototype', 'constructor'].includes(v))).min(1),
    判定: z.enum(['等于', '不等于', '不存在']),
    取值: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
    说明: z.string().prefault(''),
}).refine(v => v.判定 === '不存在' || v.取值 !== undefined).nullable().prefault(null);
const 物品对象Schema = z
    .object({
    物品名: z.string().prefault(''), // 物品自身名称（背包记录键一致；装备入槽后仍需保留，供卸下/回背包匹配/前端展示）
    // ===== 脚本铸造的机械身份（下划线前缀＝解析助手只读；不是玩家知识，不进玩家文案）=====
    _实例ID: z.string().prefault(''), // 脚本铸造的稳定身份令牌（新件由浏览器密码学随机源生成；保存/移动/装备/整件转移/回归快照保留；拆分等真正新件新铸）
    _独立堆叠: 宽松布尔(false), // 脚本只读：拆分件与源件置 true，不参与自动同定义合并；普通新获得件缺省 false
    物品类型: 物品类型字段, // 缺省=特殊（防 AI 漏填导致整条物品解析失败；规则仍要求按类别填写） // 工具：手持/生产工具（撬棍/扳手/剪刀/手电筒等），可进装备槽位；材料：制作原料/燃料/生火物（布料/铁片/干柴/火柴等）；特殊：货币/信物/任务物品/未归类杂物（含纯铜专属）
    物品质量: z.coerce.number().prefault(0),
    物品状态: z.string().prefault(''),
    物品描述: z.string().prefault(''), // 物品获得时生成的一小段描述（外观/成色/来历/特征等，供叙事与前端展示引用）
    是否装备: 宽松布尔(false),
    装备槽位: z
        .enum(['帽子', '内衬', '外套', '手套', '裤子', '袜子', '鞋子', '装备'])
        .nullable()
        .catch(null) // 越界槽位不拒整条更新：回落 null=未入槽（口罩属服装槽位；实际出现过越界写入）；不使其余字段陪葬
        .prefault(null),
    是否堆叠: 宽松布尔(false),
    物品数量: 宽松数(1).transform(v => _.clamp(Math.floor(v), 0, 9999)), // 单位串取数、负数/超量钳制（数量申报与实际不符会放大负重）；0 由冷代码「背包零数量清理」剔除
    可使用次数: 宽松数().transform(v => (v == null ? null : _.clamp(Math.floor(v), 0, 9999))), // 无法计算的消耗类物品（碘伏/风油精等）：AI 生成时按现实给具体可使用次数；每次使用 -1，归零删除（堆叠数量独立）
    服装专属: z.object({ 保暖值: 宽松数(0) }).nullable().prefault(null),
    食物专属: z
        .object({
        食物保质期: z.string().prefault(''),
        食物水分: 宽松数(0), // 可为负：干燥/高盐食物食用即额外消耗水分
        食物热量: 宽松数(0),
        剩余成数: z.coerce.number().int().min(1).max(9).optional().catch(undefined),
    })
        .nullable()
        .prefault(null),
    药物专属: z
        .object({
        适用疾病: z.array(z.string()).prefault([]),
        治疗方式: z.enum(['启动治愈', '暂时抑制']).catch('启动治愈'),
        使用部位: z.string().nullable().prefault(null),
        使用次数: 宽松数(1),
        保质期: z.string().nullable().prefault(null),
    })
        .nullable()
        .prefault(null),
    纯铜专属: z.object({ 纯铜克数: 宽松数(0) }).nullable().prefault(null),
    子弹专属: z
        .object({
        子弹口径: z.string(),
        弹头材质: z.enum(['覆铜钢', '铜']).catch('覆铜钢'),
        装药类型: z.enum(['标准', '减装药']).catch('标准'),
    })
        .nullable()
        .prefault(null),
    口罩专属: z
        .object({
        暴露防护等级: z.enum(['高暴露', '中暴露', '低暴露', '无暴露']).catch('中暴露'),
        口罩可用总时长: z.coerce.number().prefault(480), // 满耐久统一 480 分钟（8 小时），生成时无需另设
        口罩可用剩余时长: z.union([z.null(), z.coerce.number()]).prefault(480), // 满耐久时 480；佩戴按脚本结算扣减，耗尽置 null（前端显示「已耗尽」）；不能只写 z.coerce.number()——它会把 null 强制转 0
    })
        .nullable()
        .prefault(null),
    枪械武器专属: z
        .object({
        子弹口径: z.string(), // 每次射击消耗的子弹数量由解析助手按叙事判断，直接从背包扣减对应子弹的物品数量（不设枪内装弹/弹匣）
    })
        .nullable()
        .prefault(null),
    燃料专属: z.object({ 可燃烧时间: 宽松数(0) }).nullable().prefault(null), // 燃料：可燃烧时间（分钟），生火时按消耗燃料加算总燃烧时间；与主类型解耦（干柴/白酒/酒精等任意可燃烧物品均可标注）
    生火物专属: z.object({ 每次生火消耗数量: z.coerce.number().prefault(1) }).nullable().prefault(null), // 生火物：每次制作火堆固定消耗数量（打火机 1、火柴 3、打火石 1、引火绒 1 等），消耗后不可重复使用；与主类型解耦，任意物品均可标注
    电器专属: z
        .object({
        电源类型: z.enum(['内置电池', '外接电池', 'USB供电']).catch('内置电池'),
        额定功耗: z.coerce.number().prefault(0), // %/小时（相对满电）；0=不耗电设备
        当前电量: z.coerce.number().prefault(100), // %；外接电池设备=电池电量（换电池时并入）
        是否开启: z.boolean().prefault(false),
        适配电池规格: z.string().nullable().prefault(null), // 外接电池型必填（如 AA/AAA/18650）；内置/USB 为 null
    })
        .nullable()
        .prefault(null), // 耗能设备（手电筒/头灯/收音机等）：开启后按额定功耗扣电；开启时派生的 光源可用=true（照明/生产必要照明）
    电池专属: z
        .object({
        电池规格: z.string(),
        剩余电量: z.coerce.number().prefault(100), // %
        是否可充电: z.boolean().prefault(false), // 干电池不可充电（用尽即废）；18650/手机电池可充电
    })
        .nullable()
        .prefault(null), // 电池为耗能设备的外接电源：换电池=设备当前电量=电池剩余电量（旧电量丢弃、电池物品移除）
    充电宝专属: z
        .object({
        剩余电量: z.coerce.number().prefault(100), // %
        输出功率: z.enum(['慢充', '快充']).catch('慢充').prefault('快充'), // 慢充：手机 +1%/min、充电宝 -0.25%/min；快充：+2%/min、-0.5%/min
        _实例ID: z.string().prefault(''), // 冷代码写入（脚本区只读）：该块充电宝的稳定实例身份（跨批次/跨容器/同名多件都指向同一件）
    })
        .nullable()
        .prefault(null), // 充电宝给手机充电（充电中=true 且持有充电宝时）；电量耗尽自动停止充电
    状态效果专属: z
        .array(z.object({
        目标变量: z.string(), // 自由字符串（AI 可自定义）；脚本标准目标 9 个：主角.精神消耗速度|主角.架势消耗速度|主角.能量消耗速度|主角.水分消耗速度|主角.温差临界值修正|主角.环境响度修正|主角.精神恢复速度|主角.力竭豁免|主角.制作速度；物品效果禁止与健康值相关（健康损失/健康恢复速度/电量消耗速度均不支持），未知目标仅展示/叙事
        数值: 宽松数(0),
        类型: z.preprocess((v) => {
            const t = String(v == null ? '' : v).trim().toLowerCase();
            if (['subtract', 'sub', 'minus', 'reduce', 'decrease', 'lower', 'down', '减', '减少', '降低', '下降', '扣', '扣减', '负', 'debuff'].includes(t))
                return 'subtract';
            if (['percent', 'percentage', '%', '百分比', '比例', '倍率'].includes(t))
                return 'percent';
            if (['add', 'plus', '加', '增加', '提升', '正', 'buff', '增益'].includes(t))
                return 'add';
            return v; // 其余交 catch（缺省 add）——不在这里替调用方猜
        }, z.enum(['add', 'subtract', 'percent']).catch('add')), // add/subtract 加算；percent 百分比（负=减免/降低）
        持续时间: 宽松数().transform(v => v !== null && v > 0 ? _.clamp(v, 1, 20160) : null), // 分钟；未提供时须有明确结束条件
        结束条件: 效果结束条件Schema,
    }))
        .nullable()
        .prefault(null), // 使用后给角色添加限时状态（如咖啡=精神消耗速度 percent -50）；未知目标变量不机械结算（仅展示/叙事）
    遮蔽专属: z
        .object({
        遮蔽类型: z.enum(['雨伞', '雨衣', '斗篷', '帐篷', '遮阳网']).catch('雨伞'),
        防雨: z.boolean().prefault(false),
        防风: z.boolean().prefault(false),
        是否手持: z.boolean().prefault(false), // true=占手持（装备槽位）；false=穿着（服装槽位）或搭建
    })
        .nullable()
        .prefault(null), // 遮蔽物：防雨→附加环境淋雨/淋雪修正取消；防风→大风修正 +5→+2；解析助手持有遮蔽时不登记淋雨/淋雪
    制作专属: z
        .object({
        目标物品名: z.string(), // 完成后生成的物品名
        目标物品定义: z.record(z.string(), z.any()).prefault({}), // 完成后物品对象定义（物品类型/质量/专属等）
        总时间: 宽松数(0), // 分钟（解析助手按生产规则耗时基准填写）
        已用时间: z.coerce.number().prefault(0),
        所需工具: z.array(z.string()).prefault([]), // 任一持有即可（背包/装备中匹配物品名）；可省略——冷代码按材料/目标内置规则推断并读取持有工具列表校验
        工具对应: z.record(z.string(), z.string()).optional(),
        所需环境: 固定环境属性数组Schema,
所需设施: 固定设施数组Schema, // 开放字符串（光照|水边|火边…）；冷代码机械判定 光/水/火，其他=叙事条件
        是否在制作: z.boolean().prefault(true), // 正在制作状态：状态栏/制作请求可标记；同一时间仅一个半成品可在制作（多个时拒绝标记）
        手动暂停: z.boolean().prefault(false), // 冷代码内部：状态栏显式暂停（在制作=false）时置 true，防止"唯一半成品+制作标签"自动标记覆盖暂停；重新标记 true 时清除
    })
        .nullable()
        .prefault(null), // 半成品：仅"正在制作"（或行动标签含"制作"）时按碎片时间推进；完成时转成品
})
    .prefault({});
const 物品模板Schema = z.record(z.string().describe('物品名'), 物品对象Schema);
const 背包Schema = z
    .object({
    物品栏: 宽松数组(物品对象Schema), // 物品对象数组（非字典）：同名不同成色/保质期等可并存；堆叠合并=完全一致（等同名+同类型+同成色(物品状态)+同质量+关键专属一致；保质期双方均>2026-01-01 视为一致）
})
    .prefault({});
const 装备Schema = z
    .object({
    服装槽位: z
        .object({
        口罩: 物品对象Schema.nullable().prefault(null), // 专用服装槽：装备栏不能装备口罩；冷代码 算暴露等级/口罩耐久 以本槽为权威，装备槽位旧数据兼容
        帽子: 物品对象Schema.nullable().prefault(null),
        内衬: 物品对象Schema.nullable().prefault(null),
        外套: 物品对象Schema.nullable().prefault(null),
        手套: 物品对象Schema.nullable().prefault(null),
        裤子: 物品对象Schema.nullable().prefault(null),
        袜子: 物品对象Schema.nullable().prefault(null),
        鞋子: 物品对象Schema.nullable().prefault(null),
    })
        .prefault({}),
    装备槽位: 宽松数组(物品对象Schema),
})
    .prefault({});
// 目击物品（主角已知视图，防全知）
/** 目击件数（目击物品Schema.数量）：只认非负安全整数或纯数字串；缺失/非法一律 0（不可证明件数）——
  缺来源/置信度的条目不得因数量被当成可计件证据。幂等（number 是不动点）。 */
const 目击件数 = z.preprocess((v) => {
    if (v === undefined || v === null)
        return 0;
    let n = null;
    if (typeof v === 'number')
        n = v;
    else if (typeof v === 'string') {
        const s = v.trim();
        if (!/^\d+$/.test(s))
            return 0;
        n = Number(s);
    }
    else
        return 0;
    return (Number.isSafeInteger(n) && n >= 0) ? n : 0;
}, z.number().prefault(0));
/** 操作下标（请求.序号：丢弃/拆分/充电/储藏点/赠予 及同形待办）：缺省与显式 null 仍为 null（既有「按名取第一条」语义）；
  非负安全整数或纯数字串保留；一切显式非法（boolean/容器/小数/负数/超精度/NaN/Infinity/散文）一律 -1 哨兵 ——
  消费者 背包精确取 对 -1 返回 null（零副作用），既不被降级为 null（按名误操作第一件）也不拒整层。幂等（number 是不动点）。 */
const 操作序号 = z.preprocess((v) => {
    if (v === undefined || v === null)
        return null;
    let n = null;
    if (typeof v === 'number')
        n = v;
    else if (typeof v === 'string') {
        const s = v.trim();
        if (!/^\d+$/.test(s))
            return -1;
        n = Number(s);
    }
    else
        return -1;
    return (Number.isSafeInteger(n) && n >= 0) ? n : -1;
}, z.number().nullable().prefault(null));
const 目击物品Schema = z
    .array(z.object({
    物品名: z.string(),
    实例ID: z.string().optional().catch(undefined),
    数量: 目击件数,
    外观与状态: z.string().prefault(''),
    得知场景: z.string().prefault(''),
    得知时间: z.string().prefault(''),
    来源: z.enum(['目击', '坦白', '小手机']).optional().catch(undefined), // 目击|坦白|小手机；缺失/非法不产出合法值（不得自动变成「目击」）
    置信度: z.enum(['确认', '推测']).optional().catch(undefined), // 确认|推测；缺失/非法不产出合法值（不得自动变成「确认」）
}))
    .prefault([]);
// 羁绊变更日志
const 羁绊变更日志Schema = z
    .array(z.object({
    时间: z.string(),
    关键决策类型: z.enum(['日常', '关键抉择']).catch('日常'),
    事件摘要: z.string(),
    事件详情: z.string().prefault(''), // 一句话完整描述变更原因（前端展示用；摘要仍是简称）
    变化前羁绊: 羁绊枚举,
    变化后羁绊: 羁绊枚举,
}))
    .prefault([]);
// 效果状态条目（主角.效果状态 / 重要角色.*.角色效果状态 / 路人角色.*.角色效果状态 共用）
// v8.41 起条目含 部位（旧条目无此字段 → null 兼容）；剩余分钟 1~20160（336 小时=两周）钳制（冷代码计时先滤后扣，0/负值不会进入 zod）
const 效果条目Schema = z.object({
    效果ID: z.string().prefault(''), // 缺字段不拒整条（冷代码 追加效果 用 来源+时间戳 自造 ID）
    效果名称: z.string().prefault(''),
    目标变量: z.string().prefault(''), // 未知目标变量=仅展示/叙事（冷代码不机械结算）
    数值: 宽松数(0),
    类型: z.preprocess((v) => {
        const t = String(v == null ? '' : v).trim().toLowerCase();
        if (['subtract', 'sub', 'minus', 'reduce', 'decrease', 'lower', 'down', '减', '减少', '降低', '下降', '扣', '扣减', '负', 'debuff'].includes(t))
            return 'subtract';
        if (['percent', 'percentage', '%', '百分比', '比例', '倍率'].includes(t))
            return 'percent';
        if (['add', 'plus', '加', '增加', '提升', '正', 'buff', '增益'].includes(t))
            return 'add';
        return v; // 其余交 catch（缺省 add）——不在这里替调用方猜
    }, z.enum(['add', 'subtract', 'percent']).catch('add')),
    部位: 部位枚举.nullable().prefault(null), // 作用部位（全身/局部）；未知目标变量仅展示/叙事
    剩余分钟: 宽松数().transform(v => v === null ? null : _.clamp(v, 0, 20160)),
    结束条件: 效果结束条件Schema,
    来源: z.string().prefault(''), // 物品名/来源描述
});
// 数值历史条目（冷代码 记史() 滚动窗口：顶层._派生.数值历史 40 条/对象；角色._派生.数值历史 20 条/对象）
const 历史条目Schema = z.object({
    时间: z.string(),
    对象: z.string(),
    因素: z.string(),
    变化量: z.union([z.null(), z.coerce.number()]).prefault(0), // 首条历史无前值 → null（前端「—」）；不能只用 z.coerce.number()——它把 null 强制转 0，下一轮 schema 解析即把伪 0 写回
    变化后: 宽松数(0),
});
// 敌人架势历史条目（冷代码 记敌史() 滚动窗口：每敌人对象 20 条/对象=架势；机制同主角 记史）
// 因素口径：战斗消耗 / 受击 / 受击（伙伴·名）/ 力竭静滞
// 同行档案 · 人物档案固定槽（第三API 自动填；前端只读；无任何性格描述字段；未掌握留空/前端显示？？？）
const 人物档案Schema = z
    .object({
    称呼: z.string().prefault(''),
    性别: z.string().prefault(''),
    年龄: z.string().prefault(''),
    身份与所属: z.string().prefault(''), // 身份/职业 + 所属/阵营/组织 合并
    与主角关系: z.string().prefault(''), // 关系定位 + 关系概述 融合
    整体印象: z.string().prefault(''),
    体型体态: z.string().prefault(''),
    着装装扮: z.string().prefault(''),
    标志性细节与生理特征: z.string().prefault(''), // 标志性细节 + 生理特征 合并
    出身与灾前人生: z.string().prefault(''), // 出生背景 + 灾前人生 合并
    灾后经历: z.string().prefault(''),
    关键人生节点: z.array(z.string()).prefault([]),
    与主角相识与共同经历: z.string().prefault(''),
    当前行动目标: z.string().prefault(''),
    社交关系: z.string().prefault(''),
    大致背景: z.string().prefault(''), // 路人：一段经历梗概
    相识简述: z.string().prefault(''), // 路人：与主角相识简述
    关键特征: z.string().prefault(''), // 路人：1~2 个最显眼特征
    穿着风格: z.string().prefault(''), // 路人：日常装扮
})
    .prefault({});
// 角色状态目击（v8.41 主角已知视图：键=健康|能量|水分|精神|体力|状态|疾病|感染|周期|效果，未目击=null 或键省略；字段整体缺失=旧快照兼容视为全可见）
const 目击视图Schema = z
    .record(z.string().describe('状态键'), z
    .object({
    值: z.any(),
    得知时间: z.string(),
    // 来源 目击|坦白|小手机；缺失/非法一律不产出合法值（不得自动变成「目击」，否则坦白被伪装成亲眼所见）
    来源: z.enum(['目击', '坦白', '小手机']).optional().catch(undefined),
    // 置信度 确认|推测；缺失/非法一律不产出台法值（不得自动变成「确认」）；推测=仅供主角参考，叙事不得当作确证
    置信度: z.enum(['确认', '推测']).optional().catch(undefined),
})
    .nullable())
    .prefault({});
// ===== 顶层系统变量 =====
// ===== 同轮完整顺序：13 类请求 schema 抽取为具名定义，供旧单槽与新序列共用同一份定义 =====
const 定义_生火请求 = z.object({
    熄灭: z.literal(true).optional(),
    生火物: z.string().nullable().prefault(null), // 点火用生火物物品名（火柴/打火机/打火石/引火绒）；每次制作火堆必填（固定消耗，见生火物专属）；已有篝火在燃时添柴可省略
    燃料: z.array(z.object({ 物品名: z.string(), 数量: 宽松数(1) })).prefault([]), // 投入燃料（物品名+数量），冷代码按燃料可燃烧时间加算总燃烧时间并扣除物品
});
const 定义_装备请求 = z.object({
    操作: z.preprocess((v) => { const t = String(v == null ? '' : v).trim(); if (['装备', '穿上', '戴上', '佩戴', '装'].includes(t))
        return '装备'; if (['卸下', '脱下', '取下', '摘下', '卸'].includes(t))
        return '卸下'; return v; }, z.enum(['装备', '卸下', '口罩失效', '未知']).catch('未知')), // 未知值走冷代码"未知操作"失败出口，绝不默认装备
    物品名: z.coerce.string().prefault(''),
    槽位: z.string().nullable().prefault(null), // 服装槽位名（帽子|内衬|外套|手套|裤子|袜子|鞋子）或"装备"；省略时按物品.装备槽位
    序号: 宽松数(), // 状态栏可写：背包物品栏下标（0 起），同名不同成色/质量可精确装备该件；省略=按名取第一条（旧协议）
    目标角色: z.string().nullable().optional(),
    实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）：带 ID 时以 ID 为第一判据，无命中/重复命中皆明确失败、不降级按名/序号
});
const 定义_饮食请求 = z.object({
    操作: z.enum(['食用', '饮水']).catch('食用'),
    物品名: z.coerce.string().prefault(''), // 场外进食语义"无物品"：允许空名（冷代码回落 场外食物/水源），不因漏写物品名拒整条
    数量: 宽松数(1),
    持有者: z.coerce.string().nullish(),
    目标角色: z.coerce.string().nullable().prefault(null), // 同伴进食/饮水：填写 角色.重要角色 中的角色名；冷代码从该角色 角色背包 扣除并补 角色能量/角色水分（主角进食省略）
    来源: z.coerce.string().prefault('背包').transform(v => (/环境|野外|外界|场外|場外|户外|露天|室外|自然/.test(String(v)) ? '环境' : '背包')), // 环境=不经背包的场外进食/饮水（河水|大锅饭|野果等），按 热量/水分 申报值结算，不扣物品
    实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）
    热量: 宽松数(), // 仅 来源=环境：单份热量 kcal（冷代码钳制 0~800；省略按 200；显式 0 有效）
    水分: 宽松数(), // 仅 来源=环境：单份水分 ml（冷代码钳制 −500~500，负值=干燥/高盐食物扣水；饮水省略按 250、食用省略按 80；显式 0 有效）
    覆盖营养: z.array(z.enum(['蛋白质', '碳水', '脂肪', '维生素', '水分'])).optional(),
});
const 定义_充电请求 = z.object({
    操作: z.preprocess((v) => {
        const t = String(v == null ? '' : v).trim();
        if (['开始', '充电', '开始充电', '开始充', '开', '启动', '充'].includes(t))
            return '开始';
        if (['停止', '停', '关闭', '关', '结束', '停充', '停止充电', '断开'].includes(t))
            return '停止';
        return v;
    }, z.enum(['开始', '停止']).catch('停止').prefault('停止')), // 近义写法（关闭/结束）不拒整条；缺省按停止（安全侧）
    充电宝名: z.string().nullable().prefault(null), // 开始充电时指定该块（选哪块用哪块；不存在/已没电 → 无可用充电宝，不静默换用其他）；省略=自动选任意有电的充电宝
    目标: z.string().nullable().prefault(null), // '手机'（默认）或 装备槽中电器设备物品名（手电筒/MP3等）
    位置: z.string().nullable().prefault(null), // 状态栏可写（瞬态，可选精确定位）：'背包'|'装备'（近义写法由冷代码归一）；必须与 序号 成对给出，只给其一 → 定位非法；成对时按容器下标精确选择该块充电宝，并核对 实例ID/指纹，过期或指向别的物品 → 明确拒绝且零扣电（不静默换宝）
    序号: 操作序号, // 状态栏可写（瞬态，可选精确定位）：定位容器内下标（0 起）；必须与 位置 成对给出，只给其一 → 定位非法（0 是合法下标，不得当缺省；显式非法一律 -1 哨兵）
    指纹: z.string().nullable().prefault(null), // 状态栏可写（瞬态，可选精确定位）：点击时该件的内容指纹（不含脚本 _实例ID）；与该槽当前内容不符 → 明确拒绝且零扣电
    实例ID: z.string().nullable().prefault(null), // 状态栏可写（瞬态，可选精确定位）：点击时该件的身份（统一取 顶层 物品._实例ID；旧字段 充电宝专属._实例ID 继续兼容）；核对不符 → 明确拒绝且零扣电
});
const 定义_丢弃请求 = z.object({
    物品名: z.coerce.string().prefault(''),
    数量: 宽松数(1),
    序号: 操作序号, // 状态栏可写：背包物品栏下标（0 起，显式非法一律 -1 哨兵由消费者拒绝）；省略=按名 FIFO（旧协议）
    实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）
});
const 定义_拆分请求 = z.object({
    物品名: z.coerce.string().prefault(''),
    数量: 宽松数(1), // 从堆叠中拆出的数量（1 ≤ 数量 < 原数量）
    序号: 操作序号, // 状态栏可写：背包物品栏下标（0 起，显式非法一律 -1 哨兵由消费者拒绝）；省略=按名取第一条（旧协议）
    实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）
});
const 定义_储藏点请求 = z.object({
    操作: z.preprocess((v) => { const t = String(v == null ? '' : v).trim(); if (['存入', '存', '储存', '存放', '放下', '存储'].includes(t))
        return '存入'; if (['取回', '取出', '拿回', '取', '领取', '带走'].includes(t))
        return '取回'; return v; }, z.enum(['存入', '取回', '未知']).catch('未知')), // 未知值走冷代码"未知操作"失败出口，绝不默认存入（存入=物品挪出背包）
    储藏点名: z.string(),
    物品: z
        .array(z.object({ 物品名: z.string(), 数量: z.coerce.number().prefault(1), 序号: 操作序号, 实例ID: 引用实例ID }))
        .prefault([]),
});
const 定义_赠予请求 = z.preprocess(v => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || !('同伴名' in v)) return v;
  const { 同伴名, ...交接 } = v;
  if (交接.交出方 != null || 交接.接收方 != null || typeof 同伴名 !== 'string') return 交接;
  return { ...交接, 交出方: '主角', 接收方: 同伴名 };
}, z.object({
    交出方: z.string().optional(),
    接收方: z.string().optional(),
    物品: z
        .array(z.object({ 物品名: z.string(), 数量: z.coerce.number().prefault(1), 序号: 操作序号, 实例ID: 引用实例ID }))
        .prefault([]),
}));
const 定义_设备开关请求 = z.object({
    操作: z.preprocess((v) => { const t = String(v == null ? '' : v).trim(); if (['开启', '打开', '开', '启动'].includes(t))
        return '开启'; if (['关闭', '关', '关上', '停止'].includes(t))
        return '关闭'; if (['换电池', '更换电池', '替换电池', '装电池'].includes(t))
        return '换电池'; return v; }, z.enum(['开启', '关闭', '换电池', '未知']).catch('未知')), // 未知值走冷代码"未知操作"失败出口
    物品名: z.string(),
    实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）
    电池名: z.string().nullable().prefault(null), // 换电池时：背包中电池物品名（电池剩余电量并入设备，设备旧电量丢弃、电池物品移除）
});
function 物品计算只读(路径, 数据, 已有值) {
    const 专属位置 = 路径.findIndex((段, i) => i >= 2
        && ['物品栏', '装备槽位', '服装槽位'].includes(路径[i - 2])
        && ['制作专属', '电器专属', '电池专属', '充电宝专属'].includes(段));
    if (专属位置 < 0) return false;
    const 专属 = 路径[专属位置];
    if (专属 === '制作专属') return true;
    const 字段 = 专属 === '电器专属' ? '当前电量' : '剩余电量';
    return 路径[专属位置 + 1] === 字段 && (已有值 !== undefined || _.has(数据, 路径));
}
const 定义_使用请求 = z.object({
    用掉: z.boolean().optional(),
    物品名: z.coerce.string().prefault(''),
    数量: 宽松数(1),
    实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）
    部位: z.preprocess((v) => { if (v == null || v === '')
        return null; const t = String(v).trim(); return 规范部位名(t) || t; }, z.string().nullable().prefault(null)), // 非食用药物=指定使用部位（近义词统一按 规范部位名 归一；未知值原样保留给脚本按 药物专属.使用部位 兜底）
    目标角色: z.preprocess((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()), z.coerce.string().nullable().prefault(null)), // 同伴用药：效果作用于该角色（角色.重要角色/路人角色 中的角色名；填「主角」=主角自身）；两个归属字段必须同时填写或同时省略
    药品持有者: z.preprocess((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()), z.coerce.string().nullable().prefault(null)), // 同伴用药：药品从该角色的 角色背包 扣除（与 目标角色 同口径）；只填一项按无效请求处理
});
const 定义_洗澡请求 = z.object({
    操作: z.string().prefault('洗澡'),
    地点: z.string().nullable().prefault(null),
});
const 定义_制作请求 = z.object({
    操作: z.preprocess((v) => { const t = String(v == null ? '' : v).trim(); if (['开始', '制作', '开工', '开始制作', '继续制作'].includes(t))
        return '开始'; if (['取消', '撤销', '中止', '终止', '放弃', '取消制作', '停止'].includes(t))
        return '取消'; return v; }, z.enum(['开始', '取消', '未知']).catch('未知')), // 未知值走冷代码"未知操作"失败出口，绝不默认开工（开工=扣材料）
    目标物品名: z.string(), // 完成后物品名；取消时匹配半成品
    材料: z
        .array(z.object({ 物品名: z.string(), 数量: 宽松数(1), 公斤: z.number().positive().optional(), 来源: z.enum(['背包', '环境']).optional().catch(undefined) }))
        .prefault([]),
    所需环境: 固定环境属性数组Schema,
所需设施: 固定设施数组Schema, // null | '光照' | '水边'
    总时间: z.coerce.number().prefault(0), // 分钟（解析助手按生产规则耗时基准填写；取消分支可省略）
    轮末剩余分钟: z.number().nonnegative().optional(),
    目标物品定义: z.record(z.string(), z.any()).prefault({}), // 完成后成品对象定义（物品类型/质量/专属等），半成品固化为 制作专属.目标物品定义
    所需工具: z.array(z.string()).prefault([]), // 可选：解析助手可按现实补充；缺省冷代码按材料/目标内置规则推断并读取持有工具列表校验
    工具对应: z.record(z.string(), z.string()).optional(),
});
const 定义_制作标记请求 = z.object({
    物品名: z.string(),
    在制作: z.boolean(),
    工具对应: z.record(z.string(), z.string()).optional(),
});
const 操作序列玩家标签 = { 生火请求: '生火', 装备请求: '装备', 饮食请求: '饮食', 充电请求: '充电', 丢弃请求: '丢弃', 拆分请求: '拆分', 储藏点请求: '储藏点', 赠予请求: '赠予', 设备开关请求: '设备', 使用请求: '使用', 洗澡请求: '洗澡', 制作请求: '制作', 制作标记请求: '制作' };
// 无法读取的步骤保留原位置和原因；整段无法解析时沿用序列拒绝态。
const 操作序列拒绝Schema = z.object({ 已拒绝: z.literal(true), 原因: z.array(z.string()).prefault([]), 原始项数: z.coerce.number().prefault(0) });
const 操作序列项Schema = z.discriminatedUnion('操作类型', [
    z.object({ 操作类型: z.literal('生火请求'), 请求: 定义_生火请求 }),
    z.object({ 操作类型: z.literal('装备请求'), 请求: 定义_装备请求 }),
    z.object({ 操作类型: z.literal('饮食请求'), 请求: 定义_饮食请求 }),
    z.object({ 操作类型: z.literal('充电请求'), 请求: 定义_充电请求 }),
    z.object({ 操作类型: z.literal('丢弃请求'), 请求: 定义_丢弃请求 }),
    z.object({ 操作类型: z.literal('拆分请求'), 请求: 定义_拆分请求 }),
    z.object({ 操作类型: z.literal('储藏点请求'), 请求: 定义_储藏点请求 }),
    z.object({ 操作类型: z.literal('赠予请求'), 请求: 定义_赠予请求 }),
    z.object({ 操作类型: z.literal('设备开关请求'), 请求: 定义_设备开关请求 }),
    z.object({ 操作类型: z.literal('使用请求'), 请求: 定义_使用请求 }),
    z.object({ 操作类型: z.literal('洗澡请求'), 请求: 定义_洗澡请求 }),
    z.object({ 操作类型: z.literal('制作请求'), 请求: 定义_制作请求 }),
    z.object({ 操作类型: z.literal('制作标记请求'), 请求: 定义_制作标记请求 }),
]);
function 规整操作序列(v) {
    if (v === null || v === undefined)
        return [];
    if (typeof v === 'string') {
        const t = v.trim();
        if (!t.startsWith('['))
            return { 已拒绝: true, 原因: ['整段不是步骤数组（应为 JSON 数组）'], 原始项数: 0 };
        try {
            const p = JSON.parse(t);
            if (Array.isArray(p))
                return 规整操作序列(p);
        }
        catch (e) { }
        return { 已拒绝: true, 原因: ['整段不是合法 JSON'], 原始项数: 0 };
    }
    if (!Array.isArray(v)) {
        const 已拒绝 = 操作序列拒绝Schema.safeParse(v);
        return 已拒绝.success ? 已拒绝.data : { 已拒绝: true, 原因: ['不是步骤数组'], 原始项数: 0 };
    }
    return v.map((步, i) => {
        const 已拒绝 = 操作序列拒绝Schema.safeParse(步);
        if (已拒绝.success)
            return 已拒绝.data;
        const r = 操作序列项Schema.safeParse(步);
        if (r.success)
            return r.data;
        const 键 = (步 && typeof 步 === 'object') ? String(步.操作类型 ?? '').trim() : '';
        const 标 = 操作序列玩家标签[键] || '未知动作';
        return { 已拒绝: true, 原因: ['第' + (i + 1) + '步「' + 标 + '」内容不完整或格式不符'], 原始项数: 1 };
    });
}
const 顶层Schema = z.object({
    行动标签: 宽松数组(z.union([z.string().regex(/^拉开距离\s*\d+\s*米$/), z.enum(['探索', '潜行', '奔跑', '战斗', '休息', '睡眠', '制作']).catch('探索')])), // 拉开距离X米：行动标签申报（脚本钳制≤20米/轮）；★带 .catch 的分支必须排在最后——catch 恒成功，排在前面的分支会成死代码、合法申报被静默改写
    关键决策: z.enum(['日常', '关键抉择']).catch('日常').prefault('日常'),
    当前难度: z.enum(['天灾', '浩劫', '厄难']).catch('天灾').prefault('天灾'),
    开局路线: z.enum(['怨嗟童话', '血浓于水']).catch('怨嗟童话').prefault('怨嗟童话'),
    时间: z.string().prefault('2025-09-01 15:00:00'),
    天气: z.string().prefault('晴'),
    气温: z.coerce.number().prefault(25),
    地点: z.string().prefault(''),
    附加环境: 附加环境结构Schema,
    环境感染度: 环境感染度枚举.prefault('清朗'),
    区域污染等级: 环境感染度枚举.optional(),
    环境音: z.enum(['无声', '微声', '可闻', '响亮']).catch('无声').prefault('可闻'),
    成就系统: z
        .object({
        成就库: z.record(z.string(), z.any()).prefault({}),
    })
        .nullable()
        .prefault(null), // 冷代码降级兜底数据源（成就系统模块未加载时读取；正常路径走 globalThis 成就接口）；AI 不维护
    童话事件: z
        .object({
        // 绝望童话事件（莉耶芙/玛丽·安）：AI 只维护"阶段"；死亡回归保留（神级例外，跨轮回不重触发）
        阶段: z.enum(['未触发', '初次梦境', '收集中', '最后梦境', '决战', '结束']).catch('未触发').prefault('未触发'),
        决战重围基准: z.string().nullable().prefault(null), // 脚本维护：首轮包围10小时开始基准；不能代替真实首次死亡锚；回归保留
        决战重围死亡锚: z.string().nullable().prefault(null), // 脚本维护：真相揭露后首次包围已交付期间首次死亡时刻；回归保留，AI不写
    })
        .prefault({}),
    跳跃时间: z
        .object({
        跳跃状态: z.preprocess((v) => {
            const t = String(v == null ? '' : v).trim();
            const 近义 = { 跳转中: '请求中', 跳跃中: '请求中', 进行中: '请求中', 请求: '请求中', 发起中: '请求中', 已跳: '已执行', 已完成: '已执行', 完成: '已执行', 跳跃完成: '已执行', 中断: '被打断', 打断: '被打断', 中止: '被打断', 未开始: '未跳跃', 无: '未跳跃' };
            return 近义[t] || v;
        }, z.enum(['未跳跃', '请求中', '已执行', '被打断']).catch('未跳跃').prefault('未跳跃')), // 近义写法（跳转中/等待中）不拒整条命令（否则跳跃请求永远登记不上→时间不动）
        目标时间: z.string().nullable().prefault(null),
        跳跃前时间: z.string().nullable().prefault(null),
        跳跃前位置快照: z
            .object({
            地点: z.string().prefault(''),
            天气: z.string().prefault(''),
            气温: z.coerce.number().prefault(0),
            附加环境: 附加环境结构Schema,
            环境感染度: 环境感染度枚举.prefault('清朗'),
        })
            .prefault({}),
        跳跃分钟数: z.coerce.number().prefault(0),
        跳跃打断原因: z.string().nullable().prefault(null),
        可安全跳跃至: z.string().nullable().prefault(null),
        限制因素列表: z.preprocess(
        // 未知因素按元素丢弃（冷代码本就二次白名单过滤；不因单个元素非法拒掉整条命令→跳跃请求不会整条丢失）
        (列) => Array.isArray(列)
            ? 列.filter(x => x && typeof x === 'object' && ['能量饥饿', '水分缺失', '精神恍惚', '健康风险', '环境威胁', '事件打断'].includes(String(x.因素 ?? '')))
            : [], z.array(z.object({
            因素: z.enum(['能量饥饿', '水分缺失', '精神恍惚', '健康风险', '环境威胁', '事件打断']).catch('能量饥饿'),
            预计安全至: z.string().nullable().prefault(null),
            说明: z.string().prefault(''),
        })).prefault([])),
        最小限制因素: z.string().prefault(''),
    })
        .prefault({}),
    开局配置: z
        .object({
        // 开局前端一次性选择（确认后由独立"开局初始化脚本"投影展开并冻结；AI 不维护）
        难度: z.enum(['天灾', '浩劫', '厄难']).catch('天灾'),
        路线: z.enum(['怨嗟童话', '血浓于水']).catch('怨嗟童话'),
        性别: z.enum(['男', '女']).catch('男'),
        初始物品: z
            .array(z.object({
            物品名: z.string(),
            数量: 宽松数(1),
            价格: 宽松数(0),
            物品定义: 物品对象Schema, // 商品完整定义（含物品描述），初始化脚本展开进背包（堆叠合并）
        }))
            .prefault([]),
        出生地点: z
            .object({
            节点ID: z.string(),
            名称: z.string(),
            区域: z.string().prefault(''), // 前端从节点表写入（清朗区/灰霾区/暗雾区/瘴流区），初始化脚本映射环境感染度
            描述: z.string().prefault(''),
        })
            .nullable()
            .prefault(null), // 仅怨嗟童话（B 线）填写；血浓于水（A 线）固定 龙乃中学教学楼（n1）
        初始点数上限: z.coerce.number().prefault(40),
        已消费点数: z.coerce.number().prefault(0),
        剩余点数: z.coerce.number().prefault(0), // 确认展开后置 0（抹去）
        是否已开始: z.boolean().prefault(false), // 开局初始化脚本展开后置 true（冻结）
        选择摘要: z.string().prefault(''), // 只读文案（前端/叙事回顾），不参与任何结算
    })
        .nullable()
        .prefault(null),
    死亡回归系统: z.object({
        // 随机owner实际写入的已预抽plan；可缺省于开局前，AI不得写。
        随机排期: z.strictObject({
            version: z.literal(1), id: z.string().min(1),
            baseTime: z.string(), targetTime: z.string(),
            delaySeconds: z.number().int().min(72000).max(86400),
        }).refine(p => {
            // 与random-scheduler.seconds/validPlan同一日历和秒差合同；不做coerce或重抽。
            const seconds = (time) => {
                const m = time.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
                if (!m)
                    return null;
                const [y, mo, d, h, mi, s] = m.slice(1).map(Number), date = new Date(0);
                if (y < 1 || mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59 || s > 59)
                    return null;
                date.setUTCFullYear(y, mo - 1, d);
                date.setUTCHours(h, mi, s, 0);
                return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date.getTime() / 1000 : null;
            };
            const base = seconds(p.baseTime), target = seconds(p.targetTime);
            return base !== null && target !== null && target - base === p.delaySeconds;
        }, '随机排期须为已预抽20～24小时的实际plan').nullable().optional(),
        是否触发回归: z.boolean().prefault(false),
        最后写入检查点时间: z.string().nullable().prefault(null),
        回归中: z.boolean().prefault(false),
        每次回归精神消耗: z.coerce.number().prefault(5),
        当前激活存档下标: z.preprocess(v => { if (v === undefined)
            return 0; const n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v.trim()) : null); return Number.isSafeInteger(n) && n >= 0 && n < CHECKPOINT_CAPACITY ? n : null; }, z.number().nullable()),
        已回溯存档: z.array(z.number()).optional(),
        检查点队列: z
            .array(z
            .object({
            检查点时间: z.string(),
            存档楼层号: 宽松数(0),
            剧情阶段标记: z.string().nullable().prefault(null),
            地点: z.string().nullable().prefault(null),
            场景摘要: z.string().prefault(''), // 存档时自动记录当前楼层场景（时间/地点/天气/剧情阶段/环境/同行），回归记忆提示的素材（存读档脚本写入）
            备注: z.string().nullable().prefault(null),
        })
            .nullable()
            .prefault(null))
            .length(CHECKPOINT_CAPACITY)
            .prefault(Array(CHECKPOINT_CAPACITY).fill(null)),
        连续死亡窗口截止时间: z.string().nullable().prefault(null),
        本次死亡记录: z
            .object({
            死亡时间: z.string().prefault(''), // 解析助手写入叙事字段时可缺省；存读档脚本回归时补全真实值
            死亡地点: z.string().prefault(''), // 存读档脚本回归时补全（顶层.地点）
            死亡类型: z.enum(['死亡', '感染转化']).catch('死亡').prefault('死亡'), // 解析助手按生命状态置位时刻写；缺省兜底
            直接死因: z.string().prefault(''),
            致伤来源: z.string().nullable().prefault(null),
            是否连续死亡: z.boolean().prefault(false), // 存读档脚本回归时按窗口判定补全
            本次轮回次数: z.coerce.number().prefault(0), // 存读档脚本回归时补全（死亡次数）
        })
            .nullable()
            .prefault(null),
        最终回溯终点: z.preprocess((v) => (typeof v === 'string' && v.trim() ? v.trim() : '2025-09-01 15:00:00'), z.string().prefault('2025-09-01 15:00:00')),
    }).prefault({}),
    情境标志: z
        .object({
        战斗中: 宽松布尔(false),
        潜行中: 宽松布尔(false),
        光源可用: 宽松布尔(false), // AI 维护：明亮环境/持可用光源为 true；冷代码只读派生，不永久改写（防止关灯后仍残留 true）
        驻留条件: z.enum(['危险', '可歇脚', '可补给']).optional(),
        可安全长休: z.boolean().prefault(false),
    })
        .prefault({}),
    潜行与索敌状态: z
        .object({
        当前潜行状态: z.enum(['未潜行', '正常潜行', '高度隐蔽', '已暴露']).catch('未潜行').prefault('未潜行'),
        听觉状态: z
            .object({
            当前响度: z.enum(['无声', '微声', '可闻', '响亮', '轰鸣']).catch('无声').prefault('无声'),
            环境音: z.enum(['无声', '微声', '可闻', '响亮']).catch('无声').prefault('可闻'),
        })
            .prefault({}),
        警戒等级: z.enum(['未警戒', '轻度警戒', '高度警戒']).catch('未警戒').prefault('未警戒'),
        最近感染者距离: z.coerce.number().nullable().prefault(null), // [混合] 解析助手潜行叙事时维护：环境中最近感染者的大致距离（米）；未感知/无感染者 → null；冷代码 最近敌人距离 合并来源之一
        最近感染者方向: 方向Schema, // [AI] 最近感染者相对主角的方位；与 最近感染者距离 同步更新
    })
        .prefault({}),
    地图系统: z
        .object({
        是否开放: z.boolean().prefault(false),
        当前节点ID: z.string().nullable().prefault(null), // 路径系统：主角当前所在节点（节点ID，冷代码维护）
        储藏点: z
            .array(z.object({
            储藏点名: z.string(), // 名称玩家自定；全局唯一（同名点在其他节点 → 拒绝新建）
            节点ID: z.string(), // 创建时的当前节点；取回必须回到该节点
            物品栏: 宽松数组(物品对象Schema), // 背包同构数组（堆叠合并同规则）；不占负重（算负重只计 主角.背包+火堆燃料+装备）
        }))
            .prefault([]), // 储藏点：存入/取回经 顶层._派生.储藏点请求（叙事确认型：储藏点待办→叙事确认→储藏点请求）；冷代码维护
        移动状态: z
            .object({
            路线ID: z.string().nullable().prefault(null), // 预定义路线ID；自由移动=null（冷代码/前端一致）
            路线名: z.string(),
            目标节点ID: z.string(),
            目标节点名: z.string(),
            途经节点链: z.array(z.string()).prefault([]), // 剩余未走完的节点链（含起点）
            各段时间: z.array(z.coerce.number()).prefault([]), // 剩余节点链各段分钟（途经节点链同步裁剪）
            总时间: 宽松数(0),
            剩余分钟: 宽松数(0),
            开始时间: z.string(),
            $确认后接续: z.boolean().prefault(false),
            行军模式: z.enum(['常行军', '急行军']).catch('常行军').prefault('常行军'), // 常行军=白天赶路晚睡12h（路程按白天06:00-18:00扣减）；急行军=24h持续推进（不睡觉）
        })
            .nullable()
            .prefault(null), // 赶路标记：选择安全区整条路线后写入（不立即推进时间），每轮对话按跳跃结算推进，剩余归零时冷代码结算到达；死亡回归随快照恢复
        剩余规划: z
            .object({
            节点链: z.array(z.string()).prefault([]), // 剩余未走完的节点链（含当前位置）；首段即下一个待确认的危险段
            行军模式: z.enum(['常行军', '急行军']).catch('常行军').prefault('常行军'),
            终点节点ID: z.string().prefault(''),
            待确认段: z
                .object({
                起点: z.string().prefault(''),
                终点: z.string().prefault(''),
                路段ID: z.string().prefault(''),
            })
                .nullable()
                .prefault(null),
            失效原因: z.string().prefault(''), // 非空=规划已失效（位置漂移/路段缺失/不完整），必须重新规划才可续程
        })
            .nullable()
            .prefault(null), // 冷代码权威字段（前端只读、只能确认下一段）：完整规划的剩余链与待确认危险段
        标记位置列表: z
            .array(z.object({
            标记名: z.string(),
            位置描述: z.string(),
            标记时间: z.string(),
            备注: z.string().prefault(''),
        }))
            .prefault([]),
    })
        .prefault({}),
    小手机: z
        .object({
        设备状态: z
            .object({
            是否持有手机: 宽松布尔(false),
            是否开机: 宽松布尔(false),
        })
            .prefault({}),
        天气预报: z
            .object({
            近期天气记录: z
                .array(z.object({
                日期: z.string(),
                天气: z.string(),
                温度范围: z.string(),
            }))
                .prefault([]),
        })
            .prefault({}),
        // [第三API] 同行档案：NPC 分类与"人设世界书"生成由第三 API 处理（写入分类/生成摘要与世界书条目）
        同行档案: z
            .object({
            角色名: z.string().prefault(''),
            分类: z.enum(['未分类', '路人角色', '重要角色']).catch('未分类').prefault('未分类'),
            分类来源: z.enum(['手动设置', '剧情自动', '初始预设']).catch('手动设置').prefault('剧情自动'),
            是否生成人设世界书: z.boolean().prefault(false),
            人设摘要: z.string().prefault(''),
            人设世界书内容: z.string().prefault(''),
            人设世界书条目名: z.string().nullable().prefault(null),
            // 世界书自动放置：激发词存档（同步世界书按钮复用）+ 插入信息（世界书名/顺序/时间）
            人设世界书激发词: z.array(z.string()).prefault([]),
            人设世界书插入: z
                .object({
                世界书名: z.string().prefault(''),
                顺序: z.number().prefault(51),
                时间: z.string().prefault(''),
            })
                .nullable()
                .prefault(null),
            羁绊变更日志: 羁绊变更日志Schema,
            生理周期: 生理周期Schema.nullable().prefault(null),
        })
            .prefault({}),
        // [第三API] 求生指北：卡片列（特殊感染者图鉴/感染演化图鉴/感染者情报/殃尘传播途径/庇护所图鉴）由第三 API 管理；
        // 前端只读+通用编辑；数组类字段允许字符串（编辑弹窗保存后的过渡形态）
        求生指北: z
            .object({
            特殊感染者图鉴: z
                .array(z.object({
                名称: z.string(),
                类别: z.enum(['灾殃', '超个体', '驱逐体']).catch('灾殃').prefault('灾殃'),
                出现时间: z.string().prefault(''),
                栖息地: z.string().prefault(''),
                基础定义: z.string().prefault(''),
                外观特征: z.string().prefault(''),
                感知与索敌: z.string().prefault(''),
                攻击与行为机制: z.string().prefault(''),
                防御与抗性: z.string().prefault(''),
                弱点与致死条件: z.string().prefault(''),
                目击记录: z.string().prefault(''),
                摘要: z.string().prefault(''),
                解锁时间: z.string().prefault(''),
                更新时间: z.string().prefault(''),
            }))
                .prefault([]),
            感染演化图鉴: z
                .array(z.object({
                阶段名: z.enum(['僵蚕期', '腐蜕期', '忒修斯', '寂壳期']).catch('僵蚕期'),
                时间窗口: z.string().prefault(''),
                生理状态: z.string().prefault(''),
                外表特征: z.string().prefault(''),
                威胁性: z.enum(['低', '高', '极高', '陷阱级']).catch('低').prefault('低'),
                生存与应对要点: z.string().prefault(''),
                目击记录: z.string().prefault(''),
                摘要: z.string().prefault(''),
                解锁时间: z.string().prefault(''),
                更新时间: z.string().prefault(''),
            }))
                .prefault([]),
            感染者情报: z
                .array(z.object({
                名称: z.string(),
                宿主与来源: z.string().prefault(''),
                物理机能: z.string().prefault(''),
                行为模式与习性: z.union([z.array(z.string()).prefault([]), z.string().prefault('')]).prefault([]),
                弱点与应对: z.string().prefault(''),
                目击记录: z.string().prefault(''),
                摘要: z.string().prefault(''),
                解锁时间: z.string().prefault(''),
                更新时间: z.string().prefault(''),
            }))
                .prefault([]),
            殃尘传播途径: z
                .array(z.object({
                途径名: z.enum(['气载', '水源', '创口']).catch('气载'),
                传播机制: z.string().prefault(''),
                适用难度: z.union([z.array(z.enum(['天灾', '浩劫', '厄难']).catch('天灾')).prefault([]), z.string().prefault('')]).prefault([]),
                防护与规避: z.string().prefault(''),
                目击记录: z.string().prefault(''),
                摘要: z.string().prefault(''),
                解锁时间: z.string().prefault(''),
                更新时间: z.string().prefault(''),
            }))
                .prefault([]),
            庇护所图鉴: z
                .record(z.string().describe('庇护所名'), z.object({
                已知信息: z.union([z.array(z.string()).prefault([]), z.string().prefault('')]).prefault([]),
                关系状态: z.enum(['未知', '已联系', '已访问', '已加入', '已敌对']).catch('未知').prefault('未知'),
                基本信息: z.string().prefault(''),
                管理与秩序: z.string().prefault(''),
                经济与资源: z.string().prefault(''),
                武装与防御: z.string().prefault(''),
                风险与现状: z.string().prefault(''),
                最后所知时间: z.string().nullable().prefault(null),
                摘要: z.string().prefault(''),
                解锁时间: z.string().prefault(''),
                更新时间: z.string().prefault(''),
            }))
                .prefault({}),
        })
            .prefault({}),
        // [第三API] 废土日志：详细日志条目的生成与追加由第三 API 负责（死亡回归条目由脚本写入）
        废土日志: z
            .object({
            日志条目: z
                .array(z.object({
                时间: z.string(),
                事件类型: z.enum(['大规模事件', '人物关键抉择', '死亡回归', '羁绊变化', '感染疾病', '物资储存点', '其他']).catch('大规模事件'),
                内容: z.string(),
                来源: z.enum(['第三API未核实', '脚本已核实', '玩家编辑']).catch('第三API未核实').prefault('第三API未核实'), // 来源闸：缺字段或非法值一律按未核实处理；只有脚本按权威结果写出、或玩家亲手编辑的记录可作 AI 已知信息
                关联死亡记录: z
                    .object({
                    死亡时间: z.string(),
                    死亡地点: z.string(),
                    死亡类型: z.enum(['死亡', '感染转化']).catch('死亡'),
                    直接死因: z.string(),
                    致伤来源: z.string().nullable().prefault(null),
                    本次轮回次数: 宽松数(0),
                })
                    .nullable()
                    .prefault(null),
                关联储存点位置: z.union([
                    z.string(),
                    z.object({ 检查点时间: z.string().nullable().prefault(null), 存档楼层号: z.coerce.number().nullable().prefault(null) }),
                ]).nullable().prefault(null),
                去重键: z.string().nullable().prefault(null), // 幂等防重roll：写日志=类型+请求时间+输入指纹；死亡回归=死亡回归+死亡时间+存档楼层号；写回前查重跳过
                已抹除时间线: z.boolean().prefault(false), // 时间线归属：死亡回归抹除的旧线日志恒 true、当前线日志恒 false；前端只读本字段判定标签，不做时间比较（旧存档缺键→false，不凭钟点猜）
            }))
                .prefault([]),
        })
            .prefault({}),
        // [第三API] 拍照相册：照片画面描写的生成由第三 API 负责
        拍照相册: z
            .object({
            照片列表: z
                .array(z.object({
                照片ID: z.string().prefault(''), // 旧存档照片条目可能缺键：缺键会让整层结构校验失败、该轮全部命令作废
                画面描写: z.string().prefault(''),
                画面图形: z.string().prefault(''),
                拍摄地点: z.string().prefault(''),
                拍摄时间: z.string().prefault(''),
                去重键: z.string().nullable().prefault(null), // 幂等防重roll：生成照片=类型+请求时间+输入指纹；写回前查重跳过
            }))
                .prefault([]),
        })
            .prefault({}),
        成就列表: z.object({}).prefault({}),
    })
        .prefault({}),
    // 冷代码字段（_ 开头 AI 只读，脚本/前端专用）：
    _上次结算时间: z.string().nullable().prefault(null), // 冷代码时间批量结算时钟
    _上次结算日期: z.string().nullable().prefault(null), // 冷代码生理周期推进日期基准
    _死亡已处理: z.boolean().prefault(false), // 冷代码死亡回归流程标记
    _感染已初始化: z.boolean().prefault(false), // 冷代码感染倒计时初始化标记
    _派生: z
        .object({
        楼层已展开: z.boolean().prefault(false),
        手机请求凭据: z.record(z.string().min(1).refine(k=>!['__proto__','constructor','prototype'].includes(k)),z.union([
          z.object({类型:z.string().min(1),摘要256:z.string().regex(/^[a-f0-9]{64}$/),聊天id:z.string().min(1),时间线序号:z.number().int().min(0),状态:z.enum(['完成','终止'])}).strict(),
          z.object({类型:z.string().min(1),摘要256:z.string().regex(/^[a-f0-9]{64}$/),聊天id:z.string().min(1),时间线序号:z.number().int().min(0),状态:z.enum(['认领','可重试','已写未确认']),原消息标记:z.string().min(1),原候选标记:z.string().min(1),候选摘要256:z.string().regex(/^[a-f0-9]{64}$/),楼:z.number().int().min(0),页:z.number().int().min(0)}).strict()
        ])).prefault({}),

        定时输入: z.unknown().prefault(null), // 瞬态原始载体；独立校验器显式拒绝，不因缺时刻拒掉整层普通更新
        $行军控制: z.object({
            行程: z.string(), 聊天: z.string(), 线: z.number().int().nonnegative(), 序号: z.number().int().nonnegative(), 已走分钟: z.number().nonnegative(),
            界限: z.array(z.object({ 身份: z.string(), 来源: z.string(), 原因: z.string(), 预计时刻: z.string(), 有效: z.boolean(), 已停止: z.boolean(), 已继续: z.boolean() })),
            停点: z.object({ 身份: z.string(), 界限: z.array(z.string()), 原因: z.string(), 时间: z.string(), 已停止: z.boolean(), 已继续: z.boolean(), 用户下界: z.number().int() }).nullable(),
            首继续: z.string(), 继续核验: z.object({ 代次: z.number().int(), 用户楼: z.number().int(), 停点: z.string(), 确认文本: z.string() }).nullable(),
            本段: z.object({ 身份: z.string(), 行程: z.string(), 起: z.string(), 止: z.string(), 分钟: z.number().nonnegative(), 模式: z.enum(['常行军', '急行军']), 夜休: z.boolean(), 路段: z.string(), 地点: z.string(), 继续原因: z.string(), 已结算: z.boolean(),
                停点: z.object({ 身份: z.string(), 界限: z.array(z.string()), 原因: z.string(), 时间: z.string(), 已停止: z.boolean(), 已继续: z.boolean(), 用户下界: z.number().int() }).nullable() }).nullable(),
        }).nullable().prefault(null),
        $剧情通知: z.object({
            战斗冲击结算: z.object({ 聊天: z.string(), 线: z.number().int().min(1), 楼: z.number().int().min(0), 页: z.number().int().min(0), 正文: z.string() }).nullable().prefault(null),
            序号: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).prefault(0),
            生产序号: z.record(z.string(), z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)).prefault({}),
            事件: z.array(z.object({ 身份: z.string(), 类型: z.string(), 正文: z.string(), 聊天: z.string(),
                线: z.number().int().min(1).nullable(), 源楼: z.number().int().min(-1), 源页: z.number().int().min(-1),
                事实键: z.string(), 来源已证: z.boolean().prefault(false), 已交付: z.boolean().prefault(false) })).prefault([]),
            行军: z.object({ 身份: z.string(), 类型: z.string(), 正文: z.string(), 聊天: z.string(),
                线: z.number().int().min(1).nullable(), 源楼: z.number().int().min(-1), 源页: z.number().int().min(-1),
                事实键: z.string(), 来源已证: z.boolean().prefault(false), 已交付: z.boolean().prefault(false) }).nullable().prefault(null),
            // 制作状态账（脚本区只读；按半成品 _实例ID 记账；无可靠实例身份则不记）
            制作状态: z.record(z.string(), z.object({
                线: z.number().int().min(1).nullable().prefault(null),
                已用时间: z.coerce.number().nonnegative().prefault(0),
                已推进: z.boolean().prefault(false),
                停工: z.string().prefault(''),
                停工序号: z.number().int().min(0).prefault(0),
            })).prefault({}),
            // 决战重围的周期认领（脚本区只读；周期＝线号+基准）
            决战重围: z.object({
                认领: z.string().prefault(''),
                周期: z.string().prefault(''),
            }).prefault({}),
            // 制作状态账（脚本区只读；按半成品 _实例ID 记账；无可靠实例身份则不记）
            制作状态: z.record(z.string(), z.object({
                线: z.number().int().min(1).nullable().prefault(null),
                已用时间: z.coerce.number().nonnegative().prefault(0),
                已推进: z.boolean().prefault(false),
                停工: z.string().prefault(''),
                停工序号: z.number().int().min(0).prefault(0),
            })).prefault({}),
            // 决战重围的周期认领（脚本区只读；周期＝线号+基准）
            决战重围: z.object({
                认领: z.string().prefault(''),
                周期: z.string().prefault(''),
            }).prefault({}),
        }).prefault({}),
        // 手机生成提交次序的待提交账本（脚本区只读：不在 派生可写 白名单内）——写者＝_小手机 落盘应用；
        // 消费者＝对账待提交（同楼同身份幂等重放）；清理者＝清待提交账本（同请求身份、只清该叶）。最多一笔，不含旧日志/上下文/凭据。
        手机账本待提交: z
            .union([
            z.null(),
            z.object({
                请求ID: z.string().prefault(''),
                聊天id: z.string().nullable().prefault(null),
                时间线序号: 账本线号(0),
                时间: z.string().prefault(''),
                成就: z
                    .array(z.object({
                    成就ID: z.string().prefault(''),
                    类型: z.string().prefault(''),
                    条目: z
                        .object({
                        成就类型: z.string().prefault('挑战成就'),
                        成就名称: z.string().prefault(''),
                        成就级别: z.string().prefault('颠覆的成就'),
                        真实达成条件: z.string().prefault(''),
                        模糊达成条件: z.string().prefault(''),
                        是否展示于状态栏: z.boolean().prefault(false),
                        成就描述: z.string().prefault(''),
                        附加奖励: z.string().prefault(''),
                        加成效果: z.union([
                            z.null(),
                            z.array(z.object({ 目标变量: z.string().prefault(''), 数值: z.coerce.number().prefault(0), 类型: z.string().prefault('add') })),
                        ]).prefault([]),
                        解锁时间: z.string().prefault(''),
                        达成描述: z.string().prefault(''),
                        来源: z.string().prefault('AI自动生成'),
                    })
                        .prefault({}),
                }))
                    .prefault([]),
                成就补全: z.array(z.object({ 成就ID: z.string().prefault(''), 成就描述: z.string().prefault(''), 定义: z.string().prefault('') })).prefault([]), // 定义＝生成时认领的成就定义指纹（提交时须与现状同源，防把 A 的描述补进 B 的定义）
                弹窗: z.array(z.object({ 级: z.string().prefault(''), 名: z.string().prefault(''), 身份: z.string().prefault('') })).prefault([]), // 身份＝成就ID（缺则 级|名 回退）：跨重载幂等弹窗的稳定键
                羁绊基线: z
                    .union([
                    z.null(),
                    z.object({
                        值: z.record(z.string(), z.string().prefault('')).prefault({}),
                        前值: z.record(z.string(), z.string().prefault('')).prefault({}),
                        变更: z.record(z.string(), z.object({ 前: z.string().prefault(''), 后: z.string().prefault('') })).prefault({}),
                        首次建立: z.array(z.string()).prefault([]),
                        时间: z.string().nullable().prefault(null),
                    }),
                ])
                    .prefault(null),
                相遇: z.array(z.object({ 名: z.string().optional(), 键: z.string().optional(), 时: z.string().prefault(''), 线: z.union([z.null(), z.number()]).optional() })).prefault([]),
                // 确定性冲突的稳定重判计数（脚本区只读）：键+类别 相同才累加轮次；轮次≥2 才终止并转入 手机事务冲突
                未完成项: z
                    .array(z.object({
                    键: z.string().prefault(''),
                    类别: z.enum(['成就同ID异定义', '成就描述定义已变', '羁绊同叶冲突', '羁绊并行新键', '其它']).catch('其它').prefault('其它'),
                    摘要: z.string().prefault(''), // 原定义指纹或前后值摘要（短标识：不得存密钥/提示词/正文）
                    首次判定时间: z.string().prefault(''),
                    轮次: z.coerce.number().prefault(0),
                }))
                    .prefault([]),
            }),
        ])
            .prefault(null), // 冷代码维护：该楼层已经 VARIABLE_UPDATE_ENDED 处理过（真实/已展开层面）；基线样判定依据；解析助手不写
        // 永久冲突台账（脚本区只读：不在 派生可写 白名单内）——写者＝_小手机 落实冲突判定（与台账追加/槽位释放/失败回执同一 MVU 写回）；
        // 消费者＝设置页「最近回执」与开发者查证；有界 20 条（只留最近，按键去重），不含密钥/提示词/正文。
        手机事务冲突: z
            .array(z.object({
            请求ID: z.string().prefault(''),
            键: z.string().prefault(''),
            类别: z.enum(['成就同ID异定义', '成就描述定义已变', '羁绊同叶冲突', '羁绊并行新键', '其它']).catch('其它').prefault('其它'),
            摘要: z.string().prefault(''), // 原定义指纹或前后值摘要（短标识：不得存密钥/提示词/正文）
            首次判定时间: z.string().prefault(''),
            轮次: z.coerce.number().prefault(0),
            时间线序号: 账本线号(null),
        }))
            .prefault([]),
        // 永久冲突台账的「省略记账」（脚本区只读：写者＝_小手机 落实冲突判定 的有界裁剪分支）——
        // 累计＝已去重可证的省略项个数（下界；幂等：同一身份只计一次）；未记名＝0/1 饱和标志，1 表示「存在未逐项计数的明细」，
        // 不表示精确条数（身份表满后不再逐项计数）；诊断页按「至少 N 项已省略，另有未逐项计数的明细」如实表述，不宣称明细仍在。
        手机事务冲突省略: z
            .object({
            累计: z.coerce.number().prefault(0),
            未记名: z.coerce.number().prefault(0), // 0/1 饱和标志：存在未逐项计数的明细（旧存档里的更大值按「非 0 即存在」读）
            最近数: z.coerce.number().prefault(0), // 最近一次裁剪新移出台账的条数（不保证是该批中最新者）
            最近摘要: z.string().prefault(''), // 最近可核裁剪摘要：最近一次「有新增可核项」的裁剪摘要（仅溢出裁剪时不更新，值可能滞后于最新一轮裁剪）；类别·键 短标识，不含正文/密钥/提示词
            最早时间: z.string().prefault(''), // 已省略项（可证部分）的最早判定时间
            最晚时间: z.string().prefault(''),
            已记: z.array(z.string()).prefault([]), // 身份哈希（有界）：仅用于「同一明细不重复计数」
        })
            .prefault({}),
        开局确认: z.boolean().prefault(false), // 前端确认时置 true（瞬态）；开局初始化脚本展开后消费复位
        开局初始化结果: z
            .object({
            成功: z.boolean(),
            失败原因: z.string().nullable().prefault(null),
        })
            .nullable()
            .prefault(null), // 开局初始化脚本写入（瞬态）：成功/失败回执，前端读取后展示
        日志游标: z.coerce.number().prefault(0), // 解析助手可写：消费 物品操作日志 后置为已消费最大序号；冷代码读取并按 序号≤游标 清理已消费日志
        日志序号: z.coerce.number().prefault(0), // 冷代码维护：物品操作日志自增序号（AI 只读）
        结果回执ID: z.record(z.string(), z.string().prefault('')).prefault({}), // 冷代码写入（瞬态）：13 类结果各自最近一次非空写入的唯一身份，供状态栏按事件身份提示去重（同文的新 ID 仍提示、同 ID 的重复快照不提示）；AI 只读、不进 派生可写 白名单
        叙事回执: z
            .array(z.object({
            待办ID: z.string().prefault(''),
            操作: z.string().prefault(''),
            物品名: z.string().prefault(''),
            数量: z.coerce.number().nullable().prefault(null),
            部位: z.string().nullable().prefault(null),
            目标角色: z.preprocess((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()), z.coerce.string().nullable().prefault(null)), // 同伴用药的归属回执：与 使用待办/使用请求 同名字段逐字一致（留空=主角自用）
            药品持有者: z.preprocess((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()), z.coerce.string().nullable().prefault(null)), // 同伴用药：药品从该角色的 角色背包 扣除（与 目标角色 同口径）；只填一项按无效请求处理
            状态: z.enum(['已描写', '未描写', '无法描写']).catch('未描写').prefault('未描写'),
            原因: z.string().prefault(''),
        }))
            .prefault([]), // 解析助手写入（瞬态）：确认待办已由叙事描写后回执；脚本/前端按此清待办或提示（叙事确认型闭环）
        // 脚本所有（冷代码维护；_派生 非白名单键＝AI 只读）：本轮可证的敌人遭遇/死亡事件台账
        敌人遭遇证据: z
            .array(z.object({
            事件ID: z.string().prefault(''),
            聊天: z.string().prefault(''), // 已核聊天标识（铸造时写入；事件身份的一部分）
            楼页: z.string().prefault(''), // 已核楼页身份＝末非系统楼号#滑页（铸造时写入；事件身份的一部分）
            敌ID: z.string().prefault(''),
            敌人名称: z.string().prefault(''),
            类型: z.enum(['遭遇', '死亡']).optional().catch(undefined),
            时间线序号: z.union([z.null(), z.number()]).optional().catch(undefined),
            事实时刻: z.string().prefault(''),
            地点: z.string().prefault(''),
            写入时刻: z.string().prefault(''),
        }))
            .prefault([]),
        // 脚本所有（冷代码铸造阶段写入、随数据持久化）：本轮「已走过铸造阶段」的证明；手机消费证据前逐项核对
        敌人证据铸造轮: z
            .object({
            轮次: z.coerce.number().catch(0).prefault(0),
            聊天: z.string().prefault(''),
            楼页: z.string().prefault(''),
            线: z.union([z.null(), z.number()]).optional().catch(undefined),
            时刻: z.string().prefault(''),
            敌表指纹: z.string().prefault(''),
            实例: z.string().prefault(''), // 铸造实例短号（热替换后旧标记不得复用）
            证据签名: z.string().prefault(''), // 铸造完成时的证据输入签名（敌表+目击记录+遭遇台账+线+时刻）
        })
            .optional()
            .catch(undefined),
        敌人遭遇证据省略: z.object({ 累计: z.coerce.number().prefault(0), 最近: z.string().prefault(''), 已裁指纹: z.array(z.string()).prefault([]) }).optional().catch(undefined),
        敌人遭遇证据未采纳: z.object({ 原因: z.string().prefault(''), 时间: z.string().prefault('') }).optional().catch(undefined),
        主角目击记录: z
            .array(z.object({
            对象: z.string().prefault(''), // 角色|敌人|物品|人物接触（接触申报复用记录；名称为[类型,精确键]的JSON；值为接触JSON）
            名称: z.string().prefault(''),
            值: z.string().prefault(''),
            时间: z.string().prefault(''),
            来源: z.enum(['目击', '坦白', '小手机']).optional().catch(undefined),
            置信度: z.enum(['确认', '推测']).optional().catch(undefined),
            // 脚本维护（isReadonlyPath 只读）：解析助手不申报/不覆盖；元素改写与整块数组写回都会被剥离
            证据ID: z.string().optional().catch(undefined), // 记录稳定身份（脚本造、持久、复入不重铸）
            证据时间线序号: z.union([z.null(), z.number()]).optional().catch(undefined), // 来源时间线序号；未知=null（不 prefault 当前线）
            证据记录时刻: z.string().optional().catch(undefined), // 脚本侧世界时刻（实际获知/记录时）；未知则不写
        }))
            .prefault([]), // 解析助手写入（防全知）：主角已知信息四元组；小手机 已知信息摘要 聚合读取；前端只读不改
        已知信息摘要: z.string().prefault(''), // 小手机综合模块 派生：紧凑聚合已知信息（仅第三API提示词注入，不进主叙事上下文，控 token）
        时间线状态: z
            .object({
            当前序号: 严格线号.prefault(1), // 脚本写入：非法/显式 null＝未知（不回落 1，不用 coerce 造假号）；键缺失仍按既有默认 1
            已抹除序号: 严格线号.nullable().prefault(null),
            回归锚点时间: z.string().nullable().prefault(null),
            上次死亡时间: z.string().nullable().prefault(null),
        })
            .nullable()
            .prefault(null), // 存读档脚本写入：死亡回归时间线编号，供叙事AI锚定当前轮回
        温差: z.coerce.number().prefault(0),
        剧情阶段: z.string().prefault(''),
        健康区间: z.string().prefault(''),
        精神区间: z.string().prefault(''),
        生理周期阶段: z.string().nullable().prefault(null),
        营养状态: z.string().prefault(''),
        健康缺失原因: z.array(z.string()).prefault([]),
        疾病架势惩罚合计: z.coerce.number().prefault(0),
        架势上限: z.coerce.number().prefault(8),
        能量上限: z.coerce.number().prefault(3000),
        水分上限: z.coerce.number().prefault(3000),
        精神上限: z.coerce.number().prefault(100), // 冷代码派生：基础 100 + 成就加成（精神上限，末世情书 +10），供前端/解析助手参考
        负重上限: z.coerce.number().prefault(20),
        负重: z.coerce.number().prefault(0),
        超重惩罚: z.coerce.number().prefault(0),
        生理周期修正: z.coerce.number().prefault(0),
        响度: z.string().prefault(''),
        加成聚合: z.record(z.string(), z.any()).prefault({}),
        已解锁成就列表: z.array(z.string()).prefault([]),
        未解锁成就列表: z.array(z.string()).prefault([]), // 冷代码派生：小手机成就分页——未解锁成就 ID；引导成就未达激活时间（含 null）恒隐藏不进入，到达激活时间后进入（未解锁即显示 名称/模糊达成条件/附加奖励）
        状态栏成就列表: z.array(z.string()).prefault([]), // 冷代码派生：到达激活时间且未解锁的引导成就 ID（按激活时间排序），供状态栏展示 名称/模糊达成条件/附加奖励；解锁后移除；挑战/隐藏恒不进入
        可安全跳跃至: z.string().nullable().prefault(null),
        限制因素: z.array(z.any()).prefault([]),
        最小限制因素: z.string().prefault(''),
        跳跃打断原因: z.string().nullable().prefault(null),
        预计消耗能量: z.coerce.number().prefault(0),
        预计消耗水分: z.coerce.number().prefault(0),
        预计消耗食物量: z.coerce.number().prefault(0),
        预计睡眠时间: z.coerce.number().prefault(0),
        暴露等级: z.string().prefault('高暴露'),
        暴露超时: z.boolean().prefault(false),
        战斗中: 宽松布尔(false),
        潜行中: 宽松布尔(false),
        可安全长休: z.boolean().prefault(false),
        环境音基准: z.string().prefault(''),
        跳跃补给: z.strictObject({
          食物分钟: z.number().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
          饮水分钟: z.number().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
        }).optional(),
        同行睡眠分钟: z.record(z.string(), z.coerce.number().finite().nonnegative()).optional(),
      本轮睡眠: z.strictObject({ 开始: z.string().optional(), 结束: z.string().optional(), 保持清醒: z.boolean().optional() }).optional(),
        长休结果: z.string().prefault(''), // 存读档脚本写入（瞬态）：长休尝试的成功/失败回执（成功…｜未完成（原因））；状态栏按 结果回执ID 去重提示，主叙事按 结果提示行 衔接正文
        决战重围待触发: z.boolean().prefault(false), // 冷代码派生（瞬态）：决战中回归后距检查点满 10 小时置 true，AI 叙事消费后复位
        决战重围已消费: z.boolean().prefault(false), // 冷代码派生（瞬态）：决战重围待触发 已被 AI 消费的标记（防重复触发）
        决战重围已消费基准: z.string().nullable().prefault(null), // 冷代码维护（脚本区只读）：已消费对应的决战重围基准；空串=新回归周期尚未消费，null=旧档缺新记账
        回归标记楼层索引: z.preprocess(v => { const n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v.trim()) : null); return Number.isSafeInteger(n) && n >= 0 ? n : null; }, z.number().nullable()), // 存读档脚本写入：【存档点（过去）】系统楼层插入后的楼层索引（防重复结算守卫2 的锚点），解析助手不维护
        // 同轮完整顺序：AI 可写的步骤数组；缺省/空数组=沿用旧固定处理次序（旧单槽与序列共用同一批处理器）
        操作序列: z
            .preprocess(规整操作序列, z.union([z.array(z.union([操作序列项Schema, 操作序列拒绝Schema])), 操作序列拒绝Schema]).prefault([])),
        // 同轮完整顺序：脚本写入（AI 只读）——最近一笔已处理序列的逐步结果（覆盖式，不占用物品操作日志 8 条显示窗）
        // 同轮顺序：脚本写入（AI 只读）——最近一次请求的逐项事实（每项实际成功/失败与数量）
        逐项回执: z.array(z.object({ 请求键: z.string().prefault(''), 物品名: z.string().prefault(''), 数量: z.union([z.null(), z.coerce.number()]).prefault(null), 结果: z.string().prefault(''), 原因: z.string().prefault('') })).prefault([]),
        操作序列结果: z
            .union([
            z.null(),
            z.object({
                批次: z.string().prefault(''),
                时间: z.string().nullable().prefault(null),
                已反馈: z.boolean().prefault(false),
                已拒绝: z.boolean().prefault(false),
                原因: z.array(z.string()).prefault([]),
                步骤: z
                    .array(z.object({
                    身份: z.string().prefault(''),
                    序号: z.coerce.number().prefault(0),
                    操作类型: z.string().prefault(''),
                    判定: z.string().prefault(''),
                    逐项: z.array(z.object({ 请求键: z.string().prefault(''), 物品名: z.string().prefault(''), 数量: z.union([z.null(), z.coerce.number()]).prefault(null), 结果: z.string().prefault(''), 原因: z.string().prefault('') })).prefault([]),
                    结果: z.array(z.object({ 键: z.string().prefault(''), 值: z.union([z.null(), z.string(), z.record(z.string(), z.unknown())]).prefault(null), 回执ID: z.string().nullable().prefault(null) })).prefault([]),
                    日志: z.array(z.object({ 序号: z.coerce.number().prefault(0), 操作: z.string().prefault(''), 物品名: z.string().prefault(''), 数量: z.union([z.null(), z.coerce.number()]).prefault(null), 目标: z.string().nullable().prefault(null), 结果: z.string().prefault('') })).prefault([]),
                    异常: z.string().nullable().prefault(null),
                }))
                    .prefault([]),
            }),
        ])
            .prefault(null),
        生火请求: 定义_生火请求.nullable().prefault(null), // AI 可写（瞬态）：生火时声明点火生火物与投入燃料；冷代码结算后按 生火结果 反馈并清空
        生火结果: z.string().prefault(''), // 冷代码写入（瞬态）：最近一次生火结果（成功|缺少生火物|生火物数量不足|生火物类型不符|缺少燃料），供叙事反馈；下次请求覆盖
        装备请求: 定义_装备请求.nullable().prefault(null), // 状态栏/解析助手可写（瞬态）：装备或卸下服装/装备/口罩，冷代码立即结算后清空（状态栏即时操作，不依赖叙事）
        装备结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|物品不存在|非可装备物品|槽位无效|未装备；前端与叙事读取
        饮食请求: 定义_饮食请求.nullable().prefault(null), // 解析助手可写（瞬态）：食用=叙事确认型（状态栏只写 使用待办，禁止状态栏直接写本字段——防与解析助手循环扣除）；饮水=纯叙事途径；冷代码立即结算（扣物品+补能量/水分+过期致病判定）后清空
        营养补记申报: z.array(z.object({ 餐次ID: z.string(), 发生时间: z.string(), 食物名: z.string(), 覆盖营养: z.array(z.enum(['蛋白质', '碳水', '脂肪', '维生素', '水分'])) })).prefault([]),
        已结餐次: z.array(z.object({ 餐次ID: z.string(), 时间线序号: z.number().int().positive(), 发生时间: z.string(), 食物名: z.string(), 数量: z.number().positive(), 覆盖营养: z.array(z.enum(['蛋白质', '碳水', '脂肪', '维生素', '水分'])).prefault([]), 待补营养: z.boolean().prefault(false) })).prefault([]),
        饮食结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|物品不存在|数量不足|非食物类；过期致病会同步登记疾病，AI 后续叙事化
        使用待办: z
            .array(z.object({
            操作: z.enum(['食用', '使用']).catch('食用'),
            物品名: z.coerce.string().prefault(''),
            数量: 宽松数(1),
            实例ID: 引用实例ID, // 点选引用（模型可写，逐字回抄）
            部位: z.string().nullable().prefault(null), // 使用=药物适用部位（自由字符串，同 药物专属.使用部位）；食用省略
            目标角色: z.preprocess((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()), z.coerce.string().nullable().prefault(null)), // 同伴用药：效果作用于该角色（角色.重要角色/路人角色 中的角色名；填「主角」=主角自身）；与 药品持有者 必须同时填写或同时省略
            药品持有者: z.preprocess((v) => (v == null || String(v).trim() === '' ? null : String(v).trim()), z.coerce.string().nullable().prefault(null)), // 同伴用药：药品从该角色的 角色背包 扣除（与 目标角色 同口径）；只填一项按无效请求处理
        }))
            .prefault([]), // 状态栏标记（瞬态，冷代码不结算）：食用/使用=叙事确认型——状态栏写入时已注入叙事指令，解析助手读上下文合并相同请求后转 饮食请求/使用请求 结算并清空；冷代码每次结算机械合并同操作+同物品名+同部位条目，并在结算成功后自动扣减对应条目（防循环扣除兜底）
        生火待办: z
            .object({
            生火物: z.string().nullable().prefault(null),
            燃料: z.array(z.object({ 物品名: z.string(), 数量: 宽松数(1) })).prefault([]),
        })
            .nullable()
            .prefault(null), // 状态栏标记（瞬态，冷代码不结算）：玩家在状态栏选定生火物+燃料后写入；对话时解析助手读取、叙事确认后转为 生火请求 并清空待办
        移动取消代次: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).prefault(0),
        移动最近消费ID: z.string().prefault(''),
        移动许可: z.object({
            请求ID: z.string().min(1), 取消代次: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
            聊天id: z.string().min(1), 时间线序号: z.number().int().nonnegative(), 来源: z.enum(['地图', '叙事']),
            起点节点ID: z.string().min(1), 签发楼号: z.number().int().nonnegative(), 签发页号: z.number().int().nonnegative(),
            几何: z.object({ 路线ID: z.string().nullable(), 终点节点ID: z.string().nullable(), 移动分钟: z.number().nullable(),
                规划节点链: z.array(z.string()), 行军模式: z.enum(['常行军', '急行军']) }).nullable(),
        }).nullable().prefault(null),
        路线待办: z
            .object({
            请求ID: z.string().prefault(''), 取消代次: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).prefault(0),
            路线ID: z.string().prefault(''), // 预定义路线（安全区整条/危险区相邻路段）；自由移动置 ''
            终点节点ID: z.string().nullable().prefault(null), // 自由移动：终点节点（路线ID 置 '' 时必填）
            移动分钟: z.coerce.number().nullable().prefault(null), // 自由移动：单次移动分钟（≤12 小时）
            行军模式: z.enum(['常行军', '急行军']).catch('常行军').prefault('常行军'), // 近义写法（快速行军/急行军模式）不拒整条
            规划节点链: z.array(z.string()).prefault([]), // 规划路线：完整节点链（起点=当前节点、终点=目的地）；空数组=旧的自由移动/预定义路线形式
        })
            .nullable()
            .prefault(null), // 状态栏标记（瞬态，冷代码不结算）：玩家在状态栏选定规划路线后写入；对话时解析助手读取、叙事确认后转为 移动请求 并清空待办
        火堆燃料: z
            .array(z.object({
            物品名: z.string(),
            数量: 宽松数(1),
            可燃烧时间: 宽松数(0),
            物品质量: 宽松数(0),
        }))
            .nullable()
            .prefault(null), // 冷代码维护：已投入火堆的燃料（脱离背包、不可回收）；其重量仍计入负重（燃烧期间负重不变），火灭后随消耗释放
        篝火剩余分钟: z.coerce.number().prefault(0), // 冷代码维护：当前篝火剩余燃烧时间（分钟），归零自动移除附加环境"篝火"条目并清空火堆燃料
        今日天气基准: z
            .object({
            日期: z.string(),
            星期: z.string(),
            主天气: z.string(),
            附加天气: z.array(z.string()),
            最高温: 宽松数(0),
            最低温: 宽松数(0),
        })
            .nullable()
            .prefault(null), // 冷代码派生：按 顶层.时间 日期查内嵌天气基准表（静态数据，AI 不可见）；表外日期 null → AI 按通用规则生成天气/气温
        跳跃寒冷提醒: z.preprocess(v => (v === null ? '' : v), z.string().prefault('')), // 冷代码跳跃结算后写入：温差 < 0 时写提醒文案（含篝火燃烧状态），否则为空；主叙事在跳跃叙事中侧面提醒（不终止跳跃），下次跳跃覆盖。历史存档已持久化过 null，按空串归一（严格声明会让该轮全部变量更新命令被拒）
        回归记忆提示: z.string().prefault(''), // 死亡回归结算写入：存档时记录的楼层场景摘要 + 最近死亡记录，注入 stat_data 上下文供主叙事 AI 衔接主角记忆；主叙事可读，冷代码/解析助手不维护
        // ===== 状态栏物品栏交互（第一期） =====
        物品操作日志: z
            .array(z.object({
            时间: z.string().prefault(''),
            操作: z.string().prefault(''), // 充电开始|充电停止|充电完成|丢弃|拆分|食用|饮水|使用|设备开启|设备关闭|换电池|装备|卸下|生火|制作开始|制作标记|制作取消|制作完成|储藏存入|储藏取回|赠予
            物品名: z.string().prefault(''),
            数量: z.coerce.number().nullable().prefault(null),
            目标: z.string().nullable().prefault(null),
            结果: z.string().prefault(''),
            序号: z.coerce.number().prefault(0), // 冷代码自增；解析助手只消费 序号>顶层._派生.日志游标 的条目
            码: z.string().prefault(''), // 结果码（成功|数量不足|物品不存在|…，与 结果 文案分离）
        }))
            .prefault([]), // 冷代码逐条追加（瞬态）：所有即时物品操作的结果汇报，供解析助手/主叙事 AI 下一轮叙事化；解析助手消费后清空
        充电请求: 定义_充电请求.nullable().prefault(null), // 状态栏可写（瞬态）：开始/停止充电；冷代码置 主角.充电中/充电目标/充电来源 与选中充电宝身份后按分钟结算（充电宝慢充+1%/快充+2%，自身扣电；选中宝优先、耗尽后接力；充满/全空/目标消失自动停）
        充电结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|无可用充电宝|目标不存在|目标电量已满|定位已过期|定位非法|无法确认选中充电宝
        丢弃请求: 定义_丢弃请求.nullable().prefault(null), // 状态栏可写（瞬态）：丢弃背包物品（不可撤销）；装备槽/服装槽先卸下；半成品不可丢弃
        丢弃结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|物品不存在|数量不足|数量非法|制作中物品不可丢弃|已装备物品请先卸下
        拆分请求: 定义_拆分请求.nullable().prefault(null), // 状态栏可写（瞬态）：堆叠物品拆分出指定数量为新条目（同名异物并存）
        拆分结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|物品不存在|非堆叠物品|非背包物品|数量非法
        // ===== 状态栏物品栏交互（第三期：储藏点/赠予，叙事确认型） =====
        储藏点待办: z
            .object({
            操作: z.preprocess((v) => { const t = String(v == null ? '' : v).trim(); if (['存入', '存', '储存', '存放', '放下', '存储'].includes(t))
                return '存入'; if (['取回', '取出', '拿回', '取', '领取', '带走'].includes(t))
                return '取回'; return v; }, z.enum(['存入', '取回', '未知']).catch('未知')), // 未知值走冷代码"未知操作"失败出口，绝不默认存入（存入=物品挪出背包）
            储藏点名: z.string(),
            物品: z
                .array(z.object({ 物品名: z.string(), 数量: z.coerce.number().prefault(1), 序号: 操作序号, 实例ID: 引用实例ID }))
                .prefault([]),
        })
            .nullable()
            .prefault(null), // 状态栏/解析助手标记（瞬态，冷代码不结算）：解析助手读取、叙事确认后转 储藏点请求 并清空待办
        储藏点请求: 定义_储藏点请求.nullable().prefault(null), // 解析助手可写（瞬态）：存入=主角背包物品移入 地图系统.储藏点[该点].物品栏（不占负重）；取回=移回背包（必须回到储藏点所在节点）
        储藏点结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|物品不存在|数量不足|数量非法|物品重复|已装备物品请先卸下|制作中物品不可存储|储藏点不存在|不在该储藏点|名称已存在于其他地点|储藏点已空|储藏点格式异常
        赠予待办: 定义_赠予请求.nullable().prefault(null), // 叙事确认后填写赠予请求并清空待办
        赠予请求: 定义_赠予请求.nullable().prefault(null), // 解析助手可写（瞬态）：从交出方背包移至接收方背包
        赠予结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|同伴不存在|物品不存在|数量不足|数量非法|物品重复|已装备物品请先卸下|制作中物品不可赠予|目标背包格式异常
        // ===== 路径系统（冷代码派生，AI 只读；移动请求为 AI 可写瞬态） =====
        当前时段: z.enum(['上半天', '下半天', '晚上']).catch('上半天').prefault('上半天'), // 一天三段：06:00-12:00 / 12:00-18:00 / 18:00-次日06:00（冷代码按当前时间派生）
        下一时段边界: z.string().prefault(''), // 冷代码派生：当前时段的下一个边界时刻（上半天→当天12:00 / 下半天→当天18:00 / 晚上→次日06:00），供旅途推进跳跃的目标时间上限
        移动状态: z
            .object({
            路线ID: z.string().nullable().prefault(null), // 预定义路线ID；自由移动=null（冷代码/前端一致）
            路线名: z.string(),
            目标节点ID: z.string(),
            目标节点名: z.string(),
            途经节点链: z.array(z.string()).prefault([]),
            各段时间: z.array(z.coerce.number()).prefault([]),
            总时间: 宽松数(0),
            剩余分钟: 宽松数(0),
            开始时间: z.string(),
            $确认后接续: z.boolean().prefault(false),
            行军模式: z.enum(['常行军', '急行军']).prefault('常行军'),
        })
            .nullable()
            .prefault(null), // 冷代码维护：地图系统.移动状态 的只读镜像（解析助手/叙事读取赶路状态；权威状态在 地图系统.移动状态）
        移动请求: z
            .object({
            等效步行分钟: z.coerce.number().finite().nonnegative().nullish().catch(null),
            请求ID: z.string().prefault(''), 取消代次: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).prefault(0),
            路线ID: z.string().nullable().prefault(null), // 预定义路线ID；自由移动=null（冷代码/前端一致）
            终点节点ID: z.string().nullable().prefault(null), // 自由移动：终点节点（起点恒为当前节点；路线ID 置 null 时必填）
            移动分钟: z.coerce.number().nullable().prefault(null), // 自由移动：单次移动分钟（≤12 小时，冷代码校验）
            规划节点链: z.array(z.string()).prefault([]), // 规划路线：完整节点链（起点=当前节点）；非空即走逐段权威校验分支（不信任 移动分钟）
            行军模式: z.enum(['常行军', '急行军']).catch('常行军').prefault('常行军'), // 常行军=白天赶路晚睡12h；急行军=24h 持续推进
        })
            .nullable()
            .prefault(null), // AI 可写（瞬态）：路线ID=预定义路线/路段；或 终点节点ID+移动分钟 自由移动；冷代码校验后写入移动状态或直接结算（危险区路段）
        移动结果: z
            .object({
            成功: z.boolean(),
            到达节点ID: z.string().nullable().prefault(null),
            到达节点名: z.string().nullable().prefault(null),
            实际耗时: z.coerce.number().prefault(0),
            失败原因: z.string().nullable().prefault(null),
            未达终点: z.boolean().prefault(false), // 到达的是停靠节点（前方危险段待确认）而非最终目的地
            通过路段: z
                .object({ 起点: z.string().prefault(''), 终点: z.string().prefault(''), 路段ID: z.string().prefault('') })
                .nullable()
                .prefault(null), // 逐段确认通过危险段时写入（仅中途通过；最终抵达与停靠不写）
            规划失效: z.string().nullable().prefault(null), // 本次到达/停下的同时，原规划后续段的失效原因（非空＝尚未到规划终点、需重新规划）
        })
            .nullable()
            .prefault(null), // 冷代码结算后写入（瞬态）：到达成功或校验失败，供 AI 叙事下一轮引用
        // ===== 物品机制扩展（能源/效果/遮蔽/制作） =====
        设备开关请求: 定义_设备开关请求.nullable().prefault(null), // AI 可写（瞬态）：开启/关闭耗能设备、更换电池；冷代码结算后写 设备状态结果
        设备状态结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|物品不存在|不在装备槽|非耗能设备|开启中|未开启|非外接电池设备|无适配电池|电池电量耗尽
        创伤救治请求: z.object({ 目标角色: z.string().trim().min(1), 部位: 严格部位枚举, 方式: z.enum(['截肢', '铜剂救治']) }).nullable().catch(null).prefault(null),
        使用请求: 定义_使用请求.nullable().prefault(null), // 解析助手可写（瞬态）：叙事确认后合并 使用待办 转本请求（状态栏只写 使用待办，禁止直接写——防与解析助手循环扣除）；冷代码扣数量/次数+追加效果+按部位判定治疗
        使用结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|成功（暂时抑制）|使用无效（无匹配疾病）|物品不存在|数量不足|无可生效效果；同伴用药（目标角色/药品持有者 非「主角」）在文末追加「目标：X／持有者：Y」归属
        洗澡请求: 定义_洗澡请求.nullable().prefault(null), // 解析助手可写（瞬态）：本轮叙事完成一次洗澡时申报；冷代码按冷却（12 小时）结算 健康 +2 并更新 最后洗澡时间，消费即置 null
        洗澡结果: z.string().prefault(''), // 冷代码写入（瞬态）：成功|冷却中|健康已满|忙碌中（战斗中/睡眠中/休息中）
        最后洗澡时间: z.string().nullable().prefault(null), // 冷代码维护：上次成功洗澡的时刻，冷却判定依据（每 12 小时可洗一次）
        制作请求: 定义_制作请求.nullable().prefault(null), // AI 可写（瞬态）：发起制作/取消；冷代码校验材料/工具/环境后生成半成品（制作专属）或移除（开始即标记"是否在制作=true"）
        制作标记请求: 定义_制作标记请求.nullable().prefault(null), // 状态栏可写（瞬态）：选中半成品标记"正在制作"（开始计时）/取消标记（暂停）；冷代码校验唯一性并写 制作结果
        制作待办: z
            .object({
            物品名: z.string(),
            规划分钟: z.coerce.number().prefault(0),
        })
            .nullable()
            .prefault(null), // 状态栏标记（瞬态，冷代码不结算）：规划制作=叙事确认型——解析助手读取、叙事进行一轮时间跳跃描写或打断后转 制作请求 推进并清空（同 生火待办 口径）
        制作结果: z
            .object({
            成功: z.boolean(),
            物品名: z.string().nullable().prefault(null),
            失败原因: z.string().nullable().prefault(null),
        })
            .nullable()
            .prefault(null), // 冷代码写入（瞬态）：开始/完成/取消/失败反馈
        遮蔽状态: z
            .object({
            防雨: z.boolean().prefault(false),
            防风: z.boolean().prefault(false),
            手持: z.boolean().prefault(false),
            物品名: z.string().nullable().prefault(null),
        })
            .nullable()
            .prefault(null), // 冷代码派生：当前生效的遮蔽物（装备槽/服装槽中 遮蔽专属），供解析助手判定淋雨登记与温差修正
        效果加成聚合: z.record(z.string(), z.any()).prefault({}), // 冷代码派生：主角.效果状态 按目标变量聚合 {目标: {add, percent}}，供各结算点与前端参考
        光源可用: 宽松布尔(false), // 冷代码派生：AI 维护值 或 开启的照明设备（手电筒/头灯）→ true；夜间无设备且无其他光源为 false
        // ===== 战斗与敌人派生（冷代码唯一写入；AI 只读） =====
        存在敌人: z.boolean().prefault(false), // 冷代码派生：人类敌人（生命状态=存活/感染转化，与战斗页主列表口径一致）任一 或 感染者敌人任一存在；状态栏默认页判定依据
        敌人数: z.coerce.number().prefault(0), // 冷代码派生：存活敌军计数（人类存活+感染转化 + 感染者全部）；0 ⟺ 存在敌人=false（同口径）
        默认页: z.enum(['健康', '战斗']).catch('健康').prefault('健康'), // 冷代码派生：= 存在敌人 ? 战斗 : 健康；状态栏打开页直接读取（无敌人默认健康页，有敌人默认战斗页）
        最近敌人距离: z.coerce.number().nullable().prefault(null), // 冷代码派生：敌人表（人类+感染者）与 潜行与索敌状态.最近感染者距离 两源合并的最小值；无数据源 → null；状态栏「距离」展示
        最近敌人方向: z.string().nullable().prefault(null), // 冷代码派生：最近敌人距离 对应方位；无/未确定 → null
        技能冷却已过: z
            .record(z.string().describe('敌人唯一ID'), z.record(z.string().describe('技能名'), z.coerce.number().prefault(0)))
            .prefault({}), // 冷代码派生：距上次使用技能的秒数（now − 技能使用记录）；状态栏展示「距上次使用 X」，不展示剩余冷却（防剧透）
        // ===== 灾殃技能范围（冷代码派生：内置表 + 天气动态修正；仅供解析助手/AI 参考——范围数值/距内判定不进入状态栏与叙事正文，防剧透） =====
        // 技能波及游标（冷代码维护）：'敌人ID|技能名' → 已施加波及的 技能使用记录 时刻（同一发不重复施加；防重roll/多轮）
        技能波及游标: z.record(z.string(), z.string().prefault('')).prefault({}),
        开局架势已置满: z.boolean().prefault(false), // 冷代码派生：开局已完成置满（一次性），置满后不再回满
        // 技能波及结果（冷代码维护）：'敌人ID|技能名' → 该发技能的实际落点（解析助手/叙事只读；用于「叙事写过什么」与「数值扣了什么」对齐）
        技能波及结果: z
            .record(z.string().describe('敌人唯一ID|技能名'), z.object({
            时刻: z.string().prefault(''),
            敌人: z.string().prefault(''),
            技能: z.string().prefault(''),
            是否被阻拦: z.boolean().prefault(false), // 解析助手申报的本发技能被完全阻拦（无人受冲击）
            范围内: z.array(z.object({ 生物: z.string(), 距离: z.number(), 档位: z.number().int().min(0).nullable(), 范围说明: z.string() })).prefault([]), // 几何范围不等于受伤
            实际受击: z.array(z.string()).prefault([]), // 仅真实受击冲击链确认的生物，几何范围不自动填入
            未波及: z.array(z.string()).prefault([]), // 范围内已明确排除者，本发不施加冲击
            未匹配: z.array(z.string()).prefault([]), // 技能阻拦记录.未波及 里写错/不在范围内的名字（回报解析助手自查）
            无法定位: z.array(z.string()).prefault([]), // 方位或距离无效、无法定位而排除出本发判定的生物
            未判定: z.string().prefault(''), // 整发不判定的原因（如灾殃自身方位/距离无效）
            判定未生效: z.string().prefault(''), // 技能阻拦记录 未生效的原因（缺判定时间/时刻不一致）
        }))
            .prefault({}),
        灾殃技能范围: z
            .record(z.string().describe('敌人唯一ID'), z.object({
            名称: z.string().prefault(''),
            距离: z.coerce.number().prefault(0),
            波及口径: z.string().prefault(''), // 冷代码派生：波及=范围内候选（非必定命中）；实际是否命中由当轮叙事与 技能阻拦记录 判定
            技能: z
                .record(z.string().describe('技能名'), z.object({
                类型: z.string().prefault(''), // 半径|射程|投掷|近战|计时|半径分档
                数值: z.union([z.coerce.number(), z.array(z.coerce.number())]).nullable().prefault(null), // 半径分档=分档数组；近战/计时=null
                持续秒: z.coerce.number().nullable().prefault(null),
                冷却秒: z.coerce.number().nullable().prefault(null),
                距内: z.boolean().nullable().prefault(null), // 半径/射程/投掷型：主角距离 <= 数值
                距内档: z.coerce.number().nullable().prefault(null), // 半径分档型：命中档位（0=最近档；-1=超出全部档）
                // 波及：技能范围内**所有生物**（主角/人类敌人/感染者敌人，含其他灾殃）——按 距离+26向方位 公式化判定
                波及: z
                    .array(z.object({
                    类型: z.string().prefault(''), // 主角|人类敌人|感染者敌人
                    名称: z.string().prefault(''),
                    标识: z.string().prefault(''), // 敌人唯一ID（主角=''）
                    距离: z.coerce.number().prefault(0), // 该生物到本灾殃的距离（米，主角坐标系内欧氏距离）
                    方位: z.string().prefault(''), // 本灾殃看该生物的水平方位（原地|前|后|左|右|前左|前右|后左|后右）
                    档位: z.coerce.number().nullable().prefault(null), // 半径分档型命中档（0=最近档）
                    冲击: z.coerce.number().prefault(0), // 冷代码按落档折算的冲击（四档 35/25/12/5）
                }))
                    .prefault([]),
                波及数: z.coerce.number().prefault(0),
                说明: z.string().prefault(''),
            }))
                .prefault({}),
        }))
            .prefault({}),
        // ===== 数值历史（冷代码 记史 滚动窗口：每对象 40 条；角色宿主 20 条） =====
        数值历史: z.array(历史条目Schema).prefault([]),
        // ===== 同伴战斗袭击（[解析助手申报] 每轮：同伴名->{目标敌人ID, 冲击}；口径=同敌人冲击：每10点扣1架势；
        // 冷代码合并进目标敌人冲击并清空；来源并入 敌人架势历史 因素（如「受击（伙伴·云雀）」） =====
        同伴战斗袭击: z
            .record(z.string().describe('同伴名'), z.object({
            目标: z.string().describe('敌人唯一ID'),
            冲击: z.coerce.number().prefault(0),
            动作: z.string().prefault(''),
        }))
            .nullable()
            .prefault(null),
        // ===== 第三API 内容生成通道（小手机综合模块消费/写入；请求驱动，处理即置 null 防重复触发） =====
        第三API请求: z
            .object({
            类型: z.string(), // 支持类型见小手机（日志条目|照片条目|人设摘要|成就条目|补全描述|解锁图鉴…）
            输入: z.record(z.string(), z.any()).prefault({}),
            请求时间: z.string().nullable().prefault(null),
            请求ID: z.string().nullable().prefault(null), // 触发方生成的稳定去重键（自动更新/重试复用；小手机写回去重键依据）
        })
            .nullable()
            .prefault(null),
        第三API回执: z
            .object({
            请求ID: z.string().prefault(''), // 生成请求稳定身份（可选，旧回执无此键）
            成功: z.boolean(),
            类型: z.string(),
            摘要: z.string(),
            失败原因: z.string().nullable().prefault(null),
        })
            .nullable()
            .prefault(null), // 小手机写入（瞬态）：生成结果回执，供前端/叙事读取；下次请求前覆盖
        // ===== 拍照请求（叙事/解析助手触发：小手机模块调用第三API生成照片并写入相册，处理后置 null；前端快门仍直接调 第三API生成） =====
        拍照请求: z
            // 容错：解析助手可能把对象值写成 JSON 字符串（value:"{...}"），preprocess 解析回对象；无法解析→null（不整条拒绝更新）
            .preprocess((v) => {
            if (typeof v === 'string' && String(v).trim()) {
                try {
                    const o = JSON.parse(String(v));
                    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
                }
                catch {
                    return null;
                }
            }
            return v;
        }, z.object({
            地点: z.string().prefault(''),
            画面提示: z.string().nullable().prefault(null),
            请求时间: z.string().nullable().prefault(null),
            请求ID: z.string().nullable().prefault(null), // 每次拍照动作唯一（时间戳+随机）；小手机照片去重键依据
            $快门: z.object({
              时间: z.string(), 地点: z.string(), 天气: z.string(), 气温: z.number().optional(), 环境: z.array(z.string()),
              是否持有手机: z.boolean().optional(), 是否开机: z.boolean().optional(),
            }).optional(),
        }).nullable())
            .nullable()
            .prefault(null),
        // ===== 照片操作（小手机相册：前端写入请求，小手机模块结算） =====
        照片操作请求: z
            .array(z.object({
            操作: z.enum(['删除', '展示']).catch('删除'),
            照片ID: z.string(),
            请求时间: z.string().nullable().prefault(null),
        }))
            .prefault([]), // 前端可写（瞬态）：相册删除/展示请求；小手机模块消费后清空
        照片展示待办: z
            .array(z.object({
            照片ID: z.string().prefault(''),
            画面描写: z.string().prefault(''),
            拍摄地点: z.string().prefault(''),
            拍摄时间: z.string().prefault(''),
        }))
            .prefault([]), // 小手机写入（瞬态）：展示照片时把完整照片信息追加于此；主叙事/解析助手在该轮描写展示并嵌入画面描写，消费后清空
        照片操作回执: z.string().nullable().prefault(null), // 小手机写入（瞬态）：删除/展示结算摘要，供前端提示
        // ===== 同行档案（小手机：前端写入分类请求，小手机模块结算） =====
        同行档案操作请求: z
            .array(z.object({
            操作: z.enum(['提升', '降级']).catch('提升'),
            角色名: z.string(),
            // 卡片身份（脚本拥有）：有值时按身份定位目标卡片；无值退回按名（要求唯一）
            身份: z.string().prefault(''),
            请求时间: z.string().nullable().prefault(null),
        }))
            .prefault([]), // 前端可写（瞬态）：路人→重要（提升）/ 重要→路人（降级）；小手机模块消费后清空
        同行档案操作回执: z.string().nullable().prefault(null), // 小手机写入（瞬态）：分类结算摘要，供前端提示
        // ===== 通用内容编辑（废土日志/同行档案/末日指北：前端写请求，_小手机.js 结算） =====
        内容编辑请求: z
            .array(z.object({
            模块: z.enum(['废土日志', '同行档案', '末日指北']).catch('废土日志'),
            操作: z.enum(['编辑', '删除']),
            分区: z.string().nullable().prefault(null), // 指北=集合名（特殊感染者图鉴/感染演化图鉴/感染者情报/殃尘传播途径/庇护所图鉴）；档案=人物档案|关键人生节点|羁绊变更日志
            记录ID: z.string(), // 日志=去重键（或序号）；指北=卡片名/庇护所名；档案=角色名
            字段: z.string().nullable().prefault(null), // 指北=槽位字段；档案=人物档案字段名
            索引: z.coerce.number().nullable().prefault(null), // 数组元素索引（档案 节点/羁绊日志）
            内容: z.string().nullable().prefault(null),
            请求时间: z.string().nullable().prefault(null),
        }))
            .prefault([]), // 前端可写（瞬态）：通用编辑/删除请求；_小手机.js 消费后清空
        内容编辑回执: z.string().nullable().prefault(null), // 小手机写入（瞬态）：编辑/删除结算摘要，供前端提示
        // ===== 点火记录（首次生火瞬间定格，添柴不覆盖；熄灭统一清空） =====
        点火时间: z.string().prefault(''),
        篝火地点: z.string().prefault(''),
    })
        .prefault({}),
}).prefault({});
// ===== 主角 =====
const 主角Schema = z.object({
    生命状态: 生命状态枚举.prefault('存活'),
    死亡次数: z.coerce.number().prefault(0),
    性别: z.enum(['男', '女']).catch('男').prefault('男'),
    电量: 宽松数(100).transform(v => _.clamp(v, 0, 150)), // 放宽为理论最大值兜底（成就上限加成写回不被压回；实际生效 clamp 由冷代码结算处动态）
    充电中: 宽松布尔(false),
    充电目标: z.string().nullable().prefault(null), // '手机' 或 电器设备物品名；冷代码充电结算按目标充（手机=主角.电量，设备=电器专属.当前电量）
    充电来源: z.enum(['充电宝', '固定电源']).nullable().catch(undefined).prefault(null), // 解析助手置位（充电中=true 时必填，只写这两个显式值之一）：稳定交流电环境=固定电源；使用充电宝=充电宝；两者皆无不得置充电中；缺失/其它值一律不成立 → 冷代码停充并清身份（不推断来源）
    _充电宝实例ID: z.string().prefault(''), // 冷代码写入（脚本区只读）：当前选中充电宝的实例身份（充电中=true 且 充电来源=充电宝 时有效；停止/充满/目标消失/宝耗尽/来源缺失即清空）
    _充电宝基准: z.object({ 指纹: z.string().prefault(''), 位置: z.string().prefault('') }).prefault({}), // 冷代码写入（脚本区只读）：选中宝最近一次可证实的非身份特征（内容指纹 + 所在容器）；身份随解析助手整块写背包丢失时，仅唯一匹配才把身份附回
    _手机本次充电: z.boolean().prefault(false), // 冷代码批次标记（脚本区只读）：同一变量更新轮内 冷代码置 true（充电目标=手机），小手机综合模块消费后置 false；AI 不维护
    能量: z.coerce.number().prefault(3000).transform(v => _.clamp(v, 0, 6000)),
    水分: z.coerce.number().prefault(3000).transform(v => _.clamp(v, 0, 6000)),
    饮食: z
        .object({
        营养状态: z.enum(['充沛', '正常', '隐性失衡', '营养不良', '严重匮乏']).catch('充沛').prefault('正常'),
        最近三天饮食: z
            .record(z.string().describe('日期'), z
            .object({
            摄入食物: z.array(z.string()).prefault([]),
            覆盖营养: z.array(z.string()).prefault([]),
        })
            .prefault({}))
            .prefault({}),
    })
        .prefault({}),
    健康: z.coerce.number().prefault(100).transform(v => _.clamp(v, 0, 150)),
    健康累计缺失时长: z
        .object({
        能量为0: z.coerce.number().prefault(0),
        水分为0: z.coerce.number().prefault(0),
        精神为0: z.coerce.number().prefault(0),
        寒冷: z.coerce.number().prefault(0),
        自然发病累计健康损失: z.coerce.number().prefault(0), // 冷代码按实际持续扣血累计，跨过20触发自然疾病并保留余数
    })
        .prefault({}),
    疾病: 疾病Schema,
    感染倒计时: 感染倒计时Schema,
    精神: z.coerce.number().prefault(100).transform(v => _.clamp(v, 0, 150)),
    体力: 体力枚举.prefault('体能充沛'),
    当前架势: z.coerce.number().prefault(0),
    冲击: z.coerce.number().prefault(0), // 本轮受击冲击合计（解析助手申报；未受击 0/缺省）；冷代码按冲击结算架势扣减（每 10 点冲击额外扣 1 架势，不受物品效果减免）并清零；冲击≠伤势，仅影响行动能力
    状态: 状态Schema,
    暴露度: 暴露度Schema,
    响度: z.enum(['无声', '微声', '可闻', '响亮', '轰鸣']).catch('无声').prefault('无声'),
    同行栏: z.array(z.string()).prefault([]),
    生理周期: 生理周期Schema.nullable().prefault(null), // 仅女角色持有（冷代码 推进生理周期 按 性别==='女' 补位；非女清空）
    效果状态: 宽松数组(效果条目Schema), // 冷代码维护：物品效果使用后追加（来源物品的 状态效果专属），计时归零自动移除；未知目标变量仅展示/叙事
    背包: 背包Schema,
    地图: 宽松布尔(false),
    装备: 装备Schema,
}).prefault({});
// ===== 角色 =====
const 角色Schema = z.object({
    登场人物卡片: z
        .array(z.object({
        NPC识别名: z.string(),
        简要信息: z.string().prefault(''),
        背景故事: z.string().prefault(''),
        外表描述: z.string().prefault(''),
        当前行动目标: z.string().prefault(''),
        登场时间: z.string(),
        是否已加入档案: z.boolean().prefault(false),
        // 脚本拥有的卡片稳定身份（现场解析建立/冷代码补铸；下划线前缀＝解析助手只读，显示名不是身份）
        _身份: z.string().describe('脚本拥有的卡片稳定身份').prefault(''),
    }))
        .prefault([]),
    重要角色: z
        .record(z.string().describe('角色名'), z.object({
        角色生命状态: 生命状态枚举.prefault('存活'),
        角色能量: z.preprocess(v => v ?? undefined, z.coerce.number().prefault(3000)).transform(v => _.clamp(v, 0, 3000)),
        角色水分: z.preprocess(v => v ?? undefined, z.coerce.number().prefault(3000)).transform(v => _.clamp(v, 0, 3000)),
        角色健康: z.preprocess(v => v ?? undefined, z.coerce.number().prefault(100)).transform(v => _.clamp(v, 0, 100)),
        角色疾病: 疾病Schema,
        角色感染倒计时: 感染倒计时Schema,
        角色精神: z.preprocess(v => v ?? undefined, z.coerce.number().prefault(100)).transform(v => _.clamp(v, 0, 100)),
        角色背包: 背包Schema,
        角色装备: 装备Schema,
        角色状态: 状态Schema,
        角色暴露度: 暴露度Schema,
        角色体力: 体力枚举.prefault('体能充沛'),
        角色羁绊: 羁绊枚举.prefault('冰点戒备'),
        羁绊变更日志: 羁绊变更日志Schema,
        角色心情: z.string().prefault('').transform(value => Array.from(value).slice(0, 30).join('')),
        生理周期: 生理周期Schema.nullable().prefault(null),
        角色目击物品: 目击物品Schema,
        角色人设摘要: z.preprocess(v => v ?? undefined, z.string().prefault('')),
        人物档案: 人物档案Schema.prefault({}), // 同行档案固定槽（开局预置/前端编辑填充；生成人设读取为权威源；前端只读；无性格字段）
        角色效果状态: 宽松数组(效果条目Schema), // [混合] AI 写入 + 冷代码计时/结算（重要角色资源）；旧字段 效果状态 由冷代码读取侧兜底兼容
        角色状态目击: 目击视图Schema, // v8.41 主角已知视图（未目击项=null/省略；字段整体缺失=旧快照兼容视为全可见）
        _派生: z
            .object({
            负重上限: z.coerce.number().prefault(20), // 角色基础负重；特殊已知加成由脚本保留
            负重: z.coerce.number().prefault(0),
            健康累计缺失时长: z.object({ 能量为0: z.coerce.number().prefault(0), 水分为0: z.coerce.number().prefault(0), 精神为0: z.coerce.number().prefault(0) }).optional(),
            数值历史: z.array(历史条目Schema).prefault([]), // 冷代码 记史(…, 20, 角色) 滚动窗口：每对象最多 20 条
        })
            .prefault({}),
    }))
        .prefault({}),
    路人角色: z
        .record(z.string().describe('角色名'), z.object({
        角色生命状态: 生命状态枚举.prefault('存活'),
        角色健康: z.preprocess(v => v ?? undefined, z.coerce.number().prefault(100)).transform(v => _.clamp(v, 0, 100)),
        角色疾病: 疾病Schema,
        角色背包: 背包Schema,
        角色装备: 装备Schema,
        角色状态: 状态Schema,
        角色体力: 体力枚举.prefault('体能充沛'),
        角色暴露度: 暴露度Schema,
        角色羁绊: 羁绊枚举.prefault('冰点戒备'),
        羁绊变更日志: 羁绊变更日志Schema,
        角色感染倒计时: 感染倒计时Schema,
        角色目击物品: 目击物品Schema,
        角色人设摘要: z.string().nullable().prefault(null),
        人物档案: 人物档案Schema.prefault({}), // 同行档案固定槽（开局预置/前端编辑填充；生成人设读取为权威源；前端只读；无性格字段）
        角色效果状态: 宽松数组(效果条目Schema), // [混合] AI 申报效果，脚本按游戏时间递减持续分钟
        角色状态目击: 目击视图Schema, // v8.41 主角已知视图
        _派生: z
            .object({
            负重上限: z.coerce.number().prefault(20), // 角色基础负重；特殊已知加成由脚本保留
            负重: z.coerce.number().prefault(0),
            数值历史: z.array(历史条目Schema).prefault([]),
        })
            .prefault({}),
    }))
        .prefault({}),
}).prefault({});
// ===== 敌人 =====

const 敌人疾病Schema = 建疾病Schema(z.enum(['头', '胸', '心肺', '腹', '腹部内脏', '左上臂', '右上臂', '左下臂', '右下臂', '左大腿', '右大腿', '左小腿', '右小腿', '全身', '躯干', '附肢', '核心']));
const 敌人Schema = z.object({
    人类敌人: z
        .record(z.string().describe('敌人唯一ID'), z.object({
        敌人名称: z.string().prefault(''), // [AI] 生成时填：人类敌人的展示名（前端 战斗页 读 敌人名称||ID；缺字段会被 zod 剥离→只显示ID）
        敌人距离: z.coerce.number().prefault(0),
        敌人方向: 方向Schema, // [AI] 敌人相对主角的方位；与 敌人距离 同步更新
        敌人冲击: z.coerce.number().prefault(0), // 本轮受击冲击合计（解析助手申报；未受击 0/缺省）；冷代码按冲击结算架势扣减（每 10 点冲击额外扣 1 架势）并清零；冲击≠伤势，仅影响行动能力
        敌人背包: 背包Schema,
        敌人装备: 装备Schema,
        敌人目击物品: 目击物品Schema,
        敌人战术: z.string().prefault(''),
        敌人疾病: 敌人疾病Schema, // 病伤危急度与治愈生命周期；不新增敌人健康值
        敌人状态: 状态Schema,
        敌人体力: 体力枚举.prefault('体能充沛'),
        敌人架势: z
            .object({
            上限: z.coerce.number().prefault(10),
            当前: z.coerce.number().prefault(10),
        })
            .prefault({}),
        敌人生命状态: 生命状态枚举.prefault('存活'),
        敌人感染倒计时: 感染倒计时Schema,
        敌人架势历史: z.array(历史条目Schema).prefault([]), // 冷代码 记敌史() 滚动窗口：该敌人 架势 最多 20 条（机制同主角 记史）
        _敌人架势来源: z.string().prefault(''), // 冷代码批次标记（脚本区只读）：受击（伙伴·名）来源，结算后清空；AI 不维护
    }))
        .prefault({}),
    人类敌人档案: z
        .record(z.string().describe('敌人唯一ID'), z.object({
        敌人名称: z.string().prefault(''),
        最后已知地点: z.string().prefault(''),
        地点来源: z.enum(['战场现地', '目击记录']).optional().catch(undefined), // 地点出处：只有脚本按权威战场地点或同敌人确认级目击写入时才置位；旧档缺字段＝出处不明，不再回灌 AI
        最后遭遇时间: z.string().prefault(''),
        存活状态: z.enum(['存活', '死亡', '未知']).catch('未知').prefault('未知'),
        简要情报: z.string().prefault(''),
        已目击物品快照: 目击物品Schema,
        // 脚本所有（小手机维护；整档 AI 只读）：字段级来源记录＝{来源类型,证据ID,事实时刻,写入时刻,时间线序号}，
        // 用于「事实时刻严格更新、同刻同值幂等、同刻异值宁缺、旧线/未来证据不作为当前现状」
        来源记录: z
            .record(z.string(), z.object({
            来源类型: z.string().prefault(''),
            证据ID: z.string().prefault(''),
            事实时刻: z.string().prefault(''),
            写入时刻: z.string().prefault(''),
            时间线序号: z.union([z.null(), z.number()]).optional().catch(undefined),
        }))
            .prefault({}),
    }))
        .prefault({}),
    感染者敌人: z
        .record(z.string().describe('敌人唯一ID'), z.object({
        敌人类型: z.enum(['秽行', '凶搏', '灾殃', '尸山血海']).catch('秽行'), // 缺写/写近义词时兜底秽行：防整条建敌命令被 zod 拒
        敌人名称: z.string().prefault(''), // [混合] AI 生成时填：敌人展示名；贯魁识别依据（名称含「贯魁」→ 视觉感知 100 米特例）
        敌人距离: z.coerce.number().prefault(0),
        敌人方向: 方向Schema, // [AI] 敌人相对主角的方位；与 敌人距离 同步更新
        敌人冲击: z.coerce.number().prefault(0), // 本轮受击冲击合计（解析助手申报；未受击 0/缺省）；冷代码按冲击结算架势扣减（每 10 点冲击额外扣 1 架势）并清零；冲击≠伤势，仅影响行动能力
        敌人疾病: 敌人疾病Schema, // 与人类同源的病伤记录，支持感染者部位
        敌人状态: z
            .object({
            头: z.array(z.string()).prefault([]),
            躯干: z.array(z.string()).prefault([]),
            附肢: z.array(z.string()).prefault([]),
            核心: z.array(z.string()).prefault([]),
            整体状态: z.enum(['完整', '受损', '重创', '濒死', '已消灭']).catch('完整').nullable().prefault(null),
        })
            .prefault({}),
        敌人架势: z
            .object({
            上限: z.coerce.number().prefault(10),
            当前: z.coerce.number().prefault(10),
        })
            .prefault({}),
        敌人体力: 体力枚举.prefault('体能充沛'),
        技能蓄力记录: z.record(z.string().describe('技能名'), z.object({ 开始时间: z.string().prefault(''), 中断时间: z.string().prefault('') })).prefault({}),
        技能冷却: z.record(z.string().describe('技能名'), z.coerce.number().prefault(0)).prefault({}),
        技能使用记录: z.record(z.string().describe('技能名'), z.string().prefault('')).prefault({}), // [混合] 解析助手发动技能时填报（YYY-MM-DD HH:mm:ss，与 技能冷却 同步申报）；冷代码不自动检测（冷却递减与再次发动无法可靠区分）；脱战随档案继承/同步；派生 技能冷却已过 数据源
        技能阻拦记录: z
            .record(z.string().describe('技能名'), z.object({
            判定时间: z.string().prefault(''), // 必须等于本次 技能使用记录[技能名] 的时刻；缺/不一致 → 本发判定不生效（冷代码回报在 派生.技能波及结果.判定未生效）
            是否被阻拦: 宽松布尔(false), // true=本发技能被完全阻拦（无人受冲击）
            未波及: z.array(z.string()).prefault([]), // 本发不受该技能冲击的生物：主角填「主角」；敌人填 敌人名称/唯一ID/整类（人类敌人|感染者敌人）
        })).prefault({}), // [AI] 解析助手判定：本发技能是否被阻拦、哪些生物不受波及（技能不得默认绝对命中）；用掉即被冷代码删除
        纯铜异物: z.any().optional(),
        铜毒: z.looseObject({
            状态: z.literal('活动').optional(),
            _累计战斗分钟: z.number().nonnegative().optional(),
            _连续休息分钟: z.number().nonnegative().optional(),
            _结算止毫秒: z.number().optional(),
            _时间线: z.number().int().min(1).optional(),
            _提示身份: z.string().optional(),
            _周期起毫秒: z.number().optional(),
        }).optional(),
        敌人架势历史: z.array(历史条目Schema).prefault([]), // 冷代码 记敌史() 滚动窗口：该敌人 架势 最多 20 条（感染者同口径）
        _敌人架势来源: z.string().prefault(''), // 冷代码批次标记（脚本区只读）：受击（伙伴·名）来源，结算后清空；AI 不维护
    }))
        .prefault({}),
    灾殃与尸山血海档案: z
        .record(z.string().describe('敌人唯一ID'), z.object({
        敌人类型: z.enum(['灾殃', '尸山血海']).catch('灾殃'), // 同上兜底
        最后已知地点: z.string().prefault(''),
        最后遭遇时间: z.string().prefault(''),
        整体状态: z.enum(['完整', '受损', '重创', '濒死']).catch('完整').prefault('完整'),
        累计休息时间: z.coerce.number().prefault(0),
        技能冷却: z.record(z.string().describe('技能名'), z.coerce.number().prefault(0)).prefault({}),
        技能使用记录: z.record(z.string().describe('技能名'), z.string().prefault('')).prefault({}), // 转档时随 技能冷却 一并存档；60 秒内重新交战继承（时间不重置），超时/完全恢复清空
        完全恢复阈值: z.coerce.number().prefault(480),
        上次记录时间: z.string().prefault(''),
        敌人名称: z.string().optional(),
        当前状态: z.enum(['活跃', '休眠', '恢复中', '已消灭']).catch('活跃').prefault('活跃'),
    }))
        .prefault({}),
}).prefault({});
// 全局容错：解析助手可能把对象/数组值写成 JSON 字符串（value:"{...}"），在整体校验前还原为对象/数组（幂等：parse(parse(x))==parse(x)）。
// ★还原范围必须限定在「结构上期望 object/array」的路径：字符串字段（如 物品描述）的内容即使恰好形如 {"a":1} 也必须保持字符串，
//   否则被强行改类型 → 整层 safeParse 失败（变量结构是整层一票否决）→ 同轮全部命令一并落空。
const 解包装结构 = (() => {
    const 缓存 = new WeakMap();
    return (结构) => {
        if (!结构 || typeof 结构 !== 'object')
            return 结构;
        if (缓存.has(结构))
            return 缓存.get(结构);
        let 出 = 结构, 深 = 0;
        while (出 && typeof 出 === 'object' && 深++ < 12) {
            const d = 出.def || 出._def;
            if (!d)
                break;
            const t = String(d.type || d.typeName || '');
            let 下 = null;
            if (['prefault', 'default', 'optional', 'nullable', 'nonoptional', 'readonly', 'catch'].includes(t))
                下 = d.innerType;
            else if (t === 'pipe')
                下 = d.out;
            else if (t === 'preprocess')
                下 = d.schema;
            else if (t === 'transform' || t === 'effects')
                下 = d.schema;
            else if (t === 'lazy') {
                try {
                    下 = d.getter();
                }
                catch (e) {
                    下 = null;
                }
            }
            else
                break;
            if (!下 || 下 === 出)
                break;
            出 = 下;
        }
        缓存.set(结构, 出);
        return 出;
    };
})();
// '容器'＝该路径结构上期望 object/array（可还原 JSON 外形字符串）｜'标量'｜'未知'（保守按容器，保持既有还原行为）
const 结构形态 = (结构) => {
    const s = 解包装结构(结构);
    const d = s && (s.def || s._def);
    if (!d)
        return '未知';
    const t = String(d.type || d.typeName || '');
    if (['object', 'record', 'array', 'tuple', 'map', 'set', 'any', 'unknown'].includes(t))
        return '容器';
    if (t === 'union') {
        const 们 = d.options || d.anyOf || d.types || [];
        return Array.isArray(们) && 们.some(x => 结构形态(x) === '容器') ? '容器' : '标量';
    }
    if (t === 'intersection')
        return (结构形态(d.left) === '容器' || 结构形态(d.right) === '容器') ? '容器' : '标量';
    if (['string', 'number', 'boolean', 'bigint', 'date', 'enum', 'literal', 'null', 'undefined', 'void', 'nan', 'symbol', 'function', 'promise', 'never'].includes(t))
        return '标量';
    return '未知';
};
const 取子结构 = (结构, 键) => {
    const s = 解包装结构(结构);
    const d = s && (s.def || s._def);
    if (!d)
        return null;
    const t = String(d.type || d.typeName || '');
    if (t === 'object') {
        const 形 = (typeof s.shape === 'function' ? s.shape() : s.shape) || d.shape || {};
        return 形[键] || null;
    }
    if (t === 'record' || t === 'map')
        return d.valueType || d.valueType_ || null;
    if (t === 'union') {
        const 们 = d.options || d.anyOf || d.types || [];
        for (const x of 们) {
            const 子 = 取子结构(x, 键);
            if (子)
                return 子;
        }
        return null;
    }
    if (t === 'intersection')
        return 取子结构(d.left, 键) || 取子结构(d.right, 键);
    return null;
};
const 取元素结构 = (结构) => {
    const s = 解包装结构(结构);
    const d = s && (s.def || s._def);
    if (!d)
        return null;
    const t = String(d.type || d.typeName || '');
    if (t === 'array')
        return d.element || null;
    if (t === 'tuple')
        return (d.items && d.items[0]) || null;
    if (t === 'set')
        return d.valueType || null;
    return null;
};
const 定向还原JSON字符串 = (值, 结构, 深) => {
    if (深 > 8)
        return 值;
    if (typeof 值 === 'string') {
        const 文 = 值.trim();
        if (!/^[\[{]/.test(文))
            return 值;
        let 解 = null;
        try {
            解 = JSON.parse(文);
        }
        catch (e) {
            return 值;
        }
        if (!解 || typeof 解 !== 'object')
            return 值;
        if (结构形态(结构) !== '容器')
            return 值;
        return 定向还原JSON字符串(解, 结构, 深 + 1);
    }
    if (Array.isArray(值)) {
        const 元 = 取元素结构(结构);
        return 值.map(v => 定向还原JSON字符串(v, 元, 深 + 1));
    }
    if (值 && typeof 值 === 'object') {
        const 输出 = {};
        for (const 键 of Object.keys(值))
            输出[键] = 定向还原JSON字符串(值[键], 取子结构(结构, 键), 深 + 1);
        return 输出;
    }
    return 值;
};
const 结构根 = z.object({
    顶层: 顶层Schema,
    主角: 主角Schema,
    角色: 角色Schema,
    敌人: 敌人Schema,
});
const Schema = z.preprocess((输入) => 定向还原JSON字符串(输入, 结构根, 0), 结构根).prefault({});
function registerMvuSchema(输入) {
    const unwrapSchema = () => {
        const original_schema = typeof 输入 === 'function' ? 输入() : 输入;
        const schema = original_schema instanceof z.ZodObject ? z.looseObject(original_schema.shape) : original_schema;
        if (typeof registerVariableSchema === 'function') {
            registerVariableSchema(z.object({ stat_data: schema }), { type: 'message' });
        }
        return schema;
    };
    unwrapSchema();
    监听结构('mag_variable_initialized', (variables, swipe_id) => {
        const schema = unwrapSchema();
        try {
            const result = schema.safeParse(_.get(variables, 'stat_data', {}), { reportInput: true });
            if (result.success) {
                variables.stat_data = { ...variables.stat_data, ...result.data };
                return;
            }
            reportError('error', z.prettifyError(result.error), `开局 '${swipe_id + 1}' 变量初始化失败`);
        }
        catch (e) {
            const error = e;
            reportError('error', error.stack ? error.stack : error.name + ': ' + error.message, `第 ${swipe_id + 1} 条开场白的变量初始化失败`);
        }
    });
    监听结构('mag_command_parsed_for_zod', (variables, commands) => {
        const 定时桥 = (window.top || window).deathReturnTimedInputV1;
        const 定时中 = typeof 定时桥 === 'function' && 定时桥('scope', { variables });
        if (定时中)
            variables = 定时桥('mvu-begin', { variables, commands }).variables;
        const schema = unwrapSchema();
        const 只读路径判定 = readMergedSchemaContract().isReadonlyPath;
        const isReadonlyPath = path => 只读路径判定(path, variables.stat_data, undefined, false);
        const 写入只读 = (path, 现) => isReadonlyPath(path) || 物品计算只读(_.toPath(path), null, 现);
        let 定时规范化 = [];
        const notification_enabled = Boolean($('#mvu_notification_error').prop('checked'));
        const checkSchema = (data, command, should_toastr) => {
            const 原污染 = variables.stat_data?.顶层?.环境感染度;
            if (原污染 !== undefined && !['清朗', '灰霾', '暗雾', '瘴流'].includes(data?.顶层?.环境感染度) && data?.顶层) data.顶层.环境感染度 = 原污染;
            const 原有环境 = variables.stat_data?.顶层?.附加环境;
            const 提交环境 = data?.顶层?.附加环境;
            if (Array.isArray(提交环境) && !_.isEqual(提交环境, 原有环境)) {
                const 有效环境 = 清理环境申报(提交环境);
                // 明确提交空表仍可清场。格式全错时保留此前有效环境。
                data.顶层.附加环境 = 提交环境.length && !有效环境.length ? 原有环境 ?? [] : 有效环境;
            }
            let error_message = '';
            try {
                const result = schema.safeParse(data, { reportInput: true });
                if (result.success) {
                    if (定时中)
                        定时规范化.push({ before: _.cloneDeep(data), after: _.cloneDeep(result.data) });
                    observeMergedPaths(data, result.data, 'schema.safeParse/checkSchema', command);
                    return result.data;
                }
                error_message = z.prettifyError(result.error);
            }
            catch (e) {
                const error = e;
                error_message = error.stack ? error.stack : error.name + ': ' + error.message;
            }
            if (notification_enabled && should_toastr) {
                reportError('warn', error_message, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
            }
            return null;
        };
        /** 只读保护（父容器整块写入用）：只读判定是按「精确路径」做的，直接 set 一个父对象/数组会绕过子路径只读。
         两条不变量：①模型不能改写只读子树；②父容器被整块替换时，现存只读子树不得消失、也不得被贴到别的元素上。
         · 对象：递归剥离模型对只读键的写入；模型没提交的现存只读子树整棵保留（现值优先）。
         · 数组：逐元素剥离；现存元素里含只读叶（如 物品.充电宝专属._实例ID）时，要求模型的元素能与现存元素按
           「只读身份」一一对应，对不上就拒绝整条命令（绝不把实例 ID 按旧下标贴给另一件物品）。
         返回 { 值, 有拦 } 或 { 拒绝 }；拒绝＝整条命令不落盘、也不从 commands 里消费。 */
        const 只读叶存在 = (值, path, 深, 判定 = 写入只读) => {
            if (深 > 6 || !值 || typeof 值 !== 'object' || !Array.isArray(path))
                return false;
            if (Array.isArray(值))
                return 值.some((v, i) => 只读叶存在(v, path.concat(String(i)), 深 + 1, 判定));
            return Object.keys(值).some(k => 判定(path.concat(String(k)), 值[k]) || 只读叶存在(值[k], path.concat(String(k)), 深 + 1, 判定));
        };
        const 只读身份 = (值, path, 深) => {
            if (!值 || typeof 值 !== 'object' || !Array.isArray(path) || 深 > 6)
                return '';
            const 组 = [];
            if (Array.isArray(值))
                值.forEach((v, i) => { const s = 只读身份(v, path.concat(String(i)), 深 + 1); if (s)
                    组.push(i + ':' + s); });
            else
                for (const k of Object.keys(值)) {
                    const 子路 = path.concat(String(k));
                    if (isReadonlyPath(子路)) {
                        组.push(子路.slice(path.length).join('.') + '=' + JSON.stringify(值[k] == null ? null : 值[k]));
                        continue;
                    }
                    const s = 只读身份(值[k], 子路, 深 + 1);
                    if (s)
                        组.push(k + ':' + s);
                }
            return 组.sort().join('|');
        };
        const 保留只读子树 = (path, 现, 目标) => {
            if (!现 || typeof 现 !== 'object' || Array.isArray(现) || !目标 || typeof 目标 !== 'object' || Array.isArray(目标))
                return;
            for (const k of Object.keys(现)) {
                const 子路 = path.concat(String(k));
                if (写入只读(子路, 现[k])) {
                    目标[k] = 现[k];
                    continue;
                }
                if (!只读叶存在(现[k], 子路, 0))
                    continue;
                if (Object.prototype.hasOwnProperty.call(目标, k))
                    continue; // 模型提交过的键由递归结果负责（含数组身份规则）
                目标[k] = 现[k];
            }
        };
        // 仅物品数组配对使用；删除/移动/容器覆盖仍用原只读叶存在，不缩小保护面。
        const 物品数组路径 = 路 => ['物品栏', '装备槽位'].includes(路.at(-1));
        const 顶层物品ID = 值 => 值 && typeof 值 === 'object' && typeof 值._实例ID === 'string' ? 值._实例ID : '';
        const 有重复物品ID = 数组 => {
            const 已见 = new Set();
            for (const 值 of 数组) {
                const 身 = 顶层物品ID(值);
                if (身 === '')
                    continue;
                if (已见.has(身))
                    return true;
                已见.add(身);
            }
            return false;
        };
        const 默认物品只读像 = (值, 路) => {
            const 叶 = [];
            let 可兼容 = true;
            const 走 = (v, p, 相对, 深) => {
                if (!v || typeof v !== 'object')
                    return;
                if (深 > 6) {
                    可兼容 = false;
                    return;
                }
                for (const k of Object.keys(v)) {
                    const 子路 = p.concat(k), 子相对 = 相对.concat(k);
                    if (isReadonlyPath(子路)) {
                        const 名 = 子相对.join('.');
                        const 合法默认 = (名 === '_实例ID' && v[k] === '')
                            || (名 === '_独立堆叠' && v[k] === false)
                            || (名 === '充电宝专属._实例ID' && v[k] === '');
                        if (!合法默认)
                            可兼容 = false;
                        叶.push([名, v[k]]);
                    }
                    else
                        走(v[k], 子路, 子相对, 深 + 1);
                }
            };
            走(值, 路, [], 0);
            叶.sort((a, b) => a[0].localeCompare(b[0]));
            // 规范像只认声明的空默认值；实际像用于证明所有可选旧件的恢复结果逐字相同。
            const 规范 = 叶.map(x => x.slice());
            for (const [k, v] of [['_实例ID', ''], ['_独立堆叠', false]]) {
                if (!规范.some(x => x[0] === k))
                    规范.push([k, v]);
            }
            if (值 && 值.充电宝专属 && typeof 值.充电宝专属 === 'object'
                && !规范.some(x => x[0] === '充电宝专属._实例ID'))
                规范.push(['充电宝专属._实例ID', '']);
            规范.sort((a, b) => a[0].localeCompare(b[0]));
            return { 可兼容, 实际: JSON.stringify(叶), 规范: JSON.stringify(规范) };
        };
        const 剥只读子键 = (path, value, 现) => {
            // path 可能是字符串（set/insert 传的是 parsePath 结果，历史实现因此整块剥离从未生效）——统一归一为路径数组
            const 路 = Array.isArray(path) ? path : _.toPath(path);
            if (路[0] === '顶层' && 路.at(-1) === '附加环境' && Array.isArray(value)) return 保护环境因素归属(value, 现);
            if (写入只读(路, 现))
                return { 拒绝: '目标是脚本只读路径：' + 路.join('.') };
            const 现有只读 = 只读叶存在(现, 路, 0);
            // 非对象值（null/字符串/数值）覆盖「现存含只读后代的容器」＝等于清空脚本区：保留现值并告警（同级合法键照常处理）
            if (!value || typeof value !== 'object')
                return 现有只读 ? { 值: 现, 有拦: true, 保留: 路.join('.') } : { 值: value, 有拦: false };
            // 容器类型被替换（对象 ↔ 数组）而现存含只读后代：同样不得借类型替换丢掉脚本字段
            if (现有只读 && Array.isArray(现) !== Array.isArray(value))
                return { 值: 现, 有拦: true, 保留: 路.join('.') };
            if (Array.isArray(value)) {
                const 现数组 = Array.isArray(现) ? 现 : [];
                const 是物品数组 = 物品数组路径(路);
                if (是物品数组 && (有重复物品ID(现数组) || 有重复物品ID(value))) {
                    return { 拒绝: '物品级实例ID重复，已拒绝整块写入：' + 路.join('.') };
                }
                const 需身份 = 现数组.some((v, i) => 只读叶存在(v, 路.concat(String(i)), 0, isReadonlyPath));
                let 有拦 = false;
                if (!需身份) {
                    const 新数组 = value.map((v, i) => {
                        const 子 = 剥只读子键(路.concat(String(i)), v, 现数组[i]);
                        if (子.有拦)
                            有拦 = true;
                        return 子.值;
                    });
                    return { 值: 新数组, 有拦 };
                }
                if (value.length !== 现数组.length)
                    return { 拒绝: '数组内含脚本只读身份字段，模型提交的条数与现存不一致（可能错贴身份），已拒绝整块写入：' + 路.join('.') };
                const 现身份 = 现数组.map((v, i) => 只读身份(v, 路.concat(String(i)), 0));
                const 已用 = new Set();
                const 配对 = [];
                for (let i = 0; i < value.length; i++) {
                    const 键 = 只读身份(value[i], 路.concat(String(i)), 0);
                    if (!键 && !(是物品数组 && 默认物品只读像(value[i], 路.concat(String(i))).可兼容))
                        return { 拒绝: '数组内含脚本只读身份字段，模型提交的元素缺少该身份（无法证明是同一件），已拒绝整块写入：' + 路.join('.') };
                    const 候选 = [];
                    const 身 = 是物品数组 ? 顶层物品ID(value[i]) : '';
                    const 默认像 = 是物品数组 && 身 === '' ? 默认物品只读像(value[i], 路.concat(String(i))) : null;
                    if (是物品数组 && 身 !== '') {
                        // ID 决定实体；其它只读叶仍必须与该实体相符，不能用 marker 区分重复 ID。
                        for (let j = 0; j < 现身份.length; j++) {
                            if (!已用.has(j) && 顶层物品ID(现数组[j]) === 身 && 现身份[j] === 键)
                                候选.push(j);
                        }
                    }
                    else if (默认像 && 默认像.可兼容) {
                        const 实际们 = [];
                        for (let j = 0; j < 现身份.length; j++) {
                            if (已用.has(j) || 顶层物品ID(现数组[j]) !== '')
                                continue;
                            const 旧像 = 默认物品只读像(现数组[j], 路.concat(String(j)));
                            if (旧像.可兼容 && 旧像.规范 === 默认像.规范) {
                                候选.push(j);
                                实际们.push(旧像.实际);
                            }
                        }
                        // 只在全部候选的实际只读恢复像相同的桶里取一个剩余项；绝不按新旧下标对应。
                        if (实际们.some(x => x !== 实际们[0]))
                            return { 拒绝: '旧物品缺省只读恢复像不等价，已拒绝整块写入：' + 路.join('.') };
                    }
                    else {
                        for (let j = 0; j < 现身份.length; j++)
                            if (现身份[j] === 键 && !已用.has(j))
                                候选.push(j);
                    }
                    const 是默认桶 = 默认像 && 默认像.可兼容;
                    if (候选.length === 0 || (!是默认桶 && 候选.length !== 1))
                        return { 拒绝: '数组内脚本只读身份无法与现存元素唯一对应，已拒绝整块写入：' + 路.join('.') };
                    已用.add(候选[0]);
                    配对.push(候选[0]);
                }
                const 新数组 = value.map((v, i) => {
                    const 子 = 剥只读子键(路.concat(String(i)), v, 现数组[配对[i]]);
                    if (子.有拦)
                        有拦 = true;
                    return 子.值;
                });
                return { 值: 新数组, 有拦 };
            }
            const 现对象 = (现 && typeof 现 === 'object' && !Array.isArray(现)) ? 现 : {};
            const 留 = {};
            let 有拦 = false;
            for (const k of Object.keys(value)) {
                const 子路 = 路.concat(String(k));
                if (写入只读(子路, 现对象[k])) {
                    有拦 = true;
                    continue;
                }
                const 子 = 剥只读子键(子路, value[k], 现对象[k]);
                if (子.拒绝)
                    return 子;
                if (子.有拦)
                    有拦 = true;
                留[k] = 子.值;
            }
            if (现有只读)
                保留只读子树(路, 现对象, 留);
            return { 值: 留, 有拦 };
        };
        const applyCommand = (data, command) => {
            switch (command.type) {
                case 'set': {
                    if (command.args.length === 3) {
                        command.args.splice(1, 1);
                    }
                    const path = parsePath(command.args[0]);
                    if (_.isEqual(_.toPath(path), ['顶层', '地图系统', '移动状态']) && parseCommandValue(command.args[1]) === null) {
                        _.set(data, path, null); return checkSchema(data, command, true);
                    }
                    const 现值 = path ? _.get(data, path) : data;
                    if (写入只读(path, 现值)) return null;
                    const 原值 = parseCommandValue(command.args[1]);
                    const 保护 = 剥只读子键(path, 原值, 现值);
                    if (保护.拒绝) {
                        if (notification_enabled)
                            reportError('warn', 保护.拒绝, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        return null;
                    }
                    if (保护.保留 && notification_enabled)
                        reportError('warn', '该容器含脚本只读字段，模型把它写成非对象值，已保留现值并忽略该赋值：' + 保护.保留, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                    const 值 = 保护.值;
                    // 整块只含只读子键（如用一个新对象覆盖 地图系统）：拒绝整条，绝不把脚本区清成空壳
                    if (原值 && typeof 原值 === 'object' && !Array.isArray(原值) && Object.keys(原值).length > 0
                        && (!值 || typeof 值 !== 'object' || Object.keys(值).length === 0)) {
                        if (notification_enabled)
                            reportError('warn', '整块写入只含脚本只读字段，已忽略：' + (path ? path.join('.') : '(根)'), `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        return null;
                    }
                    if (path) {
                        _.set(data, path, 值);
                    }
                    else {
                        data = 值;
                    }
                    return checkSchema(data, command, true);
                }
                case 'add': {
                    const path = parsePath(command.args[0]);
                    if (!path || 写入只读(path, _.get(data, path))) {
                        return null;
                    }
                    const old_value = _.get(data, path);
                    const old_value_type = typeof old_value;
                    if (old_value_type !== 'number') {
                        if (notification_enabled) {
                            reportError('warn', [
                                `✖ 不能对非数字类型 '${old_value_type}' 进行加减运算`,
                                `  → 路径: ${path}`,
                                `  → 原值: ${JSON.stringify(old_value)}`,
                            ].join('\n'), `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        }
                        return null;
                    }
                    const delta_value = parseCommandValue(command.args[1]);
                    _.update(data, path, value => value + Number(delta_value));
                    return checkSchema(data, command, true);
                }
                case 'insert': {
                    const path = parsePath(command.args[0]);
                    if (isReadonlyPath(path)) {
                        return null;
                    }
                    const key_or_index = parseCommandValue(command.args[1]);
                    // insert 的「现值」必须按落点取，不能拿整个集合当现值——数组集合会命中「容器类型替换」保护，
                    // 把整只旧数组当成新元素写进去（或被 schema 拒绝，合法新物品根本没插进去）：
                    //   · 数组（push / splice）：插入的是新元素，没有现值 → undefined（只剥离、不保留）
                    //   · 对象 2 参（_.assign 合并）：按现集合逐键保留只读子树
                    //   · 对象 3 参（写指定键）：按该键现值保留；该键路径本身只读 → 直接拒绝
                    const 当前集合 = path ? _.get(data, path) : data;
                    const 原插值 = parseCommandValue(command.args.at(-1));
                    if (!Array.isArray(当前集合) && command.args.length !== 2
                        && 当前集合 && typeof 当前集合 === 'object'
                        && isReadonlyPath(_.toPath(path).concat(String(key_or_index)))) {
                        if (notification_enabled)
                            reportError('warn', '插入目标是脚本只读字段，已拒绝：' + path + '.' + String(key_or_index), `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        return null;
                    }
                    const 插入现值 = Array.isArray(当前集合)
                        ? undefined
                        : (command.args.length === 2
                            ? (原插值 && typeof 原插值 === 'object' ? 当前集合 : undefined)
                            : (当前集合 && typeof 当前集合 === 'object' ? 当前集合[String(key_or_index)] : undefined));
                    // 对象三参 insert 的真实落点是 path.key（insert 内 collection[String(key_or_index)] = value），
                    // 只读判定必须按落点路径做：否则 insert('顶层','地图系统',{当前节点ID:'伪造'}) 会把 当前节点ID
                    // 判成 顶层.当前节点ID（非只读）放过，并借整块赋值覆盖脚本只读子树（当前节点ID/储藏点）。
                    const 落点路径 = (Array.isArray(path) ? path : _.toPath(path));
                    // 数组元素写入：落点必须补一段「元素下标」，否则 剥只读子键 会按集合路径递归，
                    // 使按段位固定深度判定的元素字段只读规则（如 登场人物卡片 的背景故事/外表描述/当前行动目标）错过闸门。
                    // push／'-'／2 参的落点下标在插入前不成立，用占位段 '0'：只读判定只看段位、不看下标取值。
                    const 落点路 = Array.isArray(当前集合)
                        ? 落点路径.concat(String(command.args.length === 2 || key_or_index === '-' ? '0' : key_or_index))
                        : (command.args.length !== 2 && String(key_or_index ?? '') !== '' ? 落点路径.concat(String(key_or_index)) : path);
                    const 插值保护 = 剥只读子键(落点路, 原插值, 插入现值);
                    if (插值保护.拒绝) {
                        if (notification_enabled)
                            reportError('warn', 插值保护.拒绝, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        return null;
                    }
                    if (插值保护.保留 && notification_enabled)
                        reportError('warn', '该容器含脚本只读字段，模型把它写成非对象值，已保留现值并忽略该赋值：' + 插值保护.保留, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                    const value = 插值保护.值;
                    // 第三个参数＝本次落点专用的插值（nil 集合回退成数组时须换成带元素下标的剥离结果），默认保持原值
                    const insert = (data, should_toastr, 插值 = value) => {
                        const collection = path === '' ? data : _.get(data, path);
                        const is_array = _.isArray(collection);
                        if (command.args.length === 2) {
                            if (is_array) {
                                collection.push(插值);
                            }
                            else {
                                _.assign(collection, 插值);
                            }
                        }
                        else if (is_array) {
                            collection.splice(key_or_index === '-' ? collection.length : key_or_index, 0, 插值);
                        }
                        else {
                            collection[String(key_or_index)] = 插值;
                        }
                        return checkSchema(data, command, should_toastr);
                    };
                    const collection = path === '' ? data : _.get(data, path);
                    const is_nil = _.isNil(collection);
                    if (!is_nil && !_.isArray(collection) && !_.isPlainObject(collection)) {
                        return null;
                    }
                    if (!is_nil) {
                        return insert(data, true);
                    }
                    const filled = _(_.cloneDeep(data));
                    const result_as_object = insert(filled.set(path, {}).value(), false);
                    if (result_as_object) {
                        return result_as_object;
                    }
                    // nil 集合回退成数组时，落盘的同样是「数组元素」：只读判定必须像上面的数组分支一样补一段元素下标，
                    // 否则按段位固定深度判定的元素字段只读规则（登场人物卡片 的背景故事/外表描述/当前行动目标）
                    // 会按集合路径判定而错过闸门，三只读叶随新卡一起落盘。下标只用于占位（只读判定只看段位、不看取值）。
                    const 回退路 = (Array.isArray(path) ? path : _.toPath(path))
                        .concat(command.args.length !== 2 && /^\d+$/.test(String(key_or_index ?? '')) ? String(key_or_index) : '0');
                    const 回退保护 = 剥只读子键(回退路, 原插值, undefined);
                    if (回退保护.拒绝) {
                        if (notification_enabled)
                            reportError('warn', 回退保护.拒绝, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        return null;
                    }
                    return insert(filled.set(path, []).value(), true, 回退保护.值);
                }
                case 'delete': {
                    const path = command.args.map(parsePath).join('.');
                    const path_array = _.toPath(path);
                    if (写入只读(path_array, _.get(data, path_array))) {
                        return null;
                    }
                    const [根, 敌类, 敌人ID] = path_array;
                    const 战场离场 = path_array.length === 3 && 根 === '敌人'
                        && ['人类敌人', '感染者敌人'].includes(敌类)
                        && Object.hasOwn(data.敌人?.[敌类] ?? {}, 敌人ID);
                    if (!战场离场 && 只读叶存在(_.get(data, path_array), path_array, 0)) {
                        if (notification_enabled)
                            reportError('warn', '删除会连带移除脚本只读字段，已拒绝：' + path, `发生变量更新错误, 可能需要重Roll: ${command.full_match}`);
                        return null;
                    }
                    // 保留路径分段，避免 `inventory.v2` 这类带点号的键被重新解释成多层路径。
                    const parent_path = _.dropRight(path_array);
                    const parent = _.get(data, parent_path);
                    if (_.isArray(parent)) {
                        _.pullAt(parent, Number(_(path_array).last()));
                    }
                    else {
                        _.unset(data, path_array);
                    }
                    return checkSchema(data, command, true);
                }
            }
            return null;
        };
        const consumed_indices = [];
        commands.forEach((command, index) => {
            const 定时写前 = 定时中 ? _.cloneDeep(variables.stat_data) : null;
            const 定时原命令 = 定时中 ? _.cloneDeep(command) : null;
            定时规范化 = [];
            let data = _.cloneDeep(variables.stat_data);
            if (command.type === 'move') {
                const from_path = parsePath(command.args[0]);
                if (!_.has(data, from_path)) {
                    if (notification_enabled) {
                        reportError('warn', `移动源路径不存在: ${from_path}`, `发生变量更新错误，可能需要重Roll: ${command.full_match}`);
                    }
                    return;
                }
                // 移动＝删除源路径再写目标：源含脚本只读子树时，删除会丢身份，整条移动拒绝
                const 源路径数组 = _.toPath(from_path);
                if (写入只读(源路径数组, _.get(data, 源路径数组)) || 只读叶存在(_.get(data, 源路径数组), 源路径数组, 0)) {
                    if (notification_enabled) {
                        reportError('warn', '移动源含脚本只读字段，已拒绝整条移动：' + from_path, `发生变量更新错误，可能需要重Roll: ${command.full_match}`);
                    }
                    return;
                }
                const value = _.get(data, from_path);
                const to_path = parsePath(command.args[1]);
                data = applyCommand(data, { ...command, type: 'delete', args: [from_path] });
                data = applyCommand(data, { ...command, type: 'set', args: [to_path, value] });
            }
            else {
                data = applyCommand(data, command);
            }
            // 顶层 delete/move 会让 data 少一个键，仅按 data 现有键比较会误判为没有变化；
            // 对象展开也不会删除旧键，因此合并前需要显式清理被移除的源路径。
            const removed_paths = command.type === 'delete'
                ? [_.toPath(command.args.map(parsePath).join('.'))]
                : command.type === 'move'
                    ? [_.toPath(parsePath(command.args[0]))]
                    : [];
            const has_removed_value = data !== null && removed_paths.some(path => _.has(variables.stat_data, path) && !_.has(data, path));
            if (data !== null && (has_removed_value || !_.isEqual(data, _.pick(variables.stat_data, Object.keys(data))))) {
                removed_paths.forEach(path => {
                    if (!_.has(data, path)) {
                        _.unset(variables.stat_data, path);
                    }
                });
                variables.stat_data = { ...variables.stat_data, ...data };
                consumed_indices.push(index);
                if (定时中) {
                    const 暂存 = 定时桥('mvu-write', { variables, before: 定时写前, command: 定时原命令, normalizationObservations: 定时规范化 });
                    if (暂存?.discarded === true) {
                        variables.stat_data = 定时写前;
                        return;
                    }
                    observeMergedPaths(定时写前, variables.stat_data, 'registered-mvu-write', 定时原命令);
                }
            }
        });
        _.pullAt(commands, consumed_indices);
        if (定时中) {
            mergedShadow = variables;
            定时桥('mvu-end', { variables });
        }
    });
    监听结构('mag_command_parsed_ended_for_zod', (_variables, commands) => {
        commands.length = 0;
    });
    监听结构('mag_variable_update_ended_for_zod', variables => {
        _.set(variables, 'schema', '没有用别管这个');
        _.unset(variables, 'display_data');
        _.unset(variables, 'delta_data');
    });
    console.info('变量结构注册成功');
}
function reportError(level, content, title) {
    // 报错文案会被模型内容污染（command.full_match 直接来自模型输出）：先转义再插 <br>，
    // 否则模型文本里的 HTML 标签/事件属性会原样进入 toastr（escapeHtml:false 时即为注入面）。
    const 转义 = (文) => String(文 == null ? '' : 文)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    toastr[level === 'warn' ? 'warning' : 'error'](转义(content).replaceAll('\n', '<br>'), `[MVU zod]` + 转义(title), {
        escapeHtml: false,
    });
    console[level](`${title}\n${content}`);
}
function trimQuotesAndBackslashes(string) {
    return string.replace(/^[\\"'` ]*(.*?)[\\"'` ]*$/, '$1');
}
function parsePath(string) {
    return (trimQuotesAndBackslashes(string)
        // 一些错误提示词写法会导致 AI 在更新变量时带上 `stat_data.` 或 `status_current_variables.` 前缀, 这里将它去掉
        .replace(/^(?:stat_data|status_current_variables)\./, ''));
}
function parseCommandValue(string) {
    if (typeof string !== 'string') {
        return string;
    }
    const value = parseCommandValueImpl(string);
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (Array.isArray(value)) {
        return value.map(item => (item instanceof Date ? item.toISOString() : item));
    }
    return value;
}
function parseCommandValueImpl(string) {
    const trimmed = string.trim();
    if (trimmed === 'true') {
        return true;
    }
    if (trimmed === 'false') {
        return false;
    }
    if (trimmed === 'null') {
        return null;
    }
    if (trimmed === 'undefined') {
        return undefined;
    }
    try {
        return JSON.parse(trimmed);
    }
    catch (e) {
        // 数据层绝不执行代码：模型给的值只是「数据」，对象/数组外形一律交给下面的 YAML 纯数据解析。
        // 历史实现把 `{...}`/`[...]` 当表达式求值（动态构造函数执行）→ 模型文本可借变量命令在脚本 iframe 里
        // 执行任意 JS；该路径已整段移除，只保留纯数据解析。
    }
    try {
        return YAML.parse(trimmed);
    }
    catch (e) {
        /** empty */
    }
    return trimQuotesAndBackslashes(string);
}
// 注册 Schema：可重入（同一实例只注册一次；被接管后监听被摘、接管者又被移除时由巡检重新注册，
// 防「schema 校验静默失效」——注册动作与监听摘除必须对称）
function 注册结构() {
    if (结构已注册)
        return;
    if (!脚本在任())
        return;
    清理结构监听();
    结构已注册 = true;
    try {
        registerMvuSchema(Schema);
    }
    catch (e) {
        清理结构监听();
        结构已注册 = false;
        throw e;
    }
}
$(() => { 注册结构(); });
// 复活巡检：仍在任但尚未注册（曾让位、接管者已被移除）→ 重新注册；注册成功后自停，无常驻开销
// ★巡检必须常驻：①不能登记进 退场栈（被接管时退场栈会执行，清掉即放弃复活）；
//   ②不能"注册成功即自停"——接管时本实例的注册会被置回 false，自停就再也起不来了。
//   每跳只是一次布尔判断，开销可忽略；iframe 销毁时随宿主一起消失。
const 注册巡检 = (typeof setInterval === 'function') ? setInterval(function () {
    try {
        if (结构已注册)
            return;
        if (!脚本在任())
            return;
        注册结构();
    }
    catch (e) { /* 忽略 */ }
}, 3000) : null; // 无定时器宿主（裸 vm / 沙箱）下不强求巡检
const 小手机脚本字段 = ['废土日志', '拍照相册', '求生指北', '同行档案', '天气预报', '成就列表'];
// 解析助手实际写入的 _派生 字段白名单；其余 _派生 均为脚本/前端维护，只读
const 派生可写 = new Set([
    '移动请求', '路线待办', '生火请求', '生火待办', '装备请求', '饮食请求', '使用待办', '使用请求', '创伤救治请求',
    '丢弃请求', '拆分请求', '储藏点待办', '储藏点请求', '赠予待办', '赠予请求',
    '制作待办', '制作请求', '制作标记请求', '设备开关请求', '充电请求',
    '跳跃补给', '本轮睡眠', '同行睡眠分钟', '同伴战斗袭击', '拍照请求', '照片展示待办', '叙事回执', '洗澡请求',
    '日志游标', '营养补记申报', '决战重围已消费',
    // 同轮完整顺序：AI 可写的步骤数组（操作序列结果 由脚本写入，不进白名单）
    '操作序列', '定时输入',
]);
const isReadonlyPath = (path, 数据 = null, 已有值, 判定物品计算 = true) => {
    if (typeof path === 'string') {
        path = _.toPath(path);
    }
    const 段们 = Array.isArray(path) ? path : [];
    if (判定物品计算 && 物品计算只读(段们, 数据, 已有值)) return true;
    if (段们[0] === '顶层' && 段们[1] === '区域污染等级') return true;
    if (段们[0] === '角色' && ['重要角色', '路人角色'].includes(段们[1]) && ['角色目击物品', '角色状态目击'].includes(段们[3]))
        return true;
    if (段们[0] === '敌人' && (段们[1] === '人类敌人' && 段们[3] === '敌人目击物品' || 段们[1] === '人类敌人档案' && 段们[3] === '已目击物品快照'))
        return true;
            if (段们[0] === '主角' && 段们[1] === '饮食' && ['最近三天饮食', '营养状态'].includes(段们[2])) return true;
    if (段们[0] === '敌人' && 段们[1] === '感染者敌人' && (段们[3] === '纯铜异物' || 段们[3] === '铜毒' && ['是否触发', '致死量', '剩余分钟', '是否暂停'].includes(段们[4]))) return true;
    if (段们[0] === '顶层' && 段们[1] === '附加环境' && 段们.length >= 3 && 数据?.顶层?.附加环境?.[段们[2]]?._来源 === '篝火') return true;
    if (段们[0] === '顶层' && 段们[1] === '地图系统' && 段们[2] === '移动状态' && 段们[3] === '$确认后接续')
        return true;
    // 小手机模块/冷代码维护的记录展示字段：解析助手严禁写入（拍照走 顶层._派生.拍照请求）
    const 小 = 段们.indexOf('小手机');
    if (小 >= 0 && 小 + 1 < 段们.length && 小手机脚本字段.includes(段们[小 + 1]))
        return true;
    // 脚本专属容器根路径整块拦截（防解析助手 set 顶层.小手机/顶层.死亡回归系统/顶层._派生 整体覆盖脚本区）
    if (段们[0] === '顶层') {
        if (段们[1] === '小手机') {
            if (段们.length <= 2 || 段们[2] !== '设备状态' || 段们.length <= 3)
                return true;
        }
        if (段们[1] === '死亡回归系统' && (段们.length <= 2 || 段们[2] !== '本次死亡记录'))
            return true;
        if (段们[1] === '_派生' && (段们.length <= 2 || !派生可写.has(段们[2])))
            return true;
        if (段们[1] === '情境标志') {
            if (段们[2] === '可安全长休') return true;
            if (段们[2] === '驻留条件' && 段们.length > 3) return true;
        }
        if (段们[1] === '_派生' && 段们.length > 3) {
            if (段们[2] === '跳跃补给' && !(段们.length === 4 && ['食物分钟', '饮水分钟'].includes(段们[3]))) return true;
            if (段们[2] === '本轮睡眠' && !(段们.length === 4 && ['开始', '结束', '保持清醒'].includes(段们[3]))) return true;
        }
        // 脚本权威子字段：解析助手不得写（冷代码/开局初始化唯一写入；防伪造储藏点把物品凭空增殖）
        if (段们[1] === '地图系统' && ['当前节点ID', '储藏点', '移动状态'].includes(段们[2]))
            return true;
        if (段们[1] === '跳跃时间' && 段们[2] === '可安全跳跃至')
            return true;
        // 数值历史是 冷代码 记史() 的滚动窗口（真实路径 顶层._派生.数值历史）；解析助手偶见漏 _派生 的
        // 写法（/顶层/数值历史/…），该路径不存在，delta 会抛「不能对非数字类型做加减」告警并让玩家
        // 看到每轮「发生变量更新错误」。按脚本区整块拦截，使该命令静默丢弃。
        if (段们[1] === '数值历史')
            return true;
    }
    // 冷代码结算的机械数值/天气/死亡计数：解析助手不写（由冷代码/小手机/存读档脚本唯一结算）
    // 架势由冷代码按轮恢复/结算（禁止"开战置满"）→ 解析助手不得写 当前架势（写入被静默丢弃）
    if (段们[0] === '主角' && ['能量', '水分', '死亡次数', '健康', '精神', '电量', '暴露度', '健康累计缺失时长', '生理周期', '性别', '当前架势'].includes(段们[1]))
        return true;
    // 开局选项固定的字段＝开局锁定（重新生成开场白会重跑一次变量解析，必须挡住它改这些）
    if (段们[0] === '顶层' && ['开局配置', '当前难度', '开局路线'].includes(段们[1]))
        return true;
    // 已有敌人当前架势归脚本；新建首赋与物种上限仍按原规则放行。
    if (段们[0] === '敌人' && ['人类敌人', '感染者敌人'].includes(段们[1])
        && 段们[3] === '敌人架势' && 段们[4] === '当前'
        && _.has(数据, 段们.slice(0, 5))) return true;
    // 人类敌人档案＝小手机侧归档区（解析助手只维护战场实体 敌人.人类敌人）
    if (段们[0] === '敌人' && 段们[1] === '人类敌人档案')
        return true;
    // 角色档案文案＝小手机侧生成与补全（解析助手只维护数值/状态/羁绊等机械与叙事字段）
    if (段们[0] === '角色' && ['重要角色', '路人角色'].includes(段们[1]) && ['人物档案', '角色人设摘要'].includes(段们[3]))
        return true;
    if (段们[0] === '角色' && 段们[1] === '登场人物卡片' && ['背景故事', '外表描述', '当前行动目标'].includes(段们[3]))
        return true;
    if (段们[0] === '角色' && 段们[1] === '路人角色' && 段们[3] === '角色健康')
        return true;
    // 重要角色机械数值（人物资源/暴露/周期由冷代码结算；疾病/效果/状态目击/心情由 AI 通道写入）
    if (段们[0] === '角色' && 段们[1] === '重要角色' && ['角色健康', '角色能量', '角色水分', '角色精神', '角色暴露度', '生理周期'].includes(段们[3]))
        return true;
    if (段们[0] === '顶层' && 段们[1] === '天气')
        return true;
    // 死亡回归系统：脚本唯一维护（回归开关/检查点队列/窗口/回溯终点）；本次死亡记录仅叙事字段放行
    // 脚本补全字段（死亡地点/是否连续死亡/本次轮回次数）只读——防解析助手重复 +1 死亡次数/提前写回归态
    if (段们[0] === '顶层' && 段们[1] === '死亡回归系统') {
        const 子 = 段们[2], 孙 = 段们[3];
        if (子 && ['是否触发回归', '回归中', '每次回归精神消耗', '当前激活存档下标', '检查点队列', '已回溯存档', '连续死亡窗口截止时间', '最终回溯终点', '随机排期'].includes(子))
            return true;
        if (子 === '本次死亡记录' && (!孙 || ['死亡地点', '是否连续死亡', '本次轮回次数'].includes(孙)))
            return true;
    }
    // _派生 仅放行解析助手实际写入的请求/待办/叙事回执字段，其余脚本字段只读
    const 派 = 段们.indexOf('_派生');
    if (派 >= 0 && 派 + 1 < 段们.length && !派生可写.has(段们[派 + 1]))
        return true;
    return 段们.some(p => p.startsWith('_') && p !== '_派生');
};
let mergedShadow = null;
const mergedSchemaObservations = [];
function observeMergedPaths(before, after, source, command) {
    const changes = [];
    function walk(a, b, path = []) {
        if (!a || typeof a !== 'object' || Array.isArray(a) || !b || typeof b !== 'object' || Array.isArray(b))
            return;
        for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
            const p = path.concat(key);
            const beforePresent = Object.hasOwn(a, key), afterPresent = Object.hasOwn(b, key);
            if (beforePresent !== afterPresent)
                changes.push({ path: p, beforePresent, afterPresent });
            else if (a[key] && typeof a[key] === 'object' && b[key] && typeof b[key] === 'object')
                walk(a[key], b[key], p);
            else if (!Object.is(a[key], b[key]))
                changes.push({ path: p, beforePresent, afterPresent, kind: 'normalized-value', beforeType: typeof a[key], afterType: typeof b[key] });
        }
    }
    walk(before, after);
    mergedSchemaObservations.push({ source, commandType: command?.type ?? null, changes });
}
export function readMergedSchemaContract() { return { schema: Schema, isReadonlyPath, readShadow: () => mergedShadow, observations: mergedSchemaObservations }; }
