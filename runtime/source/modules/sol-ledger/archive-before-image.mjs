import {canonical, clone, digest, ID_KEY, ledgerSourceVersion, ledgerVersionMessage} from './ledger.mjs';

const revision = value => 'sha256:' + digest(canonical(value));

function signedPage(ctx, ledger, archive) {
    const {anchor} = archive;
    const uid = anchor.scope === 'pre-jump' ? anchor.span.beforeUid : anchor.messageUid;
    const version = anchor.scope === 'pre-jump' ? anchor.span.beforeRevision : anchor.revision;
    const record = ledgerSourceVersion(ledger, uid, version);
    const restored = ledger.records.find(r => r.uid === record?.stateReturnUid);
    const sourceUid = record?.kind === 'return' ? record.restoreSourceUid : record?.stateSourceUid ?? restored?.restoreSourceUid ?? uid;
    const original = sourceUid === uid && version ? ledgerVersionMessage(ledger, uid, version) : null;
    const page = original ?? ctx.chat.find(row => row.extra?.[ID_KEY]?.uid === sourceUid);
    const state = page?.variables?.[page.swipe_id ?? 0]?.stat_data;
    if (!state || revision(state) !== (record?.stateRevision ?? record?.revision)) throw Error('archive-before-image-source-unproven');
    return state;
}

function collectChanges(source, target, path, changes) {
    if (Object.is(source, target)) return;
    const descend = source && target && typeof source === 'object' && typeof target === 'object'
        && Array.isArray(source) === Array.isArray(target)
        && (!Array.isArray(source) || source.length === target.length);
    if (!descend) {
        changes.push({path, value: clone(target)});
        return;
    }
    for (const key of Object.keys(source))
        if (!Object.hasOwn(target, key)) changes.push({path: [...path, key], remove: true});
    for (const key of Object.keys(target))
        collectChanges(Object.hasOwn(source, key) ? source[key] : undefined, target[key], [...path, key], changes);
}

export function createArchiveBeforeImage(ctx, ledger, archive, tree) {
    const base = signedPage(ctx, ledger, archive);
    if (!tree || revision(tree) !== archive.stateRef.digest) throw Error('archive-before-image-unproven');
    const changes = [];
    collectChanges(base, tree, [], changes);
    return {kind: 'signed-page-before-image', archiveId: archive.archiveId, digest: archive.stateRef.digest, baseRevision: revision(base), changes};
}

export function restoreArchiveBeforeImage(ctx, ledger, archive, beforeImage) {
    const base = signedPage(ctx, ledger, archive), tree = clone(base);
    if (beforeImage.archiveId !== archive.archiveId || beforeImage.digest !== archive.stateRef.digest
        || beforeImage.baseRevision !== revision(base) || !Array.isArray(beforeImage.changes))
        throw Error('archive-before-image-identity-changed');
    for (const change of beforeImage.changes) {
        if (!Array.isArray(change.path) || !change.path.length || change.path.some(key => typeof key !== 'string'))
            throw Error('archive-before-image-path-invalid');
        const parent = change.path.slice(0, -1).reduce((node, key) => node && Object.hasOwn(node, key) ? node[key] : null, tree);
        if (!parent || typeof parent !== 'object') throw Error('archive-before-image-parent-invalid');
        const key = change.path.at(-1);
        if (change.remove === true) delete parent[key];
        else Object.defineProperty(parent, key, {value: clone(change.value), enumerable: true, writable: true, configurable: true});
    }
    if (revision(tree) !== beforeImage.digest) throw Error('archive-before-image-tree-changed');
    return tree;
}
