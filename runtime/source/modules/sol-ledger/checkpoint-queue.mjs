export const CHECKPOINT_CAPACITY = 7;
export const LEGACY_CHECKPOINT_CAPACITY = 3;

export function isLongJumpSpan(startTime, endTime) {
    const clock = time => typeof time === 'string' ? Date.parse(time.replace(' ', 'T') + 'Z') : NaN;
    return clock(endTime) - clock(startTime) >= 24 * 60 * 60 * 1000;
}

export function isCheckpointQueue(queue) {
    return Array.isArray(queue) && (queue.length === CHECKPOINT_CAPACITY || queue.length === LEGACY_CHECKPOINT_CAPACITY);
}

export function checkpointQueue(entries = []) {
    return Array.from({length: CHECKPOINT_CAPACITY}, (_, index) => entries[index] ?? null);
}

export function retainReturnedCheckpointNumbers(system, numbers = system.已回溯存档) {
    if (!Array.isArray(numbers)) return;
    const retained = new Set(system.检查点队列.filter(Boolean).map(checkpoint => checkpoint.存档楼层号));
    system.已回溯存档 = [...new Set(numbers.filter(number => retained.has(number)))];
}
