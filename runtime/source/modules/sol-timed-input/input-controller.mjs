import { canonical, jsonValue, GameTime, TimedInputSchema, extractTimedBlock, validateTimedInput, createWriteJournal, classifyPath } from "./timed-input.mjs";
import { createModuleMutationGuard } from './module-mutation-guard.mjs';
import { coldInheritedWalkingJump, coldJumpWrite, coldStoryMovementReport } from '../sol-save/cold-candidate/browser-kernel.mjs';
const copy = (v) => structuredClone(v);
const inputErrors = new WeakSet();
const inputError = value => { const error = typeof value === 'string' ? Error(value) : value; inputErrors.add(error); return error; };
const inputProtocol = value => { const parsed = TimedInputSchema.safeParse(value); if (!parsed.success) throw inputError(parsed.error); return parsed.data; };
const slot = (v) => v?.顶层?._派生?.定时输入;
function isJumpPreparation(path) {
    return path[0] === '顶层' && (path[1] === '跳跃时间'
        || path[1] === '_派生' && ['跳跃补给', '同行睡眠分钟', '本轮睡眠'].includes(path[2]));
}
function narratedCommand(command) {
    if (command.reason !== 'json_patch' || typeof command.full_match !== 'string') return {};
    try {
        const report = JSON.parse(command.full_match), time = report.at;
        const narratedTime = time === '轮首' || time === '轮末' || GameTime.safeParse(time).success ? time : undefined;
        const value = command.type === 'add' && ['number', 'string'].includes(typeof report.value) ? Number(report.value) : NaN;
        return { narratedTime, impact: Number.isFinite(value) && value > 0 ? value : undefined };
    } catch { return {}; }
}
function impactPath(path) {
    return path.length === 2 && path[0] === '主角' && path[1] === '冲击' || path.length === 4 && path[0] === '敌人'
        && ['人类敌人', '感染者敌人'].includes(path[1]) && path[3] === '敌人冲击';
}
function skillFactTime(entry, base) {
    const [root, table, id, group, skill, field] = entry.路径;
    if (root !== '敌人' || table !== '感染者敌人' || !id || !['技能使用记录', '技能蓄力记录', '技能阻拦记录'].includes(group)) return null;
    const previous = base.敌人?.感染者敌人?.[id]?.[group];
    const candidates = [];
    const scan = (value, old) => {
        if (group === '技能使用记录') {
            if (value !== old) candidates.push(value);
        } else {
            for (const key of group === '技能蓄力记录' ? ['开始时间', '中断时间'] : ['判定时间']) {
                if (value?.[key] !== old?.[key]) candidates.push(value?.[key]);
            }
        }
    };
    if (field) {
        if (entry.值 !== previous?.[skill]?.[field]) candidates.push(entry.值);
    } else if (skill) scan(entry.值, previous?.[skill]);
    else if (entry.值 && typeof entry.值 === 'object') {
        for (const [name, value] of Object.entries(entry.值)) scan(value, previous?.[name]);
    }
    const times = [...new Set(candidates.filter(time => GameTime.safeParse(time).success))];
    return times.length === 1 ? times[0] : null;
}

function traumaTime(path, base, result) {
    const [root, group, name, field] = path;
    const prefix = root === '主角' && group === '感染倒计时' ? path.slice(0, 2)
        : root === '角色' && ['重要角色', '路人角色'].includes(group) && field === '角色感染倒计时' ? path.slice(0, 4)
        : root === '敌人' && group === '人类敌人' && field === '敌人感染倒计时' ? path.slice(0, 4) : null;
    if (!prefix) return null;
    const read = state => prefix.reduce((value, key) => value?.[key], state);
    const current = read(result);
    if (current?.是否感染 !== true || current.感染来源 !== '创伤' || read(base)?.是否感染 === true) return null;
    return current.感染时间;
}

