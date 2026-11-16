let bindings = null;

export function installNativePrewaitHost(nextBindings) {
    if (!nextBindings || typeof nextBindings !== 'object') throw Error('NATIVE_PREWAIT_HOST_BINDINGS_ARGUMENT');
    const required = ['getChat', 'getMetadata', 'getCharacterId', 'getCharacters', 'getCharacterName', 'getChatId', 'getSelectedGroup', 'getGroups'];
    if (required.some(key => typeof nextBindings[key] !== 'function')) throw Error('NATIVE_PREWAIT_HOST_BINDINGS_INCOMPLETE');
    bindings = Object.freeze({ ...nextBindings });
}

function readBindings() {
    if (!bindings) throw Error('NATIVE_PREWAIT_HOST_BINDINGS_UNAVAILABLE');
    return bindings;
}

export function readNativePrewaitInput() { return String($('#send_textarea').val()); }
export function nativePrewaitRequest(type, route, signal, dryRun = false, original = {}) {
    const state = readBindings();
    return { type, route, signal, dryRun, automatic: original.automatic === true, byAutoMode: original.byAutoMode === true,
        readInput: readNativePrewaitInput, readScope: () => {
        const input = document.querySelector('#send_textarea'), files = document.querySelector('#file_form_input');
        const chat = state.getChat(), chatMetadata = state.getMetadata(), characterId = state.getCharacterId(), characters = state.getCharacters();
        const selectedGroup = state.getSelectedGroup(), groups = state.getGroups();
        const message = original.options?.message ?? chat[chat.length - 1];
        let messageIndex;
        if (message) messageIndex = chat.indexOf(message);
        const targetIndex = route === 'swipe'
            ? Number(original.options?.forceMesId ?? original.event?.currentTarget?.closest('.mes')?.getAttribute('mesid') ?? messageIndex ?? chat.length - 1)
            : chat.length - 1;
        const targetMessage = chat[targetIndex];
        return { chat, metadata: chatMetadata, chatId: state.getChatId(), group: selectedGroup,
            character: characterId ?? null, avatar: characters[characterId]?.avatar ?? null, characterName: state.getCharacterName(), page: document,
            inputElement: input, selectionStart: input?.selectionStart, selectionEnd: input?.selectionEnd,
            fileElement: files, files: Array.from(files?.files ?? []), targetIndex, targetMessage,
            targetSwipe: targetMessage?.swipe_id ?? null, direction: original.direction,
            source: original.options?.source, forceSwipeId: original.options?.forceSwipeId,
            groupMembers: selectedGroup ? (groups.find(g => g.id === selectedGroup)?.members ?? []).map(avatar => ({character: characters.findIndex(c => c.avatar === avatar), avatar})) : [] };
    } };
}
