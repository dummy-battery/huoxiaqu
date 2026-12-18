import entrySource from './entry-source.mjs';
import * as nativeHost from '../../../../script.js';
import { floorSourceText, readFloorMark } from './floor-marks.mjs';
import { 原生回归路径 } from './runtime/native-opening-tail.mjs';
import { matchReturnContextFloors, selectLegacyReturnVisibilityWindow } from './runtime/source/modules/sol-ledger/return-visibility.mjs';
import * as regexEngine from '../../regex/engine.js';
import { projectNativeFloors } from './native-floor-projector.mjs';
import { describeRequest } from './runtime/source/modules/sol-prompt/extension-candidate/algorithm.js';
import { projectManagedNativeRequest } from './runtime/return-scene-projection.mjs';


function formatHistory(text, user, depth) {
  const ctx = globalThis.SillyTavern?.getContext?.();
  const format = ctx?.getRegexedString ?? regexEngine.getRegexedString;
  const types = ctx?.regex_placement ?? regexEngine.regex_placement;
  const placement = user ? types?.USER_INPUT : types?.AI_OUTPUT;
  return typeof format === 'function' && placement != null ? format(text, placement, {isPrompt:true, depth}) : '';
}
const cardKey = Symbol.for('huoxiaqu.active-card.v2');
const loaderKey = Symbol.for('huoxiaqu.death-return.runtime-entry-loader.v1');
let acceptedText = entrySource;
function matchesEntry(text) {
  if (typeof text !== 'string') return false;
  if (text === acceptedText) return true;
  if (text.replace(/\r\n?/g, '\n').trim() !== entrySource) return false;
  acceptedText = text;
  return true;
}
function isDeathReturnCardEnabled() {
  try {
    const ctx = globalThis.SillyTavern?.getContext?.(), loader = globalThis[loaderKey];
    if (!installed || !loader?.scriptId || loader.state === 'failed' || !loader.current?.()
      || ctx?.characterId == null || ctx.characterId === '' || (ctx.groupId != null && ctx.groupId !== '')) return false;
    const card = ctx.characters?.[ctx.characterId];
    if (!card) return false;
    const match = rows => Array.isArray(rows) && rows.some(row => {
      if (row?.enabled !== true) return false;
      if (row.type === 'folder') return match(row.scripts);
      if (row.type !== 'script' || row.id !== loader.scriptId || typeof row.content !== 'string') return false;
      return matchesEntry(row.content);
    });
    const rows = card.data?.extensions?.tavern_helper?.scripts;
    return match(rows ?? globalThis.TavernHelper?.getScriptTrees?.({type: 'character'}));
  } catch { return false; }
}
Object.defineProperty(isDeathReturnCardEnabled, 'matchesEntry', {value: matchesEntry});
const generating = () => typeof nativeHost.isGenerating === 'function' ? nativeHost.isGenerating() : nativeHost.is_send_press;
const sameCard = (ctx, now) => isDeathReturnCardEnabled() && now?.characterId === ctx.characterId
  && now.characters?.[now.characterId]?.avatar === ctx.characters?.[ctx.characterId]?.avatar;

const functionKey = 'huoxiaquNativeFloorInterceptor';
const extensionBaseKey = Symbol.for('huoxiaqu.extension-base.v1');
const extensionBase = new URL('./', import.meta.url).href;
const seen = new WeakMap();
let installed = false;
let lastStatus = { available: false, code: 'FLOOR_NOT_RUN' };

function contextStillSame(ctx, chatId, chat, metadata, sources) {
  const now = globalThis.SillyTavern?.getContext?.();
  return sameCard(ctx, now) && now?.getCurrentChatId?.() === chatId && now.chat === chat && now.chatMetadata === metadata
    && now.chat.length === sources.length
    && sources.every((source, i) => now.chat[i] === source.row && source.row.mes === source.text
      && (source.row.swipe_id ?? 0) === source.page && source.row.extra === source.extra
      && source.row.is_system === source.hidden && JSON.stringify(source.row.extra?.deathReturnPrompt) === source.identity);
}

