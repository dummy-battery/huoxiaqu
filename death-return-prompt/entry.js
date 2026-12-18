// 真实 Generate 入口的单一接线：激活 + 清单声明 + 每请求最多一次派发。
import { activate, ownsAuthenticatedPromptProjection } from './prompt-runtime.js';
import { isDeathReturnCardEnabled, readNativePromptRequestSource as readBoundNativePromptRequestSource } from '../native-prewait.js';
import { clearReorderMap, wasRequestIntercepted, reorderMapStatus, worldInfoDepthBridgeStatus, installWorldInfoDepthBridge, mapInChatPromptDepth, reorderedIndexToNativeMessageUid } from './depth-bridge.js';

export const INTERCEPTOR_KEY = 'deathReturnPromptInterceptorV1';
export const INTERCEPTOR_MANIFEST = Object.freeze({ display_name: 'Death Return Prompt Order', generate_interceptor: INTERCEPTOR_KEY, version: '0.1.0' });
const counts = { installAttempts: 0, activationCalls: 0, installFailures: 0, selfPathInvocations: 0, hostPathSkipped: 0, abortedByInterceptor: 0 };
let installation = null;
const dispatchState = new WeakMap();
const requestScopes = new WeakMap();
const dispatchScopes = new WeakMap();
const promptParts = new WeakMap();
const roles = { system: 0, user: 1, assistant: 2 };
const emptyRegistration = Object.freeze({ uninject() {} });
let requestSerial = 0;

