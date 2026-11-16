import { isGenerating, setSendButtonState } from '../../../../script.js';
import { readFloorMark } from './floor-marks.mjs';
import { isDeathReturnCardEnabled } from './native-prewait.js';
import { getRegexedString, regex_placement } from '../../regex/engine.js';
import { projectNativeFloors } from './native-floor-projector.mjs';
import { describeRequest } from './runtime/source/modules/sol-prompt/extension-candidate/algorithm.js';
import { projectManagedNativeRequest } from './runtime/return-scene-projection.mjs';
import { deleteItemizedPromptForMessage } from '../../../itemized-prompts.js';

const functionKey = 'huoxiaquNativeFloorInterceptor';
const extensionBaseKey = Symbol.for('huoxiaqu.extension-base.v1');
const extensionBase = new URL('./', import.meta.url).href;
const seen = new WeakMap();
let installed = false;
let lastStatus = { available: false, code: 'FLOOR_NOT_RUN' };

function contextStillSame(ctx, chatId, chat, metadata, sources) {
  const now = globalThis.SillyTavern?.getContext?.();
  return now?.getCurrentChatId?.() === chatId && now.chat === chat && now.chatMetadata === metadata
    && now.chat.length === sources.length
    && sources.every((source, i) => now.chat[i] === source.row && source.row.mes === source.text
      && (source.row.swipe_id ?? 0) === source.page && source.row.extra === source.extra
      && source.row.is_system === source.hidden && JSON.stringify(source.row.extra?.deathReturnPrompt) === source.identity);
}

