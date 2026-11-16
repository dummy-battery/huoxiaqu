import {createTHGenerationBackgrounds} from '../../../th-generation-lifecycle.mjs';
import { createTimedInputController } from "./input-controller.mjs";
import { captureLedgerBase, bindLedgerSource } from './ledger-base.mjs';
import {ID_KEY} from '../sol-ledger/ledger.mjs';
import { canonical, jsonValue } from "./timed-input.mjs";
// Native story events only. TH generate/generateRaw use js_generation_*.
// Module source for the final integrator's single-script bundle.
export function installTimedInputCapture({ host, owner, getContext, onFirst, on, pagehide, validateBase, validateWrite, readMode, injectPrompts, uninjectPrompts, resolveObservedSource, onTerminal, isReady, beforeCapture, moduleMode = false }) {
    if (typeof on !== 'function')
        throw Error('ORDERED_NATIVE_LISTENER_REQUIRED');
    let captured = null, kind = null, nativePrompt = false, sourceWindow = false, disposed = false, settling = false;
    let backgrounds;
    let sourceLease = null, initialSourceContext = null, nativeUserIndex = null, pendingGeneration = null;
    let manualCapability = null;
    let firstManualCapability = null;
    const manualView = () => firstManualCapability !== null ? owner.readFirstManualRecoveryV1(firstManualCapability) : manualCapability === null ? null : owner.readCommittedManualRerollV1(manualCapability);
    const acceptsSource = ({ variables, index } = {}) => {
        if (!kind || backgrounds.size)
            return false;
        const ctx = getContext();
        const observedIndex = variables === undefined ? null : resolveObservedSource?.(variables);
        if (!sourceLease)
            return variables !== undefined && kind === 'normal' && nativePrompt && sourceWindow
                && observedIndex === nativeUserIndex && observedIndex === ctx.chat.length - 1
                && ctx.chat[observedIndex]?.is_user === true && ctx.chat[observedIndex]?.is_system !== true;
        const sourceIndex = index ?? observedIndex ?? ctx.chat.findIndex((m) => m.variables?.[m.swipe_id ?? 0] === variables);
        try {
            const lease = owner.acquireSourceLease(sourceIndex);
            const accepted = sourceIndex === ctx.chat.length - 1 && !lease.isUser && !lease.isSystem && owner.checkSourceLease(lease)
                && (variables === undefined || observedIndex === sourceIndex || ctx.chat[sourceIndex].variables?.[lease.swipeId ?? 0] === variables)
                && sourceLease.uid === lease.uid;
            if (accepted)
                sourceLease = lease;
            return accepted;
        }
        catch {
            return false;
        }
    };
    const controller = createTimedInputController({ host, moduleMode, onInvalidate: (snapshot, detail) => {
        if (lastCaptureRetireReceipt?.code === 'CAPTURE_FIRST_CLEAR' && lastCaptureRetireReceipt.requestId === snapshot.requestId) return;
        lastCaptureRetireReceipt = Object.freeze({ ok: true, code: 'CAPTURE_FIRST_CLEAR', source: detail?.source ?? 'controller.invalidate', requestId: snapshot.requestId, error: snapshot.error,
            predicates: detail?.predicates ? Object.freeze({ ...detail.predicates }) : null });
    }, readSourceText:text=>{const c=owner.readNativeContinue?.();return c?c.text(text):text;},verifyVersionSpan:(span,source)=>owner.verifyNativeContinuationSpan?.(span,source)===true, mint: () => manualView()?.requestId ?? owner.mint('timed-input'),
        acceptInputRequestId: (oldId, requestId) => { const view = manualView(); return view?.current() === true && view.requestId === requestId && view.roundRequestId === oldId; },
        capture: () => captured = manualView()?.baseCapture ?? captureLedgerBase(getContext, owner, { generationType: kind }), validateBase, validateWrite, acceptsSource, isNativeUserSource: variables => sourceLease === null && acceptsSource({ variables }),
        isSourceCurrent: () => sourceLease === null || sourceLease.index === getContext().chat.length - 1 && owner.checkSourceLease(sourceLease) });
    const id = 'death-return-timed-request';
    const clear = (source = 'clear', predicates = null) => { pendingGeneration = null; kind = null; nativePrompt = false; sourceWindow = false; captured = null; sourceLease = null; initialSourceContext = null; nativeUserIndex = null; manualCapability = null; firstManualCapability = null; controller.invalidate({ source, predicates }); uninjectPrompts([id]); };
    const beginManualReparse = (capability, first = false) => {
        if (disposed || settling || backgrounds.size || isReady?.() !== true || typeof owner.readCommittedManualRerollV1 !== 'function')
            throw Error('MANUAL_CAPTURE_OWNER_NOT_READY');
        const view = first ? owner.readFirstManualRecoveryV1(capability) : owner.readCommittedManualRerollV1(capability), ctx = getContext();
        if (!view || view.current() !== true || view.index !== ctx.chat.length - 1 || view.sourceLease?.committed !== false
            || owner.checkSourceLease(view.sourceLease) !== true || view.baseCapture?.owner?.leaseId !== owner.leaseId || typeof view.baseCapture.isCurrent !== 'function')
            throw Error('MANUAL_CAPTURE_CAPABILITY_UNPROVEN');
        clear('manual-reparse-start');
        if (first) firstManualCapability = capability; else manualCapability = capability;
        kind = 'normal';
        sourceLease = view.sourceLease;
        const request = controller.capture(readMode());
        initialSourceContext = structuredClone(captured.sourceContext);
        if (!controller.current() || request.requestId !== view.requestId) { clear('manual-reparse-source-changed'); throw Error('MANUAL_CAPTURE_SOURCE_CHANGED'); }
        return request;
    };
    // G1 diagnostic receipt sink. In-memory only: never persisted, never logged to
    // console with payload content, never exposes credentials or chat text.
    let lastCaptureRetireReceipt = null;
    const 记退休回执 = (receipt) => { if (lastCaptureRetireReceipt?.code !== 'CAPTURE_FIRST_CLEAR') lastCaptureRetireReceipt = Object.freeze(receipt); return receipt; };
    // Read-only receipt for external diagnostics; returns a frozen copy or null.
    const readCaptureRetireReceipt = () => lastCaptureRetireReceipt ? { ...lastCaptureRetireReceipt } : null;
    // Retire only a capture that is provably stale. Anything we cannot prove is
    // fail-closed: current capture, settling transaction, or missing capability.
    const retireExpiredCapture = (source) => {
        const active = controller.inspect();
        if (!active)
            return 记退休回执({ ok: true, code: 'NO_CAPTURE', source, requestId: null });
        if (settling === true)
            return 记退休回执({ ok: false, code: 'CAPTURE_SETTLEMENT_PENDING', source, requestId: active.requestId ?? null });
        if (controller.current() === true)
            return 记退休回执({ ok: false, code: 'CAPTURE_STILL_CURRENT', source, requestId: active.requestId ?? null });
        clear('retire-expired', { settling: false, captureCurrent: false });
        return 记退休回执({ ok: true, code: 'EXPIRED_CAPTURE_RETIRED', source, requestId: active.requestId ?? null });
    };
    // Backward-compatible, parameterless alias required by native-prewait.js
    // (typeof capture.retireExpired === 'function' -> capture.retireExpired()).
    // Delegates to the same fail-closed implementation; no new retire path.
    const retireExpired = () => retireExpiredCapture('native-prewait');
    const generation = onFirst('generation_started', async (type, options, dryRun) => {
        pendingGeneration = null;
        // A different generation cannot replace an in-flight story request or enter
        // the timed protocol. Existing staged input remains available to its owner.
        const returnOutput=type==='continue'?owner.readReturnContinueOutput():null,continuation=type==='continue'?owner.readNativeContinue?.():null;
        if (dryRun || !(['normal', 'regenerate'].includes(type)||returnOutput||continuation) || options?.quiet_prompt || options?.quietToLoud || backgrounds.size) {
            if (!dryRun) {
                nativePrompt = false;
                sourceWindow = false;
            }
            return;
        }
        if (disposed || isReady?.() !== true)
            throw Error('INPUT_LIFECYCLE_NOT_READY');
        const waited = await owner.waitForConfirmedRequest(type, options ?? {}, dryRun);
        if (disposed || isReady?.() !== true)
            throw Error('INPUT_LIFECYCLE_NOT_READY');
        if (!waited.ok)
            throw Error('REQUEST_WAIT_REFUSED:' + (waited.reason ?? waited.code));
        if (kind) {
            // G1: a module-level kind can outlive its capture. Silently returning here
            // blocks every later legitimate request. Only retire a provably stale
            // capture (active present, not current, not settling) and then continue;
            // every other state stays fail-closed with an explicit receipt code.
            const retired = retireExpiredCapture('generation_started');
            if (retired.ok !== true)
                return;
        }
        const previous=getContext(),chat=previous.chat,metadata=previous.chatMetadata,chatId=previous.getCurrentChatId();
        const prefix=chat.map((message,index)=>({message,page:message.swipe_id??0,uid:message.extra?.[ID_KEY]?.uid,
            proof:typeof owner.readLiveSourceProof==='function'?canonical(owner.readLiveSourceProof(index)):null}));
        const current=()=>{try{const now=getContext();return !disposed&&isReady?.()===true&&owner.alive()&&!backgrounds.size
            &&options?.signal?.aborted!==true&&now.chat===chat&&now.chatMetadata===metadata&&now.getCurrentChatId()===chatId
            &&chat.length===prefix.length&&prefix.every((p,i)=>chat[i]===p.message&&(p.message.swipe_id??0)===p.page
                &&p.message.extra?.[ID_KEY]?.uid===p.uid&&(p.proof===null||canonical(owner.readLiveSourceProof(i))===p.proof));}catch{return false;}};
        if(!current())throw Error('NATIVE_PREPARATION_SOURCE_EXPIRED');
        pendingGeneration={type,options:options??{},current,continuation,returnOutput};
    });
    // Native initialization and story preparation finish before this event. The
    // first listener captures once, before the runtime opens cold/provider proof.
    const captureGeneration = onFirst('GENERATION_AFTER_COMMANDS', async (type, options, dryRun) => {
        const pending=pendingGeneration;pendingGeneration=null;
        if(!pending)return;
        if(dryRun||type!==pending.type||!pending.current()
            ||['automatic_trigger','force_name2','quiet_prompt','quietToLoud','skipWIAN','force_chid','signal','quietImage'].some(key=>options?.[key]!==pending.options[key]))
            throw Error('NATIVE_PREPARATION_SOURCE_EXPIRED');
        const continuation=pending.continuation;
        if(type==='continue'&&(owner.readReturnContinueOutput()!==pending.returnOutput||owner.readNativeContinue?.()!==continuation))throw Error('NATIVE_PREPARATION_CONTINUE_EXPIRED');
        try {
            const previous=getContext(),chat=previous.chat,metadata=previous.chatMetadata,chatId=previous.getCurrentChatId();
            if(beforeCapture){const prepared=await beforeCapture({type,options:options??{},dryRun});if(prepared?.ok!==true)throw Error('MARCH_PREPARATION_REFUSED:'+(prepared?.reason??prepared?.status));}
            const now=getContext();if(disposed||isReady?.()!==true||!owner.alive()||now.chat!==chat||now.chatMetadata!==metadata||now.getCurrentChatId()!==chatId)throw Error('MARCH_PREPARATION_OWNER_EXPIRED');
            kind=type;
            const request = controller.capture(readMode());
            continuation?.bindRequest(request.requestId);
            initialSourceContext = structuredClone(captured.sourceContext);
            nativeUserIndex = kind === 'normal' ? getContext().chat.length : null;
            nativePrompt = true;
            sourceWindow = true;
            if (!moduleMode) injectPrompts([{ id, position: 'in_chat', depth: 0, role: 'system', should_scan: false,
                    filter: () => nativePrompt && backgrounds.size === 0 && controller.current(),
                    content: '本轮定时输入请求ID：' + request.requestId + '；轮首时间：' + request.baseTime + '。只申报本轮事件的路径、值、真实时刻；没有明确时刻的一次性动作填null，持续状态缺时刻填null表示未证。' }], { once: false });
        }
        catch (e) {
            clear('capture-open-error');
            throw e;
        }
    });
    // The sole writer's first listener has already reserved this native birth.
    // Only the open supported request can claim it; a later unrelated tail cannot.
    const received = on('message_received', (index, type) => {
        const returnOutput=type==='continue'?owner.readReturnContinueOutput():null,continuation=type==='continue'||type==='appendFinal'?owner.readNativeContinue?.():null;
        if (!(['normal', 'regenerate'].includes(type)||returnOutput&&index===returnOutput.index||continuation&&index===continuation.index)) {
            if (kind && !sourceLease) {
                sourceWindow = false;
                nativePrompt = false;
            }
            return;
        }
        if (!kind || !sourceWindow || sourceLease || backgrounds.size)
            return;
        if(returnOutput&&!returnOutput.isCommitted()){returnOutput.assert(index);returnOutput.seal();}
        const lease = owner.acquireSourceLease(index);
        if (index !== getContext().chat.length - 1 || lease.isUser || lease.isSystem || !owner.checkSourceLease(lease)||returnOutput&&lease.uid!==returnOutput.uid)
            throw Error('NATIVE_STORY_BIRTH_UNPROVEN');
        sourceLease = lease;
        sourceWindow = false;
    });
    // Registered after the ledger owner's async MESSAGE_DELETED transaction.
    // No new request or base is minted on deletion. Manual deletion has no receipt.
    const deleted = on('message_deleted', () => {
        if (kind !== 'regenerate') {
            clear('message-deleted-other-kind');
            return;
        }
        try {
            captured = captured.rebindAfterDelete();
            controller.rebindCapture(captured);
        }
        catch (e) {
            clear('message-deleted-rebind-error');
            throw e;
        }
    });
    const invalidations = ['message_swiped', 'message_edited', 'chat_id_changed'].map(event => onFirst(event,()=>{owner.invalidateReturnContinue();clear(event);}));
    const stopped = onFirst('generation_stopped', generationId => { if (typeof generationId === 'string' && generationId) return; pendingGeneration = null; nativePrompt = false; sourceWindow = false;
        const captureCurrent = !settling && sourceLease ? controller.current() : null;
        if (!settling && (!sourceLease || !captureCurrent)) clear('generation_stopped', { settling, hasSourceLease: !!sourceLease, captureCurrent });
        else uninjectPrompts([id]); });
    const ended = on('generation_ended', () => {
        // Native streaming unlocks the UI before MESSAGE_RECEIVED reserves the assistant.
        // Keep only this still-current admitted source window for that native event.
        const awaitingNativeBirth = !settling && sourceLease === null && nativePrompt && sourceWindow
            && ['normal', 'regenerate'].includes(kind) && !backgrounds.size && controller.current();
        pendingGeneration = null;
        if (!awaitingNativeBirth) { nativePrompt = false; sourceWindow = false; }
        uninjectPrompts([id]);
        const captureCurrent = !settling && sourceLease ? controller.current() : null;
        const awaitingRejectedInputCleanup = !settling && !!sourceLease && !backgrounds.size && controller.rejectedInputCurrent();
        if (!awaitingNativeBirth && !awaitingRejectedInputCleanup && !settling && (!sourceLease || !captureCurrent)) clear('generation_ended', { settling, hasSourceLease: !!sourceLease, captureCurrent }); });
    backgrounds = createTHGenerationBackgrounds({ getPage: () => host.document, getContext, on, onFirst, onStart: () => { pendingGeneration = null; } });
    const bindSource = (endTime) => {
        if (!controller.current() || !acceptsSource({ index: getContext().chat.length - 1 }))
            throw Error('STORY_SOURCE_RESERVATION_UNPROVEN');
        return bindLedgerSource(captured, owner.acquireSourceLease(getContext().chat.length - 1), getContext, endTime);
    };
    // Read the one existing native request. Never opens a new base/request/UID.
    // A snapshot is valid only in its current source/rebind phase; consumers may
    // reread the same request after the sole writer confirms native deletion.
    const readCaptureProof = (requestId) => {
        const active = controller.inspect();
        if (disposed || !controller.current() || !kind || !captured || !initialSourceContext
            || typeof requestId !== 'string' || active?.requestId !== requestId)
            throw Error('REQUEST_CAPTURE_UNPROVEN');
        const binding = sourceLease ? bindLedgerSource(captured, owner.acquireSourceLease(sourceLease.index), getContext, active.base.顶层.时间) : null;
        return structuredClone({ schemaVersion: 1, kind: 'timed-request-capture', requestId, generationType: kind, base: active.base,
            baseEvidence: { frontierUid: captured.frontierUid, stateRevision: initialSourceContext.stateRevision, baseTime: active.base.顶层.时间 },
            initialSourceContext, sourceContext: captured.sourceContext, source: binding?.source ?? null,
            sourceIndex: sourceLease?.index ?? null, frontierUid: binding?.frontierUid ?? captured.frontierUid });
    };
    const verifyCaptureProof = (proof) => {
        try {
            return jsonValue(proof) && canonical(proof) === canonical(readCaptureProof(proof.requestId));
        }
        catch {
            return false;
        }
    };
    const validate = (binding) => {
        const result = controller.validate(binding);
        if (!result.ok)
            return result;
        const inputBaselineReceipt = owner.readInputBaselineReceipt(result.plan, { sourceLease: owner.acquireSourceLease(sourceLease.index), baseEvidence: binding.baseEvidence });
        if (owner.verifyInputBaselineReceipt(inputBaselineReceipt, result.plan) !== true)
            throw Error('INPUT_BASELINE_READBACK_UNPROVEN');
        return { ...result, inputBaselineReceipt };
    };
    const acceptSourceRevisionHandoff = (receipt) => {
        const active = controller.inspect(), view = owner.readSourceRevisionHandoff(receipt);
        if (disposed || settling || !kind || !sourceLease || !captured?.isCurrent() || !active || view.requestId !== active.requestId
            || view.ownerLease !== owner.leaseId || view.index !== sourceLease.index
            || canonical(view.oldSource) !== canonical({ uid: sourceLease.uid, revision: sourceLease.revision, swipeId: sourceLease.swipeId })
            || !view.baseCandidates.some((c) => c.gameTime === active.base.顶层.时间 && c.stateRevision === initialSourceContext.stateRevision)
            || canonical(active.base) !== canonical(captured.base))
            throw Error('TIMED_REVISION_BASE_INHERITANCE_UNPROVEN');
        const next = owner.acceptSourceRevisionHandoff(receipt, { requestId: active.requestId, oldSource: view.oldSource, newSource: view.newSource });
        sourceLease = next;
        if (moduleMode) controller.adoptModuleScopeRevision(receipt);
        if (!controller.current())
            throw Error('TIMED_REVISION_REQUEST_EXPIRED');
        return next;
    };
    const bindModuleScope = scope => {
        const active = controller.inspect();
        if (!moduleMode || !sourceLease || !active || scope?.requestId !== active.requestId || scope.index !== sourceLease.index
            || owner.checkSourceLease(sourceLease) !== true) throw Error('MODULE_CAPTURE_SOURCE_UNPROVEN');
        return controller.bindModuleScope(scope);
    };
    const finish = (requestId) => {
        if (controller.inspect()?.requestId !== requestId)
            return false;
        clear('finish', { requestIdMatches: true });
        return true;
    };
    // The integration owner runs cold/save/sign within this terminal boundary.
    // End-of-generation can precede its asynchronous readback; never clears it.
    const settle = async (consume) => {
        const requestId = controller.inspect()?.requestId;
        if (settling)
            throw Error('SETTLEMENT_ALREADY_RUNNING');
        if (!requestId || !sourceLease || !controller.current()) {
            if (requestId)
                finish(requestId);
            throw Error('SETTLEMENT_REQUEST_UNPROVEN');
        }
        settling = true;
        let retiredVerifier = null, result = null, failure = null;
        try {
            result = await consume({ requestId, sourceLease, bindSource, validate, isCurrent: controller.current,
                confirmIntentionalRetirement: (verify) => { if (retiredVerifier || typeof verify !== 'function')
                    throw Error('RETIREMENT_VERIFIER_REQUIRED'); retiredVerifier = verify; } });
            if (result?.ok === true && (!controller.current() || controller.inspect()?.requestId !== requestId)) {
                // A committed death retires the old lease. Accept only the same owner
                // transaction after request retirement and a fresh native save GET.
                if (result.code !== 'DEATH_RETURN_COMMITTED' || result.confirmed !== true || result.layer !== 'server-readback'
                    || result.followupStopped !== true || typeof result.returnUid !== 'string' || typeof result.deathUid !== 'string'
                    || typeof result.targetArchiveId !== 'string' || !retiredVerifier)
                    throw Error('SETTLEMENT_REQUEST_EXPIRED');
                finish(requestId);
                if (await retiredVerifier() !== true)
                    throw Error('COMMITTED_DEATH_TERMINAL_READBACK_UNPROVEN');
            }
            return result;
        }
        catch (error) {
            failure = error;
            throw error;
        }
        finally {
            finish(requestId);
            settling = false;
            onTerminal?.({ requestId, result: failure ? null : result, error: failure });
        }
    };
    const dispose = () => {
        if (disposed)
            return;
        disposed = true;
        [generation, captureGeneration, received, deleted, stopped, ended, ...invalidations].forEach(h => h.stop());
        backgrounds.dispose();
        clear('dispose');
        controller.dispose();
    };
    const stopHide = pagehide(dispose);
    const isNativeSourceWindow = requestId => !disposed && !backgrounds.size && !!kind && nativePrompt && sourceWindow
        && sourceLease === null && controller.current() && controller.inspect()?.requestId === requestId;
    const isNativeUserSourceWindow = (requestId, index) => isNativeSourceWindow(requestId) && kind === 'normal'
        && index === nativeUserIndex && index === getContext().chat.length - 1
        && getContext().chat[index]?.is_user === true && getContext().chat[index]?.is_system !== true;
    return { ...controller, bindModuleScope, beginManualReparse, beginFirstManualRecovery: capability => beginManualReparse(capability, true), readCaptureProof, readCaptureRetireReceipt, retireExpired, verifyCaptureProof, isNativeSourceWindow, isNativeUserSourceWindow, validate, bindSource, acceptSourceRevisionHandoff, finish, settle,
        inspectOwnership: () => ({ captureCurrent: captured?.isCurrent(), sourceCurrent: sourceLease ? owner.checkSourceLease(sourceLease) : null, sourceIndex: sourceLease?.index, sourceTail: getContext().chat.length - 1, hasRequest: !!controller.inspect(), bridgeCurrent: typeof host.deathReturnTimedInputV1 === 'function' }),
        dispose: () => { stopHide(); dispose(); } };
}
