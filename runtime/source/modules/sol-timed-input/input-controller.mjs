import { canonical, jsonValue, TimedInputSchema, extractTimedBlock, validateTimedInput, createWriteJournal, classifyPath } from "./timed-input.mjs";
import { createModuleMutationGuard } from './module-mutation-guard.mjs';
const copy = (v) => structuredClone(v);
const inputErrors = new WeakSet();
const inputError = value => { const error = typeof value === 'string' ? Error(value) : value; inputErrors.add(error); return error; };
const inputProtocol = value => { const parsed = TimedInputSchema.safeParse(value); if (!parsed.success) throw inputError(parsed.error); return parsed.data; };
const slot = (v) => v?.顶层?._派生?.定时输入;
function put(obj, path, value) {
    for (const key of path.slice(0, -1))
        obj = obj[key] ?? (obj[key] = {});
    obj[path.at(-1)] = copy(value);
}
function changes(a, b, path = [], allowDelete = false) {
    if (canonical(a) === canonical(b))
        return [];
    if (b && typeof b === 'object' && !Array.isArray(b) && a && typeof a === 'object' && !Array.isArray(a)) {
        if (Object.keys(a).some(k => !Object.hasOwn(b, k))) {
            if (allowDelete && path.length >= 2) return [{ path, value: b }];
            throw inputError('DELETE_INPUT_UNSUPPORTED');
        }
        return Object.keys(b).flatMap(k => Object.hasOwn(a, k) ? changes(a[k], b[k], path.concat(k), allowDelete) : [{ path: path.concat(k), value: b[k] }]);
    }
    return [{ path, value: b }];
}
// Diagnostic attribution only. This does not authorize AI deletions/writes or
// alter the trusted base. Presence flags retain actual schema stripping evidence.
function normalizationChanges(a, b, path = []) {
    if (canonical(a) === canonical(b))
        return [];
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
        return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => normalizationChanges(a[k], b[k], path.concat(k)));
    }
    return [{ path, beforePresent: a !== undefined, afterPresent: b !== undefined,
            ...(a === undefined ? {} : { before: copy(a) }), ...(b === undefined ? {} : { after: copy(b) }) }];
}
export function createTimedInputController(adapter) {
    let active = null, dead = false;
    const bridge = (action, payload) => {
        try {
        if (action === 'scope')
            return current() && (adapter.acceptsSource?.(payload) ?? true);
        if (action === 'scene')
            return scene(payload);
        if (action === 'mvu-begin')
            return beginMvu(payload);
        if (action === 'mvu-write')
            return mvuWrite(payload);
        if (action === 'mvu-end')
            return endMvu(payload);
        throw Error('UNKNOWN_TIMED_INPUT_ACTION');
        } catch (error) { if (active && !active.failed) noteFailure(active, error, action); throw error; }
    };
    const current = () => !dead && adapter.host.deathReturnTimedInputV1 === bridge && active?.capture.isCurrent() === true && !active.failed && (adapter.isSourceCurrent?.() ?? true);
    const readInputRejection = () => !dead && adapter.host.deathReturnTimedInputV1 === bridge
        && active?.rejectedInput && !active.mvuDone && active.capture.isCurrent() === true
        && (active.error === active.rejectedInput.error.message || active.pendingError === active.rejectedInput.error)
        && (adapter.isSourceCurrent?.() ?? true) ? active.rejectedInput : null;
    const rejectedInputCurrent = () => readInputRejection() !== null;
    const noteFailure = (round, error, phase) => {
        round.failed = true;
        round.error = error?.message ?? String(error);
        round.rejectedInput = inputErrors.has(error) ? Object.freeze({ requestId: round.requestId, phase, error }) : null;
    };
    const need = () => { if (!current())
        throw readInputRejection()?.error ?? Error(active?.error ?? 'STALE_REQUEST'); return active; };
    const needModuleScope = round => {
        if (!adapter.moduleMode) return null;
        const scope = round.moduleScope;
        if (!scope || scope.requestId !== round.requestId || scope.current() !== true)
            throw inputError('MODULE_SCOPE_MISSING_OR_EXPIRED');
        return scope;
    };
    function bindModuleScope(scope) {
        const round = need();
        if (!adapter.moduleMode || round.mvuVars || round.nativeUserMvu || round.mvuDone || round.entries.length || round.moduleScope)
            throw Error('MODULE_SCOPE_BINDING_WINDOW_CLOSED');
        if (!scope || scope.requestId !== round.requestId || !Number.isSafeInteger(scope.index) || !Array.isArray(scope.writablePaths)
            || typeof scope.current !== 'function' || scope.current() !== true)
            throw Error('MODULE_SCOPE_UNPROVEN');
        round.moduleGuard = createModuleMutationGuard({ writablePaths: scope.writablePaths });
        round.moduleScope = scope;
        return { ok: true, requestId: round.requestId };
    }
    function adoptModuleScopeRevision(receipt) {
        const round = need(), scope = round.moduleScope;
        if (!adapter.moduleMode || !scope || scope.requestId !== round.requestId || typeof scope.adoptSourceRevision !== 'function')
            throw Error('MODULE_SCOPE_REVISION_UNPROVEN');
        scope.adoptSourceRevision(receipt);
        needModuleScope(round);
    }
    function capture(mode) {
        if (dead || adapter.host.deathReturnTimedInputV1 !== bridge)
            throw Error('INPUT_OWNER_EXPIRED');
        if (!['三渠道', '普通MVU'].includes(mode))
            throw Error('INVALID_INPUT_MODE');
        if (adapter.moduleMode && mode !== '普通MVU') throw Error('MODULE_MODE_REQUIRES_ORDINARY_MVU');
        const c = adapter.capture(), requestId = adapter.mint();
        if (!jsonValue(c.base) || !adapter.validateBase(c.base).ok || !c.isCurrent())
            throw Error('BASE_UNPROVEN');
        TimedInputSchema.parse({ 版本: 1, 请求ID: requestId, 轮末时间: c.base.顶层.时间, 事件: [] });
        const channels = mode === '三渠道' ? ['现场', '解析助手'] : ['普通MVU'];
        active = { capture: c, mode, requestId, base: copy(c.base), shadow: copy(c.base), sceneEntries: [],
            entries: [], input: null, sceneOmissions: [], journals: Object.fromEntries(channels.map(ch => [ch, createWriteJournal(ch)])),
            seenScene: null, mvuDone: false, mvuVars: null, beforeCommand: null, normalizationObservations: [], pendingError: null, error: null, failed: false, rejectedInput: null, moduleScope: null, moduleGuard: null, moduleJournal: null, nativeUserMvu: null };
        return { requestId, baseTime: c.base.顶层.时间, frontierUid: c.frontierUid };
    }
    function accepts(entries, channel, round) {
        for (const e of entries) {
            const verdict = adapter.validateWrite(e.路径, e.值, channel, 'staged', round.base);
            if (!verdict.ok)
                throw inputError('INVALID_WRITE: ' + verdict.detail);
        }
        for (const e of entries)
            round.journals[channel].record(e.路径, e.值);
    }
    function scene({ text, buildPatch, applyPatch, identityContext }) {
        text=adapter.readSourceText?adapter.readSourceText(text):text;
        const r = need();
        if (r.mode !== '三渠道')
            return { handled: true, requestId: r.requestId, staged: false };
        if (r.seenScene !== null) {
            if (r.seenScene !== text)
                throw Error('SCENE_SOURCE_CHANGED');
            return { handled: true, duplicate: true, requestId: r.requestId, 未采纳: copy(r.sceneOmissions) };
        }
        try {
            let events = [], end = r.base.顶层.时间;
            const sceneText = text.replace(/<(thinking|think|analysis)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, '');
            const patch = buildPatch(sceneText, copy(r.base), identityContext);
            const omissions = patch.未采纳 ?? [];
            if (!Array.isArray(omissions) || omissions.some(item => !['可选条目', '未知扩展字段'].includes(item?.类型)))
                throw inputError('SCENE_INPUT_REJECTED');
            r.sceneOmissions = copy(omissions);
            if (!patch.有块 && !sceneText.includes('<定时输入>'))
                r.sceneOmissions.push({ 键: '现场', 类型: '缺少可选块', 原因: '本轮没有可采用的现场块，保留空现场通道与原时间' });
            const { 人物, ...inputPatch } = patch.补丁;
            if (sceneText.includes('<定时输入>')) {
                const extracted = extractTimedBlock(sceneText);
                if (!extracted.ok)
                    throw inputError(extracted.code);
                const input = inputProtocol(extracted.input);
                if (input.请求ID !== r.requestId && adapter.acceptInputRequestId?.(input.请求ID, r.requestId) !== true)
                    throw inputError('REQUEST_ID_MISMATCH');
                if (Object.keys(inputPatch).length)
                    throw inputError('DUPLICATE_LEGACY_SCENE_INPUT');
                events = input.事件;
                end = input.轮末时间;
            }
            else if (patch.有块) {
                const shadow = copy(r.base);
                applyPatch(shadow, inputPatch);
                events = changes(r.base, shadow).filter(w => canonical(w.path) !== canonical(['顶层', '时间'])).map(w => ({ 路径: w.path, 值: w.value, 时刻: null }));
                end = shadow.顶层.时间;
            }
            accepts(events, '现场', r);
            r.sceneEntries = copy(events);
            r.entries.push(...copy(events));
            r.input = { 版本: 1, 请求ID: r.requestId, 轮末时间: end, 事件: copy(events) };
            r.journals['现场'].finish();
            r.seenScene = text;
            put(r.shadow, ['顶层', '_派生', '定时输入'], r.input);
            return { handled: true, staged: true, requestId: r.requestId, accepted: events.length, 未采纳: copy(r.sceneOmissions) };
        }
        catch (e) {
            noteFailure(r, e, 'scene');
            throw e;
        }
    }
    function beginMvu({ variables }) {
        const r = need();
        if (adapter.moduleMode && adapter.isNativeUserSource?.(variables) === true) {
            if (r.mvuDone || r.mvuVars || r.nativeUserMvu || r.moduleScope) throw Error('MVU_CHANNEL_REENTERED');
            r.nativeUserMvu = variables;
            return { handled: true, variables };
        }
        needModuleScope(r);
        if (r.mvuDone || r.mvuVars || r.nativeUserMvu)
            throw Error('MVU_CHANNEL_REENTERED');
        if (r.mode === '三渠道' && r.seenScene === null) {
            const error = inputError('SCENE_CHANNEL_NOT_FINISHED'); noteFailure(r, error, 'mvu-begin'); throw error;
        }
        const shadow = { ...copy(variables), stat_data: copy(r.shadow) };
        r.mvuVars = shadow;
        return { handled: true, variables: shadow };
    }
    function mvuWrite({ variables, before, command, normalizationObservations }) {
        const r = need();
        if (r.nativeUserMvu === variables) {
            if (adapter.isNativeUserSource?.(variables) !== true) throw inputError('NATIVE_USER_SOURCE_EXPIRED');
            return { handled: true, staged: false };
        }
        if (variables !== r.mvuVars)
            throw Error('MVU_SHADOW_IDENTITY_MISMATCH');
        const channel = r.mode === '三渠道' ? '解析助手' : '普通MVU';
        try {
            needModuleScope(r);
            const normalize = adapter.validateWrite.normalize;
            if (typeof normalize !== 'function' || !command || !Array.isArray(normalizationObservations) || !normalizationObservations.length)
                throw Error('SCHEMA_NORMALIZATION_EVIDENCE_MISSING');
            const writes = [];
            let cursor = before;
            for (const observation of normalizationObservations) {
                // Exact same-schema proof, not a caller-declared readonly exception.
                if (!jsonValue(observation.before) || !jsonValue(observation.after) || canonical(normalize(observation.before)) !== canonical(observation.after))
                    throw Error('SCHEMA_NORMALIZATION_PROOF_MISMATCH');
                if (adapter.moduleMode) {
                    const permission = r.moduleGuard.validate({ before: cursor, after: observation.before, command });
                    if (!permission.ok) throw inputError(permission.code);
                }
                writes.push(...changes(cursor, observation.before, [], adapter.moduleMode === true));
                r.normalizationObservations.push({ command: copy(command), changes: normalizationChanges(observation.before, observation.after),
                    baselineChanges: normalizationChanges(r.base, normalize(r.base)) });
                cursor = observation.after;
            }
            if (canonical(cursor) !== canonical(variables.stat_data))
                throw Error('SCHEMA_ACCEPTED_RESULT_MISMATCH');
            const inputs = writes.filter(w => w.path[0] !== '顶层' || w.path[1] !== '_派生' || w.path[2] !== '定时输入');
            const events = inputs.filter(w => canonical(w.path) !== canonical(['顶层', '时间'])).map(w => ({ 路径: w.path, 值: w.value, 时刻: null }));
            accepts(events, channel, r);
            r.entries.push(...events);
        }
        catch (e) {
            r.pendingError = e;
            noteFailure(r, e, 'mvu-write');
        }
    }
    function endMvu({ variables }) {
        const r = need();
        if (r.nativeUserMvu === variables) {
            if (adapter.isNativeUserSource?.(variables) !== true) throw inputError('NATIVE_USER_SOURCE_EXPIRED');
            r.nativeUserMvu = null;
            return { handled: true, staged: false, requestId: r.requestId, accepted: 0 };
        }
        if (variables !== r.mvuVars)
            throw Error('MVU_SHADOW_IDENTITY_MISMATCH');
        try {
            if (r.pendingError)
                throw r.pendingError;
            needModuleScope(r);
            const raw = slot(variables.stat_data), channel = r.mode === '三渠道' ? '解析助手' : '普通MVU';
            let protocol;
            if (adapter.moduleMode) {
                const end = variables.stat_data.顶层.时间;
                const events = r.entries.map(entry => ({ ...copy(entry), 时刻: classifyPath(entry.路径, entry.值) === '即时动作' ? null : end }))
                    .sort((a, b) => Number(a.时刻 !== null) - Number(b.时刻 !== null));
                protocol = inputProtocol({ 版本: 1, 请求ID: r.requestId, 轮末时间: end, 事件: events });
                r.moduleJournal = createWriteJournal(channel);
                for (const event of events) r.moduleJournal.record(event.路径, event.值);
                r.moduleJournal.finish();
                r.entries = copy(events);
            }
            else if (raw !== null && raw !== undefined) {
                if (!jsonValue(raw))
                    throw inputError('NON_JSON');
                protocol = inputProtocol(raw);
                if (protocol.请求ID !== r.requestId)
                    throw inputError('REQUEST_ID_MISMATCH');
                if (canonical(protocol.事件.slice(0, r.sceneEntries.length)) !== canonical(r.sceneEntries))
                    throw inputError('SCENE_PREFIX_CHANGED');
                if (r.input && protocol.轮末时间 !== r.input.轮末时间)
                    throw inputError('SCENE_END_TIME_CHANGED');
                const appended = protocol.事件.slice(r.sceneEntries.length);
                accepts(appended, channel, r);
                const direct = r.entries.slice(r.sceneEntries.length);
                if (direct.length) {
                    if (appended.length) throw inputError('MIXED_DIRECT_AND_TIMED_INPUT');
                    protocol = { ...protocol, 事件: [...copy(protocol.事件), ...copy(direct)] };
                }
                r.entries = copy(protocol.事件);
            }
            else
                protocol = { 版本: 1, 请求ID: r.requestId, 轮末时间: variables.stat_data.顶层.时间, 事件: copy(r.entries) };
            r.journals[channel].finish();
            r.input = copy(protocol);
            r.shadow = copy(variables.stat_data);
            r.mvuDone = true;
            r.mvuVars = null;
            return { handled: true, staged: true, requestId: r.requestId, accepted: r.entries.length };
        }
        catch (e) {
            noteFailure(r, e, 'mvu-end');
            throw e;
        }
    }
    function validate(binding) {
        const r = need();
        const moduleScope = needModuleScope(r);
        if (!r.mvuDone)
            throw Error('CHANNEL_INCOMPLETE');
        if (binding.frontierUid !== binding.span.beforeUid || binding.baseEvidence?.frontierUid !== r.capture.frontierUid
            || binding.baseEvidence?.stateRevision !== r.capture.sourceContext.stateRevision || binding.baseEvidence?.baseTime !== r.base.顶层.时间)
            throw Error('CAUSAL_BASE_INHERITANCE_UNPROVEN');
        return validateTimedInput(r.input, { requestId: r.requestId, base: copy(r.base), mode: r.mode,
            journals: adapter.moduleMode ? [r.moduleJournal.read()] : Object.values(r.journals).map((j) => j.read()), targets: binding.targets,
            isCurrent: () => current() && (!moduleScope || moduleScope.current() === true), validateBase: adapter.validateBase, validateWrite: adapter.validateWrite,
            source: binding.source, span: binding.span, frontierUid: binding.frontierUid, proveLocation: binding.proveLocation, verifyVersionSpan:adapter.verifyVersionSpan });
    }
    function invalidate(detail) { const previous = active; active = null; if (previous && typeof adapter.onInvalidate === 'function') {
        try { adapter.onInvalidate({ requestId: previous.requestId, error: previous.error ?? null }, detail); } catch {}
    } }
    function rebindCapture(capture) {
        if (!active || dead || active.failed || active.seenScene !== null || active.mvuVars || active.mvuDone || active.entries.length
            || canonical(capture.base) !== canonical(active.base) || capture.frontierUid !== active.capture.frontierUid || !capture.isCurrent())
            throw Error('REGENERATE_REBIND_UNPROVEN');
        active.capture = capture;
    }
    function dispose() { dead = true; invalidate({ source: 'controller.dispose' }); if (adapter.host.deathReturnTimedInputV1 === bridge)
        delete adapter.host.deathReturnTimedInputV1; }
    adapter.host.deathReturnTimedInputV1 = bridge;
    return { capture, validate, bindModuleScope, adoptModuleScopeRevision, invalidate, rebindCapture, dispose, bridge, current, rejectedInputCurrent, readInputRejection, inspect: () => active ? copy({ requestId: active.requestId, base: active.base, input: active.input,
            journals: Object.values(active.journals).map((j) => j.read()), sceneOmissions: active.sceneOmissions, normalizationObservations: active.normalizationObservations, mvuDone: active.mvuDone, error: active.error }) : null };
}