const returnContextPromptKey = 'huoxiaqu_return_context';
const stateOf = row => row?.variables?.[row.swipe_id ?? 0]?.stat_data;
function returnHistory(ctx, markerIndex) {
  const marker = ctx.chat[markerIndex], prior = ctx.chat.slice(0, markerIndex);
  const state = stateOf(marker)?.顶层?.死亡回归系统;
  const window = marker.extra.huoxiaquReturnContext ?? selectLegacyReturnVisibilityWindow(prior,
    state?.检查点队列?.[state.当前激活存档下标 ?? 0], ctx.chatMetadata?.死亡回归存档);
  return matchReturnContextFloors(prior, window);
}
const returnMarker = row => row?.extra?.回归存档点 === true && !!row.extra.存档点死亡时间;
const historyBody = text => text.replace(/<(think[\w~.-]*|analysis|reasoning|draft|update_theme|更新主题|制作单)(?:\s[^>]*)?>[\s\S]*?<\/\1>/giu, '').trim();

// 有效分支仅供读取。保留原数组和物理下标，重排不参与存档、计数或消息删除。
const timelineKey = Symbol.for('huoxiaqu.active-timeline-floors.v1');
function lineHistory(ctx) {
  const chat = ctx.chat, old = new Set(), anchors = new Set(), orders = new Set();
  let latest = -1;
  for (let i = 0; i < chat.length; i++) {
    if (!returnMarker(chat[i])) continue;
    latest = i;
    const history = returnHistory(ctx, i);
    const anchor = history.at(-1)?.index;
    if (anchor == null) {
      // 缺少来源时，不能把死亡经过当作当前世界刚发生的事。
      for (let j = 0; j < i; j++) old.add(j);
      continue;
    }
    anchors.add(anchor);
    const order = history.findLast(x => x.row.is_user);
    if (order) orders.add(order.index);
    for (let j = anchor + 1; j < i; j++) old.add(j);
  }
  return {latest, old, anchors, orders};
}
function selectActiveTimelineFloors(ctx) {
  if (!installed || !isDeathReturnCardEnabled() || !ctx?.chat) return null;
  const current = globalThis.SillyTavern?.getContext?.();
  if (!sameCard(ctx, current) || ctx.chat !== current?.chat || ctx.chatMetadata !== current.chatMetadata || !ctx.chat.some(returnMarker)) return null;
  const {latest,old} = lineHistory(ctx);
  return ctx.chat.flatMap((row,index) => !row || old.has(index) || row.is_system || row.is_hidden ||
    row.extra?.[Symbol.for('ignore')] || row.extra?.type === 'narrator' || row.extra?.回归存档点 ||
    !row.mes?.trim() || row.mes.includes('<!--开局前端-->') ? [] :
      [{row,index,beforeReturn:index < latest}]);
}
function bodyAtReturn(state) {
  const b = state?.主角;
  if (!b) return '';
  const facts = ['健康','能量','水分','精神','体力'].flatMap(k => {
    const value = b[k];
    return Number.isFinite(value) ? [k + Number(value.toFixed(2))] : typeof value === 'string' && value ? [k + '为' + value] : [];
  });
  return facts.length ? '【回溯后主角的当前状态】' + facts.join('，') + '。按此刻的身体状况描写。' : '';
}