export function installDeathReturnPromptEntry(options = {}) {
    counts.installAttempts++;
    if (installation) return installation;
    try {
        counts.activationCalls++;
        activate(typeof options.lifecycle === 'function' ? options.lifecycle : null);
        installWorldInfoDepthBridge({ version: 1, locate(entry, requestScope) {
            const mapped = mapInChatPromptDepth(true, entry?.depth, requestScope);
            const identity = mapped.state === 'ok' ? reorderedIndexToNativeMessageUid(mapped.projected, requestScope) : null;
            return identity === null ? null : { identity };
        } });
        installation = Object.freeze({ ok: true, code: 'DEATH_RETURN_ENTRY_INSTALLED', interceptorKey: INTERCEPTOR_KEY, manifest: INTERCEPTOR_MANIFEST });
    } catch (error) {
        installation = Object.freeze({ ok: false, code: String(error?.message ?? 'DEATH_RETURN_ENTRY_INSTALL_FAILED'), rolledBack: true });
        counts.installFailures++;
    }
    return installation;
}
export function deathReturnPromptEntryStatus() {
    return Object.freeze({ installation: installation ?? Object.freeze({ ok: false, code: 'DEATH_RETURN_ENTRY_NOT_INSTALLED' }), counts: Object.freeze({ ...counts }), reorder: reorderMapStatus(), worldInfoBridge: worldInfoDepthBridgeStatus() });
}
export function beginDeathReturnPromptRequest() {
    const loader = isDeathReturnCardEnabled() ? globalThis[Symbol.for('huoxiaqu.death-return.runtime-entry-loader.v1')] : null;
    const ctx = loader && globalThis.SillyTavern.getContext();
    const managedCard = () => {
        if (!loader || globalThis[Symbol.for('huoxiaqu.death-return.runtime-entry-loader.v1')] !== loader || !isDeathReturnCardEnabled()) return false;
        const now = globalThis.SillyTavern.getContext();
        return ctx.chat === now.chat && ctx.chatMetadata === now.chatMetadata && ctx.characterId === now.characterId;
    };
    const state = { managedCard, prompts: new Map(), final: null, close: new Set(), closed: false, signal: undefined };
    const scope = Object.freeze({
        id: ++requestSerial,
        get signal() { return state.signal; },
        inject(prompts) {
            if (state.closed || state.final || !Array.isArray(prompts)) return emptyRegistration;
            const added = new Map();
            for (const prompt of prompts) {
                if (!prompt || typeof prompt.id !== 'string' || !prompt.id || !['in_chat', 'in_prompt', 'none'].includes(prompt.position)
                    || typeof prompt.content !== 'string' || !prompt.content.trim()) continue;
                const position = prompt.position === 'in_prompt' ? 0 : prompt.position === 'in_chat' ? 1 : -1;
                const depth = Number(prompt.depth ?? 0);
                if (position === 1 && (!Number.isInteger(depth) || depth < 0 || depth > 10000)) continue;
                const filter = typeof prompt.filter === 'function' ? prompt.filter : null;
                const entry = { id: prompt.id, value: prompt.content, position, depth, role: Object.hasOwn(roles, prompt.role) ? roles[prompt.role] : 0,
                    scan: prompt.should_scan === true, filter: async () => {
                        const active = () => !state.closed && !state.final && state.prompts.get(prompt.id) === entry;
                        try { return active() && (!filter || Boolean(await filter())) && active(); } catch { return false; }
                    } };
                state.prompts.set(prompt.id, entry);
                added.set(prompt.id, entry);
            }
            return { uninject() {
                for (const [id, entry] of added) if (state.prompts.get(id) === entry) state.prompts.delete(id);
                added.clear();
            } };
        },
        includes(id) { return state.final?.has(id) ?? false; },
        onClose(fn) {
            if (typeof fn !== 'function') return () => {};
            if (state.closed) invokeRequestClose(fn);
            else state.close.add(fn);
            return () => state.close.delete(fn);
        },
    });
    requestScopes.set(scope, state);
    return scope;
}
function invokeRequestClose(callback) {
    try {
        const result = callback();
        if (result?.then) Promise.resolve(result).catch(() => {});
    } catch {}
}
export function bindDeathReturnPromptSignal(scope, signal) {
    const state = requestScopes.get(scope);
    if (state && !state.closed) state.signal = signal;
}
export function endDeathReturnPromptRequest(scope) {
    const state = requestScopes.get(scope);
    if (!state || state.closed) return false;
    state.closed = true;
    clearReorderMap('request-end', scope);
    state.prompts.clear();
    for (const callback of state.close) invokeRequestClose(callback);
    state.close.clear();
    return true;
}
export function setDeathReturnHostPrompt(scope, key, entry) {
    const state = requestScopes.get(scope);
    if (state && !state.closed && !state.final) state.prompts.set(key, { projected: true, ...entry });
}
export function readDeathReturnPromptRegistry(registry, scope) {
    const state = requestScopes.get(scope);
    if (!state || state.closed) return registry;
    const managed = state.managedCard();
    const result = Object.create(null);
    for (const [key, entry] of [...Object.entries(registry), ...(state.final ? [] : state.prompts)]) {
        if (!entry || (managed && key === 'TEMP_USER_MESSAGE')) continue;
        if (!managed && state.prompts.get(key) === entry && !entry.projected) continue;
        if (managed && entry.position === 1 && !entry.projected) {
            const mapped = mapInChatPromptDepth(true, entry.depth, scope);
            if (mapped.state !== 'ok') continue;
            result[key] = mapped.depth === entry.depth ? entry : { ...entry, depth: mapped.depth };
        } else {
            result[key] = entry;
        }
    }
    return result;
}
export function recordNativePromptPart(parts, scope, entry, content) {
    if (parts && requestScopes.has(scope) && entry.id && content?.trim()) parts.set(entry.id, content.trim());
}
export function nativePromptParts(owner) { return promptParts.get(owner); }
export function keepNativePromptParts(target, ...sources) {
    let combined;
    for (const source of sources) {
        const parts = source instanceof Map ? source : promptParts.get(source);
        if (!parts?.size) continue;
        combined ??= new Map();
        for (const [id, value] of parts) combined.set(id, value);
    }
    if (combined) promptParts.set(target, combined);
    return target;
}
export function retainNativePromptParts(parts, content) {
    const result = new Map();
    if (typeof content === 'string' && parts) {
        for (const [id, value] of parts) if (content.includes(value)) result.set(id, value);
    }
    return result;
}
export function sealDeathReturnPromptRequest(scope, payload, textParts) {
    const state = requestScopes.get(scope);
    if (!state || state.final || state.closed) return;
    state.final = new Set();
    try {
        const messages = Array.isArray(payload) ? payload : [{ content: payload }];
        for (const message of messages) {
            const parts = Array.isArray(payload) ? nativePromptParts(message) : textParts;
            const texts = Array.isArray(message?.content)
                ? message.content.filter(part => part?.type === 'text').map(part => part.text)
                : [message?.content];
            for (const text of texts) {
                for (const id of retainNativePromptParts(parts, text).keys()) state.final.add(id);
            }
        }
    } catch {}
    state.prompts.clear();
}
export function bindDeathReturnPromptDispatch(scope, coreChat, type) {
    const source = readBoundNativePromptRequestSource(coreChat);
    const projectionOwner = requestScopes.get(scope)?.managedCard() && ownsAuthenticatedPromptProjection(coreChat, type) ? 'builtin' : null;
    const value = Object.freeze({ ...source, scope, projectionOwner, run: runDeathReturnPromptInterceptorForRequest });
    dispatchScopes.set(coreChat, value);
    return () => { if (dispatchScopes.get(coreChat) === value) dispatchScopes.delete(coreChat); };
}
const absentSource = Object.freeze({ kind: 'absent', projectionOwner: null });
export function readNativePromptRequestSource(coreChat) { return dispatchScopes.get(coreChat) ?? absentSource; }
// 宿主清单路径已调用过同一个全局拦截函数时跳过自派发；两条路径共用同一函数，每请求最多一次。
export async function runDeathReturnPromptInterceptorForRequest(coreChat, contextSize, type) {
    if (!isDeathReturnCardEnabled() || !Array.isArray(coreChat)) return false;
    const request = dispatchScopes.get(coreChat);
    if (request && request.projectionOwner !== 'builtin') return false;
    if (request && !ownsAuthenticatedPromptProjection(coreChat, type)) return true;
    const interceptor = globalThis[INTERCEPTOR_KEY];
    if (typeof interceptor !== 'function') return false;
    if (wasRequestIntercepted(coreChat, request?.scope)) { counts.hostPathSkipped++; return false; }
    counts.selfPathInvocations++;
    let aborted = false;
    try { await interceptor(coreChat, contextSize, () => { aborted = true; }, type, request?.scope); }
    catch { dispatchState.set(coreChat, 'runner-error'); return false; }
    if (aborted) counts.abortedByInterceptor++;
    dispatchState.set(coreChat, aborted ? 'aborted' : 'completed');
    return aborted;
}
export function deathReturnPromptDispatchState(coreChat) { return dispatchState.get(coreChat) ?? null; }
