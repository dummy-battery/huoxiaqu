import { z } from "../../../vendor/zod.mjs";
export const SafeIndex = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const GameTime = z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/).refine(v => {
    const n = Date.parse(v.replace(' ', 'T') + 'Z');
    return Number.isFinite(n) && new Date(n).toISOString().slice(0, 19).replace('T', ' ') === v;
}, 'invalid game time');
const Channel = z.enum(['现场', '解析助手', '普通MVU']);
const Path = z.array(z.string().min(1).refine(v => !['__proto__', 'constructor', 'prototype'].includes(v))).min(2);
const fields = { 路径: Path, 值: z.unknown() };
const LedgerId = z.string().regex(/^[A-Za-z0-9_.:-]{1,160}$/);
export const EventSchema = z.strictObject({ ...fields, 时刻: GameTime.nullable() });
export const TimedInputSchema = z.strictObject({
    版本: z.literal(1), 请求ID: LedgerId, 轮末时间: GameTime,
    事件: z.array(EventSchema),
});
export const SourceIdentitySchema = z.strictObject({ uid: LedgerId, revision: z.string().regex(/^sha256:[a-f0-9]{64}$/), swipeId: SafeIndex.nullable() });
export const SourceSpanSchema = z.strictObject({ beforeUid: z.string().min(1), beforeRevision:z.string().regex(/^sha256:[a-f0-9]{64}$/).optional(), afterUid: z.string().min(1), startTime: GameTime, endTime: GameTime });
const fail = (code, detail) => ({ ok: false, code, detail });
const sec = (t) => Date.parse(t.replace(' ', 'T') + 'Z') / 1000;
export const canonical = (v) => {
    if (Array.isArray(v))
        return '[' + v.map(canonical).join(',') + ']';
    if (v && typeof v === 'object')
        return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
    return JSON.stringify(v);
};
export function jsonValue(v, active = new Set()) {
    if (v === null || ['string', 'boolean'].includes(typeof v))
        return true;
    if (typeof v === 'number')
        return Number.isFinite(v);
    if (typeof v !== 'object' || active.has(v))
        return false;
    const proto = Object.getPrototypeOf(v);
    if (!Array.isArray(v) && (Object.prototype.toString.call(v) !== '[object Object]' || proto !== null && Object.getPrototypeOf(proto) !== null))
        return false;
    if (Array.isArray(v) && (Object.keys(v).length !== v.length || Array.from({ length: v.length }, (_, i) => i).some(i => !Object.hasOwn(v, i))))
        return false;
    active.add(v);
    const valid = Object.entries(v).every(([k, x]) => !['__proto__', 'constructor', 'prototype'].includes(k) && jsonValue(x, active));
    active.delete(v);
    return valid;
}
const instantRequests = new Set(['生火请求', '装备请求', '饮食请求', '充电请求', '丢弃请求', '拆分请求', '储藏点请求', '赠予请求', '设备开关请求', '使用请求', '洗澡请求', '制作请求', '制作标记请求', '移动请求', '拍照请求', '同伴战斗袭击', '操作序列']);
export function classifyPath(path, value) {
    if (value === null && path.length === 3 && path[0] === '顶层' && path[1] === '地图系统' && path[2] === '移动状态') return '即时动作';
    if (path[0] === '顶层' && path[1] === '_派生' && instantRequests.has(path[2]))
        return '即时动作';
    if (path[0] === '主角' && (path[1] === '冲击' || path[1] === '背包' || path[1] === '饮食'))
        return '即时动作';
    if (path[0] === '角色' && path[3] === '角色背包')
        return '即时动作';
    if (path[0] === '敌人' && path[3] === '敌人冲击')
        return '即时动作';
    return '变更';
}
const forbidden = (p) => p[0] === '顶层' && (p[1] === '时间' || p[1] === '死亡回归系统' ||
    p[1] === '_派生' && ['定时输入', '回归标记楼层索引'].includes(p[2])) ||
    p[0] === '主角' && ['死亡次数', '生命状态'].includes(p[1]);