export function huoxiaquNativeFloorInterceptor(coreChat, contextSize, abort, type) {
  if (!installed || !isDeathReturnCardEnabled() || !Array.isArray(coreChat)) return;
  const ctx = globalThis.SillyTavern?.getContext?.();
  if (!Array.isArray(ctx?.chat)) return;
  const managed = !!ctx.chatMetadata?.deathReturnLedger;
  const prior = seen.get(coreChat);
  if (prior) {
    if (contextStillSame(ctx, prior.chatId, prior.chat, prior.metadata, prior.sources)
        && ctx.chatMetadata?.deathReturnLedger?.revision === prior.ledgerRevision) return;
    lastStatus = { available: false, code: 'FLOOR_REENTRY_CONTEXT_CHANGED' };
    if (managed || prior.managed) abort(true);
    return;
  }
  const chatId = ctx.getCurrentChatId?.(), chat = ctx.chat, metadata = ctx.chatMetadata;
  const ledgerRevision = metadata?.deathReturnLedger?.revision;
  const sources = chat.map(row => ({ row, text: row.mes, page: row.swipe_id ?? 0, extra: row.extra,
    hidden: row.is_system, identity: JSON.stringify(row.extra?.deathReturnPrompt) }));
  const refuse = code => { lastStatus = { available: false, code }; if (managed) abort(true); };
  try {
    let result;
    if (managed) {
      if (!['normal', 'regenerate', 'continue', 'swipe'].includes(type)) return;
      const provider = globalThis.deathReturnPromptProviderV1;
      if (typeof provider !== 'function') return refuse('FLOOR_LEDGER_PROVIDER_MISSING');
      const visible = chat.filter(row => !row.is_system), indices = new Set();
      for (const raw of coreChat) {
        const source = visible[raw.index];
        if (!Number.isSafeInteger(raw.index) || indices.has(raw.index) || !source || source.extra !== raw.extra
            || source.is_user !== raw.is_user || source.name !== raw.name || source.send_date !== raw.send_date
            || (source.swipe_id ?? 0) !== (raw.swipe_id ?? 0)) return refuse('FLOOR_NATIVE_SOURCE_CHANGED');
        indices.add(raw.index);
      }
      const requestRows = coreChat.filter(row => !row.extra?.[Symbol.for('ignore')]);
      const proof = provider({ schemaVersion: 1, chatId, type: type === 'swipe' ? 'regenerate' : type,
        request: describeRequest(requestRows) });
      result = projectManagedNativeRequest(requestRows, proof, type);
      if (globalThis.deathReturnPromptProviderV1 !== provider) return refuse('FLOOR_LEDGER_PROVIDER_CHANGED');
    } else {
      result = projectNativeFloors(coreChat, ctx, { type,
        formatHidden: (row, depth) => getRegexedString(row.mes,
          row.is_user ? regex_placement.USER_INPUT : regex_placement.AI_OUTPUT,
          { isPrompt: true, depth }) });
    }
    if (!contextStillSame(ctx, chatId, chat, metadata, sources)
        || metadata?.deathReturnLedger?.revision !== ledgerRevision) return refuse('FLOOR_CONTEXT_CHANGED');
    lastStatus = { available: result.available, code: result.code };
    if (result.available) {
      coreChat.splice(0, coreChat.length, ...result.rows);
      seen.set(coreChat, { chatId, chat, metadata, sources, ledgerRevision, managed });
    } else if (managed) abort(true);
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
  if (transactionGenerationEpoch === owner.epoch && now?.chat === owner.chat && now.chatMetadata === owner.metadata
      && now.getCurrentChatId?.() === owner.id) setSendButtonState(false);
}
function handoffTransactionSendOwner(owner) {
  if (!owner || transactionSendOwner !== owner || globalThis[transactionSendOwnerKey] !== owner) throw Error('RETURN_UNDO_SEND_OWNER_CHANGED');
  owner.handed = true;
  transactionSendOwner = null;
  delete globalThis[transactionSendOwnerKey];
}

let transactionClickBusy = false;
let transactionGenerationEpoch = 0;
let transactionEventBus = null;
const nativeGenerationObserved = () => { transactionGenerationEpoch++; };
function transactionCardContext(ctx) {
  return isDeathReturnCardEnabled() && Array.isArray(ctx?.chat);
}
function transactionAffected(ctx, kind) {
  if (!transactionCardContext(ctx)) return false;
  if (ctx.chatMetadata?.deathReturnLedger) return true;
  const entries = ctx.chatMetadata.死亡回归事务?.entries;
  const last = Array.isArray(entries) ? entries.at(-1) : null;
  if (kind === 'regenerate') {
    const tail = ctx.chat.at(-1), mark = readFloorMark(tail);
    return tail?.extra?.回归存档点 === true || !!last && mark?.uid === last.source.uid;
  }
  const selected = [...document.querySelectorAll('#chat .mes.selected[mesid]')].map(node => Number(node.getAttribute('mesid')));
  const start = selected.length ? Math.min(...selected) : -1;
  return start >= 0 && (ctx.chat.slice(start).some(row => row?.extra?.回归存档点 === true || readFloorMark(row)) || !!last && start <= last.sourceIndex);
}
export async function onNativeTransactionClick(event) {
  if (!installed || event.isTrusted !== true) return;
  const control = event.target?.closest?.('#option_regenerate, #dialogue_del_mes_ok');
  if (!control) return;
  const kind = control.id === 'option_regenerate' ? 'regenerate' : 'delete';
  const ctx = globalThis.SillyTavern?.getContext?.();
  if (!transactionAffected(ctx, kind)) return;
  // Stop the original native click synchronously, before any awaited work.
  event.preventDefault(); event.stopImmediatePropagation();
  if (transactionClickBusy || isGenerating()) return;
  if (ctx.groupId != null || document.querySelector('#chat .mes .edit_textarea')) {
    console.warn('[活下去] 原生回归操作未开始：RETURN_UNDO_GROUP_OR_EDITOR_UNSUPPORTED'); return;
  }
  const chat = ctx.chat, metadata = ctx.chatMetadata, id = ctx.getCurrentChatId?.(), epoch = transactionGenerationEpoch;
  const same = () => { const now = globalThis.SillyTavern?.getContext?.(); return installed && now?.chat === chat && now.chatMetadata === metadata && now.getCurrentChatId?.() === id && transactionGenerationEpoch === epoch; };
  const selected = kind === 'delete' ? [...document.querySelectorAll('#chat .mes.selected[mesid]')].map(node => Number(node.getAttribute('mesid'))) : [];
  const deleteFrom = selected.length ? Math.min(...selected) : null;
  const sendOwner = { token: Symbol(), chat, metadata, id, epoch, handed: false };
  transactionSendOwner = sendOwner; globalThis[transactionSendOwnerKey] = sendOwner;
  transactionClickBusy = true; setSendButtonState(true);
  try {
    if (metadata.deathReturnLedger) {
      const owner = document.documentElement?.__deathReturnLedgerOwners?.active;
      if (!owner?.alive?.() || owner.provider !== globalThis.deathReturnPromptProviderV1)
        throw Error('NATIVE_TRANSACTION_OWNER_UNPROVEN');
      if (kind === 'regenerate') {
        if (typeof owner.waitForConfirmedRequest !== 'function' || typeof ctx.generate !== 'function')
          throw Error('NATIVE_REGENERATE_PROVIDER_MISSING');
        const ready = await owner.waitForConfirmedRequest('regenerate', {});
        if (!ready?.ok || !same() || !owner.alive() || owner.provider !== globalThis.deathReturnPromptProviderV1)
          throw Error(ready?.reason ?? ready?.code ?? 'NATIVE_REGENERATE_PREFLIGHT_REFUSED');
        handoffTransactionSendOwner(sendOwner);
        await ctx.generate('regenerate', {});
        return;
      }
      const orderedSelection = [...new Set(selected)].sort((a, b) => a - b);
      if (orderedSelection.length !== chat.length - deleteFrom
          || orderedSelection.some((index, offset) => index !== deleteFrom + offset))
        throw Error('NATIVE_DELETE_CONTIGUOUS_TAIL_REQUIRED');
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
      for (let index = deleteFrom; index < oldLength; index++) deleteItemizedPromptForMessage(index);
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
    if (kind === 'delete') {
      // The proven source range was already undone, saved/read back, then deleted natively.
      document.getElementById('dialogue_del_mes_cancel')?.click();
      return;
    }
    if (typeof ctx.generate !== 'function') throw Error('RETURN_UNDO_NATIVE_GENERATE_MISSING');
    // This trusted DOM click has no jQuery customData. Native buildOrFillAdditionalArgs() is exactly {}.
    handoffTransactionSendOwner(sendOwner);
    await ctx.generate('regenerate', {});
  } catch (error) {
    console.warn('[活下去] 原生回归操作已停止：' + String(error?.message ?? error));
    try { globalThis.toastr?.warning(kind === 'delete' ? '这次删除暂时无法安全完成，操作已停止。'
      : '这次回归记录暂时无法安全重算，操作已停止。'); } catch {}
  } finally {
    releaseTransactionSendOwner(sendOwner);
    transactionClickBusy = false;
  }
}
function installTransactionClick() {
  document.addEventListener('click', onNativeTransactionClick, true);
  const ctx = globalThis.SillyTavern?.getContext?.();
  if (ctx?.eventSource && ctx?.eventTypes?.GENERATION_STARTED) {
    transactionEventBus = { bus: ctx.eventSource, name: ctx.eventTypes.GENERATION_STARTED };
    transactionEventBus.bus.on(transactionEventBus.name, nativeGenerationObserved);
  }
}
function disposeTransactionClick() {
  releaseTransactionSendOwner(transactionSendOwner);
  document.removeEventListener('click', onNativeTransactionClick, true);
  if (transactionEventBus) transactionEventBus.bus.removeListener(transactionEventBus.name, nativeGenerationObserved);
  transactionEventBus = null;
}

export function readStatus() { return { ...lastStatus }; }
export function activate() {
  const existing = globalThis[functionKey];
  if (existing && existing !== huoxiaquNativeFloorInterceptor) throw Error('FLOOR_INTERCEPTOR_ALREADY_REGISTERED');
  globalThis[functionKey] = huoxiaquNativeFloorInterceptor;
  globalThis[extensionBaseKey] = extensionBase;
  installTransactionClick();
  installed = true;
}
export function dispose() {
  installed = false;
  disposeTransactionClick();
  if (globalThis[functionKey] === huoxiaquNativeFloorInterceptor) delete globalThis[functionKey];
  if (globalThis[extensionBaseKey] === extensionBase) delete globalThis[extensionBaseKey];
}
activate();
globalThis.addEventListener?.('pagehide', dispose, { once: true });
