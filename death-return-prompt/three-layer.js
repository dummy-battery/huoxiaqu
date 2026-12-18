import { validGameTime, describeRequest } from './algorithm.js';
const id = x => typeof x === 'string' && /^[A-Za-z0-9_.:-]{1,160}$/.test(x);
const must = (ok, code) => { if (!ok) throw Error(code); };
const keyOf = r => r.uid ?? r.anchorId ?? r.eventId;
const boundary = new Set(['checkpoint', 'death', 'return']);
const promptOnly = (nodeId, mes, kind) => ({ name: 'Narrator', is_user: false, is_system: false, mes,
    extra: { type: 'narrator', deathReturnRequest: { nodeId, kind } } });

function snapshotProof(archive, record, records, proof) {
    const c = archive.anchor;
    const liveSource=records.get(c.sourceMessageUid);
    const source=liveSource?.revision===c.sourceRevision?liveSource:proof.versionSources?.find(v=>v.uid===c.sourceMessageUid&&v.revision===c.sourceRevision&&v.swipeId===c.sourceSwipeId);
    must(c.type === 'exact-snapshot' && c.anchorId === record.anchorId && c.exact === true
        && c.committed === true && id(c.captureId) && c.ledgerRevision === proof.ledgerRevision
        && source?.uid && source.revision === c.sourceRevision && source.swipeId === c.sourceSwipeId,
    'unproven-snapshot-source');
    must(c.gameTime === record.gameTime && c.timelineId === record.timelineId
        && validGameTime(c.spanStartTime) && validGameTime(c.spanEndTime)
        && c.spanStartTime <= c.gameTime && c.gameTime <= c.spanEndTime
        && typeof c.snapshotMes === 'string' && c.snapshotMes.length > 0
        && c.snapshotMes === record.sourceMes && c.frontierBeforeId === record.parentId,
    'snapshot-capture-mismatch');
    must(c.sourceSpan === 'mixed' || c.sourceSpan === 'whole' || c.sourceSpan==='version-whole', 'invalid-snapshot-span');
    if(c.sourceSpan==='version-whole')must(source.kind==='checkpoint'&&source.position>record.position&&source.gameTime===record.gameTime&&c.spanStartTime===c.spanEndTime,'native-version-whole-anchor-unproven');
    else if (c.sourceSpan === 'mixed') must(source.position > record.position
        && (source.kind === 'ordinary' || (source.kind === 'death' && source.visibility === 'visible'
            && !source.isUser && source.timelineId === record.timelineId
            && archive.createdAfterId === source.nodeId && c.gameTime < source.gameTime))
        && c.spanEndTime === source.gameTime, 'mixed-source-crosses-snapshot-frontier');
    else must(source.position < record.position && c.spanEndTime === c.gameTime,
        'whole-source-crosses-snapshot-frontier');
}

function returnSceneText(state, timeline, time, place, start) {
    const top = state?.顶层 ?? {}, hero = state?.主角 ?? {};
    const lines = ['【回溯后的现场】第' + timeline + '时间线，' + time + '，' + place + '。'];
    if (start) lines.push('从' + start + '到' + time + '，只承接截至存档时已经发生的经过。');
    const weather = [top.天气, Number.isFinite(top.气温) && top.气温 + '℃', top.环境感染度].filter(x => typeof x === 'string' && x);
    if (weather.length) lines.push(weather.join('，'));
    const people = Array.isArray(hero.同行栏) ? hero.同行栏 : [];
    const names = items => Object.values(items ?? {}).flatMap(x => typeof x === 'string' ? [x] : x?.物品名 ?
        [x.物品名 + (x.数量 > 1 ? '×' + x.数量 : '')] : []);
    function person(name, p) {
        if (!p) return;
        const facts = ['生命状态','健康','精神','体力','能量','水分','状态'].map(key => {
            const v = p[key] ?? p['角色' + key];
            return typeof v === 'number' || typeof v === 'string' && v ? key + ' ' + v : '';
        });
        const illnesses = Object.values(p.疾病 ?? p.角色疾病 ?? {}).map(d => d?.疾病名 &&
            [d.部位,d.疾病名,d.状态].filter(Boolean).join(' ')).filter(Boolean);
        if (illnesses.length) facts.push('伤病 ' + illnesses.join('、'));
        const pack = p.背包 ?? p.角色背包, gear = p.装备 ?? p.角色装备;
        const items = [...names(pack?.物品栏 ?? pack?.背包物品), ...names(gear?.装备槽位), ...names(gear?.服装槽位)];
        if (items.length) facts.push('随身 ' + items.join('、'));
        if (facts.some(Boolean)) lines.push(name + '：' + facts.filter(Boolean).join('，'));
    }
    person('主角', hero);
    if (people.length) lines.push('同行：' + people.join('、'));
    for (const name of people) person(name, state.角色?.重要角色?.[name]);
    lines.push('先照存档时的原文重现当时的场景，交代时间、地点和在场人物，写出死亡记忆如何改变主角的感受和反应。不要直接从原文末尾续写。存档前的指令已经处理，旧线指令已经失效。只按本轮玩家输入行动。');
    return lines.join('\n');
}

