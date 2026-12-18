import { nativeOpeningHistory, nativeTurnsAfterOpening } from './native-opening-tail.mjs';
import { readMergedDeathRuntime, 本楼已确认死亡 } from './source/_死亡回归存读档.merged.js';
import './source/_开局初始化.js';
import { readMergedSchemaContract } from "./source/schema.mjs";
import { installTimedInputCapture } from './source/modules/sol-timed-input/capture-entry.mjs';
import { installNotificationTickets } from './notification-ticket.mjs';
import { createNotificationProjection } from './notification-projection.mjs';
import { createNotificationConsumer } from './notification-consumer.mjs';
import { createIntegratedMarchPreparation } from './march/participant.mjs';
import { makeSchemaWriteValidator } from "./source/modules/sol-timed-input/schema-write-validator.mjs";
import { createColdMechanicalKernel } from './source/modules/sol-save/cold-candidate/browser-kernel.mjs';
import { validPlan } from './source/modules/sol-bugs/random-candidate/random-scheduler.mjs';
import { isLongJumpSpan } from './source/modules/sol-ledger/checkpoint-queue.mjs';
import { canonical, digest, ID_KEY } from './source/modules/sol-ledger/ledger.mjs';
import { describeRequest } from './source/modules/sol-prompt/extension-candidate/algorithm.js';
import { projectManagedNativeRequest } from './return-scene-projection.mjs';
import * as providerModule from './source/modules/sol-save/cold-candidate/provider-input.mjs';
import { installFixedMVU, claimFixedRuntime } from './mvu/loader.mjs';
import { SOURCE_VERSIONS } from './source/modules/sol-ledger/source-versions.mjs';
import { GameTime } from './source/modules/sol-timed-input/timed-input.mjs';
import { createModuleRuleScopes } from './source/modules/sol-timed-input/module-rule-scope.mjs';
import { recordModuleSourceInput } from './source/modules/sol-ledger/module-input-receipts.mjs';
export { claimFixedRuntime };
import { schedulerHorizon, deathStateWithCommittedCheckpointLeaves } from './joint-boundaries.mjs';
// ES modules do not inherit Tavern Helper's bare iframe bindings; resolve them through the host.
const _thHost = window.top.TavernHelper;
const _thEventBind = _thHost._bind;
// TH may re-import a script after its iframe's frameElement is detached. Seed
// the real iframe id from the parent document before any _bind registrar runs;
// leave the host helper fail-closed when no real parent element is discoverable.
try {
    if (!window.name && !window.__TH_IFRAME_ID && window.parent !== window) {
        const frame = [...window.parent.document.querySelectorAll('iframe')].find(node => node.contentWindow === window);
        if (frame?.id) {
            window.name = frame.id;
            window.__TH_IFRAME_ID = frame.id;
        }
    }
}
catch { /* preserve TH fail-closed identity behavior */ }
const getContext = window.parent.SillyTavern.getContext;
const eventOn = (event, listener) => _thEventBind._eventOn.call(window, event, listener);
const eventMakeLast = (() => { const existing = window.eventMakeLast; if (typeof existing === 'function') return existing; const registrar = (event, listener) => _thEventBind._eventMakeLast.call(window, event, listener); Object.defineProperty(window, 'eventMakeLast', { value: registrar, configurable: true, writable: false }); return registrar; })();
const eventMakeFirst = (() => { const existing = window.eventMakeFirst; if (typeof existing === 'function') return existing; const registrar = (event, listener) => _thEventBind._eventMakeFirst.call(window, event, listener); Object.defineProperty(window, 'eventMakeFirst', { value: registrar, configurable: true, writable: false }); return registrar; })();
const eventRemoveListener = (event, listener) => _thEventBind._eventRemoveListener.call(window, event, listener);
const eventClearAll = () => _thEventBind._eventClearAll.call(window);
let capture = null, fixedMVU = null, mvuInstallation = null;
let usesStandaloneMvu = false;
let notificationTickets = null, notificationConsumer = null, moduleScopes = null;
const providerBoundaries = new Map();
let restoredDerivationSchemaEvidence = null;
export function installNativePromptPreviewWait({host,getContext,owner,manager}) {
    if (typeof manager?.tryGenerate !== 'function') return () => {};
    const entry = host[Symbol.for('huoxiaqu.death-return.runtime-entry-loader.v1')];
    const attached = () => entry && entry === host[Symbol.for('huoxiaqu.death-return.runtime-entry-loader.v1')] && entry.current?.() === true;
    const page=host.document,element=page.documentElement,key=Symbol.for('death-return-native-prompt-preview.v1');
    let state=element[key];
    if(state){
        try{if(state.version!==1)throw Error();Set.prototype.has.call(state.pending,state.pending);}catch{throw Error('NATIVE_PREVIEW_STATE_CONFLICT');}
    }else{state={version:1,pending:new Set(),active:null};Object.defineProperty(element,key,{value:state,configurable:true});}
    state.active?.retire();
    const original=manager?.tryGenerate;
    if(typeof original!=='function'||typeof owner.configureNativePromptPreviewWait!=='function')throw Error('NATIVE_PREVIEW_PROVIDER_REQUIRED');
    let retired=false;
    const pending=new Map();
    const currentPending=()=>[...pending].filter(([,current])=>current()).map(([running])=>running);
    const wait=still=>{
        const active=currentPending();
        if(!active.length)return still();
        return(async()=>{let waiting=active;while(waiting.length){await Promise.allSettled(waiting);if(!still())return false;waiting=currentPending();}return still();})();
    };
    const unconfigure=owner.configureNativePromptPreviewWait(wait);
    function wrapped(...args){
        const receiver=this,ctx=getContext(),chat=ctx.chat,metadata=ctx.chatMetadata,chatId=ctx.getCurrentChatId();
        if (retired || !attached() || !metadata?.deathReturnLedger) return Reflect.apply(original,receiver,args);
        const current=()=>!retired&&attached()&&owner.alive()&&host.document===page&&manager.tryGenerate===wrapped&&state.active?.wrapped===wrapped
            &&getContext().chat===chat&&getContext().chatMetadata===metadata&&getContext().getCurrentChatId()===chatId;
        const running=Promise.resolve().then(async()=>{
            const ready=await owner.waitForOwnerOperation(current);
            if(ready?.ok!==true||!current())throw Error('NATIVE_PREVIEW_OWNER_EXPIRED');
            return await Reflect.apply(original,receiver,args);
        });
        pending.set(running,current);
        state.pending.add(running);
        running.finally(()=>{pending.delete(running);state.pending.delete(running);}).catch(()=>{});
        return running;
    }
    const retire=()=>{
        if(retired)return;
        retired=true;
        if(manager.tryGenerate===wrapped)manager.tryGenerate=original;
        if(state.active?.wrapped===wrapped)state.active=null;
        unconfigure();
    };
    state.active={wrapped,retire};manager.tryGenerate=wrapped;
    return retire;
}
export function waitForMVUInstallation() { return mvuInstallation; }
const coldRequests = new Map();
const evidence = [];
function recordEvidence(item) {
    if (evidence.length >= 64) evidence.splice(0, evidence.length - 63);
    evidence.push(item);
}
const incomplete = (reason, details = {}) => ({ ok: false, code: 'UNIMPLEMENTED', reason, ruleException: false, ...details });
function retainLatestDerivationEvidence(evidence, previous, next) {
    if (previous && evidence.includes(previous)) {
        Object.assign(previous, next);
        return previous;
    }
    recordEvidence(next);
    return next;
}
function endpointOutsideCheckpointFields(state) {
    const copy = structuredClone(state), system = copy.顶层.死亡回归系统;
    for (const key of ['检查点队列', '最后写入检查点时间', '当前激活存档下标', '随机排期'])
        delete system[key];
    return canonical(copy);
}
export function getRuntime() { return { ...readMergedDeathRuntime(), capture, fixedMVU, schema: readMergedSchemaContract(), evidence }; }
// Original getter references only; this does not install or re-run recovery.
const nativeBootstrapEntryView = Object.freeze({ getRuntime, getNativePrewaitBridge });
export function readNativeBootstrapEntryView() {
    const rt = readMergedDeathRuntime();
    if (!installationReady(rt))
        throw Error('NATIVE_BOOTSTRAP_INPUT_NOT_READY');
    return nativeBootstrapEntryView;
}
const nativeBootstrapSlot = Symbol.for('death-return-native-entry.ready.v1');
const nativeBootstrapEvent = 'death-return-native-entry-lifecycle-v1';
let nativeBootstrapHandoff = null, nativeBootstrapRetired = false;
function notifyNativeBootstrap(host, phase) {
    try {
        host.document.dispatchEvent(new host.Event(nativeBootstrapEvent));
    }
    catch (error) {
        recordEvidence({ stage: 'native-bootstrap-notification-failure', phase, code: String(error.message) });
    }
}
function publishNativeBootstrapEntry() {
    try {
        const host = window.top, page = host.document, element = page.documentElement;
        const view = readNativeBootstrapEntryView();
        if (nativeBootstrapHandoff)
            return;
        nativeBootstrapRetired = false;
        const current = () => {
            try {
                return !nativeBootstrapRetired && host.document === page && installationReady(readMergedDeathRuntime());
            }
            catch {
                return false;
            }
        };
        const handoff = Object.freeze({ view, current, page, mode: usesStandaloneMvu ? 'native-mvu' : 'managed' });
        Object.defineProperty(element, nativeBootstrapSlot, { value: handoff, configurable: true });
        nativeBootstrapHandoff = handoff;
        $(window).on('pagehide', event => {
            if (event.persisted || nativeBootstrapRetired)
                return;
            nativeBootstrapRetired = true;
            if (element[nativeBootstrapSlot] === handoff)
                delete element[nativeBootstrapSlot];
            notifyNativeBootstrap(host, 'retired');
        });
        recordEvidence({ stage: 'native-bootstrap-original-getters-published', current: current() });
        notifyNativeBootstrap(host, 'ready');
    }
    catch (error) {
        recordEvidence({ stage: 'native-bootstrap-handoff-unproven', code: String(error.message) });
    }
}
function retireNativeBootstrapEntry() {
    const host = window.top, page = host.document, element = page.documentElement;
    nativeBootstrapRetired = true;
    if (element[nativeBootstrapSlot] === nativeBootstrapHandoff)
        delete element[nativeBootstrapSlot];
    nativeBootstrapHandoff = null;
    notifyNativeBootstrap(host, 'retired');
}
// Private capability facade for the root-admitted native extension consumer.
// It does not touch DOM, invoke Generate, send input, or retry SAVE.
let nativePrewaitBridge = null;
export function getNativePrewaitBridge() {
    const rt = readMergedDeathRuntime();
    if (!nativePrewaitBridge) {
        const ready = () => inputReady(rt);
        nativePrewaitBridge = Object.freeze({ version: 1, operationVersion: 1, ownerLease: rt.ledger.leaseId, current: () => ready() && rt.ledger.alive(),
            prepare: (request) => ready() ? rt.ledger.prepareNativePrewait(request) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            wait: (ticket) => rt.ledger.awaitNativePrewait(ticket),
            consume: (ticket) => { if (ready())
                return rt.ledger.consumeNativePrewait(ticket); rt.ledger.cancelNativePrewait(ticket); return { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' }; },
            cancel: (ticket) => rt.ledger.cancelNativePrewait(ticket),
            confirmSource: (type, requestId) => {
                const request = capture?.inspect();
                if (!request || request.requestId !== requestId) return { ok: false, code: 'NATIVE_SOURCE_REQUEST_EXPIRED' };
                const refuseSource = (code) => {
                    let requestRetired = false;
                    if (lifecycleCurrent(rt) && rt.ledger.alive() && capture.isNativeSourceWindow(requestId)) {
                        coldRequests.get(requestId)?.retire?.();
                        coldRequests.delete(requestId);
                        providerBoundaries.delete(requestId);
                        requestRetired = capture.finish(requestId);
                    }
                    return { ok: false, code, requestId, requestRetired };
                };
                if (!ready() || !rt.ledger.alive() || !request || !capture.isNativeSourceWindow(request.requestId))
                    return refuseSource('NATIVE_SOURCE_CAPTURE_UNPROVEN');
                const cold = coldRequests.get(request.requestId);
                if (capture.readCaptureProof(request.requestId).generationType !== type)
                    return refuseSource('NATIVE_SOURCE_TYPE_MISMATCH');
                if (cold?.ok !== true || !providerBoundaries.has(request.requestId))
                    return refuseSource(cold?.code ?? 'NATIVE_COLD_BOUNDARY_UNCONFIRMED');
                return { ok: true, code: 'NATIVE_SOURCE_CONFIRMED', requestId: request.requestId };
            },
            retireFailedTransport: (receipt) => {
                const proof=rt.ledger.readNativeTransportFailure(receipt);
                if(proof?.ok!==true||proof.operationEnded!==true||proof.noOutput!==true||!ready()||!lifecycleCurrent(rt))return {ok:false,code:'ENDED_TRANSPORT_OWNER_UNPROVEN'};
                const active=capture?.inspect();
                if(active&&active.requestId!==proof.requestId)return {ok:false,code:'ENDED_TRANSPORT_REQUEST_CHANGED'};
                if(active){const captured=capture.readCaptureProof(proof.requestId);if(captured.source!==null||captured.sourceIndex!==null)return {ok:false,code:'ENDED_TRANSPORT_HAS_SOURCE'};}
                coldRequests.get(proof.requestId)?.retire?.();coldRequests.delete(proof.requestId);providerBoundaries.delete(proof.requestId);
                const retired=active?capture.finish(proof.requestId):true;
                recordEvidence({stage:'actual-ended-native-transport-capture-retired',requestId:proof.requestId,status:proof.status,operationEnded:true,noOutput:true,retired});
                return {ok:retired===true,code:'ENDED_NATIVE_TRANSPORT_CAPTURE_RETIRED',requestId:proof.requestId,status:proof.status};
            },
            invokeOperation: (operation, descriptor, invoke) => ready() ? rt.ledger.invokeNativeOperation(operation, descriptor, invoke) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            withSlashScope: (operation, scope, invoke) => ready() ? rt.ledger.withNativeSlashScope(operation, scope, invoke) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            bindSlashExecutionScope: (scope, copy) => ready() ? rt.ledger.bindNativeSlashExecutionScope(scope, copy) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            invokeSlashScope: (scope, callback, descriptor, invoke) => ready() ? rt.ledger.invokeNativeSlashScope(scope, callback, descriptor, invoke) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            holdSlashTask: (scope, callback, task) => ready() ? rt.ledger.holdNativeSlashTask(scope, callback, task) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            selectMember: (operation, member, select) => ready() ? rt.ledger.selectNativeOperationMember(operation, member, select) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' },
            cleanupMember: (operation, select) => ready() ? rt.ledger.cleanupNativeOperationMember(operation, select) : { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' } });
    }
    return nativePrewaitBridge;
}
export function consumeNativeRequest(coreChat, type) {
    const rt = readMergedDeathRuntime(), ctx = rt.context();
    const proof = rt.ledger.provider({ schemaVersion: 1, chatId: ctx.getCurrentChatId(), type, request: describeRequest(coreChat) });
    return { proof, projected: projectManagedNativeRequest(coreChat, proof, type) };
}
async function reconcilePendingScheduledTargets() {
    try {
        const rt = readMergedDeathRuntime(), ctx = rt.context();
        const reconciled = await rt.ledger.reconcileCheckpointSave();
        recordEvidence({ stage: 'actual-unknown-checkpoint-save-reconciliation', result: reconciled });
        if (!reconciled.ok)
            return reconciled;
        if (usesStandaloneMvu && nativeTurnsAfterOpening(ctx)) return {ok:true,code:'NATIVE_OPENING_WITH_ORDINARY_TURNS'};
        if (ctx.chatMetadata.deathReturnLedger) {
            const verified = await rt.ledger.verifyLoaded();
            if (!verified.ok)
                return verified;
        }
        else if (ctx.chatMetadata.死亡回归存档?.随机排期?.pending)
            return incomplete('PENDING_WITHOUT_AUTHENTICATED_LEDGER');
        if (!ctx.chatMetadata.死亡回归存档?.随机排期?.pending)
            return { ok: true, code: 'NO_PENDING_RESERVATION' };
        const contract = readMergedSchemaContract(), validateState = (state) => { const parsed = contract.schema.safeParse(state); return parsed.success ? { ok: true, normalized: canonical(parsed.data) !== canonical(state), state: parsed.data } : { ok: false }; };
        const cert = await rt.ledger.recoverScheduledTargets({ lodash: _, validateState });
        if (!cert.ok)
            return cert;
        const index = ctx.chat.length - 1, variable = ctx.chat[index].variables[ctx.chat[index].swipe_id ?? 0], lease = rt.ledger.acquireSourceLease(index);
        return await rt.scheduleBatch(variable, structuredClone(variable.stat_data), cert, { 来源在任: () => rt.isAlive() && rt.ledger.checkSourceLease(lease) });
    }
    catch (error) {
        return { ok: false, code: String(error.message) };
    }
}
let installationPromise = null, recoveryPromise = null, lifecycleIdentity = null, recoveryComplete = false;
let installationState = 'idle', installationFailure = null, parserInstallation = null;
const installationStops = [];
function hasEnabledStandaloneMvu(getScriptTrees) {
    const isOfficialEntry = content => /^\s*import\s*['"]https:\/\/[^/'"]+\/gh\/MagicalAstrogy\/MagVarUpdate(?:@[^/'"]+)?\/artifact\/bundle\.js['"];?\s*$/i.test(content ?? '');
    const visit = nodes => Array.isArray(nodes) && nodes.some(node => node?.enabled === true &&
        (node.type === 'folder' ? visit(node.scripts) : node.type === 'script' && (isOfficialEntry(node.content) || node.name === 'MVU' && node.content?.includes('function currentVariableReply('))));
    return ['character', 'global'].some(type => visit(getScriptTrees({ type })));
}
function useStandaloneMvuForLegacy(ctx) {
    // 新聊天在开局展开前可能只有一楼，原生变量解析器此时已随卡启用。
    if (ctx.chatMetadata?.deathReturnLedger && !nativeOpeningHistory(ctx))
        return false;
    return typeof window.parent.Mvu?.parseMessage === 'function'
        || typeof _thHost.getScriptTrees === 'function' && hasEnabledStandaloneMvu(options => _thHost.getScriptTrees(options));
}
function inputReady(rt) { return installationState === 'ready' && lifecycleCurrent(rt) && !!capture && fixedMVU?.current() === true; }
function installationReady(rt) {
    return inputReady(rt) || installationState === 'ready' && lifecycleCurrent(rt) && usesStandaloneMvu
        && (!rt.context().chatMetadata?.deathReturnLedger || nativeOpeningHistory(rt.context()));
}
function ownListener(event, fn, last = false) {
    const handle = (last ? eventMakeLast : eventOn)(event, fn);
    installationStops.push(() => { if (typeof eventRemoveListener === 'function')
        eventRemoveListener(event, fn); handle.stop(); });
}
function retireInputInstallation(rt) {
    installationState = 'failed';
    const errors = [];
    const stop = (fn) => { try {
        fn?.();
    }
    catch (error) {
        errors.push(String(error.message));
    } };
    stop(() => fixedMVU?.retire());
    stop(() => moduleScopes?.dispose());
    stop(() => notificationTickets?.dispose());
    notificationTickets = null;
    notificationConsumer = null;
    stop(() => capture?.dispose());
    for (const fn of installationStops.splice(0).reverse())
        stop(fn);
    for (const request of coldRequests.values())
        stop(() => request.retire?.());
    coldRequests.clear();
    providerBoundaries.clear();
    capture = null;
    fixedMVU = null;
    usesStandaloneMvu = false;
    parserInstallation = null; moduleScopes = null;
    mvuInstallation = null;
    return errors;
}
let chatRebindPromise = null, lifecycleReloadPending = false;
let readinessDiagnosticSequence = 0;
const readReadinessDiagnostic = (rt, stage, extra = {}) => {
    const read = (fn, fallback = null) => {
        try {
            return fn();
        }
        catch (error) {
            return fallback;
        }
    };
    const ctx = read(() => rt.context());
    const identity = lifecycleIdentity;
    return {
        stage,
        installationState,
        runtimeAlive: Object.hasOwn(extra, 'runtimeAlive') ? extra.runtimeAlive : read(() => rt.isAlive(), 'read-error'),
        ledgerAlive: Object.hasOwn(extra, 'ledgerAlive') ? extra.ledgerAlive : read(() => rt.ledger.alive(), 'read-error'),
        lifecycleIdentity: identity ? {
            chatId: identity.chatId ?? null,
            hasOwner: !!identity.owner,
            hasChat: !!identity.chat,
            hasMetadata: !!identity.metadata,
            ownerIsCurrent: read(() => identity.owner === rt.ledger, false),
            chatIsCurrent: read(() => !!ctx && identity.chat === ctx.chat, false),
            metadataIsCurrent: read(() => !!ctx && identity.metadata === ctx.chatMetadata, false),
            chatIdIsCurrent: read(() => !!ctx && identity.chatId === ctx.getCurrentChatId(), false),
        } : null,
        ...extra,
    };
};
async function rebindInputLifecycleForChatChange() {
    if (chatRebindPromise)
        return chatRebindPromise;
    chatRebindPromise = (async () => {
        const rt = readMergedDeathRuntime(), ctx = rt.context();
        // Let the previous host installation settle before joining or retiring its lifecycle.
        if (recoveryPromise) {
            const joined = await recoveryPromise;
            if (!lifecycleCurrent(rt))
                return await reloadRuntimeEntryForLifecycleChange('inflight-lifecycle-changed');
            recordEvidence({ stage: 'actual-chat-lifecycle-joined-inflight-recovery', result: joined });
            return joined;
        }
        if (lifecycleIdentity && !lifecycleCurrent(rt))
            return await reloadRuntimeEntryForLifecycleChange('bound-lifecycle-changed');
        if (lifecycleIdentity && installationReady(rt) && recoveryComplete)
            return { ok: true, code: 'CHAT_LIFECYCLE_ALREADY_CURRENT' };
        if (lifecycleIdentity && lifecycleCurrent(rt) && installationState === 'ready' && fixedMVU?.current() === false)
            return await reloadRuntimeEntryForLifecycleChange('retired-input-installation');
        const oldIdentity = lifecycleIdentity;
        const cleanupErrors = retireInputInstallation(rt);
        if (oldIdentity || nativeBootstrapHandoff)
            retireNativeBootstrapEntry();
        lifecycleIdentity = null;
        installationPromise = null;
        recoveryPromise = null;
        recoveryComplete = false;
        installationFailure = cleanupErrors.length ? { code: 'CHAT_REBIND_CLEANUP', cleanupErrors } : null;
        recordEvidence({ stage: 'actual-chat-lifecycle-rebind', chatId: ctx.getCurrentChatId(), oldChatId: oldIdentity?.chatId ?? null, cleanupErrors });
        const rebound = await resumePendingScheduledTargets();
        recordEvidence({ stage: 'actual-chat-lifecycle-rebind-result', result: rebound, chatId: readMergedDeathRuntime().context().getCurrentChatId() });
        return rebound;
    })().finally(() => { chatRebindPromise = null; });
    return chatRebindPromise;
}
function lifecycleCurrent(rt) {
    const ctx = rt.context();
    return !!lifecycleIdentity && rt.isAlive() && rt.ledger.alive() && rt.ledger === lifecycleIdentity.owner
        && ctx.chat === lifecycleIdentity.chat && ctx.chatMetadata === lifecycleIdentity.metadata && ctx.getCurrentChatId() === lifecycleIdentity.chatId;
}
async function resumePendingScheduledTargetsCore() {
    if (lifecycleReloadPending)
        return incomplete('INPUT_LIFECYCLE_RELOAD_PENDING');
    if (installationState === 'reload-required')
        return { ok: false, code: 'INPUT_LIFECYCLE_RELOAD_REQUIRED', cause: installationFailure };
    if (recoveryPromise)
        return recoveryPromise;
    const rt = readMergedDeathRuntime(), ctx = rt.context();
    if (lifecycleIdentity && !lifecycleCurrent(rt))
        return incomplete('INPUT_LIFECYCLE_OWNER_CHANGED');
    const refs = { owner: rt.ledger, chat: ctx.chat, metadata: ctx.chatMetadata, chatId: ctx.getCurrentChatId() };
    recoveryPromise = (async () => {
        const now = rt.context();
        const runtimeAlive = rt.isAlive();
        const ledgerAlive = runtimeAlive ? rt.ledger.alive() : 'not-evaluated';
        recordEvidence(readReadinessDiagnostic(rt, 'admission-gate-before-check', { refs: { chatId: refs.chatId }, runtimeAlive, ledgerAlive }));
        const admission = !runtimeAlive || !ledgerAlive || now.chat !== refs.chat || now.chatMetadata !== refs.metadata || now.getCurrentChatId() !== refs.chatId;
        recordEvidence(readReadinessDiagnostic(rt, 'admission-gate-after-check', { admissionRejected: admission, runtimeAlive, ledgerAlive }));
        if (admission)
            return incomplete('INPUT_LIFECYCLE_RECOVERY_OWNER_CHANGED');
        recoveryComplete = false;
        if (!installationPromise) {
            lifecycleIdentity = refs;
            installationState = 'installing';
            installationPromise = installInputLifecycle(rt, readMergedSchemaContract()).then(() => { installationState = 'ready'; publishNativeBootstrapEntry(); }, (error) => {
                const cleanupErrors = retireInputInstallation(rt);
                installationFailure = { code: String(error.message), cleanupErrors };
                installationState = error.requiresReload || cleanupErrors.length ? 'reload-required' : 'failed';
                installationPromise = null;
                recordEvidence({ stage: 'actual-input-installation-failure-cleanup', state: installationState, ...installationFailure });
                if (installationState === 'reload-required')
                    throw Error('INPUT_LIFECYCLE_RELOAD_REQUIRED');
                throw error;
            });
        }
        await installationPromise;
        if (!installationReady(rt))
            return incomplete('INPUT_LIFECYCLE_INSTALLATION_UNPROVEN');
        const recovery = await reconcilePendingScheduledTargets();
        recordEvidence({ stage: 'actual-reservation-recovery', result: recovery });
        if (!recovery.ok)
            return recovery;
        recoveryComplete = true;
        return { ...recovery, installed: true, code: recovery.code ?? 'RECOVERED_AND_INSTALLED' };
    })().catch((error) => ({ ok: false, code: String(error.message) }));
    try {
        return await recoveryPromise;
    }
    finally {
        recoveryPromise = null;
    }
}
export async function resumePendingScheduledTargets() {
    const callId = ++readinessDiagnosticSequence;
    const rt = readMergedDeathRuntime();
    recordEvidence(readReadinessDiagnostic(rt, 'resumePendingScheduledTargets-invocation', { callId, action: 'invoke' }));
    try {
        const result = await resumePendingScheduledTargetsCore();
        recordEvidence(readReadinessDiagnostic(readMergedDeathRuntime(), 'resumePendingScheduledTargets-return', { callId, action: 'return', result }));
        return result;
    }
    catch (error) {
        recordEvidence(readReadinessDiagnostic(readMergedDeathRuntime(), 'resumePendingScheduledTargets-return', { callId, action: 'throw', error: String(error?.message || error) }));
        throw error;
    }
}
let runtimeEntryStartPromise;
const startRuntimeEntry = () => runtimeEntryStartPromise ??= (async () => {
    const rt = readMergedDeathRuntime(), contract = readMergedSchemaContract();
    rt.ledger.configureRequestWait(async ({ type, still, options }) => {
        if (!inputReady(rt))
            return { ok: false, code: 'INPUT_LIFECYCLE_NOT_READY' };
        const active = capture?.inspect(), session = fixedMVU?.wiring.current();
        const failedRecovery=type==='regenerate'?await rt.ledger.verifyFailedNativeResponse():null;
        if(failedRecovery?.ok===true){
            if(!session||session.requestId!==failedRecovery.requestId)return {ok:false,code:'FAILED_RESPONSE_PARSER_TERMINAL_UNPROVEN'};
            const terminal=await session.terminalCompletion;if(terminal?.ok===true)return {ok:false,code:'FAILED_RESPONSE_HAS_COMMITTED_TERMINAL'};
            const confirmed=await rt.ledger.verifyFailedNativeResponse();if(confirmed?.ok!==true)return confirmed;
            if(!still())return {ok:false,code:'FAILED_RESPONSE_RECOVERY_OWNER_EXPIRED'};
            if(active){capture.finish(active.requestId);coldRequests.get(active.requestId)?.retire?.();coldRequests.delete(active.requestId);providerBoundaries.delete(active.requestId);}
            return failedRecovery;
        }
        if (active) {
            const nativeUserBirth = !session && type === 'message_sent'
                && capture.isNativeUserSourceWindow(active.requestId, options?.index) === true;
            if (nativeUserBirth) {
                const ctx = rt.context();
                let birth;
                try { birth = rt.ledger.birth(options.index); } catch { return { ok: false, code: 'REQUEST_WAIT_ACTUAL_TERMINAL_MISSING' }; }
                if (birth.type !== 'message_sent' || birth.index !== options.index || birth.chat !== ctx.chat || birth.chatId !== ctx.getCurrentChatId()
                    || coldRequests.get(active.requestId)?.ok !== true || !providerBoundaries.has(active.requestId))
                    return { ok: false, code: 'REQUEST_WAIT_ACTUAL_TERMINAL_MISSING' };
                recordEvidence({ stage: 'actual-current-native-user-before-input-signature', requestId: active.requestId, index: options.index });
            } else {
                if (!session || session.requestId !== active.requestId)
                    return { ok: false, code: 'REQUEST_WAIT_ACTUAL_TERMINAL_MISSING' };
                const terminal = await session.terminalCompletion;
                recordEvidence({ stage: 'actual-new-request-awaited-existing-terminal', requestId: active.requestId, type, terminal });
                options?.prewaitTerminal?.(session, terminal);
                if (!still())
                    return { ok: false, code: 'REQUEST_WAIT_INPUT_EXPIRED' };
                if (terminal?.ok !== true)
                    return { ok: false, code: 'REQUEST_WAIT_PRIOR_TERMINAL_FAILED', terminal };
            }
        }
        if (!still())
            return { ok: false, code: 'REQUEST_WAIT_INPUT_EXPIRED' };
        const idle = await rt.ledger.waitForOwnerOperation(still);
        if (!idle.ok)
            return idle;
        const checkpoint = await rt.ledger.reconcileCheckpointSave();
        if (!checkpoint.ok)
            return checkpoint;
        const ownerSave = await rt.ledger.reconcileUnknownTransaction();
        if (!ownerSave.ok)
            return ownerSave;
        const recovered = rt.context().chatMetadata.死亡回归存档?.随机排期?.pending ? await reconcilePendingScheduledTargets() : type === 'regenerate' || options?.prewaitStill ? await rt.ledger.verifyLoaded() : { ok: true, code: 'REQUEST_SAVE_CONFIRMED_OR_IDLE' };
        if (!still())
            return { ok: false, code: 'REQUEST_WAIT_INPUT_EXPIRED' };
        recordEvidence({ stage: 'actual-new-request-confirmation-before-capture-or-source', type, result: recovered });
        return recovered;
    }, () => { const active = capture?.inspect(), session = fixedMVU?.wiring.current(); return active && session?.requestId === active.requestId ? { requestId: active.requestId, completion: session.terminalCompletion } : null; });
    eventMakeFirst('generation_started', async (type, options, dryRun) => {
        if (dryRun || type !== 'continue' || options?.quiet_prompt || options?.quietToLoud
            || !getContext().chatMetadata?.deathReturnLedger || !inputReady(rt))
            return;
        const waited = await rt.ledger.waitForConfirmedRequest(type, options ?? {}, dryRun);
        if (!waited.ok)
            throw Error('REQUEST_WAIT_REFUSED:' + (waited.reason ?? waited.code));
    });
    rt.register('重算派生', (state) => {
        const ctx = rt.context();
        const kernel = createColdMechanicalKernel({ lodash: _, context: { chat: ctx.chat, chatMetadata: ctx.chatMetadata, chatId: ctx.getCurrentChatId() }, achievementView: ctx.chatMetadata.成就状态 });
        try {
            kernel.derive(state);
            const parsed = contract.schema.safeParse(state);
            if (!parsed.success)
                throw Error('RESTORED_DERIVED_SCHEMA_REJECTED');
            const beforeDigest = 'sha256:' + digest(canonical(state));
            for (const key of Object.keys(state))
                delete state[key];
            Object.assign(state, structuredClone(parsed.data));
            restoredDerivationSchemaEvidence = retainLatestDerivationEvidence(evidence, restoredDerivationSchemaEvidence,
                { stage: 'actual-restored-derivation-schema', beforeDigest, afterDigest: 'sha256:' + digest(canonical(state)),
                    source: 'registered-schema.safeParse', beforeOwnerPublication: true });
        }
        finally {
            kernel.retire();
        }
    });
    rt.ledger.configureReplayDependencies({ lodash: _, validateState: (state) => { const parsed = contract.schema.safeParse(state); return parsed.success ? { ok: true, normalized: canonical(parsed.data) !== canonical(state), state: parsed.data } : { ok: false }; } });
    const recovery = await resumePendingScheduledTargets();
    recordEvidence({ stage: 'actual-startup-reservation-recovery', result: recovery });
    if (recovery?.ok !== true)
        return recovery;
    if (!installationReady(readMergedDeathRuntime()) || !recoveryComplete)
        return incomplete('INPUT_LIFECYCLE_STARTUP_UNPROVEN');
    return { ...recovery, code: 'DEATH_RUNTIME_ENTRY_READY' };
})();
const runtimeEntryReadyPromise = new Promise(resolve => $(resolve)).then(startRuntimeEntry);
export async function waitForRuntimeEntryReady() {
    const result = await runtimeEntryReadyPromise;
    if (result?.ok !== true)
        return result;
    if (!installationReady(readMergedDeathRuntime()) || !recoveryComplete)
        return incomplete('INPUT_LIFECYCLE_READY_OWNER_CHANGED');
    return result;
}
runtimeEntryReadyPromise.catch(error => console.error('[死亡回归] 运行入口加载失败', error));
const chatChangedEvent = (typeof tavern_events !== 'undefined' && tavern_events?.CHAT_CHANGED) || 'chat_id_changed';
const runtimeEntryDocument = document, runtimeEntryHostDocument = window.top.document;
const 本卡仍在前台 = (() => {
  const 上下文 = () => window.top?.SillyTavern?.getContext?.();
  const 初始 = 上下文();
  const 编号 = 初始?.characterId, 头像 = 初始?.characters?.[编号]?.avatar, 群组 = 初始?.groupId ?? null;
  return () => {
    try {
      const 当前 = 上下文();
      if (!当前 || (当前.groupId ?? null) !== 群组) return false;
      return 头像 ? 当前.characters?.[当前.characterId]?.avatar === 头像 : 当前.characterId === 编号;
    } catch { return false; }
  };
})();
const runtimeEntryChatId = getContext().getCurrentChatId();
let runtimeEntryReloadClaimed = false;
let runtimeEntryReloadPromise = null;
async function reloadRuntimeEntryForLifecycleChange(reason) {
    if (runtimeEntryReloadPromise)
        return runtimeEntryReloadPromise;
    runtimeEntryReloadClaimed = true;
    lifecycleReloadPending = true;
    runtimeEntryReloadPromise = (async () => {
        const pending = recoveryPromise;
        if (pending)
            await pending;
        if (!本卡仍在前台()) return retireForCardChange();
        const frame = [...runtimeEntryHostDocument.querySelectorAll('iframe')].find(node => node.contentWindow === window);
        if (window === window.top || window.document !== runtimeEntryDocument || window.top.document !== runtimeEntryHostDocument
            || !frame || frame.contentDocument !== runtimeEntryDocument) {
            recordEvidence({ stage: 'actual-chat-change-iframe-reload-refused', code: 'CHAT_RELOAD_FRAME_OWNERSHIP_CHANGED' });
            return;
        }
        const cleanupErrors = retireInputInstallation(readMergedDeathRuntime());
        retireNativeBootstrapEntry();
        if (cleanupErrors.length) {
            installationState = 'reload-required';
            installationFailure = { code: 'CHAT_RELOAD_CLEANUP_FAILED', cleanupErrors };
            recordEvidence({ stage: 'actual-chat-change-iframe-reload-refused', ...installationFailure });
            return;
        }
        recordEvidence({ stage: 'actual-chat-change-iframe-retired-before-reload', oldChatId: runtimeEntryChatId, chatId: getContext().getCurrentChatId(), reason });
        if (!本卡仍在前台()) return retireForCardChange();
        window.location.reload();
        return incomplete('INPUT_LIFECYCLE_RELOAD_REQUESTED');
    })();
    return await runtimeEntryReloadPromise;
}
function retireForCardChange() {
    runtimeEntryReloadClaimed = true;
    lifecycleReloadPending = true;
    const rt = readMergedDeathRuntime();
    retireInputInstallation(rt);
    retireNativeBootstrapEntry();
    rt.ledger.dispose();
}
eventOn(chatChangedEvent, () => {
    if (!本卡仍在前台()) return retireForCardChange();
    if (getContext().getCurrentChatId() !== runtimeEntryChatId) {
        if (!runtimeEntryReloadClaimed)
            void reloadRuntimeEntryForLifecycleChange('different-chat').catch(error => recordEvidence({ stage: 'actual-chat-lifecycle-reload-failure', code: String(error.message) }));
        return;
    }
    void rebindInputLifecycleForChatChange().catch(error => recordEvidence({ stage: 'actual-chat-lifecycle-rebind-failure', code: String(error.message) }));
});
async function installInputLifecycle(rt, contract) {
    if (!lifecycleCurrent(rt))
        throw Error('INPUT_LIFECYCLE_INSTALLATION_OWNER_CHANGED');
    usesStandaloneMvu = useStandaloneMvuForLegacy(rt.context());
    installationStops.push(installNativePromptPreviewWait({host:window.top,getContext,owner:rt.ledger,manager:_thHost.builtin?.promptManager}));
    installationStops.push(providerModule.installNativePromptVariableCapture({owner:rt.ledger,getContext,host:window.top,readBoundary:()=>{
        const request=capture?.inspect();
        return request&&capture.isNativeSourceWindow(request.requestId)?providerBoundaries.get(request.requestId):null;
    }}));
    const marchPreparation = createIntegratedMarchPreparation({ owner: rt.ledger, getContext, schema: contract.schema, lodash: _,
        readText: () => { const input = window.top.document.querySelector('#send_textarea'); return input && typeof input.value === 'string' ? input.value : null; },
        revokeCommittedIntents: async () => notificationTickets ? notificationTickets.revokePrepared() : true });
    capture = installTimedInputCapture({ beforeCapture: marchPreparation, isReady: () => inputReady(rt), host: window.top, owner: rt.ledger, getContext, on: eventOn, onFirst: eventMakeFirst,
        pagehide: (fn) => { $(window).on('pagehide', fn); return () => $(window).off('pagehide', fn); },
        validateBase: (state) => ({ ok: contract.schema.safeParse(state).success }),
        moduleMode: true, validateWrite: makeSchemaWriteValidator(contract.schema, contract.isReadonlyPath, { moduleMode: true }), readMode: () => '普通MVU', resolveObservedSource: (key) => fixedMVU?.wiring.resolveObservedSource(key), onTerminal: ({ requestId, result, error }) => recordEvidence({ stage: error ? 'actual-terminal-settle-error' : 'actual-terminal-settle-return', requestId, result: result ?? { ok: false, code: error?.message }, requestRetired: capture.inspect() === null }) });
    notificationTickets = installNotificationTickets({ capture, owner: rt.ledger, getContext, getPage: () => window.top.document,
        on: eventOn, onFirst: eventMakeFirst, instanceId: rt.ledger.leaseId,
        pagehide: (fn) => { $(window).on('pagehide', fn); return () => $(window).off('pagehide', fn); },
        projection: createNotificationProjection(_), verifyMarchPreparation: marchPreparation.verifyCaptureProof,
        recalculateMarch: marchPreparation.readStorySegment,
        formatScene: state => {
            const kernel = createColdMechanicalKernel({ lodash: _, achievementView: getContext().chatMetadata.成就状态 });
            try { return kernel.formatStorySnapshot(state); }
            finally { kernel.retire(); }
        } });
    rt.register('签名照片通知已挂载', (scope, identity) => notificationTickets?.hasMountedPhoto(scope, identity) === true);
    rt.register('签名食用通知已挂载', (scope, identity) => notificationTickets?.hasMountedFood(scope, identity) === true);
    notificationConsumer = createNotificationConsumer({ getConsumerApi: () => rt.ledger.getConsumerApiV1(),
        tickets: notificationTickets, readSchemaContract: readMergedSchemaContract, digest });
    const timedCapture = capture;
    const currentPromptRequest = (requestId, scope) => capture === timedCapture && inputReady(rt)
        && timedCapture.matchesNativePromptScope(requestId, scope);
    ownListener(_thHost.tavern_events.GENERATION_AFTER_COMMANDS, async (type, options, dryRun, scope) => {
        const request = timedCapture.inspect();
        if (!request || !inputReady(rt) || dryRun || !['normal', 'regenerate', 'continue'].includes(type) || options?.quiet_prompt || options?.quietToLoud
            || !currentPromptRequest(request.requestId, scope))
            return;
        scope.onClose(() => {
            if (timedCapture.inspect()?.requestId === request.requestId) return;
            coldRequests.get(request.requestId)?.retire?.();
            coldRequests.delete(request.requestId);
            providerBoundaries.delete(request.requestId);
        });
        const opened = typeof rt.ledger.openColdRequest === 'function' ? await rt.ledger.openColdRequest({ timed: timedCapture })
            : incomplete('PUBLISHED_OWNER_COLD_GATEWAY_UNAVAILABLE');
        if (!currentPromptRequest(request.requestId, scope)) { opened.retire?.(); return; }
        recordEvidence({ stage: 'actual-gateway-request-open', gatewayRegistered: typeof rt.ledger.openColdRequest === 'function',
            proofContractFrozen: true, scope: 'owner-private-session; actual-provider-contract-pending' });
        coldRequests.set(request.requestId, opened);
        if (opened.ok) {
            const base = capture.inspect().base;
            const boundary = await providerModule.captureCommittedProviderBoundary({ owner: rt.ledger, getContext, host: window.top, requestId: request.requestId,
                baseTime: base.顶层.时间, baseDigest: 'sha256:' + digest(canonical(base)), base, digestState: (v) => 'sha256:' + digest(canonical(v)) });
            if (!currentPromptRequest(request.requestId, scope)) return;
            providerBoundaries.set(request.requestId, boundary);
            recordEvidence({ stage: 'actual-provider-committed-boundary-before-source', requestId: request.requestId });
        }
        recordEvidence({ stage: 'actual-cold-request-open-before-user-source', requestId: request.requestId, ok: opened.ok, code: opened.code });
        if (opened.ok && currentPromptRequest(request.requestId, scope)) {
            try {
                const notice = notificationTickets.prepareGeneration(type, options, dryRun, scope);
                recordEvidence({ stage: 'candidate-notification-ticket-after-real-capture', requestId: request.requestId, notice });
            } catch (error) {
                recordEvidence({ stage: 'actual-notification-ticket-failed', requestId: request.requestId, code: String(error?.message ?? error) });
            }
        }
    }, true);
    ownListener(_thHost.tavern_events.GENERATE_AFTER_DATA, async (_data, dryRun, scope) => {
        const request = timedCapture.inspect();
        if (dryRun || !request || !currentPromptRequest(request.requestId, scope)) return;
        const boundary = providerBoundaries.get(request.requestId);
        if (!boundary || manualRerolls.has(request.requestId)) return;
        const current = () => currentPromptRequest(request.requestId, scope);
        try {
            const confirmed = await providerModule.refreshCommittedProviderBoundary({ owner: rt.ledger, getContext, host: window.top,
                committedBoundary: boundary, requestId: request.requestId, isCurrent: current });
            if (!current() || providerBoundaries.get(request.requestId) !== boundary) throw Error('NATIVE_PROMPT_BOUNDARY_REQUEST_EXPIRED');
            providerBoundaries.set(request.requestId, confirmed);
            recordEvidence({ stage: 'actual-provider-boundary-after-native-prompt', requestId: request.requestId,
                receipt: providerModule.readCommittedProviderBoundaryRefresh(boundary) });
        } catch (error) {
            recordEvidence({ stage: 'actual-provider-boundary-after-native-prompt-failed', requestId: request.requestId,
                receipt: providerModule.readCommittedProviderBoundaryRefresh(boundary), code: String(error?.message ?? error) });
            if (providerBoundaries.get(request.requestId) === boundary) providerBoundaries.delete(request.requestId);
        }
    }, true);
    moduleScopes = createModuleRuleScopes({ host: window.top, getContext, owner: rt.ledger, timed: capture, onFirst: eventMakeFirst,
        substituteMacros: text => _thHost.substitudeMacros(text), pagehide: fn => { $(window).on('pagehide', fn); return () => $(window).off('pagehide', fn); } });
    async function consumeJoint({ terminal, endpoint, cold: requestEvidence, validation: initialValidation, providerJournal }) {
        const ctx = getContext(), variable = ctx.chat[terminal.sourceLease.index].variables[terminal.sourceLease.swipeId ?? 0];
        const before = capture.inspect();
        try {
            const result = await (async (terminal) => {
                if (!before?.mvuDone)
                    return incomplete('ACTUAL_INPUT_CHANNEL_NOT_FINISHED');
                const ctx = rt.context(), lease = terminal.sourceLease, binding = terminal.bindSource(before.input.轮末时间);
                const schedule = ctx.chatMetadata.死亡回归存档?.随机排期?.current;
                if (!validPlan(schedule))
                    return incomplete('OPENING_SCHEDULE_NOT_COMMITTED_IN_GENESIS');
                // Validate accepted input before executing cold; archive location is certified from the actual independent route afterwards.
                let validation = terminal.validate({ ...binding, targets: [] });
                if (!validation.ok) {
                    if (validation.code === 'LOCATION_UNPROVEN')
                        return incomplete('ACTUAL_LOCATION_PROVIDER_NOT_BOUND', { actualCode: validation.code, detail: validation.detail });
                    return { ok: false, code: validation.code, detail: validation.detail };
                }
                const shadow = contract.readShadow();
                if (!shadow?.stat_data)
                    return incomplete('ACTUAL_SCHEMA_SHADOW_NOT_AVAILABLE');
                if (!requestEvidence?.ok)
                    return incomplete('ACTUAL_ROUND_EVIDENCE_OPEN_FAILED', { actualCode: requestEvidence?.code });
                {
                    const validateState = (state) => { const parsed = contract.schema.safeParse(state); return parsed.success ? { ok: true, normalized: canonical(parsed.data) !== canonical(state), state: parsed.data } : { ok: false }; };
                    const bound = requestEvidence.bindProviderJournal(providerJournal);
                    if (!bound.ok)
                        return bound;
                    recordEvidence({ stage: 'actual-cold-endpoint', requestId: before.requestId, result: endpoint });
                    const dead = endpoint.kind === 'death-truncation';
                    const deathGate = dead ? requestEvidence.verifyDeathTruncation(endpoint) : null;
                    const horizon = schedulerHorizon(endpoint, validation.plan, deathGate);
                    recordEvidence({ stage: 'actual-death-truncation-handoff', gate: deathGate, time: endpoint.time, dead, horizon });
                    if (!horizon.ok)
                        return horizon;
                    if (!endpoint.ok)
                        return endpoint;
                    if (!dead && endpoint.endpointProduced !== true)
                        return incomplete('ACTUAL_ENDPOINT_RECORD_NOT_PRODUCED');
                    const endpointState = endpoint.preparedState ?? endpoint.state;
                    const endpointInvariant = structuredClone(endpointState);
                    const current = () => rt.isAlive() && terminal.isCurrent() && rt.ledger.checkSourceLease(lease);
                    const commitDeath = async (commits) => {
                        if (!current() || requestEvidence.verifyDeathTruncation(endpoint).confirmed !== true)
                            return incomplete('DEATH_GATE_CHANGED_BEFORE_SAVE');
                        const state = deathStateWithCommittedCheckpointLeaves({ endpoint, commits, liveState: variable.stat_data });
                        const 需确认 = Number.isFinite(state.主角?.健康) && state.主角.健康 <= 0;
                        const 已确认 = !需确认 || 本楼已确认死亡(ctx.chat[lease.index], lease.index, before.deathReport ? [before.deathReport] : before.normalizationObservations);
                        if (需确认) {
                            const 派 = state.顶层._派生;
                            for (const e of 派.$剧情通知?.事件 || []) {
                                if (e.类型 === '缓慢死亡' && e.线 === 派.时间线状态?.当前序号 && e.聊天 === ctx.getCurrentChatId()) {
                                    if (已确认) e.类型 = '已确认死亡';
                                    e.已交付 = 已确认;
                                }
                            }
                        }
                        if(!已确认){
                            const committed=await rt.ledger.commitEndpoint({sourceLease:lease,state});
                            return committed?.ok===true?{...committed,code:'SLOW_DEATH_AWAITING_NARRATIVE',awaitingNarrative:true,returnAllowed:false,followupStopped:true,commits}:committed;
                        }
                        const result = await rt.ledger.commitEndpoint({ sourceLease: lease, state });
                        return result?.ok === true
                            ? { ...result, code: 'DEATH_RETURN_PENDING_SEND', commits, deathTime: endpoint.time, followupStopped: true }
                            : result;
                    };
                     const due = horizon.endTime !== null && schedule.targetTime <= horizon.endTime;
                     if (dead && !due)
                        return await commitDeath([]);
                    const publishEndpoint = async () => {
                        const state = endpointState;
                        const committed = await rt.ledger.commitEndpoint({ sourceLease: lease, state });
                        const finalCtx = rt.context(), signed = rt.ledger.acquireSourceLease(lease.index);
                        const live = finalCtx.chat[lease.index]?.variables?.[lease.swipeId ?? 0]?.stat_data, currentState = finalCtx.chatMetadata.deathReturnLedger?.currentState;
                        const matched = committed?.ok === true && committed.confirmed === true && committed.layer === 'server-readback'
                            && rt.ledger.checkSourceLease(lease) && signed.committed && signed.uid === lease.uid && currentState?.sourceUid === lease.uid
                            && canonical(live) === canonical(state) && currentState.stateRevision === 'sha256:' + digest(canonical(live));
                        recordEvidence({ stage: 'actual-no-due-endpoint-publication-check', matched, receipt: committed, sourceUid: signed.uid });
                        return committed?.ok === true && !matched ? incomplete('NO_DUE_ENDPOINT_PUBLICATION_UNPROVEN') : committed;
                    };
                    const longJump = !dead && endpoint.jumpConsumption?.kind === 'jump-consumed-intent-target'
                        && isLongJumpSpan(validation.plan.baseTime, endpoint.time);
                    if (!dead && !due && !longJump)
                        return await publishEndpoint();
                    const batch = await requestEvidence.certifyScheduledTargets({ lodash: _, validateState });
                    recordEvidence({ stage: 'actual-same-session-scheduled-certification', requestId: before.requestId, ok: batch.ok, code: batch.code, count: batch.samples?.length });
                    if (batch.code === 'DEATH_FIRST' && dead)
                        return await commitDeath([]);
                    if (!batch.ok && longJump && !due && batch.reservationAttempted === false && current())
                        return await publishEndpoint();
                    if (!batch.ok)
                        return batch;
                    if (batch.code === 'DUEL_DEFERRED')
                        return batch;
                    const scheduledEndpoint = structuredClone(endpointState);
                    const accepted = await rt.scheduleBatch(variable, scheduledEndpoint, batch, { 来源在任: current });
                    recordEvidence({ stage: 'actual-atomic-schedule-save-GET-owner-accept', accepted });
                    if (!accepted.ok)
                        return accepted;
                    const commits = accepted.archiveIds.map((archiveId) => ({ archiveId, committed: true, batchId: ctx.chatMetadata.deathReturnLedger.receipt.batchId }));
                    if (dead)
                        return await commitDeath(commits);
                    const live = ctx.chat[lease.index].variables[lease.swipeId ?? 0].stat_data;
                    const expectedEndpoint = structuredClone(endpointInvariant);
                    expectedEndpoint.角色.登场人物卡片 = structuredClone(scheduledEndpoint.角色.登场人物卡片);
                    const matched = rt.ledger.checkSourceLease(lease) && endpointOutsideCheckpointFields(live) === endpointOutsideCheckpointFields(expectedEndpoint);
                    recordEvidence({ stage: 'actual-final-due-endpoint-publication-check', matched, sourceUid: lease.uid });
                    return matched ? { ...accepted, commits, atomic: true } : incomplete('FINAL_DUE_ENDPOINT_SOURCE_PUBLICATION_UNPROVEN', { commits });
                }
            })(terminal);
            // The ordinary endpoint is committed before consumption; the timed capture still owns this request.
            // An intentional death return has retired that source and cannot consume its old notification ticket.
            const startPhoto = () => {
                try {
                    const lease = terminal.sourceLease, message = getContext().chat[lease.index];
                    if (rt.isAlive() && rt.ledger.checkSourceLease(lease) && message?.variables?.[lease.swipeId ?? 0]?.stat_data?.顶层?._派生?.拍照请求)
                        rt.bridge('启动已提交拍照V1')?.(lease.index, message, lease.swipeId ?? 0);
                } catch (error) {
                    console.warn('[小手机] 已提交拍照调度失败', error);
                }
            };
            if (result?.awaitingNarrative) return result;
            if (result?.ok === true && result.code !== 'DEATH_RETURN_PENDING_SEND' && notificationConsumer) {
                let notification;
                try {
                    notification = await notificationConsumer.consume();
                }
                catch (error) {
                    // The mechanical endpoint has already committed. An exception does not prove notification absence.
                    notification = { status: 'unknown', committed: false, reason: 'notification-consumption-unconfirmed', error: String(error?.message || error) };
                }
                recordEvidence({ stage: 'actual-notification-consumption-after-endpoint-commit', requestId: before?.requestId, notification });
                startPhoto();
                return { ...result, notification, ...(notification?.committed === true || notification?.status === 'not-needed' ? {} : { partial: true }) };
            }
            if (result?.ok === true && result.code !== 'DEATH_RETURN_PENDING_SEND') startPhoto();
            recordEvidence({ stage: 'actual-consumer-return-before-terminal-retirement', requestId: before?.requestId, result });
            return result;
        }
        catch (error) {
            // A real return appends a mechanical row and intentionally retires the old
            // assistant lease. Confirm that exact owner transaction again after capture
            // retires; an arbitrary expired request cannot use this path.
            const result = { ok: false, code: error.message };
            recordEvidence({ stage: 'actual-terminal-settle-error', requestId: before?.requestId, result, requestRetired: capture.inspect() === null });
            return result;
        }
        finally {
            if (before?.requestId) {
                coldRequests.get(before.requestId)?.retire?.();
                coldRequests.delete(before.requestId);
                providerBoundaries.delete(before.requestId);
            }
        }
    }
    const stopSettlement = rt.register('死亡回归定时结算入口V1', (variable, oldVariable) => {
        if (!capture?.inspect() && getContext().chat.at(-1)?.is_user === true)
            return;
        if (!fixedMVU?.current())
            throw Error('FIXED_MVU_NOT_INSTALLED');
        fixedMVU.wiring.registerTerminalIntent(variable, oldVariable);
    });
    installationStops.push(stopSettlement);
    const validateState = (state) => { const parsed = contract.schema.safeParse(state); return parsed.success ? { ok: true, state: parsed.data } : { ok: false }; };
    rt.ledger.configureReplayDependencies({ lodash: _, validateState });
    const manualRerolls = new Map();
    const prepareFirstManualRecovery = async index => {
        if (!inputReady(rt) || capture.inspect()) throw Error('FIRST_MANUAL_OWNER_NOT_READY');
        const capability = await rt.ledger.beginFirstManualRecoveryV1(index,{acquireSource:true});
        let requestId = null;
        const cleanup = () => {
            if (requestId) {
                capture.finish(requestId); coldRequests.get(requestId)?.retire?.();
                coldRequests.delete(requestId); providerBoundaries.delete(requestId); manualRerolls.delete(requestId);
            }
            return rt.ledger.closeFirstManualRecoveryV1(capability);
        };
        try {
            const view = rt.ledger.readFirstManualRecoveryV1(capability);
            const request = capture.beginFirstManualRecovery(capability); requestId = request.requestId;
            manualRerolls.set(requestId, capability);
            const opened = await rt.ledger.openColdRequest({ timed: capture }); coldRequests.set(requestId, opened);
            if (!opened?.ok || !view.current()) throw Error(opened?.reason ?? opened?.code ?? 'FIRST_MANUAL_COLD_REQUEST_UNAVAILABLE');
            const base = capture.inspect().base;
            const boundary = await providerModule.captureCommittedProviderBoundary({owner:rt.ledger,getContext,host:window.top,
                requestId,baseTime:base.顶层.时间,baseDigest:'sha256:'+digest(canonical(base)),base,
                digestState:value=>'sha256:'+digest(canonical(value)),firstManualCapability:capability});
            providerBoundaries.set(requestId,boundary);
            if (!view.current() || !capture.current()) throw Error('FIRST_MANUAL_SCENE_SOURCE_CHANGED');
            return Object.freeze({firstRecovery:true,current:view.current,complete:async()=>cleanup(),abort:async()=>cleanup()});
        } catch(error) { cleanup(); throw error; }
    };
    const prepareCommittedReroll = async index => {
        if (!inputReady(rt) || typeof rt.ledger.beginCommittedManualRerollV1 !== 'function')
            throw Error('COMMITTED_MANUAL_OWNER_NOT_READY');
        const capability = await rt.ledger.beginCommittedManualRerollV1(index);
        let requestId = null;
        const cleanup = () => {
            if (!requestId) return;
            capture.finish(requestId);
            coldRequests.get(requestId)?.retire?.(); coldRequests.delete(requestId); providerBoundaries.delete(requestId); manualRerolls.delete(requestId);
        };
        try {
            const view = rt.ledger.readCommittedManualRerollV1(capability);
            const request = capture.beginManualReparse(capability);
            requestId = request.requestId;
            manualRerolls.set(requestId, capability);
            const opened = await rt.ledger.openColdRequest({ timed: capture });
            coldRequests.set(requestId, opened);
            if (!opened?.ok || !view.current()) throw Error(opened?.reason ?? opened?.code ?? 'MANUAL_COLD_REQUEST_UNAVAILABLE');
            const base = capture.inspect().base;
            const boundary = await providerModule.captureCommittedProviderBoundary({ owner: rt.ledger, getContext, host: window.top,
                requestId, baseTime: base.顶层.时间, baseDigest: 'sha256:' + digest(canonical(base)), base,
                digestState: value => 'sha256:' + digest(canonical(value)), manualCapability: capability });
            providerBoundaries.set(requestId, boundary);
            if (!view.current() || !capture.current()) throw Error('MANUAL_SCENE_SOURCE_CHANGED');
            return Object.freeze({ current: view.current,
                complete: async () => { const result = await rt.ledger.completeCommittedManualRerollV1(capability); if (result?.ok) cleanup(); return result; },
                abort: async () => { cleanup(); return await rt.ledger.abortCommittedManualRerollV1(capability); } });
        } catch (error) {
            cleanup();
            const restored = await rt.ledger.abortCommittedManualRerollV1(capability);
            if (restored?.ok !== true) throw Error('MANUAL_PREPARATION_RESTORE_UNCONFIRMED:' + (restored?.reason ?? restored?.code ?? 'unknown'));
            throw error;
        }
    };
    const sourceShas = { phone: SOURCE_VERSIONS.providers.phoneSourceSha, achievement: SOURCE_VERSIONS.providers.achievementSourceSha };
    const resolveOptions = ({ sourceLease }) => {
        const request = capture.inspect();
        if (!request || !providerBoundaries.has(request.requestId))
            throw Error('JOINT_PROVIDER_BOUNDARY_REQUIRED');
        return { owner: rt.ledger, getContext, host: window.top, rootWindow: window.parent, resolveBridge: rt.bridge, providerModule, timed: capture,
            binding: { requestId: request.requestId, baseTime: request.base.顶层.时间, source: { uid: sourceLease.uid, revision: sourceLease.revision, swipeId: sourceLease.swipeId }, baseDigest: 'sha256:' + digest(canonical(request.base)) },
            committedBoundary: providerBoundaries.get(request.requestId), deferEndpoint: true, sourceShas,
            request: { requestId: request.requestId, providers: { phoneSourceSha: sourceShas.phone, achievementSourceSha: sourceShas.achievement, requiredEvents: manualRerolls.has(request.requestId) ? ['mvu'] : ['mvu', 'message'] } },
            digestState: (v) => 'sha256:' + digest(canonical(v)), digestMetadata: (v) => 'sha256:' + digest(canonical(v)), gameTimeSchema: GameTime, validateState,
            validateProviderWrite: (provider, write, sourceId) => {
                const [root, group, key, field] = write.path;
                const top = root === '顶层' && (group === '小手机' || group === '_派生' &&
                    (['加成聚合', '状态栏成就列表', '已解锁成就列表', '未解锁成就列表'].includes(key) ||
                        provider === 'phone' && ['手机账本待提交', '第三API回执', '第三API请求', '主角目击记录'].includes(key)));
                const witness = provider === 'phone' && (root === '角色' && ['重要角色', '路人角色'].includes(group) &&
                    ['角色状态目击', '角色目击物品'].includes(field) || root === '敌人' &&
                    (group === '人类敌人' && field === '敌人目击物品' || group === '人类敌人档案' && field === '已目击物品快照'));
                return { ok: sourceId === 'sha256:' + sourceShas[provider] && (top || witness) };
            } };
    };
    const resolveEndpoint = async ({ requestId, terminal }) => {
        const request = capture.inspect(), binding = terminal.bindSource(request.input.轮末时间), validation = terminal.validate({ ...binding, targets: [] });
        if (!validation.ok)
            throw Error('JOINT_ENDPOINT_INPUT_REJECTED:' + validation.code);
        const sourceCapture = capture, sourceScopes = moduleScopes;
        recordModuleSourceInput(rt.ledger, validation.plan, () => capture === sourceCapture && sourceCapture.current()
            && sourceCapture.inspect()?.requestId === requestId && moduleScopes === sourceScopes && sourceScopes.currentParse(requestId));
        const cold = coldRequests.get(requestId);
        if (!cold?.ok)
            throw Error('JOINT_COLD_REQUEST_REQUIRED');
        const endpoint = await cold.computeEndpoint({ targets: [], lodash: _, validateState, mode: 'auto' });
        recordEvidence({ stage: 'actual-fixed-MVU-cold-endpoint', requestId, endpoint });
        return { timed: capture, schema: contract, cold, endpoint, validation };
    };
    const attachInputTail = () => {
        if (capture?.inspect())
            return;
        const result = rt.ledger.attachInputSentTail({ onLast: eventMakeLast, afterSignSent: async (index) => {
            const request = capture?.inspect();
            if (!request || !capture.isNativeUserSourceWindow(request.requestId, index))
                return;
            // The native user row is now signed and read back. The provider prefix
            // must include it before the assistant birth, while the round base stays fixed.
            providerBoundaries.delete(request.requestId);
            const boundary = await providerModule.captureCommittedProviderBoundary({ owner: rt.ledger, getContext, host: window.top, requestId: request.requestId,
                baseTime: request.base.顶层.时间, baseDigest: 'sha256:' + digest(canonical(request.base)), base: request.base, digestState: (v) => 'sha256:' + digest(canonical(v)) });
            if (capture?.inspect()?.requestId !== request.requestId || !capture.isNativeUserSourceWindow(request.requestId, index))
                throw Error('CONFIRMED_USER_PROVIDER_BOUNDARY_EXPIRED');
            providerBoundaries.set(request.requestId, boundary);
            recordEvidence({ stage: 'actual-provider-committed-boundary-after-native-user-signature', requestId: request.requestId, index });
        } });
        recordEvidence({ stage: 'actual-input-sent-tail-installation', result });
    };
    const hide = () => retireInputInstallation(rt);
    $(window).on('pagehide', hide);
    installationStops.push(() => $(window).off('pagehide', hide));
    if (usesStandaloneMvu) {
        recordEvidence({ stage: 'actual-native-MVU-retained-for-legacy' });
        return;
    }
    ownListener('generation_started', attachInputTail);
    ownListener('mag_variable_initialized', attachInputTail);
    ownListener('mag_variable_update_ended', attachInputTail, true);
    mvuInstallation = installFixedMVU({ providerModule, runtimeWindow: window, rootWindow: window.parent,
        dispatchOptions: { owner: rt.ledger, getContext, onFirst: eventMakeFirst, onLast: eventMakeLast, timed: capture, resolveOptions, resolveEndpoint, consumeEndpoint: consumeJoint, prepareCommittedReroll, prepareFirstManualRecovery, moduleScopes } })
        .then((installed) => { fixedMVU = installed; recordEvidence({ stage: 'actual-fixed-MVU-installation', scope: installed.scope, sourceSha: installed.sourceSha, transportSha: installed.transportSha }); return installed; }, (error) => {
        recordEvidence({ stage: 'actual-fixed-MVU-installation-failed', code: String(error.message) });
        throw error;
    });
    mvuInstallation.catch((error) => console.error('[死亡回归] 固定MVU加载失败', error));
    await mvuInstallation;
    if (!lifecycleCurrent(rt))
        throw Error('INPUT_LIFECYCLE_INSTALLATION_OWNER_CHANGED');
    attachInputTail();
    recordEvidence({ stage: 'actual-complete-input-lifecycle-installation', installed: true });
}