function createReturnContextPrompt(ctx, type, coreChat = []) {
  const chat = ctx.chat, metadata = ctx.chatMetadata, chatId = ctx.getCurrentChatId?.();
  const markerIndex = chat.findLastIndex(returnMarker), marker = chat[markerIndex];
  const pending = () => !chat.slice(markerIndex + 1, ['swipe','regenerate'].includes(type) && !chat.at(-1)?.is_user && !returnMarker(chat.at(-1)) ? -1 : undefined)
    .some(row => !row.is_user && !row.is_system && row.mes?.trim());
  if (!['normal', 'regenerate', 'continue', 'swipe'].includes(type) || !marker || !pending()) return null;
  const info = marker.extra, range = info.huoxiaquReturnRange, state = stateOf(marker);
  const line = state?.顶层?._派生?.时间线状态;
  const floors = returnHistory(ctx, markerIndex);
  const lastOrder = floors.findLast(x => x.row.is_user);
  // 原生历史已有的楼层直接在原处标注，只补入未随对话发送的存档前文。
  const visible = chat.flatMap((row,index) => row.is_system ? [] : [index]);
  const shown = new Set(coreChat.filter(raw => !raw.extra?.[Symbol.for('ignore')]).map(raw => visible[raw.index]));
  const scene = floors.filter(({index}) => !shown.has(index)).map(({row,index}) => {
    const body = historyBody(formatHistory(floorSourceText(row.mes), row.is_user, chat.length - index - 1));
    const label = row.is_user ? (index === lastOrder?.index ? '存档前最后一次玩家指令，已处理' : '存档前的玩家指令，已处理')
      : (index === floors.at(-1).index ? '存档前最后一段剧情' : '存档前的剧情');
    return body ? '【' + label + '】\n' + body : '';
  }).filter(Boolean);
  const current = info.时间线序号 ?? line?.当前序号;
  const old = line?.已抹除序号;
  const content = [
    '【死亡回归存档场景】',
    ...scene,
    range && '【途中存档】从' + range.开始 + '到' + range.恢复 + '，只承接截至存档时已经发生的经过。',
    '【旧线记忆】' + (old ? '第' + old + '时间线，' : '') + info.存档点死亡时间 + '死亡。存档之后直至这次死亡的经历只作回忆。那段时间的玩家指令已经失效。',
    '【当前时间线】' + (current ? '第' + current + '时间线，' : '') + [info.存档点时间,info.存档点地点].filter(Boolean).join('，') + '。人物、伤势和随身物品以回到这一刻时的状态为准。',
    bodyAtReturn(state),
    '主角记得旧线经历。除玛丽·安与莉耶芙外，其他人不知道这段经历。',
    '【重现存档场景】开篇先写清主角回到了什么时间、什么地方，谁在场，各自在做什么。模仿存档那段剧情的笔调，重现当时的动作、话语和周围的动静，不能直接从原文末尾往后写。',
    range ? '途中存档只重现截至恢复时刻的情景，原先在此之后发生的事还没发生。' : '若回到开局，只重现开场时的情景。没有原文可循时，依据存档时的情景描写。',
    '【死亡记忆】让主角在熟悉的情景中想起自己的死亡，写出这段记忆怎样改变了此刻的感受和反应。',
    '【本轮行动】玩家有明确指令时，让主角在重现的场景中按本轮指令行动，原有情节与之冲突时随之改变。玩家只说“继续”时，也要先重现现场再自然推进。存档前的指令已经执行，不再执行第二次。'
  ].filter(Boolean).join('\n');
  return { id: returnContextPromptKey, position: 'in_prompt', depth: 0, should_scan: false, role: 'system', content,
    filter: () => {
      const now = globalThis.SillyTavern?.getContext?.();
      return sameCard(ctx, now) && now?.chat === chat && now.chatMetadata === metadata
        && now.getCurrentChatId?.() === chatId && chat[markerIndex] === marker && pending();
    } };
}

