export function createColdMarchBusiness(deps) {
const {移动线号,移动代次,生成前归属,移动现上下文,minutesBetween,白天分钟数,addMin,时间基准ms,路网节点,规划链校验,asArr,查找路段,效果加成聚合,行军输入票据,行军输入仍在,撤行军剧情通知,算6小时边界,算下一时段边界,格式化,重置跳跃,移动捕获,移动串行,取Mvu对象,移动仍在,_,可安全跳跃至计算,场景污染时限,置行军剧情通知,isClearPeriod,readStoryTimeBoundary}=deps;
function 行军已提交决定仍在(顶, c, k) {
  const ctx = 移动现上下文(), u = ctx?.chat?.[k?.用户楼];
  if (!k || c.行程 !== 行军身份(顶) || c.聊天 !== 生成前归属(ctx).聊天 || c.线 !== 移动线号(顶._派生) || c.停点?.身份 !== k.停点) return false;
  if (k.用户楼 <= c.停点.用户下界 || u?.is_user !== true || u.is_system === true || typeof u.mes !== 'string' || u.mes.trim() !== k.确认文本) return false;
  const 票 = 行军输入票据.get(k.代次);
  return !票 || 行军输入仍在(票, true);
}
function 行军身份(顶) {
  const m = 顶?.地图系统?.移动状态, p = 顶?._派生;
  if (!m || !m.开始时间 || !m.目标节点ID) return '';
  return JSON.stringify([移动线号(p), 移动代次(p), p?.移动最近消费ID || '', m.开始时间, m.路线ID, m.途经节点链, m.各段时间, m.总时间, m.目标节点ID, m.行军模式]);
}
function 行军控制(数据) {
  const 顶 = 数据.顶层, 派 = 顶._派生 || (顶._派生 = {}), id = 行军身份(顶);
  let c = 派.$行军控制;
  if (c != null && (typeof c !== 'object' || Array.isArray(c) || typeof c.行程 !== 'string' || typeof c.聊天 !== 'string'
    || !Number.isSafeInteger(c.线) || c.线 < 0 || !Number.isSafeInteger(c.序号) || c.序号 < 0 || !Number.isFinite(c.已走分钟) || c.已走分钟 < 0
    || !Array.isArray(c.界限) || !Object.hasOwn(c, '停点') || !Object.hasOwn(c, '本段') || !Object.hasOwn(c, '继续核验') || typeof c.首继续 !== 'string')) {
    throw Error('行军控制形状损坏，停止本段准备');
  }
  if (!c || c.行程 !== id || c.聊天 !== 生成前归属(移动现上下文()).聊天 || c.线 !== 移动线号(派)) {
    const m = 顶.地图系统?.移动状态;
    c = 派.$行军控制 = { 行程: id, 聊天: 生成前归属(移动现上下文()).聊天 || '', 线: 移动线号(派), 序号: 0, 界限: [], 停点: null, 本段: null, 首继续: '', 继续核验: null,
      已走分钟: m ? Math.max(0, (Number(m.总时间) || 0) - (Number(m.剩余分钟) || 0)) : 0 };
  }
  return c;
}
function 行军已走分钟(顶, m) {
  const c = 顶?._派生?.$行军控制;
  if (c && c.行程 === 行军身份(顶) && c.聊天 === 生成前归属(移动现上下文()).聊天 && c.线 === 移动线号(顶._派生)) return Math.max(0, Number(c.已走分钟) || 0);
  return Math.max(0, (Number(m.总时间) || 0) - (Number(m.剩余分钟) || 0));
}
function 建确认路段行程(顶, 请求, 段, 系数, 后续链 = []) {
  const 地图 = 顶.地图系统, 分钟 = Number(段.时间) * 系数, 名 = id => 路网节点(id)?.名称 || id;
  地图.移动状态 = { 路线ID: 段.路段ID, 路线名: 名(段.起) + ' → ' + 名(段.止), 目标节点ID: 段.止, 目标节点名: 名(段.止),
    途经节点链: [段.起, 段.止], 各段时间: [分钟], 总时间: 分钟, 剩余分钟: 分钟, 开始时间: 顶.时间, 行军模式: 请求.行军模式 || '常行军', $确认后接续: 后续链.length >= 2 };
  if (后续链.length >= 2) {
    const 校 = 规划链校验(后续链);
    地图.剩余规划 = { 节点链: 后续链, 行军模式: 请求.行军模式 || '常行军', 终点节点ID: 后续链.at(-1),
      待确认段: 校.段?.[0]?.危险 ? { 起点: 校.段[0].起, 终点: 校.段[0].止, 路段ID: 校.段[0].路段ID } : null, 失效原因: 校.错误 || '' };
  } else 地图.剩余规划 = null;
  顶.跳跃时间 = 顶.跳跃时间 || {};
  Object.assign(顶.跳跃时间, { 跳跃状态: '请求中', 目标时间: addMin(时间基准ms(顶.时间), 分钟), 跳跃前时间: 顶.时间,
    跳跃分钟数: 分钟, 跳跃前位置快照: { 地点: 顶.地点 || '', 环境感染度: 顶.环境感染度 || '清朗' } });
}
function 行军硬停止(数据, 准备 = false) {
  const 顶 = 数据.顶层, 主 = 数据.主角 || {}, m = 顶.地图系统?.移动状态;
  if (主.生命状态 !== '存活' || !(Number(主.健康) > 0)) return '身体已无法行动';
  if (顶.情境标志?.战斗中 === true || asArr(顶.行动标签).includes('战斗')) return '眼下仍在交战';
  const 状态 = asArr(主.状态?.全身).find(x => ['力竭', '束缚', '昏迷'].includes(x));
  if (状态) return '当前' + 状态;
  if (!m) return 准备 ? '' : '没有可继续的行程';
  const automatic = 顶._派生?.$自动路线;
  if (automatic && automatic.status !== 'active') return automatic.status === 'paused' ? '行程已经暂停' : '当前路线无法通行';
  if (!automatic && !asArr(m.途经节点链).includes(顶.地图系统.当前节点ID)) return '当前位置已离开原路线';
  if (!automatic && !isClearPeriod(顶.时间) && ['暗雾', '瘴流'].includes(顶.环境感染度)) return '当地的' + 顶.环境感染度 + '使行程暂停';
  return '';
}

function 行军最远位置(顶, m, 分钟) {
  const 链 = asArr(m.途经节点链), 时 = asArr(m.各段时间);
  const 名 = id => 路网节点(id)?.名称 || '';
  let 余 = Math.max(0, Number(m.总时间) - Number(m.剩余分钟)) + 分钟;
  for (let i = 0; i + 1 < 链.length; i++) {
    if (余 < 0.000001) return 名(链[i]) || 顶.地点;
    const 分 = Number(时[i]);
    if (!Number.isFinite(分) || 分 < 0) break;
    if (余 < 分 - 0.000001) {
      const 起 = 名(链[i]), 止 = 名(链[i + 1]);
      return 起 && 止 ? 起 + '至' + 止 + '途中' : 顶.地点;
    }
    余 -= 分;
  }
  return 名(链.at(-1)) || m.目标节点名 || 顶.地点;
}
function 行军路段(顶, m) {
  const 链 = asArr(m.途经节点链), 时 = asArr(m.各段时间);
  const 已走 = Math.max(0, Number(m.总时间) - Number(m.剩余分钟));
  let 累 = 0;
  for (let i = 0; i + 1 < 链.length; i++) {
    累 += Number(时[i]) || 0;
    if (已走 < 累) return [(路网节点(链[i]) || {}).名称 || 链[i], (路网节点(链[i + 1]) || {}).名称 || 链[i + 1]].join(' → ');
  }
  return m.路线名 || m.目标节点名;
}
function 行军身体来源(数据, c, 夜休) {
  const 主 = 数据.主角 || {}, 项 = [];
  for (const [源, 因, 系] of [['能量', '饥饿', 2], ['水分', '缺水', 2], ['精神', '困倦', 1 / 12]]) {
    const 数 = Math.max(0, Number(主[源]) || 0), 效 = Math.max(0, 1 + (效果加成聚合(主, '主角.' + 源 + '消耗速度').percent || 0) / 100);
    // 补给/睡眠实际恢复后才重新武装；纯重算不更换同一耗尽来源。
    let 旧 = c.界限.find(x => x.来源 === 源 && x.有效);
    if (旧 && 数 > 0 && 旧.已停止) { 旧.有效 = false; 旧 = null; }
    if (!旧) {
      if (!Number.isSafeInteger(c.序号 + 1)) throw Error('行军界限序号不可分配');
      旧 = { 身份: c.行程 + ':' + (++c.序号), 来源: 源, 原因: 因, 有效: true, 已停止: false, 已继续: false, 预计时刻: '' };
      c.界限.push(旧);
    }
    if (旧.已继续 || 夜休) continue;
    const 分 = 效 === 0 ? Infinity : 源 === '精神' ? 数 / (系 * 效) + 120 : Math.floor(数 / (系 * 效));
    if (Number.isFinite(分) && (!旧.预计时刻 || (数 > 0 && !旧.已停止))) 旧.预计时刻 = addMin(时间基准ms(数据.顶层.时间), 分);
    项.push({ 界限: 旧, 分钟: 效 === 0 ? Infinity : Math.max(0, minutesBetween(旧.预计时刻, 数据.顶层.时间)) });
  }
  return 项;
}
function 行军继续原文(顶, c) {
  const s = c.停点, m = 顶.地图系统?.移动状态;
  if (!s || !m) return '';
  return `我已知${s.时间}因${s.原因}停下，仍决定沿${m.路线名}继续原行程至${m.目标节点名}。`;
}
function 行军继续状态(数据) {
  const 顶 = 数据?.顶层, c = 顶?._派生?.$行军控制;
  if (!c || !c.停点 || c.行程 !== 行军身份(顶) || c.聊天 !== 生成前归属(移动现上下文()).聊天 || c.线 !== 移动线号(顶._派生)) return { 已授权: false, 确认文本: '' };
  return { 已授权: c.停点.已继续 === true && !c.继续核验, 确认文本: c.停点.已停止 && !c.停点.已继续 ? 行军继续原文(顶, c) : '' };
}
function 核验行军继续(数据, c, 生成信息) {
  if (!c.停点?.已停止 || c.停点.已继续 || c.行程 !== 行军身份(数据.顶层)) return false;
  const 票 = 生成信息.行军输入;
  if (!['normal', '', undefined].includes(生成信息.类型) || !行军输入仍在(票) || 票.用户楼 <= c.停点.用户下界) return false;
  const 必 = 行军继续原文(数据.顶层, c);
  const 文 = 票.文本;
  if (!必 || 文 !== 必) return false;
  for (const id of c.停点.界限) {
    const x = c.界限.find(x => x.身份 === id && x.有效 && x.已停止);
    if (!x) return false;
  }
  for (const id of c.停点.界限) c.界限.find(x => x.身份 === id).已继续 = true;
  c.停点.已继续 = true;
  c.继续核验 = { 代次: 票.代次, 用户楼: 票.用户楼, 停点: c.停点.身份, 确认文本: 文 };
  c.首继续 = c.停点.原因;
  c.本段 = null;
  撤行军剧情通知(数据.顶层);
  return true;
}
function 确认行军继续提交(数据) {
  const c = 数据.顶层?._派生?.$行军控制, k = c?.继续核验;
  if (!k) return true;
  if (行军已提交决定仍在(数据.顶层, c, k)) {
    c.继续核验 = null; 行军输入票据.delete(k.代次); return true;
  }
  for (const id of c.停点?.界限 || []) { const x = c.界限.find(x => x.身份 === id); if (x) x.已继续 = false; }
  if (c.停点) c.停点.已继续 = false;
  c.继续核验 = null; c.首继续 = ''; c.本段 = null;
  撤行军剧情通知(数据.顶层);
  return false;
}
function 算行军本段(数据, 原目标 = null) {
  const 顶 = 数据.顶层, m = 顶.地图系统?.移动状态;
  if (!m || 行军硬停止(数据)) return null;
  const 起 = 时间基准ms(顶.时间);
  if (!Number.isFinite(起) || !(Number(m.剩余分钟) > 0)) return null;
  const c = 行军控制(数据);
  if (c.停点?.原因 === '三灾殃重围' && c.停点.已停止 && !c.停点.已继续) return null;
  const 模式 = m.行军模式 === '急行军' ? '急行军' : '常行军';
  const 已走 = 行军已走分钟(顶, m);
  m.剩余分钟 = Math.max(0, Number(m.总时间) - 已走);
  if (!(m.剩余分钟 > 0)) return null;
  const 夜休 = 模式 === '常行军' && (new Date(起).getHours() >= 18 || new Date(起).getHours() < 6);
  const 边 = 时间基准ms(模式 === '急行军' ? 算6小时边界(顶.时间) : 算下一时段边界(顶.时间));
  let 分钟 = (边 - 起) / 60000;
  if (!夜休) 分钟 = Math.min(分钟, Number(m.剩余分钟));
  if (原目标 && Number.isFinite(时间基准ms(原目标))) 分钟 = Math.min(分钟, Math.max(0, minutesBetween(原目标, 顶.时间)));
  const 身 = 行军身体来源(数据, c, 夜休), 最 = Math.min(...身.map(x => x.分钟));
  if (c.首继续 && !c.界限.some(x => x.有效 && x.已继续 && Number(数据.主角?.[x.来源]) <= 0)) c.首继续 = '';
  const 健 = asArr(顶.跳跃时间?.限制因素列表).find(x => x.因素 === '健康风险');
  const 硬 = 健?.预计安全至 ? Math.max(0, minutesBetween(健.预计安全至, 顶.时间)) : Infinity;
  const 普通终 = 分钟;
  const 收束 = readStoryTimeBoundary(数据, 起);
  const 污染时限 = 场景污染时限?.(数据, 起)?.预计安全至;
  const 污染分钟 = 污染时限 > 顶.时间 ? minutesBetween(污染时限, 顶.时间) : Infinity;
  分钟 = Math.max(0, Math.min(分钟, 最, 硬, 收束, 污染分钟));
  const 停 = (最 < 普通终 || (原目标 && c.停点?.时间 === 原目标 && 最 === 普通终)) && 最 <= 硬 && 最 <= 收束 && 最 <= 污染分钟 ? 身.filter(x => Math.abs(x.分钟 - 最) < 0.000001).map(x => x.界限) : [];
  const 点 = 停.length ? { 身份: JSON.stringify(停.map(x => x.身份)), 界限: 停.map(x => x.身份), 原因: 停.map(x => x.原因).join('、'), 时间: 格式化(起 + 分钟 * 60000), 已停止: false, 已继续: false, 用户下界: -1 } : null;
  if (点 && c.停点?.身份 === 点.身份) Object.assign(点, { 已停止: c.停点.已停止, 已继续: c.停点.已继续, 用户下界: c.停点.用户下界 });
  if (点) c.停点 = 点;
  const 本 = { 身份: JSON.stringify([c.行程, 顶.时间, 格式化(起 + 分钟 * 60000)]), 行程: c.行程, 起: 顶.时间, 止: 格式化(起 + 分钟 * 60000), 分钟, 模式, 夜休, 路段: 行军路段(顶, m), 地点: (夜休 ? 顶.地点 : 行军最远位置(顶, m, 分钟)) || '当前所在处', 停点: 点, 继续原因: c.首继续, 已结算: false };
  return 本;
}
function 行军本段正文(本) {
  if (!本 || !(本.分钟 > 0)) return '';
  if (本.夜休) return `《注意！！！原定行程本段在${本.地点}夜休。正文必须在${本.止}或更早结束，改乘交通工具或走捷径也须遵守时限。》`;
  const 节律 = 本.模式 === '急行军' ? '夜里也继续赶路。' : '';
  const 续 = 本.继续原因 ? `{{user}}仍受${本.继续原因}影响，已决定继续。` : '';
  const 停 = 本.停点 ? `走到这一段的上限时，写出因${本.停点.原因}停下的情形。` : '';
  return `《注意！！！${续}从${本.起}沿${本.路段}继续赶路，步行按${本.模式}估计最远可到${本.地点}。正文必须在${本.止}或更早结束。乘车或走捷径也须遵守时限，写清实际经过的路段和用时。${节律}${停}途中遇事可提前停下。》`;
}
function 行军起步受阻通知(d, c, 原因, 归) {
  const 顶 = d.顶层, m = 顶.地图系统.移动状态;
  const 地点 = 顶.地点 || 行军最远位置(顶, m, 0);
  const 事实 = JSON.stringify([c.行程, '起步受阻', 原因]);
  if (顶._派生.$剧情通知?.行军?.事实键 === 事实) return;
  if (!地点) return;
  置行军剧情通知(顶, `《注意！！！{{user}}目前停在${地点}，${原因}。请从这里接着写。》`, 事实, 归);
}
function 准备行军本段通知(d, 归) {
  const 顶 = d.顶层;
  if (!顶.地图系统?.移动状态) {
    if (顶._派生) 顶._派生.$行军控制 = null;
    撤行军剧情通知(顶);
    return;
  }
  const c = 行军控制(d);
  const 受阻 = 行军硬停止(d);
  if (受阻) {
    c.本段 = null;
    行军起步受阻通知(d, c, 受阻, 归);
    return;
  }
  可安全跳跃至计算(d);
  const 本 = 算行军本段(d);
  c.本段 = 本;
  if (本?.分钟 > 0) {
    置行军剧情通知(顶, 行军本段正文(本), 本.身份, 归);
    return;
  }
  if (c.停点 && !c.停点.已停止) {
    行军落停点(d, c.停点);
    行军起步受阻通知(d, c, '受' + c.停点.原因 + '影响，暂时走不了', 归);
  } else if (!c.停点 && 本?.分钟 === 0) {
    行军起步受阻通知(d, c, '目前的身体状况无法继续赶路', 归);
  } else if (顶._派生.$剧情通知?.行军?.事实键 !== JSON.stringify([c.行程, '起步受阻', '受' + c.停点?.原因 + '影响，暂时走不了'])) {
    撤行军剧情通知(顶);
  }
}


function 清行军取消(数据) {
  const 顶 = 数据.顶层, p = 顶._派生 || (顶._派生 = {}), 代 = 移动代次(p);
  if (代 === null || !Number.isSafeInteger(代 + 1)) throw Error('行军取消代次不可分配');
  p.移动取消代次 = 代 + 1; p.移动许可 = null; p.移动请求 = null; p.路线待办 = null;
  p.移动状态 = null; p.$行军控制 = null;
  if (顶.地图系统) { 顶.地图系统.移动状态 = null; 顶.地图系统.剩余规划 = null; }
  if (顶.跳跃时间) 重置跳跃(顶.跳跃时间);
  撤行军剧情通知(顶);
}
function 行军落停点(数据, 点) {
  const c = 行军控制(数据), 顶 = 数据.顶层;
  if (!点.已停止) 点.用户下界 = (移动现上下文()?.chat?.length || 0) - 1;
  点.已停止 = true; c.停点 = 点;
  for (const id of 点.界限) { const x = c.界限.find(x => x.身份 === id); if (x) x.已停止 = true; }
  顶._派生.跳跃打断原因 = `因${点.原因}在${点.时间}停下。继续原行程时请发送：${行军继续原文(顶, c)}`;
}

return {准备行军本段通知,行军身份,行军控制,行军硬停止,行军身体来源,行军继续原文,行军继续状态,核验行军继续,确认行军继续提交,算行军本段,行军本段正文,清行军取消,行军落停点};
}

export function createMarchReducer(deps) {
 return function reduceMarch(state,信息,归) {
 const d=structuredClone(state),顶=d.顶层;
 const local={...deps,行军输入票据:new Map(structuredClone([...(deps.行军输入票据??[])]))};
 const {行军控制,确认行军继续提交,核验行军继续,准备行军本段通知}=createColdMarchBusiness(local);
 const {移动线号}=local;
 if (顶.地图系统?.移动状态) {
  const c=行军控制(d);
  if(c.继续核验)确认行军继续提交(d);
  核验行军继续(d,c,信息);
 }
 准备行军本段通知(d,{聊天:信息.聊天,线:移动线号(顶._派生),楼:归.楼号,页:归.页号});
 return d;
 };
}
