import { projectRequest } from './source/modules/sol-prompt/extension-candidate/three-layer.js';

const fail = code => ({ available: false, code });
const nodeKey = row => row.extra?.deathReturnPrompt?.uid ?? row.extra?.deathReturnRequest?.nodeId;

export function projectManagedNativeRequest(coreChat, proof, type) {
  if (!['normal', 'regenerate', 'continue', 'swipe'].includes(type)) return fail('FLOOR_NON_NARRATIVE');
  const projected = projectRequest(coreChat, proof, type === 'normal' ? 'normal' : 'regenerate');
  if (!projected.available || type !== 'continue') return projected;
  const tail = coreChat.at(-1), uid = tail?.extra?.deathReturnPrompt?.uid;
  if (!tail || tail.is_user || tail.is_system || !projected.currentBodies.includes(uid)
      || proof.narrativeTarget || nodeKey(projected.rows.at(-1)) !== uid)
    return fail('FLOOR_CONTINUE_TARGET_UNPROVEN');
  const rows = [...projected.rows];
  rows[rows.length - 1] = tail;
  return { ...projected, rows, ownership: projected.ownership.filter(item => item.row !== projected.rows.at(-1)) };
}

export function projectEffectiveHistoryV1(proof) {
  try {
    if (!Array.isArray(proof?.request)) return { ok: false, code: 'FLOOR_HISTORY_PROOF_MISSING' };
    const coreChat = proof.request.map(row => ({ mes: row.mes, swipe_id: row.swipeId,
      is_user: row.isUser, is_system: row.isSystem,
      extra: { deathReturnPrompt: { uid: row.uid, revision: row.revision },
        ...(row.narrator ? { type: 'narrator' } : {}), [Symbol.for('ignore')]: row.ignored } }));
    const projected = projectManagedNativeRequest(coreChat, proof, 'normal');
    if (!projected.available) return { ok: false, code: projected.code };
    const current = new Set([...projected.currentBodies, ...(proof.inputUid ? [proof.inputUid] : [])]);
    const records = new Map(proof.records.map(row => [row.uid, row]));
    const rows = proof.request.filter(row => current.has(row.uid)).map(row => {
      const record = records.get(row.uid);
      return { uid: row.uid, storyUid: record.storyUid ?? row.uid, revision: row.revision, swipeId: row.swipeId, isUser: row.isUser,
        gameTime: record.gameTime, timelineId: record.timelineId, message: row.mes };
    });
    const target = proof.targetSnapshot;
    return { ok: true, chatId: proof.chatId, ledgerRevision: proof.ledgerRevision,
      frontierUid: proof.frontierUid ?? proof.frontierId, rows,
      targetScene: proof.narrativeTarget ? { archiveId: target.archiveId, gameTime: target.gameTime,
        timelineId: target.timelineId, location: target.location, state: structuredClone(target.state) } : null };
  } catch { return { ok: false, code: 'FLOOR_HISTORY_PROJECTION_FAILED' }; }
}
