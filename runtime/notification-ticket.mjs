export function installNotificationTickets({ capture, owner, getContext, getPage,
  on, onFirst, pagehide, instanceId, projection, verifyMarchPreparation, recalculateMarch, formatScene }) {
  const required = [capture?.inspect, capture?.readCaptureProof, capture?.verifyCaptureProof, owner?.alive,
    owner?.acquireSourceLease, owner?.checkSourceLease, getContext, getPage,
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
  const id = 'coldcode-story-notice-' + instanceId, marchId = '当前行军段', sceneId = '当前剧情快照';
  const tickets = new WeakMap(), stops = [];
  let active = null, disposed = false, sequence = 0, lastReason = null, selection = 'unproven', emptySelection = null;
  function retract(t = active) {
    if (!t?.promptOpen) return;
    t.promptOpen = false;
    const mount = t.mount;
    t.mount = null;
    try { mount?.uninject(); }
    catch {} // Retained entries are disabled by promptOpen and closed by the host.
  }
  function invalidate(reason) {
    if (active) { active.stopAbort?.(); active.valid = false; active.output = null; active.nativeOutput = null; }
    retract();
    active = null; emptySelection = null; lastReason = reason;
  }
  function stopHandle(handle) {
    if (typeof handle === 'function') return handle;
    if (typeof handle?.stop === 'function') return () => handle.stop();
    throw Error('NOTIFICATION_LISTENER_STOP_REQUIRED');
  }
  function current(t) {
    if (!t || t !== active || !t.valid || disposed || t.signal?.aborted || !owner.alive()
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
  function currentPrompt(t) {
    if (!t.promptOpen || t.nativeOutput || t.output) return null;
    let live;
    try { live = current(t); } catch { retract(t); return null; }
    if (!live || t.prefix.some((m, i) => (m?.is_system === true) !== t.prefixHidden[i])
      || t.originalLast && live.ctx.chat.at(-1) === t.originalLast && (t.originalLast.is_system === true) !== t.originalLastHidden) {
      retract(t);
      return null;
    }
    return live;
  }
  function recordOutput(index, type) {
    const t = active, live = current(t);
    if (!live || !t.participated || !Number.isSafeInteger(index) || index < 0
      || ![t.generationType, 'appendFinal'].includes(type) && !(type === 'normal' && (t.generationType === 'regenerate' || t.generationType === 'continue' && t.originalLast?.is_user === true))) return false;
    const m = live.ctx.chat[index];
    if (index !== live.ctx.chat.length - 1 || !m || m.is_user === true || m.is_system === true) return false;
    retract(t);
    if (!t.nativeOutput) t.nativeOutput = { index, message: m, type, body: String(m.mes || ''), swipeId: m.swipe_id ?? null };
    return confirmOutput(t, live);
  }
  function confirmOutput(t, live = current(t)) {
    if (!live || !t.participated || !t.nativeOutput) return false;
    const { index, message: m } = t.nativeOutput, ctx = live.ctx;
    if (index !== ctx.chat.length - 1 || ctx.chat[index] !== m || m.is_user === true || m.is_system === true
      || t.nativeOutput.body !== String(m.mes || '') || t.nativeOutput.swipeId !== (m.swipe_id ?? null)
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
      retract(t);
    }
    return true;
  }
  function prepareGeneration(type, options = {}, dryRun = false, scope) {
    options ??= {};
    const signal = scope?.signal ?? options.signal ?? null;
    if (disposed || dryRun || typeof scope?.inject !== 'function' || typeof scope.includes !== 'function' || typeof scope.onClose !== 'function'
      || !['normal', 'regenerate', 'continue'].includes(type) || options.quiet_prompt || options.quietToLoud
      || signal?.aborted || !owner.alive()) return { prepared: false, reason: 'unsupported-or-inactive-generation' };
    const request = capture.inspect();
    if (!request) return { prepared: false, reason: 'actual-request-missing' };
    if (active?.requestId === request.requestId)
      return { prepared: false, reason: 'request-ticket-already-prepared' };
    let proof;
    try { proof = capture.readCaptureProof(request.requestId); }
    catch { return { prepared: false, reason: 'actual-request-unproven' }; }
    const ctx = getContext(), page = getPage(), chatId = ctx.getCurrentChatId();
    if (!capture.verifyCaptureProof(proof) || proof.generationType !== type || proof.source !== null || proof.sourceIndex !== null
      || proof.sourceContext.chatId !== chatId || !page?.documentElement || typeof owner.leaseId !== 'string'
      || !Number.isSafeInteger(proof.sourceContext.timelineId) || proof.sourceContext.timelineId < 1)
      return { prepared: false, reason: 'actual-request-scope-unproven' };
    invalidate('new-generation');
    selection = 'unproven';
    const seen = new Set();
    const marchValid = verifyMarchPreparation?.(proof) === true;
    const last = ctx.chat.at(-1), segment = proof.base?.顶层?._派生?.$行军控制?.本段;
    const continuation = type === 'continue' && last?.is_user === false && last?.is_system !== true && marchValid
      ? projection.formatMarchContinue?.(segment) : '';
    const regenerateMarch = type === 'regenerate' && marchValid && segment?.分钟 > 0 && typeof recalculateMarch === 'function';
    const regeneratedMarch = regenerateMarch ? projection.formatMarchSegment(recalculateMarch(proof)) : '';
    const replacesMarchBody = e => regenerateMarch && e.类型 === '行军' && e.事实键 === segment.身份;
    const events = projection.selectPending(proof.base, chatId).filter(e => {
      if (typeof e.身份 !== 'string' || !e.身份 || e.来源已证 !== true || e.已交付 === true
        || e.聊天 !== chatId || e.线 !== proof.sourceContext.timelineId || seen.has(e.身份)
        || e.类型 === '行军' && (!marchValid || continuation || replacesMarchBody(e) && !regeneratedMarch) || !projection.formatNoticeBodies([e])) return false;
      seen.add(e.身份); return true;
    });
    selection = events.length ? 'selected' : 'none';
    if (!events.length) emptySelection = { requestId: request.requestId, chat: ctx.chat, metadata: ctx.chatMetadata, chatId,
      ownerLease: owner.leaseId, page, element: page.documentElement, base: clone(proof.base), initialSourceContext: clone(proof.initialSourceContext) };
    const scene = formatScene?.(proof.base) || '';
    const restatedMarch = !events.some(e => e.类型 === '行军') ? regeneratedMarch : '';
    if (!events.length && !continuation && !restatedMarch && !scene) return { prepared: false, reason: 'no-authenticated-pending-events' };
    const replacing = (type === 'regenerate' || type === 'continue' && last?.is_system !== true) && last && last.is_user !== true;
    const handle = Object.freeze({ version: 1, kind: 'private-notification-ticket' });
    const prefix = ctx.chat.slice(0, replacing ? -1 : undefined);
    const t = { handle, valid: true, sequence: ++sequence, requestId: request.requestId, generationType: type, scope,
      ownerLease: owner.leaseId, chatId, chat: ctx.chat, metadata: ctx.chatMetadata, page, element: page.documentElement,
      base: clone(proof.base), baseEvidence: clone(proof.baseEvidence), initialSourceContext: clone(proof.initialSourceContext),
      baseSourceUid: proof.initialSourceContext.baseSourceUid, baseStateRevision: proof.baseEvidence.stateRevision,
      timelineId: proof.sourceContext.timelineId, selectedEvents: clone(events), delivered: new Set(),
      prefix, prefixHidden: prefix.map(m => m?.is_system === true),
      originalLast: last, originalLastHidden: last?.is_system === true, originalPage: last?.swipe_id ?? null,
      originalBody: String(last?.mes || ''), originalStream: ctx.streamingProcessor ?? null,
      signal, participated: false, nativeOutput: null, output: null,
      promptOpen: false, mount: null };
    active = t; tickets.set(handle, t);
    if (typeof t.signal?.addEventListener === 'function') {
      const aborted = () => { if (active === t) invalidate('aborted-signal'); };
      t.signal.addEventListener('abort', aborted, { once: true });
      t.stopAbort = () => t.signal.removeEventListener('abort', aborted);
    }
    const groups = [[id, t.selectedEvents.filter(e => e.类型 !== '行军')],
      [marchId, t.selectedEvents.filter(e => e.类型 === '行军')]];
    const prompts = groups.filter(([, group]) => group.length).map(([promptId, group]) => ({
      id: promptId, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
      content: projection.formatNoticeBodies(group.map(e => replacesMarchBody(e) ? {...e, 正文: regeneratedMarch} : e)),
      filter: () => {
        const live = currentPrompt(t);
        return !!live && (promptId !== marchId || verifyMarchPreparation?.(live.proof) === true);
      },
    }));
    if (continuation) prompts.push({ id: marchId, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
      content: continuation, filter: () => {
        const live = currentPrompt(t);
        return !!live && live.ctx.chat.at(-1) === last
          && (last.swipe_id ?? null) === t.originalPage && String(last.mes || '') === t.originalBody
          && verifyMarchPreparation?.(live.proof) === true;
      } });
    if (restatedMarch) prompts.push({ id: marchId, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
      content: restatedMarch, filter: () => {
        const live = currentPrompt(t);
        return !!live && verifyMarchPreparation?.(live.proof) === true;
      } });
    if (scene) prompts.push({ id: sceneId, position: 'in_chat', depth: 1, role: 'system', should_scan: false,
      content: scene, filter: () => !!currentPrompt(t) });
    try {
      scope.onClose(() => {
        if (active !== t) return;
        retract(t);
        if (!t.nativeOutput || t.signal?.aborted) invalidate('native-request-closed');
        else t.stopAbort?.();
      });
      if (active !== t) return { prepared: false, reason: lastReason };
      t.promptOpen = true;
      t.mount = scope.inject(prompts);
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
      baseStateRevision: t.baseStateRevision, baseEvidence: t.baseEvidence,
      selectedEvents: t.selectedEvents.filter(e => t.delivered.has(e.身份)),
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
    if (!t || disposed || !owner.alive() || owner.leaseId !== t.ownerLease || getPage() !== t.page || t.page.documentElement !== t.element) return false;
    const ctx = getContext();
    if (ctx.chat !== t.chat || ctx.chatMetadata !== t.metadata || ctx.getCurrentChatId() !== t.chatId || capture.inspect()?.requestId !== t.requestId) return false;
    try { const proof = capture.readCaptureProof(t.requestId); return capture.verifyCaptureProof(proof) && same(proof.base, t.base) && same(proof.initialSourceContext, t.initialSourceContext); }
    catch { return false; }
  }
  function dispose() {
    if (disposed) return;
    invalidate('disposed'); disposed = true;
    for (const stop of stops.splice(0).reverse()) stop();
  }
  try {
    stops.push(stopHandle(on('message_received', recordOutput)));
    stops.push(stopHandle(on('generate_after_data', (_data, dryRun, scope) => {
      const t = active;
      if (dryRun === true || !t?.promptOpen || t.scope !== scope) return;
      if (!currentPrompt(t)) { invalidate('prompt-assembly-source-changed'); return; }
      try {
        const noticeIncluded = scope.includes(id), marchIncluded = scope.includes(marchId);
        for (const event of t.selectedEvents) {
          if (event.类型 === '行军' ? marchIncluded : noticeIncluded) t.delivered.add(event.身份);
        }
        t.participated = t.delivered.size > 0;
        retract(t);
      }
      catch { invalidate('prompt-assembly-receipt-unavailable'); }
    })));
    stops.push(stopHandle(on('generation_ended', count => {
      const t = active;
      if (t?.nativeOutput?.index === count - 1) confirmOutput(t);
    })));
    stops.push(stopHandle(onFirst('generation_stopped', generationId => {
      if (!active?.signal && (typeof generationId !== 'string' || !generationId)) invalidate('generation_stopped');
    })));
    for (const event of ['chat_id_changed', 'message_edited', 'message_swiped', 'message_swipe_deleted'])
      stops.push(stopHandle(onFirst(event, () => invalidate(event))));
    // Capture's listener is already registered. Native regeneration may have
    // just rebound this request after removing its previous assistant message.
    stops.push(stopHandle(on('message_deleted', () => {
      if (active && (active.generationType !== 'regenerate' || !current(active))) invalidate('message_deleted');
    })));
    stops.push(stopHandle(pagehide(dispose)));
  }
  catch (error) { dispose(); throw error; }
  return Object.freeze({ prepareGeneration, readCurrentOutput, readOutputProof, verifyOutputProof, dispose,
    hasMountedFood: (scope, identity) => !!scope && active?.scope === scope && active.promptOpen &&
      !!currentPrompt(active) && active.selectedEvents.some(e => e.类型 === '状态栏食用' && e.身份 === identity),
    hasMountedPhoto: (scope, identity) => !!scope && active?.scope === scope && active.promptOpen &&
      !!currentPrompt(active) && active.selectedEvents.some(e => e.类型 === '照片展示' && e.身份 === identity),
    revokePrepared: () => { invalidate('march-preparation-committed'); return true; },
    inspect: () => ({ active: !!active, participated: active?.participated === true, hasOutput: !!active?.output,
      requestId: active?.requestId ?? null, lastReason, selection: selection === 'none' && !emptySelectionCurrent() ? 'unproven' : selection, disposed, injectionId: id }) });
}