export function projectRequest(coreChat, proof, type, returnOutput = null) {
    try {
        must(type === 'normal' || type === 'regenerate' || type === 'continue', 'unsupported-generation-type');
        must(proof?.available === true, 'provider-unavailable');
        must(proof.schemaVersion === 1 && typeof proof.chatId === 'string' && proof.chatId.length > 0
            && id(proof.leaseId) && Number.isSafeInteger(proof.ledgerRevision) && proof.ledgerRevision >= 0,
        'invalid-provider-header');
        must(Array.isArray(proof.records) && Array.isArray(proof.archives) && Array.isArray(proof.request), 'invalid-provider-shape');
        const request = describeRequest(coreChat);
        must(JSON.stringify(request) === JSON.stringify(proof.request), 'request-certificate-mismatch');
        const records = new Map();
        const events = new Set();
        for (const [position, raw] of proof.records.entries()) {
            const nodeId = keyOf(raw);
            must(id(nodeId) && !records.has(nodeId), 'ambiguous-ledger-identity');
            must(validGameTime(raw.gameTime), 'missing-or-invalid-game-time');
            must(Number.isSafeInteger(raw.timelineId) && raw.timelineId >= 0, 'missing-or-invalid-timeline-id');
            must(['ordinary', 'checkpoint', 'death', 'return', 'input'].includes(raw.kind) && id(raw.revision)
                && (raw.swipeId === null || (Number.isSafeInteger(raw.swipeId) && raw.swipeId >= 0))
                && typeof raw.isUser === 'boolean'
                && ['visible', 'system-filtered', 'ignored', 'request-only', 'virtual'].includes(raw.visibility), 'invalid-record');
            const virtual = raw.visibility === 'request-only';
            const mechanical = raw.visibility === 'virtual';
            const sourceOnly = raw.promptDisposition === 'mechanical-source';
            must(raw.promptDisposition === undefined || (sourceOnly && raw.kind === 'checkpoint'
                && raw.visibility === 'system-filtered' && !raw.isUser && id(raw.uid)
                && raw.sourceMes === undefined && raw.restore === undefined), 'invalid-mechanical-source');
            must(mechanical ? raw.kind === 'return' && id(raw.uid) && !raw.isUser
                && !raw.anchorId && raw.sourceMes === undefined && raw.messageUid == null
                : virtual ? !raw.uid && !raw.isUser
                && ((raw.kind === 'return' && id(raw.eventId) && !raw.anchorId && raw.sourceMes === undefined)
                    || (raw.kind === 'checkpoint' && id(raw.anchorId) && typeof raw.sourceMes === 'string'))
                : id(raw.uid) && !raw.anchorId && (sourceOnly || typeof raw.sourceMes === 'string'), 'invalid-record-identity');
            const eventId = raw.eventId ?? (mechanical ? raw.uid : undefined);
            if (raw.kind === 'return') {
                must(id(eventId) && !events.has(eventId), 'ambiguous-return-event'); events.add(eventId);
            }
            records.set(nodeId, { ...raw, eventId, nodeId, position,
                parentId: Object.hasOwn(raw, 'parentId') ? raw.parentId : raw.parentUid });
        }
        const archives = new Map();
        for (const raw of proof.archives) {
            const a = { ...raw, frontierId: raw.frontierId ?? raw.frontierUid,
                createdAfterId: raw.createdAfterId ?? raw.createdAfterUid };
            must(id(a.archiveId) && !archives.has(a.archiveId), 'ambiguous-archive-id');
            must(a.committed === true && records.has(a.createdAfterId) && records.has(a.frontierId), 'unproven-archive');
            const captured = records.get(a.frontierId);
            must(captured.kind === 'checkpoint' && typeof a.anchor?.location === 'string' && a.anchor.location.trim(),
                'archive-anchor-not-exact');
            if (a.anchor.type === 'whole-message') must(a.anchor.span === 'whole' && captured.uid
                && a.anchor.messageUid === captured.uid && a.anchor.revision === captured.revision, 'archive-anchor-not-exact');
            else { must(captured.visibility === 'request-only', 'snapshot-needs-request-only-node'); snapshotProof(a, captured, records, proof); }
            must(captured.position <= records.get(a.createdAfterId).position, 'future-archive-frontier');
            archives.set(a.archiveId, a);
        }
        const pathFor = nodeId => {
            const result = [], seen = new Set();
            while (nodeId !== null) {
                const r = records.get(nodeId);
                must(r && !seen.has(nodeId), 'missing-or-cyclic-parent');
                seen.add(nodeId); result.push(nodeId); nodeId = r.parentId;
            }
            return result.reverse();
        };
        let frontier = null;
        for (const r of records.values()) {
            if (r.kind === 'return') {
                const a = archives.get(r.targetArchiveId), death = records.get(r.deathUid);
                must(r.committed === true && a && death?.kind === 'death' && death.nodeId === frontier
                    && records.get(a.createdAfterId).position < r.position, 'unproven-return-boundary');
                must(r.parentId === a.frontierId && records.get(a.frontierId).position < r.position, 'return-frontier-mismatch');
            } else must(r.parentId === frontier, 'causal-parent-mismatch');
            frontier = r.nodeId;
        }
        for (const a of archives.values()) must(pathFor(a.createdAfterId).includes(a.frontierId), 'archive-capture-off-active-path');
        must((proof.frontierId ?? proof.frontierUid) === frontier, 'stale-ledger-frontier');
        const path = frontier === null ? [] : pathFor(frontier), active = new Set(path);
        must([...records.values()].filter(r => r.kind !== 'input').at(-1)?.kind !== 'death', 'pending-death-recovery');
        const omitted = new Set(proof.omittedSources ?? []);
        must([...omitted].every(id), 'invalid-omitted-source');
        const selected = new Map();
        for (const [index, row] of request.entries()) {
            must(id(row.uid) && !selected.has(row.uid), 'missing-or-ambiguous-message-uid');
            if (omitted.has(row.uid)) continue;
            const r = records.get(row.uid);
            must(r?.hidden !== true && (r?.visibility === 'visible' || r?.visibility === 'system-filtered') && !row.ignored && !row.isSystem, 'request-visibility-mismatch');
            must(row.revision === r.revision && row.swipeId === r.swipeId && row.isUser === r.isUser, 'changed-message-version');
            must(!row.narrator || !row.isUser, 'ambiguous-narrator-role');
            selected.set(r.nodeId, { record: r, index });
        }
        const positions = [...selected.values()].map(x => x.record.position);
        must(positions.every((p, i) => i === 0 || p > positions[i - 1]), 'request-order-not-native');
        for (const r of records.values()) {
            if (r.visibility === 'ignored') { must(r.kind === 'ordinary', 'intentionally-hidden-boundary'); continue; }
            if ((r.hidden === true || r.hidden === undefined && r.visibility === 'system-filtered') && boundary.has(r.kind)) {
                // Owner-certified genesis checkpoint: identity/state source only, never a body.
                if (r.promptDisposition === 'mechanical-source') continue;
                must(['native-system-filter','signed-boundary'].includes(r.restore?.reason) && r.restore.revision === r.revision && !r.isUser,
                    'unproven-system-restoration');
                if (r.position >= positions[0] && r.position <= positions.at(-1)
                    || proof.narrativeTarget?.archiveId && [...archives.values()].some(a => a.archiveId === proof.narrativeTarget.archiveId && a.frontierId === r.nodeId)) {
                    selected.set(r.nodeId, { record: r, index: null });
                }
            }
            if (r.visibility === 'request-only' && r.kind === 'checkpoint') {
                must([...archives.values()].some(a => a.frontierId === r.nodeId), 'unclaimed-snapshot-node');
                selected.set(r.nodeId, { record: r, index: null });
            }
        }
        const units = [...selected.values()].sort((a, b) => a.record.position - b.record.position);
        const input = selected.get(proof.inputUid);
        if (proof.inputUid !== null) must(input?.record.kind === 'input' && input.record.isUser
            && input.index === request.length - 1 && input.record.nodeId === frontier, 'latest-user-not-pinned');
        else must(!units.some(x => x.record.kind === 'input'), 'unclaimed-input');
        const old = units.filter(x => x !== input && (!active.has(x.record.nodeId) || x.record.kind === 'death'));
        let current = units.filter(x => x !== input && active.has(x.record.nodeId) && x.record.kind !== 'death');
        let targetEvent = null, targetArchive = null, targetUnit = null, targetSnapshot = null, mechanicalTarget = false;
        if (proof.narrativeTarget !== null) {
            const target = proof.narrativeTarget;
            targetEvent = [...records.values()].find(r => r.kind === 'return'
                && (target.eventId ? r.eventId === target.eventId : r.uid === target.returnUid));
            targetArchive = archives.get(target.archiveId);
            must(targetEvent && (input || (proof.inputUid === null && frontier === targetEvent.nodeId
                && targetEvent.narrativeStatus === 'pending' && ['request-only','virtual'].includes(targetEvent.visibility)))
                && active.has(targetEvent.nodeId)
                && targetEvent.targetArchiveId === targetArchive?.archiveId, 'unproven-narrative-target');
            must([...records.values()].filter(r => r.kind === 'return').at(-1) === targetEvent, 'stale-narrative-target');
            targetUnit = selected.get(targetArchive.frontierId);
            const targetRecord = records.get(targetArchive.frontierId);
            mechanicalTarget = targetRecord.promptDisposition === 'mechanical-source';
            if (mechanicalTarget) must(targetArchive.anchor.type === 'whole-message'
                && active.has(targetRecord.nodeId) && !targetUnit, 'invalid-mechanical-target');
            else must(targetUnit && current.includes(targetUnit), 'target-not-separable-in-request');
            targetSnapshot = proof.targetSnapshot;
            const state = targetSnapshot?.state;
            const origin = targetSnapshot?.originArchive, restored = targetSnapshot?.restored;
            must(targetSnapshot?.archiveId === targetArchive.archiveId && targetSnapshot.complete === true
                && targetSnapshot.committed === true && targetSnapshot.stateRevision === targetEvent.revision
                && id(targetSnapshot.stateRevision)
                && targetSnapshot.gameTime === targetRecord.gameTime
                && targetSnapshot.location === targetArchive.anchor.location
                && targetSnapshot.timelineId === targetEvent.timelineId
                && origin?.archiveId === targetArchive.archiveId && id(origin.stateRevision)
                && origin.gameTime === targetRecord.gameTime && origin.timelineId === targetRecord.timelineId
                && restored?.returnEventId === targetEvent.eventId && id(restored.batchId)
                && restored.stateRevision === targetSnapshot.stateRevision
                && restored.gameTime === targetSnapshot.gameTime && restored.timelineId === targetSnapshot.timelineId
                && ['顶层','主角','角色','敌人'].every(key => state?.[key] && typeof state[key] === 'object' && !Array.isArray(state[key]))
                && state.顶层.时间 === targetSnapshot.gameTime && state.顶层.地点 === targetSnapshot.location
                && state.顶层._派生?.时间线状态?.当前序号 === targetSnapshot.timelineId
                && state.主角.生命状态 === '存活',
            'target-full-state-unproven');
            if (!mechanicalTarget) current = [...current.filter(x => x !== targetUnit), targetUnit];
        }
        for (const event of records.values()) {
            if (event.kind !== 'return' || !['request-only','virtual'].includes(event.visibility)) continue;
            if (event.narrativeStatus === 'pending') must(event === targetEvent, 'pending-scene-needs-narrative-target');
            else if (event.narrativeStatus !== undefined) {
                const scene = records.get(event.sceneMessageUid);
                must(event.narrativeStatus === 'generated' && scene?.uid && !scene.isUser
                    && scene.visibility === 'visible' && ['ordinary','death','checkpoint'].includes(scene.kind)
                    && scene.position > event.position,
                'unproven-generated-return-scene');
                let parent = scene.parentId, childPosition = scene.position;
                while (parent !== event.nodeId) {
                    const between = records.get(parent);
                    const inputHop=between?.uid && between.isUser && ['input','ordinary'].includes(between.kind)
                        && between.visibility === 'visible' ;
                    const pointHop=between?.anchorId && between.kind==='checkpoint' && between.visibility==='request-only'
                        && [...archives.values()].some(a=>a.frontierId===between.anchorId && a.anchor.type==='exact-snapshot' && a.anchor.sourceMessageUid===scene.uid && a.anchor.sourceRevision===scene.revision);
                    must((inputHop||pointHop) && between.position < childPosition
                        && between.position > event.position, 'unproven-generated-return-scene');
                    childPosition = between.position;
                    parent = between.parentId;
                }
            }
        }
        // Historical virtual snapshots carry causal certificates only; never replay their bodies.
        const emitted = unit => unit.record.visibility !== 'request-only' || unit === targetUnit;
        current = current.filter(emitted);
        const emittedOld = old.filter(emitted);
        const ownership = [];
        const bodyRow = (unit, region, first) => {
            const r = unit.record, raw = unit.index === null ? null : coreChat[unit.index];
            const virtual = unit === targetUnit && r.visibility === 'request-only';
            const body = virtual ? '' : raw ? raw.mes : r.sourceMes;
            const label = unit === input ? '本轮玩家指令'
                : region === 'old' ? (r.isUser ? '旧线指令，已失效' : '旧线记忆，当前未发生')
                : r.isUser ? '已处理的历史指令' : '当前仍有效的经历';
            let prefix = '【第' + r.timelineId + '时间线·' + label + '｜' + r.gameTime + '】\n';
            const suffix = '';
            if (unit === targetUnit && !virtual) prefix = '【存档前最后的剧情】\n' + prefix;
            if (virtual) prefix = '【存档时刻】' + targetSnapshot.gameTime + '，' + targetSnapshot.location + '。';
            const mes = prefix + body + suffix;
            const row = raw ? { ...raw, mes } : promptOnly(r.nodeId, mes, r.kind);
            if (raw) ownership.push({ row, sourceIndex: unit.index, prefix, suffix });
            return row;
        };
        const ledgerRows = [...records.values()].filter(r => r.kind === 'return' && (r === targetEvent
            || r.position >= positions[0] && r.position <= positions.at(-1)
            || selected.has(r.deathUid) || selected.has(r.sceneMessageUid))).map((event, i) => {
            const a = archives.get(event.targetArchiveId), captured = records.get(a.frontierId), death = records.get(event.deathUid);
            const summary = '【回溯记录】第' + death.timelineId + '时间线于' + death.gameTime +
                '死亡，随后回到' + captured.gameTime + '的' + a.anchor.location + '，进入第' + event.timelineId + '时间线。' +
                '存档后至死亡的经历只作主角记忆。除玛丽·安与莉耶芙外，其他人不知道这段经历。';
            return promptOnly('ledger:' + event.eventId, summary, 'ledger');
        });
        const currentRows = [];
        const targetStateRow = () => promptOnly('target-state:' + targetArchive.archiveId,
            returnSceneText(targetSnapshot.state, targetSnapshot.timelineId, targetSnapshot.gameTime,
                targetSnapshot.location, targetSnapshot.jumpStartTime), 'target-state');
        for (const [i, unit] of current.entries()) currentRows.push(bodyRow(unit, 'current', i === 0));
        if (targetSnapshot) currentRows.push(targetStateRow());
        const rows = [...emittedOld.map((u, i) => bodyRow(u, 'old', i === 0)), ...ledgerRows, ...currentRows];
        if (input) rows.push(bodyRow(input, 'current', false));
        if (type === 'continue' && targetSnapshot && returnOutput) {
            returnOutput.check();
            must(returnOutput.ownerLease===proof.leaseId&&returnOutput.returnUid===(targetEvent.uid??targetEvent.eventId)&&returnOutput.deathUid===targetEvent.deathUid,'pending-output-proof-mismatch');
            // Historical bodies are retained once; pending instructions add no physical floor.
            rows.push(promptOnly(`pending-new-output:${targetEvent.eventId}`,
                '《注意！！！请先重现存档时的情景，描写主角带着死亡记忆回到此刻的感受和反应。死亡前的行动已经结束。》','pending-continue-instruction'));
        } else if (type === 'continue') {
            const sourceIndex = coreChat.length - 1, target = coreChat[sourceIndex];
            must(target && !target.is_system && !target.extra?.[Symbol.for('ignore')], 'continue-target-unproven');
            const owned = ownership.find(x => x.sourceIndex === sourceIndex);
            must(owned, 'continue-target-not-owned');
            if (targetSnapshot) {
                // User-approved exception: only this pending return's physical death target may follow state.
                // Native selects the continued/prefill body from request tail; preserve that exact body once.
                must(targetEvent.narrativeStatus === 'pending' && owned.row.extra?.deathReturnPrompt?.uid === targetEvent.deathUid
                    && !target.is_user, 'pending-continue-physical-target-mismatch');
                const instruction = promptOnly(`pending-continue:${targetEvent.eventId}`,
                    '《注意！！！请先重现存档时的情景，描写主角带着死亡记忆回到此刻的感受和反应。死亡前的行动已经结束。》', 'pending-continue-instruction');
                rows.splice(rows.indexOf(owned.row), 1);
                rows.push(instruction, owned.row);
            } else must(owned.row === rows.at(-1), 'continue-target-not-tail');
            // Native cyclePrompt/prefill must see the exact original selected body, without our closing labels.
            owned.row.mes = target.mes;
            owned.prefix = ''; owned.suffix = '';
        }
        return { available: true, code: 'ready', rows,
            ownership,
            order: rows.map(r => r.extra?.deathReturnPrompt?.uid ?? r.extra.deathReturnRequest.nodeId),
            archived: emittedOld.map(x => x.record.nodeId), currentBodies: current.map(x => x.record.nodeId),
            ledger: ledgerRows.map(r => r.extra.deathReturnRequest.nodeId), current: path,
            restored: units.filter(x => x.index === null && x.record.visibility === 'system-filtered').map(x => x.record.nodeId),
            mechanicalSources: [...records.values()].filter(r => r.promptDisposition === 'mechanical-source').map(r => r.nodeId),
            status: [...records.values()].map(r => ({ uid: r.uid, anchorId: r.anchorId, eventId: r.eventId,
                kind: r.kind, gameTime: r.gameTime, timelineId: r.timelineId,
                currentWorld: r.kind !== 'death' && !(r.kind === 'return' && ['request-only','virtual'].includes(r.visibility))
                    && active.has(r.nodeId) })),
        };
    } catch (error) { return { available: false, code: error.message }; }
}