// 旧档标记是隐藏楼。只改发给剧情的副本，保留原楼号、角色、当前输入和续写前缀。
function legacyTimelineRows(coreChat, ctx, type) {
  const chat = ctx.chat, latest = chat.findLastIndex(returnMarker);
  if (latest < 0) return null;
  const visible = chat.flatMap((row, index) => row.is_system ? [] : [{row,index}]);
  const { old, anchors: ends, orders } = lineHistory(ctx);
  const info = chat[latest].extra, line = info.时间线序号;
  const mapped = coreChat.map(raw => ({raw, source:visible[raw.index]}));
  if (!mapped.every(({raw,source}) => source && source.row.is_user === raw.is_user &&
    (source.row.swipe_id ?? 0) === (raw.swipe_id ?? 0))) return null;
  const last = mapped.at(-1);
  const first = !chat.slice(latest+1, ['swipe','regenerate'].includes(type) && !chat.at(-1)?.is_user ? -1 : undefined)
    .some(row=>!row.is_user && !row.is_system && row.mes?.trim());
  const middle = chat[latest].extra.huoxiaquReturnRange && chat[latest].extra.huoxiaquReturnContext;
  const beforeJump = middle && new Set(returnHistory(ctx, latest).map(x => x.index));
  const selected = mapped.filter(({source}) => !middle || source.index > latest || beforeJump.has(source.index));
  const erased = unit => old.has(unit.source.index) && !(type === 'continue' && unit === last);
  // 旧线先于有效历史，最新输入或续写前缀始终置于末尾。
  return [...selected.filter(erased), ...selected.filter(unit => !erased(unit))].map(unit => {
    const {raw,source:{index,row}} = unit;
    if (raw.extra?.[Symbol.for('ignore')] || (type === 'continue' && unit === last)) return raw;
    const user = row.is_user;
    const number = stateOf(row)?.顶层?._派生?.时间线状态?.当前序号;
    const tag = number ? '第' + number + '时间线·' : '';
    let label;
    if (index > latest) {
      label = (line ? '第' + line + '时间线·' : '') + (user ? (unit === last ? '本轮玩家指令' : '回溯后已处理的指令') : '回溯后已发生的剧情');
    } else if (old.has(index)) {
      label = tag + (user ? '旧线指令，已失效' : '旧线记忆，当前未发生');
    } else if (ends.size) {
      label = tag + (user ? (orders.has(index) ? '存档前最后一次玩家指令，已处理' : '存档前指令，已处理') : ends.has(index) ? (first ? '存档时的原文，本轮先重现这一幕' : '存档前最后的剧情') : '存档前已发生的剧情');
    } else label = user ? '回溯前的历史指令，已结束' : '回溯前的记录，以存档现场为准';
    return {...raw, mes:'【' + label + '】\n' + (index <= latest && !user ? historyBody(raw.mes) : raw.mes)};
  });
}

