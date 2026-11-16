import {createTHGenerationBackgrounds} from './th-generation-lifecycle.mjs';
export function installNotificationTickets({ capture, owner, getContext, getPage, injectPrompts, uninjectPrompts,
  on, onFirst, pagehide, instanceId, projection, verifyMarchPreparation }) {
  const required = [capture?.inspect, capture?.readCaptureProof, capture?.verifyCaptureProof, owner?.alive,
    owner?.acquireSourceLease, owner?.checkSourceLease, getContext, getPage, injectPrompts, uninjectPrompts,
    on, onFirst, pagehide, projection?.selectPending, projection?.formatNoticeBodies];
  if (required.some(fn => typeof fn !== 'function') || typeof instanceId !== 'string' || !instanceId || instanceId.length > 160)
    throw Error('NOTIFICATION_DEPENDENCIES_REQUIRED');
  const clone = value => structuredClone(value);
  const encode = (value, ancestors = new Set()) => {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
    if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
    if (!value || typeof value !== 'object' || ancestors.has(value)
      || !Array.isArray(value) && Object.prototype.toString.call(value) !== '[object Object]') throw Error('NON_JSON_PROOF');
    ancestors.add(value);
    try {
      if (Array.isArray(value)) {
        const values = [];
        for (let i = 0; i < value.length; i++) { if (!Object.hasOwn(value, i)) throw Error('SPARSE_PROOF'); values.push(encode(value[i], ancestors)); }
        return '[' + values.join(',') + ']';
      }
      return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + encode(value[key], ancestors)).join(',') + '}';
    } finally { ancestors.delete(value); }
  };
  const same = (a, b) => encode(a) === encode(b);
  const id = 'coldcode-story-notice-' + instanceId;
  let backgrounds;
  const tickets = new WeakMap(), stops = [];
  let active = null, disposed = false, sequence = 0, lastReason = null, selection = 'unproven', emptySelection = null;
  function uninject() {
    try { uninjectPrompts([id]); return true; }
    catch { return false; } // Every filter still fails closed after invalidation.
  }
  function invalidate(reason) {
    if (active) { active.stopAbort?.(); active.valid = false; active.output = null; active.nativeOutput = null; }
    active = null; emptySelection = null; lastReason = reason; uninject();
  }
  function stopHandle(handle) {
    if (typeof handle === 'function') return handle;
    if (typeof handle?.stop === 'function') return () => handle.stop();
    throw Error('NOTIFICATION_LISTENER_STOP_REQUIRED');
  }
  function current(t) {
    if (!t || t !== active || !t.valid || disposed || backgrounds.size || t.signal?.aborted || !owner.alive()
      || owner.leaseId !== t.ownerLease || getPage() !== t.page || t.page?.documentElement !== t.element) return null;
    const ctx = getContext();
    if (ctx.chat !== t.chat || ctx.chatMetadata !== t.metadata || ctx.getCurrentChatId() !== t.chatId) return null;
    const request = capture.inspect();
    if (request?.requestId !== t.requestId) return null;
    let proof;
    try { proof = capture.readCaptureProof(t.requestId); }
    catch { return null; }
    if (!capture.verifyCaptureProof(proof) || proof.generationType !== t.generationType
      || proof.sourceContext.chatId !== t.chatId || proof.sourceContext.timelineId !== t.timelineId
      || !same(proof.base, t.base) || !same(proof.baseEvidence, t.baseEvidence)
      || !same(proof.initialSourceContext, t.initialSourceContext)) return null;
    // A real regenerate deletion may rebind the SAME request and base. The timed
    // capture authenticates that change; prefix object identities remain required.
    if (!t.prefix.every((m, i) => ctx.chat[i] === m)) return null;
    return { ctx, proof };
  }
  function recordOutput(index, type) {
    const t = active, live = current(t);
    if (!live || !t.participated || !Number.isSafeInteger(index) || index < 0
      || ![t.generationType, 'appendFinal'].includes(type) && !(t.generationType === 'continue' && t.originalLast?.is_user === true && type === 'normal')) return false;
    const m = live.ctx.chat[index];
    if (index !== live.ctx.chat.length - 1 || !m || m.is_user === true || m.is_system === true) return false;
    t.nativeOutput = { index, message: m, type };
    return confirmOutput(t, live, true);
  }
  function confirmOutput(t, live = current(t), allowRecord = false) {
    if (!live || !t.participated || !t.nativeOutput) return false;
    if (!t.output && !allowRecord) return false;
    const { index, message: m } = t.nativeOutput, ctx = live.ctx;
    if (index !== ctx.chat.length - 1 || ctx.chat[index] !== m || m.is_user === true || m.is_system === true
      || !String(m.mes || '').trim() || index < t.prefix.length || index > t.prefix.length + 1) return false;
    if (t.generationType === 'continue' && t.originalLast?.is_system !== true && t.originalLast?.is_user !== true && (m !== t.originalLast || String(m.mes || '') === t.originalBody
      || !String(m.mes || '').startsWith(t.originalBody))) return false;
    const stream = ctx.streamingProcessor;
    if (stream && (stream === t.originalStream || stream.messageId !== index || stream.isStopped === true
      || stream.isFinished !== true || stream.abortController?.signal?.aborted === true)) return false;
    let lease;
    try { lease = owner.acquireSourceLease(index); }
    catch { return false; }
    if (!owner.checkSourceLease(lease) || lease.ownerLease !== t.ownerLease || lease.chatId !== t.chatId
      || lease.index !== index || lease.isUser || lease.isSystem || live.proof.sourceIndex !== index
      || !same(live.proof.source, { uid: lease.uid, revision: lease.revision, swipeId: lease.swipeId })) return false;
    const page = m.swipe_id ?? null;
    if (page !== lease.swipeId) return false;
    if (t.output && (t.output.message !== m || t.output.index !== index || t.output.swipeId !== page
      || t.output.body !== String(m.mes || '') || t.output.uid !== lease.uid || t.output.revision !== lease.revision)) return false;
    if (!t.output) {
      t.output = { message: m, index, swipeId: page, body: String(m.mes || ''), uid: lease.uid, revision: lease.revision };
      uninject(); // Keep this private output capability; only the prompt is retracted.
    }
    return true;
  }
  function prepareGeneration(type, options = {}, dryRun = false) {
    options ??= {};
    if (active && capture.inspect()?.requestId === active.requestId && current(active))
      return { prepared: false, reason: 'request-ticket-already-prepared' };
    invalidate('new-generation');
    selection = 'unproven';
    if (disposed || dryRun || !['normal', 'regenerate', 'continue'].includes(type) || options.quiet_prompt || options.quietToLoud
      || options.signal?.aborted || backgrounds.size || !owner.alive()) return { prepared: false, reason: 'unsupported-or-inactive-generation' };
    const request = capture.inspect();
    if (!request) return { prepared: false, reason: 'actual-request-missing' };
    let proof;
    try { proof = capture.readCaptureProof(request.requestId); }
    catch { return { prepared: false, reason: 'actual-request-unproven' }; }
    const ctx = getContext(), page = getPage(), chatId = ctx.getCurrentChatId();
    if (!capture.verifyCaptureProof(proof) || proof.generationType !== type || proof.source !== null || proof.sourceIndex !== null
      || proof.sourceContext.chatId !== chatId || !page?.documentElement || typeof owner.leaseId !== 'string'
      || !Number.isSafeInteger(proof.sourceContext.timelineId) || proof.sourceContext.timelineId < 1)
      return { prepared: false, reason: 'actual-request-scope-unproven' };
    const events = projection.selectPending(proof.base, chatId);
    selection = events.length ? 'selected' : 'none';
    if (!events.length) emptySelection = { requestId: request.requestId, chat: ctx.chat, metadata: ctx.chatMetadata, chatId,
      ownerLease: owner.leaseId, page, element: page.documentElement, base: clone(proof.base), initialSourceContext: clone(proof.initialSourceContext) };
    if (!events.length || events.some(e => typeof e.身份 !== 'string' || !e.身份 || e.来源已证 !== true
      || e.已交付 === true || e.聊天 !== chatId || e.线 !== proof.sourceContext.timelineId)
      || new Set(events.map(e => e.身份)).size !== events.length) return { prepared: false, reason: 'no-unique-authenticated-pending-events' };
    const last = ctx.chat.at(-1), replacing = (type === 'regenerate' || type === 'continue' && last?.is_system !== true) && last && last.is_user !== true;
    const handle = Object.freeze({ version: 1, kind: 'private-notification-ticket' });
    const t = { handle, valid: true, sequence: ++sequence, requestId: request.requestId, generationType: type,
      ownerLease: owner.leaseId, chatId, chat: ctx.chat, metadata: ctx.chatMetadata, page, element: page.documentElement,
      base: clone(proof.base), baseEvidence: clone(proof.baseEvidence), initialSourceContext: clone(proof.initialSourceContext),
      baseSourceUid: proof.initialSourceContext.baseSourceUid, baseStateRevision: proof.baseEvidence.stateRevision,
      timelineId: proof.sourceContext.timelineId, selectedEvents: clone(events),
      prefix: ctx.chat.slice(0, replacing ? -1 : undefined), originalLast: last, originalPage: last?.swipe_id ?? null,
      originalBody: String(last?.mes || ''), originalStream: ctx.streamingProcessor ?? null,
      signal: options.signal ?? null, participated: false, nativeOutput: null, output: null };
    active = t; tickets.set(handle, t);
    if (typeof t.signal?.addEventListener === 'function') {
      const aborted = () => { if (active === t) invalidate('aborted-signal'); };
      t.signal.addEventListener('abort', aborted, { once: true });
      t.stopAbort = () => t.signal.removeEventListener('abort', aborted);
    }
    const filter = () => {
      if (t.nativeOutput || t.output || !current(t)) return false;
      if (t.selectedEvents.some(e => e.类型 === '行军') && verifyMarchPreparation?.(current(t)?.proof) !== true) return false;
      t.participated = true; return true;
    };
    if (t.selectedEvents.some(e => e.类型 === '行军') && verifyMarchPreparation?.(proof) !== true) { invalidate('march-preparation-unproven'); return { prepared: false, reason: lastReason }; }
    try {
      injectPrompts([{ id, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
        content: projection.formatNoticeBodies(t.selectedEvents), filter }], { once: false });
      return { prepared: true, requestId: t.requestId, selected: t.selectedEvents.length };
    }
    catch { invalidate('injection-failed'); return { prepared: false, reason: lastReason }; }
  }
  function readOutputProof(ticket) {
    const t = tickets.get(ticket), live = current(t);
    if (!live || !confirmOutput(t, live)) return null;
    const lease = owner.acquireSourceLease(t.output.index);
    if (!owner.checkSourceLease(lease)) return null;
    return clone({ version: 1, kind: 'native-notification-output', requestId: t.requestId, generationType: t.generationType,
      chatId: t.chatId, ownerLease: t.ownerLease, timelineId: t.timelineId, baseSourceUid: t.baseSourceUid,
      baseStateRevision: t.baseStateRevision, baseEvidence: t.baseEvidence, selectedEvents: t.selectedEvents,
      sourceLease: lease, output: { index: t.output.index, swipeId: t.output.swipeId, body: t.output.body, uid: t.output.uid, revision: t.output.revision } });
  }
  function verifyOutputProof(ticket, proof) {
    try { const actual = readOutputProof(ticket); return actual !== null && same(actual, proof); }
    catch { return false; }
  }
  function readCurrentOutput() {
    if (!active) return null;
    try { const proof = readOutputProof(active.handle); return proof ? { ticket: active.handle, proof } : null; }
    catch { return null; }
  }
  function emptySelectionCurrent() {
    const t = emptySelection;
    if (!t || disposed || backgrounds.size || !owner.alive() || owner.leaseId !== t.ownerLease || getPage() !== t.page || t.page.documentElement !== t.element) return false;
    const ctx = getContext();
    if (ctx.chat !== t.chat || ctx.chatMetadata !== t.metadata || ctx.getCurrentChatId() !== t.chatId || capture.inspect()?.requestId !== t.requestId) return false;
    try { const proof = capture.readCaptureProof(t.requestId); return capture.verifyCaptureProof(proof) && same(proof.base, t.base) && same(proof.initialSourceContext, t.initialSourceContext); }
    catch { return false; }
  }
  function dispose() {
    if (disposed) return;
    invalidate('disposed'); disposed = true;
    for (const stop of stops.splice(0).reverse()) stop();
    backgrounds?.dispose();
  }
  try {
    stops.push(stopHandle(on('message_received', recordOutput)));
    stops.push(stopHandle(on('generation_ended', index => {
      if (active?.nativeOutput?.index === index) confirmOutput(active, current(active), true);
      uninject();
    })));
    stops.push(stopHandle(onFirst('generation_started', () => invalidate('new-native-generation'))));
    for (const event of ['generation_stopped', 'chat_id_changed', 'message_edited', 'message_swiped'])
      stops.push(stopHandle(onFirst(event, () => invalidate(event))));
    // Deletion is authenticated by capture's registered rebind listener; stale
    // capture proofs fail during the deletion window. No new request is created.
    backgrounds = createTHGenerationBackgrounds({ getPage, getContext, on, onFirst, onStart: () => invalidate('background-generation') });
    stops.push(stopHandle(pagehide(dispose)));
  }
  catch (error) { dispose(); throw error; }
  return Object.freeze({ prepareGeneration, readCurrentOutput, readOutputProof, verifyOutputProof, dispose,
    revokePrepared: () => { invalidate('march-preparation-committed'); return true; },
    inspect: () => ({ active: !!active, participated: active?.participated === true, hasOutput: !!active?.output,
      requestId: active?.requestId ?? null, lastReason, selection: selection === 'none' && !emptySelectionCurrent() ? 'unproven' : selection, disposed, injectionId: id }) });
}
