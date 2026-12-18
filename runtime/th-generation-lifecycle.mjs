const KEY = Symbol.for('death-return-th-generation-lifecycle.v1');
const validId = id => typeof id === 'string' && id.length > 0;
export function getTHGenerationLifecycle(host) {
  const page = host?.document, element = page?.documentElement;
  if (!element) throw Error('TH_GENERATION_DOCUMENT_REQUIRED');
  const previous = element[KEY];
  if (previous) {
    if (previous.version !== 1 || typeof previous.begin !== 'function' || typeof previous.read !== 'function' || typeof previous.subscribe !== 'function')
      throw Error('TH_GENERATION_LIFECYCLE_CONFLICT');
    return previous;
  }
  const attempts = new Map(), subscribers = new Set();
  const bridge = Object.freeze({ version: 1,
    begin({ generationId, getContext, allowNativeGeneration = false }) {
      if (!validId(generationId) || typeof getContext !== 'function' || host.document !== page || attempts.has(generationId))
        throw Error('TH_GENERATION_ATTEMPT_UNPROVEN');
      const ctx = getContext(), chatId = ctx?.getCurrentChatId?.();
      if (!ctx || !Array.isArray(ctx.chat) || !ctx.chatMetadata || !chatId) throw Error('TH_GENERATION_CHAT_REQUIRED');
      const attempt = Object.freeze({ generationId, page, chat: ctx.chat, metadata: ctx.chatMetadata, chatId, allowNativeGeneration: allowNativeGeneration === true });
      attempts.set(generationId, attempt);
      let settled = false;
      return Object.freeze({ settle() {
        if (settled) return false;
        settled = true;
        if (attempts.get(generationId) === attempt) attempts.delete(generationId);
        for (const listener of [...subscribers]) { try { listener(attempt); } catch {} }
        return true;
      } });
    },
    read: generationId => attempts.get(generationId) ?? null,
    subscribe(listener) {
      if (typeof listener !== 'function') throw Error('TH_GENERATION_LISTENER_REQUIRED');
      subscribers.add(listener); return () => subscribers.delete(listener);
    }
  });
  Object.defineProperty(element, KEY, { value: bridge, configurable: true });
  return bridge;
}
export function createTHGenerationBackgrounds({ getPage, getContext, on, onFirst, onStart }) {
  const host = Object.defineProperty({}, 'document', { get: getPage });
  const bridge = getTHGenerationLifecycle(host), active = new Map(), stops = [];
  let disposed = false;
  const stop = handle => typeof handle === 'function' ? handle : () => handle.stop();
  try {
    stops.push(bridge.subscribe(attempt => {
      if (!disposed && active.get(attempt.generationId) === attempt) active.delete(attempt.generationId);
    }));
    stops.push(stop(onFirst('js_generation_started', generationId => {
      if (disposed || !validId(generationId)) return;
      const attempt = bridge.read(generationId);
      if (attempt?.allowNativeGeneration) return;
      const ctx = getContext();
      active.set(generationId, attempt ?? Object.freeze({ generationId, page: getPage(), chat: ctx.chat, metadata: ctx.chatMetadata, chatId: ctx.getCurrentChatId() }));
      onStart?.(generationId);
    })));
    stops.push(stop(on('js_generation_ended', (_text, generationId) => { if (!disposed && validId(generationId)) active.delete(generationId); })));
  } catch (error) { for (const off of stops.reverse()) off(); throw error; }
  return Object.freeze({ get size() { return active.size; }, dispose() {
    if (disposed) return;
    disposed = true;
    for (const off of stops.reverse()) off();
    active.clear();
  } });
}