export function huoxiaquNativeFloorInterceptor(coreChat, contextSize, abort, type) {
  if (!installed || !isDeathReturnCardEnabled() || !Array.isArray(coreChat)) return;
  const ctx = globalThis.SillyTavern?.getContext?.();
  if (!Array.isArray(ctx?.chat)) return;
  const managed = !原生回归路径(ctx, document);
  const prior = seen.get(coreChat);
  if (prior) {
    if (contextStillSame(ctx, prior.chatId, prior.chat, prior.metadata, prior.sources)
        && ctx.chatMetadata?.deathReturnLedger?.revision === prior.ledgerRevision) return;
    lastStatus = { available: false, code: 'FLOOR_REENTRY_CONTEXT_CHANGED' };
    return;
  }
  const request = nativeHost.readNativePromptRequestSource?.(coreChat);
  const scope = request?.scope;
  let returnContext = null;
  try {
    returnContext = createReturnContextPrompt(ctx, type, coreChat);
    if (returnContext && scope) scope.inject([returnContext]);
  } catch (error) {
    returnContext = null;
    console.warn('[活下去] 存档场景提示词未生成：' + String(error?.message ?? error));
  }
  const chatId = ctx.getCurrentChatId?.(), chat = ctx.chat, metadata = ctx.chatMetadata;
  const ledgerRevision = metadata?.deathReturnLedger?.revision;
  const sources = chat.map(row => ({ row, text: row.mes, page: row.swipe_id ?? 0, extra: row.extra,
    hidden: row.is_system, identity: JSON.stringify(row.extra?.deathReturnPrompt) }));
  const stamp = { chatId, chat, metadata, sources, ledgerRevision, managed };
  if (request?.projectionOwner === 'builtin') {
    if (typeof request.run !== 'function') return;
    seen.set(coreChat, stamp);
    // 沿用宿主同一请求的去重记录，后续派发不会再改写一次。
    return request.run(coreChat, contextSize, type).then(stopped => {
      if (!sameCard(ctx, globalThis.SillyTavern?.getContext?.())) return;
      lastStatus = { available: !stopped, code: stopped ? 'FLOOR_BUILTIN_ABORTED' : 'FLOOR_BUILTIN_PROJECTION' };
      if (stopped) abort?.(true);
    });
  }
  const applyRows = rows => {
    const next = [...rows];
    if (!scope && returnContext?.filter()) {
      // Older standalone hosts can carry the scene in this request's own
      // history. Preserve the physical tail used as a continuation prefill.
      next.splice(Math.max(0, next.length - 1), 0, { name: 'Narrator', is_user: false, is_system: false,
        mes: returnContext.content, extra: { type: 'narrator' } });
    }
    coreChat.splice(0, coreChat.length, ...next);
    seen.set(coreChat, stamp);
  };
  if (!managed && ['normal', 'regenerate', 'continue', 'swipe'].includes(type)) {
    if (chat.some(returnMarker) && contextStillSame(ctx, chatId, chat, metadata, sources)) {
      const history = legacyTimelineRows(coreChat, ctx, type);
      if (history) {
        applyRows(history);
        lastStatus = { available: true, code: 'FLOOR_NATIVE_TIMELINES' };
        return;
      }
    }
  }
  const refuse = code => {
    lastStatus = { available: !!returnContext, code: returnContext ? 'FLOOR_RETURN_CONTEXT_INJECTED' : code };
    if (!contextStillSame(ctx, chatId, chat, metadata, sources)) return;
    try {
      const fallback = projectNativeFloors(coreChat, ctx, { type,
        formatHidden: (row, depth) => formatHistory(row.mes, row.is_user, depth) });
      if (fallback.available) {
        applyRows(fallback.rows);
        lastStatus = { available: true, code: fallback.code };
      } else if (returnContext && !scope) applyRows(coreChat);
    } catch (error) { console.warn('[活下去] 提示词加工未完成，沿用酒馆原始请求', String(error?.message ?? error)); }
  };
  try {
    let result;
    if (managed) {
      if (!['normal', 'regenerate', 'continue', 'swipe'].includes(type)) return;
      const provider = globalThis.deathReturnPromptProviderV1;
      if (typeof provider !== 'function') return refuse('FLOOR_LEDGER_PROVIDER_MISSING');
      const requestRows = coreChat.filter(row => !row.extra?.[Symbol.for('ignore')]);
      const proof = provider({ schemaVersion: 1, chatId, type: type === 'swipe' ? 'regenerate' : type,
        request: describeRequest(requestRows) });
      result = projectManagedNativeRequest(requestRows, proof, type);
      if (globalThis.deathReturnPromptProviderV1 !== provider) return refuse('FLOOR_LEDGER_PROVIDER_CHANGED');
    } else {
      result = projectNativeFloors(coreChat, ctx, { type,
        formatHidden: (row, depth) => formatHistory(row.mes, row.is_user, depth) });
    }
    if (!contextStillSame(ctx, chatId, chat, metadata, sources)
        || metadata?.deathReturnLedger?.revision !== ledgerRevision) return refuse('FLOOR_CONTEXT_CHANGED');
    lastStatus = { available: result.available, code: result.code };
    if (result.available) {
      applyRows(result.rows);
    } else refuse(result.code);
  } catch (error) {
    refuse('FLOOR_PROJECTION_ERROR');
    console.warn('[活下去]', String(error?.message ?? error));
  }
}