export function buildModuleTimedInput(requestId, base, result, entries, inferredPollutionEvents = []) {
    const baseTime = base.顶层.时间, replyTime = result.顶层.时间;
    const jump = result.顶层.跳跃时间;
    const explicitJump = entries.some(entry => coldJumpWrite(entry.路径));
    const inheritedWalkingJump = !explicitJump && coldInheritedWalkingJump(base);
    const activeJump = jump?.跳跃状态 === '请求中';
    const horizon = activeJump && !inheritedWalkingJump && GameTime.safeParse(jump.目标时间).success
        && jump.目标时间 > baseTime && jump.目标时间 >= replyTime ? jump.目标时间 : replyTime;
    const baseMs = Date.parse(baseTime.replace(' ', 'T') + 'Z'), replyMs = Date.parse(replyTime.replace(' ', 'T') + 'Z');
    const averageTime = (baseMs + replyMs) / 2;
    const longElapsed = replyMs - baseMs >= 24 * 60 * 60000;
    const separateMeal = entries.some(entry => entry.路径.join('.') === '顶层._派生.饮食请求' && entry.值);
    const middle = replyTime > baseTime && Number.isFinite(averageTime)
        ? new Date(averageTime).toISOString().slice(0, 19).replace('T', ' ') : replyTime;
    const craftMarkWrites = entries.filter(({ 路径 }) => 路径[0] === '顶层' && 路径[1] === '_派生' && 路径[2] === '制作标记请求');
    const standaloneCraft = craftMarkWrites.length === 1 && craftMarkWrites[0].路径.length === 3 ? craftMarkWrites[0] : null;
    let craftMarkTime;
    if (standaloneCraft && standaloneCraft.narratedTime == null && typeof standaloneCraft.值?.在制作 === 'boolean') {
        const mark = standaloneCraft.值;
        const sameItem = (base.主角?.背包?.物品栏 ?? []).filter(item => item?.制作专属 && item.物品名 === mark.物品名);
        const orderedCraft = entries.some(entry => entry.路径.join('.') === '顶层._派生.操作序列' && Array.isArray(entry.值)
            && entry.值.some(step => step?.操作类型 === '制作请求' || step?.操作类型 === '制作标记请求'));
        if (sameItem.length === 1 && !orderedCraft) {
            const craft = sameItem[0].制作专属;
            const continuing = mark.在制作 && craft.是否在制作 === true && craft.手动暂停 !== true && base.顶层.行动标签?.includes('制作');
            craftMarkTime = continuing ? baseTime : middle;
        }
    }
    const charging = entries.flatMap((raw, index) =>
        raw.路径.join('.') === '主角.充电中' ? [{ raw, index }] : []);
    const events = entries.map((raw, index) => {
        const { narratedTime, ...entry } = raw;
        const instant = classifyPath(entry.路径, entry.值) === '即时动作';
        const shutterTime = entry.路径.join('.') === '顶层._派生.拍照请求' ? entry.值?.请求时间 : undefined;
        let at = narratedTime;
        if (at == null && entry.路径.length === 2 && entry.路径[0] === '主角'
            && ['充电目标', '充电来源'].includes(entry.路径[1])) {
            const linked = charging.filter(item => item.raw.值 === (entry.值 != null))
                .sort((a, b) => Math.abs(a.index - index) - Math.abs(b.index - index))[0];
            at = linked?.raw.narratedTime;
        }
        const explicit = at === '轮首' ? baseTime : at === '轮末' ? horizon
            : at ?? (GameTime.safeParse(shutterTime).success ? shutterTime : undefined);
        const known = explicit >= baseTime && explicit <= horizon;
        const [root, section, child] = entry.路径;
        const actionTransition = root === '顶层' && (section === '行动标签' || section === '情境标志' && (child === '战斗中' || longElapsed && ['驻留条件', '潜行中'].includes(child)));
        const meal = root === '顶层' && section === '_派生' && entry.路径.length === 3
            && (child === '饮食请求' && entry.值 || child === '操作序列' && Array.isArray(entry.值) && entry.值.length
                && entry.值.every(step => step?.操作类型 === '饮食请求'));
        const separateSequence = entries.some(({路径}) => 路径.join('.') === '顶层._派生.操作序列');
        const deferMeal = meal && (child === '操作序列' ? !separateMeal : !separateSequence);
        const multipleMeals = deferMeal && child === '操作序列' && entry.值.length > 1;
        const skillTime = skillFactTime(entry, base);
        const injuryTime = traumaTime(entry.路径, base, result);
        const rescue = entry.路径.join('.') === '顶层._派生.创伤救治请求';
        const routeReport = entry.路径.join('.') === '顶层._派生.移动请求' && coldStoryMovementReport(entry.值);
        const movementTime = narratedTime === '轮末' ? horizon : explicit;
        const time = routeReport ? (movementTime >= baseTime && movementTime <= horizon ? movementTime : horizon)
            : isJumpPreparation(entry.路径) ? baseTime
                : skillTime && skillTime >= baseTime && skillTime <= replyTime ? skillTime
                    : known ? explicit : injuryTime && injuryTime >= baseTime && injuryTime <= replyTime ? injuryTime
                        : raw === standaloneCraft && craftMarkTime !== undefined ? craftMarkTime
                            : rescue ? replyTime : longElapsed && deferMeal ? null : multipleMeals ? baseTime
                                : longElapsed && meal ? middle : instant ? null : actionTransition ? middle : replyTime;
        return { event: { ...copy(entry), 时刻: time }, routeReport, estimatePollution: !known && root === '顶层' && section === '环境感染度' };
    }).sort((a, b) => (a.event.时刻 ?? baseTime).localeCompare(b.event.时刻 ?? baseTime)
        || Number(b.routeReport) - Number(a.routeReport)
        || Number(a.event.路径[3] === '技能使用记录') - Number(b.event.路径[3] === '技能使用记录'))
        .map(({ event, estimatePollution }, index) => {
            if (estimatePollution) inferredPollutionEvents.push(requestId + ':event:' + index);
            return event;
        });
    return { 版本: 1, 请求ID: requestId, 轮末时间: horizon, 事件: events };
}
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
    function accepts(entries, channel, round, discardInvalid = false) {
        for (const e of entries) {
            const verdict = adapter.validateWrite(e.路径, e.值, channel, 'staged', round.base);
            if (!verdict.ok) {
                if (discardInvalid) return false;
                throw inputError('INVALID_WRITE: ' + verdict.detail);
            }
        }
        for (const e of entries)
            round.journals[channel].record(e.路径, e.值);
        return true;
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
            const writes = [], proofs = [];
            let cursor = before, denied = false;
            for (const observation of normalizationObservations) {
                // Exact same-schema proof, not a caller-declared readonly exception.
                if (!jsonValue(observation.before) || !jsonValue(observation.after) || canonical(normalize(observation.before)) !== canonical(observation.after))
                    throw Error('SCHEMA_NORMALIZATION_PROOF_MISMATCH');
                if (adapter.moduleMode) {
                    const permission = r.moduleGuard.validate({ before: cursor, after: observation.before, command });
                    if (!permission.ok) denied = true;
                }
                if (!denied) {
                    writes.push(...changes(cursor, observation.before, [], adapter.moduleMode === true));
                    proofs.push({ command: copy(command), changes: normalizationChanges(observation.before, observation.after),
                        baselineChanges: normalizationChanges(r.base, normalize(r.base)) });
                }
                cursor = observation.after;
            }
            if (canonical(cursor) !== canonical(variables.stat_data))
                throw Error('SCHEMA_ACCEPTED_RESULT_MISMATCH');
            if (!denied && command.reason === 'json_patch' && typeof command.full_match === 'string') {
                try {
                    const op = JSON.parse(command.full_match);
                    if (['replace', 'add'].includes(op.op) && (op.path === '/主角/生命状态' || op.path === '/顶层/死亡回归系统/本次死亡记录/死亡类型')
                        && ['死亡', '感染转化'].includes(op.value)) r.deathReport = { command: { full_match: command.full_match } };
                } catch {}
            }
            const inputs = writes.filter(w => w.path[0] !== '顶层' || w.path[1] !== '_派生' || w.path[2] !== '定时输入');
            const events = inputs.filter(w => canonical(w.path) !== canonical(['顶层', '时间'])).map(w => ({ 路径: w.path, 值: w.value, 时刻: null }));
            if (denied || !accepts(events, channel, r, adapter.moduleMode === true))
                return { handled: true, staged: false, discarded: true };
            r.normalizationObservations.push(...proofs);
            const { narratedTime, impact } = adapter.moduleMode ? narratedCommand(command) : {};
            r.entries.push(...events.map(event => {
                if (impact !== undefined && impactPath(event.路径)) return { ...event, 值: impact, narratedTime };
                return narratedTime === undefined ? event : { ...event, narratedTime };
            }));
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
                r.inferredPollutionEvents = [];
                protocol = inputProtocol(buildModuleTimedInput(r.requestId, r.base, variables.stat_data, r.entries, r.inferredPollutionEvents));
                const events = protocol.事件;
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
        const result = validateTimedInput(r.input, { requestId: r.requestId, base: copy(r.base), mode: r.mode,
            journals: adapter.moduleMode ? [r.moduleJournal.read()] : Object.values(r.journals).map((j) => j.read()), targets: binding.targets,
            isCurrent: () => current() && (!moduleScope || moduleScope.current() === true), validateBase: adapter.validateBase, validateWrite: adapter.validateWrite,
            source: binding.source, span: binding.span, frontierUid: binding.frontierUid, proveLocation: binding.proveLocation, verifyVersionSpan:adapter.verifyVersionSpan });
        if (result.ok && r.inferredPollutionEvents?.length) result.plan.inferredPollutionEvents = copy(r.inferredPollutionEvents);
        return result;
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
            journals: Object.values(active.journals).map((j) => j.read()), sceneOmissions: active.sceneOmissions, normalizationObservations: active.normalizationObservations, deathReport: active.deathReport ?? null, mvuDone: active.mvuDone, error: active.error }) : null };
}
