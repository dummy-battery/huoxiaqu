// Some native-MVU chats signed the opening only. Their later native turns have no replay journal.
export function nativeOpeningHistory(ctx, { requireTurn = false } = {}) {
    const md = ctx?.chatMetadata, ledger = md?.deathReturnLedger, records = ledger?.records, chat = ctx?.chat;
    if (ledger?.genesis?.kind !== 'new-opening-confirmation' || ledger.pendingNarrative || md.死亡回归存档?.随机排期?.pending
        || !Array.isArray(records) || !records.length || !Array.isArray(chat) || records.length > chat.length) return false;
    if (!records.every((record, i) => record.uid === chat[i]?.extra?.deathReturnPrompt?.uid && !record.isUser
        && (record.kind === 'checkpoint' || record.kind === 'ordinary' && chat[i]?.extra?.开局开场白 === true))) return false;
    const tail = chat.slice(records.length);
    if (!tail.length) return !requireTurn && chat.at(-1)?.extra?.开局开场白 === true
        && records.at(-1).uid === ledger.frontierUid && ledger.receipt?.confirmed === true
        && ledger.receipt.layer === 'server-readback';
    return tail.some(message => message.is_user) && tail.every(message => !message.extra?.deathReturnPrompt);
}

export function 原生回归路径(ctx, page) {
    if (!ctx?.chatMetadata?.deathReturnLedger) return true;
    const handoff = page?.documentElement?.[Symbol.for('death-return-native-entry.ready.v1')];
    return handoff?.page === page && handoff?.mode === 'native-mvu' && handoff.current?.() === true;
}

export function nativeTurnsAfterOpening(ctx) { return nativeOpeningHistory(ctx, {requireTurn:true}); }