export async function prepareNativeRecompute(type, detail = {}) {
  if (!isDeathReturnCardEnabled()) return { ok: true, code: 'RETURN_UNDO_NOT_APPLICABLE' };
  const ctx = globalThis.SillyTavern?.getContext?.();
  const special = ctx?.chatMetadata?.死亡回归事务?.entries?.length
    || ['regenerate', 'delete'].includes(type) && ctx?.chat?.some(row => row?.extra?.回归存档点 === true);
  if (!special) return { ok: true, code: 'RETURN_UNDO_NOT_NEEDED' };
  const book = globalThis.document?.documentElement?.__DSH热重载;
  const record = book?.桥?.准备原生回归重算;
  const owner = record && [...(book?.[record.键 + '__候选'] ?? [])].reverse().find(x => x && !x.已销毁);
  if (!record || owner?.令牌 !== record.令牌 || typeof record.值 !== 'function') return { ok: false, code: 'RETURN_UNDO_PROVIDER_MISSING' };
  return await record.值({ ...detail, type, chat: ctx.chat, metadata: ctx.chatMetadata, id: ctx.getCurrentChatId?.() });
}

const transactionSendOwnerKey = Symbol.for('huoxiaqu.native-transaction.send-owner');
let transactionSendOwner = null;
function releaseTransactionSendOwner(owner) {
  if (!owner || owner.handed || transactionSendOwner !== owner) return;
  transactionSendOwner = null;
  if (globalThis[transactionSendOwnerKey] !== owner) return;
  delete globalThis[transactionSendOwnerKey];
  const now = globalThis.SillyTavern?.getContext?.();
  if (sameCard(owner.ctx, now) && transactionGenerationEpoch === owner.epoch && now?.chat === owner.chat && now.chatMetadata === owner.metadata
      && now.getCurrentChatId?.() === owner.id) nativeHost.setSendButtonState(false);
}
let transactionClickBusy = false;
let transactionGenerationEpoch = 0;
let transactionEventBus = null;
const nativeGenerationObserved = () => { if (transactionSendOwner) transactionGenerationEpoch++; };
function transactionCardContext(ctx) {
  return isDeathReturnCardEnabled() && Array.isArray(ctx?.chat);
}
function transactionAffected(ctx, kind) {
  if (!transactionCardContext(ctx)) return false;
  if (!原生回归路径(ctx, document)) return true;
  const entries = ctx.chatMetadata?.死亡回归事务?.entries;
  const last = Array.isArray(entries) ? entries.at(-1) : null;
  if (!last) return false;
  if (kind === 'regenerate') {
    const tail = ctx.chat.at(-1), mark = readFloorMark(tail);
    return tail?.extra?.回归存档点 === true || !!last && mark?.uid === last.source.uid;
  }
  const selected = [...document.querySelectorAll('#chat .mes.selected[mesid]')].map(node => Number(node.getAttribute('mesid')));
  const start = selected.length ? Math.min(...selected) : -1;
  return start >= 0 && (ctx.chat.slice(start).some(row => row?.extra?.回归存档点 === true || readFloorMark(row)) || !!last && start <= last.sourceIndex);
}
export async function onNativeTransactionClick(event) {
  if (!installed || event.isTrusted !== true || !isDeathReturnCardEnabled()) return;
  const control = event.target?.closest?.('#dialogue_del_mes_ok');
  if (!control) return;
  const kind = 'delete';
  const ctx = globalThis.SillyTavern?.getContext?.();
  if (!transactionAffected(ctx, kind)) return;
  if (transactionClickBusy || generating() || typeof nativeHost.setSendButtonState !== 'function' || document.querySelector('#chat .mes .edit_textarea')) return;
  const chat = ctx.chat, metadata = ctx.chatMetadata, id = ctx.getCurrentChatId?.(), epoch = transactionGenerationEpoch;
  const same = () => { const now = globalThis.SillyTavern?.getContext?.(); return sameCard(ctx, now) && now?.chat === chat && now.chatMetadata === metadata && now.getCurrentChatId?.() === id && transactionGenerationEpoch === epoch; };
  const selected = kind === 'delete' ? [...document.querySelectorAll('#chat .mes.selected[mesid]')].map(node => Number(node.getAttribute('mesid'))) : [];
  const deleteFrom = selected.length ? Math.min(...selected) : null;
  const orderedSelection = [...new Set(selected)].sort((a, b) => a - b);
  if (!Number.isSafeInteger(deleteFrom) || deleteFrom < 0
    || orderedSelection.length !== chat.length - deleteFrom
    || orderedSelection.some((index, offset) => index !== deleteFrom + offset)) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const sendOwner = { token: Symbol(), ctx, chat, metadata, id, epoch, handed: false };
  transactionSendOwner = sendOwner; globalThis[transactionSendOwnerKey] = sendOwner;
  transactionClickBusy = true; nativeHost.setSendButtonState(true);
  try {
    if (!原生回归路径(ctx, document)) {
      const owner = document.documentElement?.__deathReturnLedgerOwners?.active;
      if (!owner?.alive?.() || owner.provider !== globalThis.deathReturnPromptProviderV1)
        throw Error('NATIVE_TRANSACTION_OWNER_UNPROVEN');
      if (typeof owner.deleteNativeTailV1 !== 'function' || !Number.isSafeInteger(deleteFrom) || deleteFrom < 0)
        throw Error('NATIVE_DELETE_OWNER_OR_RANGE_UNPROVEN');
      const sources = chat.slice(deleteFrom).map(row => ({ uid: row.extra?.deathReturnPrompt?.uid,
        revision: row.extra?.deathReturnPrompt?.revision, swipeId: row.swipe_id ?? null }));
      const oldLength = chat.length;
      const receipt = await owner.deleteNativeTailV1({ fromIndex: deleteFrom, chat, metadata, chatId: id, sources });
      if (!receipt?.ok || receipt.confirmed !== true || receipt.status !== 'committed')
        throw Error(receipt?.reason ?? receipt?.code ?? 'NATIVE_DELETE_UNCONFIRMED');
      if (!same() || receipt.fromIndex !== deleteFrom || chat.length !== deleteFrom)
        throw Error('NATIVE_DELETE_PUBLICATION_CHANGED');
      const itemized = await import('../../../itemized-prompts.js').catch(() => null);
      if (!same()) return;
      for (let index = deleteFrom; index < oldLength; index++) itemized?.deleteItemizedPromptForMessage?.(index);
      for (const node of document.querySelectorAll('#chat > .mes[mesid]')) {
        if (Number(node.getAttribute('mesid')) >= deleteFrom) node.remove();
      }
      document.getElementById('dialogue_del_mes_cancel')?.click();
      const remaining = [...document.querySelectorAll('#chat > .mes')];
      for (const node of remaining) node.classList.remove('last_mes');
      remaining.at(-1)?.classList.add('last_mes');
      ctx.swipe?.refresh?.();
      if (ctx.eventSource && ctx.eventTypes?.MESSAGE_DELETED)
        await ctx.eventSource.emit(ctx.eventTypes.MESSAGE_DELETED, chat.length);
      return;
    }
    const receipt = await prepareNativeRecompute(kind, { deleteFrom });
    if (!receipt?.ok) throw Error(receipt?.code ?? 'RETURN_UNDO_UNCONFIRMED');
    if (!same()) throw Error('RETURN_UNDO_UI_SOURCE_CHANGED');
    document.getElementById('dialogue_del_mes_cancel')?.click();
  } catch (error) {
    if (!same()) return;
    console.warn('[活下去] 原生回归操作已停止：' + String(error?.message ?? error));
    try { globalThis.toastr?.warning('删除尚未完成，请稍后重试。'); } catch {}
  } finally {
    releaseTransactionSendOwner(sendOwner);
    transactionClickBusy = false;
  }
}
let nativeEvent = null;
const pendingRestore = new WeakMap();
async function beforeNativeMessage(type, options, dryRun) {
  if (dryRun || options?.automatic_trigger || (type && type !== 'normal') || !isDeathReturnCardEnabled()) return;
  const ctx = globalThis.SillyTavern.getContext(), chat = ctx.chat;
  if (!Array.isArray(chat) || !原生回归路径(ctx, document)) return;
  const input = document.querySelector('#send_textarea')?.value?.trim();
  if (!input || input.startsWith('/')) return;
  const restore = globalThis[Symbol.for('huoxiaqu.return-on-user-send.v1')];
  if (typeof restore !== 'function') return;
  if (pendingRestore.has(chat)) return pendingRestore.get(chat);
  const scope = { chat, metadata: ctx.chatMetadata, chatId: ctx.getCurrentChatId?.(), page: document,
    character: ctx.characterId, avatar: ctx.characters?.[ctx.characterId]?.avatar, group: ctx.groupId };
  const job = Promise.resolve().then(() => {
    const now = globalThis.SillyTavern?.getContext?.();
    if (sameCard(ctx, now) && now.chat === chat && now.chatMetadata === scope.metadata &&
        now.getCurrentChatId?.() === scope.chatId && restore === globalThis[Symbol.for('huoxiaqu.return-on-user-send.v1')])
      return restore(scope);
  }).catch(error => {
    if (sameCard(ctx, globalThis.SillyTavern?.getContext?.())) console.warn('[活下去] 发送前回归未完成', error);
  }).finally(() => pendingRestore.delete(chat));
  pendingRestore.set(chat, job);
  return job;
}
function installTransactionClick() {
  document.addEventListener('click', onNativeTransactionClick, true);
  const ctx = globalThis.SillyTavern?.getContext?.();
  const name = ctx?.eventTypes?.GENERATION_AFTER_COMMANDS, bus = ctx?.eventSource;
  if (typeof nativeHost.readNativePromptRequestSource !== 'function' && name && bus?.on && bus?.removeListener) {
    (bus.makeFirst ?? bus.on).call(bus, name, beforeNativeMessage);
    nativeEvent = {bus, name};
  }
  if (ctx?.eventSource?.on && ctx?.eventTypes?.GENERATION_STARTED) {
    transactionEventBus = { bus: ctx.eventSource, name: ctx.eventTypes.GENERATION_STARTED };
    transactionEventBus.bus.on(transactionEventBus.name, nativeGenerationObserved);
  }
}
function disposeTransactionClick() {
  releaseTransactionSendOwner(transactionSendOwner);
  document.removeEventListener('click', onNativeTransactionClick, true);
  nativeEvent?.bus.removeListener(nativeEvent.name, beforeNativeMessage);
  nativeEvent = null;
  if (transactionEventBus) transactionEventBus.bus.removeListener(transactionEventBus.name, nativeGenerationObserved);
  transactionEventBus = null;
}

export function readStatus() { return { ...lastStatus }; }
export function activate() {
  const existing = globalThis[functionKey];
  if (existing) return;
  globalThis[cardKey] = isDeathReturnCardEnabled;
  globalThis[timelineKey] = selectActiveTimelineFloors;
  globalThis[functionKey] = huoxiaquNativeFloorInterceptor;
  globalThis[extensionBaseKey] = extensionBase;
  installTransactionClick();
  installed = true;
}
export function dispose() {
  installed = false;
  if (globalThis[cardKey] === isDeathReturnCardEnabled) delete globalThis[cardKey];
  if (globalThis[timelineKey] === selectActiveTimelineFloors) delete globalThis[timelineKey];
  disposeTransactionClick();
  if (globalThis[functionKey] === huoxiaquNativeFloorInterceptor) delete globalThis[functionKey];
  if (!globalThis[functionKey] && globalThis[extensionBaseKey] === extensionBase) delete globalThis[extensionBaseKey];
}
activate();
globalThis.addEventListener?.('pagehide', dispose, { once: true });