export function validateTimedInput(input, context) {
    try {
        if (!jsonValue(input))
            return fail('NON_JSON', 'protocol must be JSON data');
        const parsed = TimedInputSchema.safeParse(input);
        if (!parsed.success)
            return fail('INVALID_PROTOCOL', z.prettifyError(parsed.error));
        const data = parsed.data;
        if (!context || typeof context.isCurrent !== 'function' || !context.isCurrent())
            return fail('STALE_REQUEST', 'request ownership missing or expired');
        if (!context.base || !jsonValue(context.base) || typeof context.validateBase !== 'function')
            return fail('BASE_MISSING', 'full pre-write base required');
        const baseResult = context.validateBase(context.base);
        if (!baseResult.ok)
            return fail('BASE_INCOMPLETE', baseResult.detail);
        const baseTime = context.base.顶层?.时间;
        if (data.请求ID !== context.requestId || !GameTime.safeParse(baseTime).success)
            return fail('BASE_MISMATCH', 'request id/time differs from script base');
        if (sec(data.轮末时间) < sec(baseTime))
            return fail('TIME_REVERSED', 'end precedes base');
        if (!SourceIdentitySchema.safeParse(context.source).success || !SourceSpanSchema.safeParse(context.span).success ||
            context.frontierUid !== context.span?.beforeUid || context.source.uid !== context.span.afterUid || context.span.beforeUid === context.span.afterUid && (typeof context.verifyVersionSpan!=='function'||context.verifyVersionSpan(context.span,context.source)!==true) ||
            context.span.startTime !== baseTime || context.span.endTime !== data.轮末时间)
            return fail('SOURCE_IDENTITY_MISSING', 'ledger source/span identity required');
        const channels = context.mode === '三渠道' ? ['现场', '解析助手'] : context.mode === '普通MVU' ? ['普通MVU'] : [];
        if (!channels.length || !Array.isArray(context.journals) || context.journals.length !== channels.length ||
            channels.some(ch => context.journals.filter(j => j.channel === ch && j.complete === true && Array.isArray(j.writes)).length !== 1)) {
            return fail('CHANNEL_INCOMPLETE', 'all actual channel write logs required; never supplied by AI');
        }
        if (typeof context.validateWrite !== 'function')
            return fail('WRITE_VALIDATOR_MISSING', 'actual schema/path ownership validation required');
        const events = [];
        const normalized = new Map();
        for (let i = 0; i < data.事件.length; i++) {
            const entry = data.事件[i];
            const kind = classifyPath(entry.路径, entry.值);
            if (!Object.hasOwn(entry, '值'))
                return fail('VALUE_MISSING', 'value must be present');
            if (forbidden(entry.路径))
                return fail('OWNER_FIELD', entry.路径.join('.'));
            if (entry.时刻 === null && kind !== '即时动作')
                return fail('STATE_TIME_UNKNOWN', entry.路径.join('.') + ': state time unproven');
            const owners = context.journals.filter(j => j.writes.some(w => canonical(w.path) === canonical(entry.路径)));
            if (owners.length !== 1)
                return fail('INPUT_OWNER_UNKNOWN', entry.路径.join('.') + ': missing or conflicting actual writer');
            const channel = owners[0].channel;
            const time = entry.时刻 ?? baseTime;
            if (sec(time) < sec(baseTime) || sec(time) > sec(data.轮末时间))
                return fail('OUTSIDE_ROUND', time);
            const result = context.validateWrite(entry.路径, entry.值, channel, kind, context.base);
            if (!result.ok)
                return fail('INVALID_WRITE', result.detail);
            events.push({ id: data.请求ID + ':event:' + i, time, kind, channel, entry });
            if (Object.hasOwn(result, 'normalized'))
                normalized.set(events.at(-1).id, result.normalized);
        }
        for (const journal of context.journals) {
            const expected = journal.writes.map(x => canonical(x));
            const actual = events.filter(e => e.channel === journal.channel).map(e => canonical({ path: e.entry.路径, value: e.entry.值 }));
            if (canonical(expected) !== canonical(actual))
                return fail('JOURNAL_MISMATCH', journal.channel + ': omissions, extras or altered input');
        }
        for (const event of events)
            if (normalized.has(event.id))
                event.entry = { ...event.entry, 值: structuredClone(normalized.get(event.id)) };
        for (const channel of channels) {
            const stream = events.filter(e => e.channel === channel);
            if (stream.some((e, i) => i > 0 && sec(e.time) < sec(stream[i - 1].time)))
                return fail('ORDER_MISMATCH', 'event times conflict with actual write order: ' + channel);
        }
        events.sort((a, b) => sec(a.time) - sec(b.time) || channels.indexOf(a.channel) - channels.indexOf(b.channel));
        for (let i = 0; i < events.length; i++)
            for (let j = i + 1; j < events.length && events[j].time === events[i].time; j++) {
                const a = events[i], b = events[j];
                const overlap = a.entry.路径.every((v, n) => v === b.entry.路径[n]) || b.entry.路径.every((v, n) => v === a.entry.路径[n]);
                if (overlap && a.channel !== b.channel)
                    return fail('SAME_TIME_CONFLICT', a.entry.路径.join('.'));
            }
        if (!Array.isArray(context.targets) || context.targets.some(t => !GameTime.safeParse(t).success || sec(t) < sec(baseTime) || sec(t) > sec(data.轮末时间)))
            return fail('INVALID_TARGET', 'only persisted targets within this interval accepted');
        const points = [...new Set([baseTime, ...events.map(e => e.time), ...context.targets, data.轮末时间])].sort();
        const plan = {
            requestId: data.请求ID, baseTime, endTime: data.轮末时间, base: structuredClone(context.base), events: structuredClone(events),
            source: structuredClone(context.source), span: structuredClone(context.span), frontierUid: context.frontierUid,
            boundaries: points.map((time, n) => ({ time, elapsedSeconds: n ? sec(time) - sec(points[n - 1]) : 0,
                events: events.filter(e => e.time === time).map(e => e.id), checkpoint: context.targets.includes(time),
                order: ['continuous-settlement', 'input-events', 'death-check', 'checkpoint-if-alive-and-allowed'],
            })), locationProofs: [], completeSnapshot: false,
        };
        for (const time of context.targets) {
            if (typeof context.proveLocation !== 'function')
                return fail('LOCATION_UNPROVEN', time + ': no authoritative location provider');
            const proof = context.proveLocation(time, structuredClone(plan));
            if (!proof?.ok || proof.time !== time || !proof.location || !['base', 'cold-route'].includes(proof.source))
                return fail('LOCATION_UNPROVEN', time + ': ' + (proof?.detail ?? 'invalid location receipt'));
            plan.locationProofs.push(structuredClone(proof));
        }
        if (!context.isCurrent())
            return fail('STALE_REQUEST', 'ownership expired during validation');
        return { ok: true, plan };
    }
    catch (error) {
        return fail('VALIDATION_EXCEPTION', error instanceof Error ? error.message : String(error));
    }
}
export function extractTimedBlock(text) {
    const matches = [...text.matchAll(/<定时输入>([\s\S]*?)<\/定时输入>/g)];
    if (matches.length !== 1)
        return fail('BLOCK_COUNT', 'exactly one timed input block required');
    try {
        return { ok: true, input: JSON.parse(matches[0][1]) };
    }
    catch {
        return fail('BLOCK_JSON', 'invalid JSON');
    }
}
export function createWriteJournal(channel) {
    Channel.parse(channel);
    const writes = [];
    let complete = false;
    return {
        record(path, value) {
            if (complete)
                throw new Error('channel already completed');
            if (!Path.safeParse(path).success || !jsonValue(value))
                throw new Error('invalid accepted write');
            writes.push({ path: [...path], value: structuredClone(value) });
        },
        finish() { complete = true; },
        read() { return { channel, complete, writes: structuredClone(writes) }; },
    };
}
