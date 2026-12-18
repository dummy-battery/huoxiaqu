import { canonical, jsonValue } from "./timed-input.mjs";
function unwrap(node) {
    for (let i = 0; i < 32; i++) {
        const d = node?._zod?.def ?? node?._def;
        if (d?.innerType) {
            node = d.innerType;
            continue;
        }
        if (d?.type === 'pipe') {
            node = (d.in?._zod?.def ?? d.in?._def)?.type === 'transform' ? d.out : d.in;
            continue;
        }
        return node;
    }
    return null;
}
function resolve(root, path) {
    let node = root;
    for (const key of path) {
        node = unwrap(node);
        const d = node?._zod?.def ?? node?._def;
        if (d?.type === 'object')
            node = node.shape?.[key];
        else if (d?.type === 'record') {
            if (!d.keyType.safeParse(key).success)
                return null;
            node = d.valueType;
        }
        else if (d?.type === 'array' && /^(0|[1-9]\d*)$/.test(key) && Number.isSafeInteger(Number(key)))
            node = d.element;
        else if (d?.type === 'union') {
            const candidates = d.options.map(option => resolve(option, [key])).filter(Boolean);
            node = candidates.length === 1 ? candidates[0] : null;
        }
        else
            return null;
        if (!node)
            return null;
    }
    return node;
}
const scene = new Set(['地点', '关键决策', '气温', '附加环境', '环境音', '情境标志']);
function addedSceneOwned(p) {
    return p[0] === '顶层' && p[1] === '潜行与索敌状态' && (p.length === 3 && ['警戒等级', '当前潜行状态', '最近感染者距离', '最近感染者方向'].includes(p[2]) || p.length === 4 && p[2] === '听觉状态' && ['当前响度', '环境音'].includes(p[3])) ||
        p[0] === '角色' && p[1] === '路人角色' && ['角色状态目击', '角色目击物品'].includes(p[3]) ||
        p.length === 4 && p[0] === '敌人' && ['人类敌人', '感染者敌人'].includes(p[1]) && p[3] === '敌人方向';
}
function sceneOwned(p) {
    return addedSceneOwned(p) || p[0] === '顶层' && scene.has(p[1]) || p[0] === '主角' && ['状态', '冲击', '响度'].includes(p[1]) ||
        p[0] === '顶层' && p[1] === '小手机' && p[2] === '设备状态' ||
        p[0] === '角色' && p[1] === '重要角色' && ['角色羁绊', '角色心情', '角色状态目击', '角色目击物品'].includes(p[3]) ||
        p[0] === '敌人' && ['敌人冲击', '敌人距离', '敌人战术', '敌人目击物品'].includes(p[3]);
}
export function makeSchemaWriteValidator(root, isReadonlyPath, { moduleMode = false } = {}) {
    const stripOwned = (value, path) => Array.isArray(value) ? value.map((item, index) => stripOwned(item, path.concat(String(index))))
        : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).filter(([key]) => !isReadonlyPath(path.concat(key))).map(([key, item]) => [key, stripOwned(item, path.concat(key))])) : value;
    const modulePreservesSubmitted = (raw, normalized) => {
        if (Array.isArray(raw)) return Array.isArray(normalized) && raw.length === normalized.length && raw.every((value, index) => modulePreservesSubmitted(value, normalized[index]));
        if (raw && typeof raw === 'object') return normalized && typeof normalized === 'object' && !Array.isArray(normalized)
            && Object.keys(raw).every(key => Object.hasOwn(normalized, key) && modulePreservesSubmitted(raw[key], normalized[key]));
        return canonical(raw) === canonical(normalized);
    };
    const hasCalculatedItemState = (previous, path) => {
        if (isReadonlyPath(path, null, previous) && (!isReadonlyPath(path) || path.at(-1) === '制作专属')) return true;
        return previous !== null && typeof previous === 'object'
            && Object.entries(previous).some(([key, item]) => hasCalculatedItemState(item, path.concat(key)));
    };
    const readonlyCarry = (node, value, path, previous, defaults) => {
        if (isReadonlyPath(path, null, previous)) return canonical(value) === canonical(previous === undefined ? defaults : previous);
        node = unwrap(node);
        const definition = node?._zod?.def ?? node?._def;
        if (!definition) return false;
        if (definition.type === 'union') return definition.options.some(option => {
            const parsed = option.safeParse(value), fallback = option.safeParse(stripOwned(value, path));
            return parsed.success && modulePreservesSubmitted(value, parsed.data) && readonlyCarry(option, parsed.data, path, previous, fallback.success ? fallback.data : undefined);
        });
        if (!value || typeof value !== 'object') return !hasCalculatedItemState(previous, path);
        if (Array.isArray(value)) {
            if (definition.type !== 'array' && !['any', 'unknown'].includes(definition.type)) return false;
            const old = Array.isArray(previous) ? previous : [], element = definition.element ?? node;
            const identityKey = row => row && typeof row === 'object' ? ['_实例ID', '_身份', '_来源'].find(key => Object.hasOwn(row, key) && isReadonlyPath(path.concat('0', key))) : null;
            const keyed = rows => rows.filter(row => { const key = identityKey(row); return key && typeof row[key] === 'string' && row[key]; });
            const duplicates = rows => keyed(rows).some((row, index, entries) => entries.some((other, otherIndex) => index !== otherIndex && identityKey(row) === identityKey(other) && row[identityKey(row)] === other[identityKey(other)]));
            if (duplicates(old) || duplicates(value)) return false;
            return value.every((row, index) => {
                const p = path.concat(String(index)), key = identityKey(row), id = key && typeof row[key] === 'string' ? row[key] : '';
                const matches = key ? old.filter(item => item && item[key] === id && id) : [];
                const indexed = old[index], indexedKey = identityKey(indexed);
                const prior = id ? matches[0] : indexedKey && indexed[indexedKey] ? undefined : indexed;
                const fallback = element.safeParse(stripOwned(row, p));
                return readonlyCarry(element, row, p, prior, fallback.success ? fallback.data : undefined);
            });
        }
        const old = previous && typeof previous === 'object' && !Array.isArray(previous) ? previous : {};
        if (Object.keys(old).some(key => !Object.hasOwn(value, key) && (isReadonlyPath(path.concat(key)) || hasCalculatedItemState(old[key], path.concat(key))))) return false;
        return Object.entries(value).every(([key, item]) => {
            const child = definition.type === 'object' ? node.shape?.[key] : definition.type === 'record' ? definition.valueType : ['any', 'unknown'].includes(definition.type) ? node : null;
            return !!child && readonlyCarry(child, item, path.concat(key), Object.hasOwn(old, key) ? old[key] : undefined, defaults?.[key]);
        });
    };
    const validate = (path, value, channel, _kind, trustedBase) => {
        const bad = (detail) => ({ ok: false, detail });
        if (!jsonValue(value))
            return bad('non JSON value');
        if (path.length < 2 || path.some(p => ['__proto__', 'prototype', 'constructor'].includes(p)))
            return bad('unsafe path');
        if (path[0] === '顶层' && path[1] === '地图系统' && path[2] === '移动状态') {
            if (path.length !== 3 || value !== null) return bad('movement state accepts only an exact null cancellation declaration');
            if (!['解析助手', '普通MVU'].includes(channel)) return bad('movement cancellation belongs to the variable parser');
            if (!jsonValue(trustedBase) || !trustedBase?.顶层 || !root.safeParse(trustedBase).success) return bad('trusted capture base required for movement cancellation');
            return { ok: true };
        }
        const environment = path.length === 2 && path[0] === '顶层' && path[1] === '附加环境';
        const copper = path.length === 4 && path[0] === '敌人' && path[1] === '感染者敌人' && path[3] === '铜毒';
        const batchField = environment || path[0] === '敌人' && path[1] === '感染者敌人' && path[3] === '铜毒'
            || path.some(key => ['所需环境', '所需设施'].includes(key));
        const read = (object, keys) => keys.reduce((v, key) => v && typeof v === 'object' && Object.hasOwn(v, key) ? v[key] : undefined, object);
        if (batchField && (!jsonValue(trustedBase) || !trustedBase?.顶层 || !root.safeParse(trustedBase).success))
            return bad('trusted capture base required for mechanics input');
        if (path[0] === '敌人' && path[1] === '感染者敌人' && path[3] === '纯铜异物')
            return bad('retired copper field is not an input');
        if (environment) {
            const previous = read(trustedBase, path);
            if (!Array.isArray(previous) || !Array.isArray(value)) return bad('environment array/base required');
            const owned = previous.filter(row => row?._来源 !== undefined), submitted = value.filter(row => row?._来源 !== undefined);
            for (const row of submitted) {
                const matches = owned.filter(old => old._来源 === row._来源);
                if (matches.length !== 1 || submitted.filter(other => other._来源 === row._来源).length !== 1 || canonical(matches[0]) !== canonical(row))
                    return bad('environment source is forged, ambiguous or changed');
            }
            if (owned.some(old => submitted.filter(row => row._来源 === old._来源 && canonical(row) === canonical(old)).length !== 1))
                return bad('environment input omits trusted script factor');
        }
        if (isReadonlyPath(path, trustedBase))
            return bad('script-owned path: ' + path.join('.'));
        if (channel === '现场' && !sceneOwned(path) || channel === '解析助手' && sceneOwned(path))
            return bad('wrong actual field owner: ' + path.join('.'));
        const node = resolve(root, path);
        if (!node)
            return bad('unknown schema path: ' + path.join('.'));
        if (moduleMode && channel === '普通MVU') {
            if (!jsonValue(trustedBase) || !root.safeParse(trustedBase).success) return bad('trusted capture base required for module write');
            const parsed = node.safeParse(value);
            if (!parsed.success) return bad('actual field schema rejects value: ' + path.join('.'));
            if (!modulePreservesSubmitted(value, parsed.data)) return bad('submitted value would be stripped or normalized: ' + path.join('.'));
            const defaults = node.safeParse(stripOwned(value, path));
            if (!readonlyCarry(node, parsed.data, path, read(trustedBase, path), defaults.success ? defaults.data : undefined))
                return bad('module parent script state is forged, ambiguous or changed');
            return { ok: true, normalized: parsed.data };
        }
        const itemArray = ['物品栏', '装备槽位'].includes(path.at(-1)) && Array.isArray(value)
            && (unwrap(node)?._zod?.def ?? unwrap(node)?._def)?.type === 'array';
        if (itemArray) {
            const trusted = jsonValue(trustedBase) ? root.safeParse(trustedBase) : null;
            if (!trusted?.success)
                return bad('trusted capture base required for item array');
            const previous = read(trusted.data, path);
            if (!Array.isArray(previous)) return bad('trusted item array required');
            const id = row => typeof row?._实例ID === 'string' ? row._实例ID : '';
            const duplicates = rows => rows.some((row, i) => id(row) && rows.some((other, j) => i !== j && id(other) === id(row)));
            if (duplicates(previous) || duplicates(value)) return bad('ambiguous item instance');
            const stripOwned = (v, p) => Array.isArray(v) ? v.map((x, i) => stripOwned(x, p.concat(String(i))))
                : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !isReadonlyPath(p.concat(k))).map(([k, x]) => [k, stripOwned(x, p.concat(k))])) : v;
            const ownedImage = (v, p, relative = []) => !v || typeof v !== 'object' ? [] : Object.entries(v).flatMap(([k, x]) => {
                const child = p.concat(k), rel = relative.concat(k);
                return isReadonlyPath(child) ? [[rel, x]] : ownedImage(x, child, rel);
            }).sort((a, b) => canonical(a[0]).localeCompare(canonical(b[0])));
            const element = (unwrap(node)?._zod?.def ?? unwrap(node)?._def).element;
            for (let i = 0; i < value.length; i++) {
                const p = path.concat(String(i)), submitted = element.safeParse(value[i]);
                if (!submitted.success) return bad('actual item schema rejects value');
                const matched = id(value[i]) ? previous.find(row => id(row) === id(value[i])) : null;
                const defaults = matched ? null : element.safeParse(stripOwned(value[i], p));
                if (!matched && !defaults.success) return bad('new item defaults unproven');
                const expected = matched ?? defaults.data;
                if (canonical(ownedImage(submitted.data, p)) !== canonical(ownedImage(expected, p))
                    || !readonlyCarry(element, submitted.data, p, matched, defaults?.data))
                    return bad('item script state is forged or changed');
            }
        }
        const checkChildren = (v, p) => {
            if (itemArray && p.length === path.length) return true;
            if (isReadonlyPath(p, trustedBase))
                return environment && p.at(-1) === '_来源';
            if (channel === '解析助手' && addedSceneOwned(p))
                return false;
            if (!v || typeof v !== 'object')
                return true;
            return Object.entries(v).every(([k, x]) => resolve(root, p.concat(k)) && checkChildren(x, p.concat(k)));
        };
        if (!checkChildren(value, path))
            return bad('unknown or readonly descendant');
        const parsed = node.safeParse(value);
        if (!parsed.success)
            return bad('actual field schema rejects value: ' + path.join('.'));
        const preservesSubmitted = (raw, normalized) => {
            if (Array.isArray(raw))
                return Array.isArray(normalized) && raw.length === normalized.length && raw.every((v, i) => preservesSubmitted(v, normalized[i]));
            if (raw && typeof raw === 'object')
                return normalized && typeof normalized === 'object' && !Array.isArray(normalized)
                    && Object.keys(raw).every(k => Object.hasOwn(normalized, k) && preservesSubmitted(raw[k], normalized[k]));
            return canonical(raw) === canonical(normalized);
        };
        if (!preservesSubmitted(value, parsed.data))
            return bad('submitted value would be stripped or normalized: ' + path.join('.'));
        // Reject replacement of an ancestor containing script fields even when the payload omits them.
        const readonlySchemaDescendant = (n, p, depth, owned = isReadonlyPath) => {
            if (depth > 12)
                return true;
            n = unwrap(n);
            const d = n?._zod?.def ?? n?._def;
            if (d?.type === 'object')
                return Object.entries(n.shape).some(([k, x]) => owned(p.concat(k)) || readonlySchemaDescendant(x, p.concat(k), depth + 1, owned));
            if (d?.type === 'array')
                return readonlySchemaDescendant(d.element, p.concat('0'), depth + 1, owned);
            if (d?.type === 'record')
                return readonlySchemaDescendant(d.valueType, p.concat('record-key'), depth + 1, owned);
            if (d?.type === 'union')
                return d.options.some((x) => readonlySchemaDescendant(x, p, depth + 1, owned));
            return false;
        };
        if (channel === '解析助手' && readonlySchemaDescendant(node, path, 0, addedSceneOwned))
            return bad('ancestor replacement could delete scene-owned state');
        if (copper) {
            const existing = read(trustedBase, path);
            const scriptLeaves = (v, p) => v && typeof v === 'object' && Object.entries(v).some(([key, x]) => isReadonlyPath(p.concat(key)) || scriptLeaves(x, p.concat(key)));
            if (scriptLeaves(existing, path)) return bad('existing copper script state cannot be replaced');
        }
        if (!environment && !copper && !itemArray && readonlySchemaDescendant(node, path, 0, p => isReadonlyPath(p, trustedBase)))
            return bad('ancestor replacement could delete script-owned state');
        return { ok: true, normalized: parsed.data };
    };
    return Object.assign(validate, { normalize(value) {
            const result = root.safeParse(value);
            if (!result.success)
                throw Error('SCHEMA_NORMALIZATION_REJECTED');
            return result.data;
        } });
}
