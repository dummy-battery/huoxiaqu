const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
const types = ['重要角色', '路人角色', '人类敌人'];
const cardPattern = /^[CB](?:\d+|X)H(?:[0-9a-z]{1,8}|X)F(?:\d+|X)P(?:\d+|X)N\d{1,4}$/;
const witnessPath = ['顶层', '_派生', '主角目击记录'];
const cardPath = ['角色', '登场人物卡片'];
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => object(value) && Object.hasOwn(value, key);
const integer = value => typeof value === 'string' && /^\d+$/u.test(value.trim()) ? integer(Number(value)) : typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
const positive = value => { const n = integer(value); return n !== null && n > 0 ? n : null; };
const gameTime = value => {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/u);
  if (!match) return null;
  const a = match.slice(1).map(x => Number(x || 0)), time = Date.UTC(a[0], a[1] - 1, a[2], a[3], a[4], a[5]), date = new Date(time);
  return date.getUTCFullYear() === a[0] && date.getUTCMonth() + 1 === a[1] && date.getUTCDate() === a[2] && date.getUTCHours() === a[3] && date.getUTCMinutes() === a[4] && date.getUTCSeconds() === a[5] ? time : null;
};
const canonical = value => Array.isArray(value) ? '[' + value.map(canonical).join(',') + ']' : object(value) ? '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}' : JSON.stringify(value);
const get = (value, path) => { for (const key of path) { if (!value || typeof value !== 'object' || !Object.hasOwn(value, key)) return undefined; value = value[key]; } return value; };
const signature = text => {
  if (typeof text !== 'string' || !text.length) return '';
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return text.length + '-' + hash.toString(36);
};
const recordSignature = row => object(row) ? signature(JSON.stringify([row.对象, row.名称, row.值, row.时间, row.来源, row.置信度, row.证据时间线序号, row.证据记录时刻])) : '';
const businessSignature = row => object(row) ? JSON.stringify([row.对象, row.名称, row.值, row.时间, row.来源, row.置信度]) : canonical(row);
const cardSignature = row => object(row) ? JSON.stringify([row.NPC识别名, row.简要信息, row.登场时间]) : canonical(row);
const cardInput = row => object(row) && typeof row.NPC识别名 === 'string' && row.NPC识别名 && typeof row.简要信息 === 'string' && typeof row.登场时间 === 'string';
const platformText = text => {
  let result = text;
  if (!result.includes('<StatusPlaceHolderImpl/>')) result += '\n\n<StatusPlaceHolderImpl/>';
  return result.includes('<status_current_variable>') ? result.replaceAll(/<(status_current_variable)>(?:(?!<\1>).)*<\/\1?>/gis, '') : result;
};
function added(before, after, stamp) {
  if (!Array.isArray(after)) return [];
  const remaining = new Map();
  for (const row of Array.isArray(before) ? before : []) { const key = stamp(row); remaining.set(key, (remaining.get(key) ?? 0) + 1); }
  return after.filter(row => { const key = stamp(row), count = remaining.get(key) ?? 0; if (!count) return true; remaining.set(key, count - 1); return false; });
}
function put(root, path, value) {
  let at = root;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (!at[key] || typeof at[key] !== 'object') at[key] = /^(0|[1-9]\d*)$/u.test(path[i + 1]) ? [] : {};
    at = at[key];
  }
  at[path.at(-1)] = structuredClone(value);
}
function target(state, type, key, identity) {
  if (!types.includes(type) || typeof key !== 'string' || !key || forbidden.has(key)) return null;
  if (type === '人类敌人') {
    const active = state?.敌人?.人类敌人, archive = state?.敌人?.人类敌人档案;
    return identity === key && (own(active, key) || own(archive, key)) ? { identity, value: own(active, key) ? active[key] : archive[key] } : null;
  }
  const table = state?.角色?.[type], cards = state?.角色?.登场人物卡片;
  if (!own(table, key) || !object(table[key]) || !Array.isArray(cards) || typeof identity !== 'string' || !cardPattern.test(identity)) return null;
  const names = cards.filter(row => row?.NPC识别名 === key), ids = cards.filter(row => row?._身份 === identity);
  const other = type === '重要角色' ? '路人角色' : '重要角色';
  return names.length === 1 && ids.length === 1 && names[0] === ids[0] && !own(state?.角色?.[other], key) ? { identity, value: table[key] } : null;
}
function parsedContact(row) {
  if (!object(row) || row.对象 !== '人物接触' || typeof row.值 !== 'string') return null;
  try { const value = JSON.parse(row.值); return object(value) ? value : null; } catch { return null; }
}
function sameRecord(input, actual, resolved) {
  if (!object(actual) || ['对象', '名称', '时间', '来源', '置信度'].some(key => actual[key] !== input[key])) return false;
  const value = parsedContact(actual);
  if (!value) return false;
  const expected = { ...resolved };
  if (!own(value, '身份') && !own(parsedContact(input), '身份')) delete expected.身份;
  return canonical(value) === canonical(expected);
}
function presentRecord(input, actual) {
  if (!object(actual) || ['对象', '名称', '时间', '来源', '置信度'].some(key => actual[key] !== input[key])) return false;
  if (actual.值 === input.值) return true;
  const expected = parsedContact(input), value = parsedContact(actual);
  if (!expected || !value || own(expected, '身份')) return false;
  const rest = { ...value }; delete rest.身份;
  return canonical(rest) === canonical(expected);
}
function inputProofs(plan, stateTime) {
  const working = structuredClone(plan.base), cards = [], contacts = [], entities = new Map();
  let skippedEvents = 0;
  for (const event of plan.events) {
    const path = event?.entry?.路径, time = gameTime(event?.time);
    if (!Array.isArray(path) || !path.length || path.some(key => typeof key !== 'string' || !key || forbidden.has(key)) || !object(event.entry) || !Object.hasOwn(event.entry, '值') || time === null) throw Error('MODULE_CONTACT_PLAN_INVALID');
    if (time > stateTime) { skippedEvents++; continue; }
    const oldCards = structuredClone(get(working, cardPath)), oldContacts = structuredClone(get(working, witnessPath)), oldEntities = {};
    for (const type of ['重要角色', '路人角色']) oldEntities[type] = new Set(Object.keys(working?.角色?.[type] ?? {}));
    put(working, path, event.entry.值);
    for (const row of added(oldCards, get(working, cardPath), cardSignature)) cards.push(structuredClone(row));
    for (const row of added(oldContacts, get(working, witnessPath), businessSignature)) contacts.push({ row: structuredClone(row), eventId: event.id, time });
    for (const type of ['重要角色', '路人角色']) for (const [key, value] of Object.entries(working?.角色?.[type] ?? {})) {
      if (oldEntities[type].has(key) || own(plan.base?.角色?.[type], key) || !object(value)) continue;
      const identity = JSON.stringify([type, key]), values = entities.get(identity) ?? new Set();
      values.add(canonical(value)); entities.set(identity, values);
    }
  }
  return { cards, contacts, entities, skippedEvents };
}
function bindNew(state, base, proof, value) {
  if (!['重要角色', '路人角色'].includes(value.类型)) return { code: 'MODULE_CONTACT_IDENTITY_REQUIRED' };
  const key = value.键, other = value.类型 === '重要角色' ? '路人角色' : '重要角色';
  if (own(base?.角色?.重要角色, key) || own(base?.角色?.路人角色, key) || own(state?.角色?.[other], key)) return { code: 'MODULE_CONTACT_EXISTING_OR_CONFLICTING_ENTITY' };
  const created = proof.entities.get(JSON.stringify([value.类型, key]));
  if (!created || created.size !== 1 || !own(state?.角色?.[value.类型], key)) return { code: 'MODULE_CONTACT_NEW_ENTITY_UNPROVEN' };
  const oldCards = base?.角色?.登场人物卡片, finalCards = state?.角色?.登场人物卡片;
  if (!Array.isArray(oldCards) || !Array.isArray(finalCards) || oldCards.some(row => row?.NPC识别名 === key)) return { code: 'MODULE_CONTACT_NEW_CARD_UNPROVEN' };
  const inputs = proof.cards.filter(row => cardInput(row) && row.NPC识别名 === key), stamps = new Set(inputs.map(cardSignature));
  if (stamps.size !== 1 || inputs.some(row => row._身份 !== undefined && row._身份 !== null && row._身份 !== '')) return { code: 'MODULE_CONTACT_NEW_CARD_UNPROVEN' };
  const input = inputs[0], matches = finalCards.filter(row => cardSignature(row) === cardSignature(input)), names = finalCards.filter(row => row?.NPC识别名 === key);
  if (matches.length !== 1 || names.length !== 1 || matches[0] !== names[0]) return { code: 'MODULE_CONTACT_NEW_CARD_CONFLICT' };
  const card = matches[0], identity = card._身份;
  if (typeof identity !== 'string' || !cardPattern.test(identity) || oldCards.some(row => row?._身份 === identity) || finalCards.filter(row => row?._身份 === identity).length !== 1 || !target(state, value.类型, key, identity)) return { code: 'MODULE_CONTACT_NEW_CARD_IDENTITY_UNPROVEN' };
  return { value: { ...value, 身份: identity } };
}

export function deriveModuleContacts(records, index, chatId, { plan } = {}) {
  if (!Array.isArray(records) || !object(records[0]?.chat_metadata) || !Number.isSafeInteger(index) || index < 0 || typeof chatId !== 'string' || !chatId || !object(plan?.base) || !Array.isArray(plan.events) || typeof plan.requestId !== 'string' || !plan.requestId || !object(plan.source) || !object(plan.span)) throw Error('MODULE_CONTACT_ARGUMENTS_UNPROVEN');
  const header = records[0].chat_metadata, messages = records.slice(1), message = messages[index], page = integer(message?.swipe_id ?? 0), state = message?.variables?.[page]?.stat_data;
  if (!message || message.is_user || message.is_system || page === null || !object(state) || typeof message.mes !== 'string' || !message.mes) throw Error('MODULE_CONTACT_SOURCE_UNPROVEN');
  if (header.deathReturnLedger?.chatId && header.deathReturnLedger.chatId !== chatId || (plan.source.swipeId ?? 0) !== page) throw Error('MODULE_CONTACT_SOURCE_UNPROVEN');
  const sent = message.send_date;
  if (!((typeof sent === 'string' && sent.trim()) || typeof sent === 'number' && Number.isFinite(sent))) throw Error('MODULE_CONTACT_SOURCE_UNPROVEN');
  const line = positive(state?.顶层?._派生?.时间线状态?.当前序号), nowText = state?.顶层?.时间, now = gameTime(nowText);
  const start = gameTime(plan.span.startTime), end = gameTime(plan.span.endTime);
  if (line === null || now === null || start === null || end === null || now < start || now > end || gameTime(plan.base?.顶层?.时间) !== start || plan.span.afterUid !== plan.source.uid) throw Error('MODULE_CONTACT_STATE_UNPROVEN');
  const block = header.现场块状态;
  if (block !== undefined && !object(block) || block?.可靠相遇 !== undefined && !object(block.可靠相遇)) throw Error('MODULE_CONTACT_METADATA_UNPROVEN');
  const proof = inputProofs(plan, now), actualRows = get(state, witnessPath), baseRows = get(plan.base, witnessPath);
  const report = { ok: true, accepted: 0, bound: 0, changed: 0, skipped: 0, skippedEvents: proof.skippedEvents, rejected: [] }, pending = [], used = new Set();
  const reject = (code, eventId) => report.rejected.push({ code, eventId });
  const bodySignature = signature(message.mes), messageSignature = signature(JSON.stringify([sent, message.name, message.is_user, message.is_system]));
  for (const input of proof.contacts) {
    const row = input.row;
    if (!object(row) || row.对象 !== '人物接触') { report.skipped++; continue; }
    const time = gameTime(row.时间);
    if (time !== null && time !== now) { report.skipped++; continue; }
    if (!(Array.isArray(actualRows) ? actualRows : []).some(actual => presentRecord(row, actual))) { report.skipped++; continue; }
    const original = parsedContact(row);
    if (!original) { reject('MODULE_CONTACT_VALUE_INVALID', input.eventId); continue; }
    if (positive(original.线) !== line) { report.skipped++; continue; }
    if (!types.includes(original.类型) || typeof original.键 !== 'string' || !original.键 || forbidden.has(original.键) || Object.keys(original).some(key => !['类型', '键', '身份', '接触', '线', '时'].includes(key)) || row.名称 !== JSON.stringify([original.类型, original.键]) || time !== now || gameTime(original.时) !== now) { reject('MODULE_CONTACT_FIELDS_INVALID', input.eventId); continue; }
    if (row.来源 !== '目击' || row.置信度 !== '确认' || !['见面', '持续同场'].includes(original.接触)) { reject('MODULE_CONTACT_PROVENANCE_INVALID', input.eventId); continue; }
    if (row.证据ID !== undefined && row.证据ID !== null && row.证据ID !== '') {
      if (Array.isArray(baseRows) && baseRows.some(old => old?.证据ID === row.证据ID)) { report.skipped++; continue; }
      reject('MODULE_CONTACT_INPUT_EVIDENCE_FORGED', input.eventId); continue;
    }
    if (row.证据时间线序号 !== undefined && row.证据时间线序号 !== null || row.证据记录时刻 !== undefined && row.证据记录时刻 !== null && row.证据记录时刻 !== '') { reject('MODULE_CONTACT_INPUT_EVIDENCE_FORGED', input.eventId); continue; }
    let value = original, binding = false;
    if (!own(original, '身份')) {
      const bound = bindNew(state, plan.base, proof, original);
      if (!bound.value) { reject(bound.code, input.eventId); continue; }
      value = bound.value; binding = true;
    } else if (typeof original.身份 !== 'string' || !original.身份 || !target(state, original.类型, original.键, original.身份)) { reject('MODULE_CONTACT_IDENTITY_UNPROVEN', input.eventId); continue; }
    const matches = (Array.isArray(actualRows) ? actualRows : []).filter(actual => sameRecord(row, actual, value));
    if (!matches.length) { reject('MODULE_CONTACT_RECORD_IDENTITY_CONFLICT', input.eventId); continue; }
    if (matches.length !== 1) { reject('MODULE_CONTACT_RECORD_AMBIGUOUS', input.eventId); continue; }
    const actual = matches[0];
    if (used.has(actual)) { report.skipped++; continue; }
    if (typeof actual.证据ID !== 'string' || !actual.证据ID.trim() || positive(actual.证据时间线序号) !== line || gameTime(actual.证据记录时刻) !== now || actualRows.filter(other => other?.证据ID === actual.证据ID).length !== 1 || Array.isArray(baseRows) && baseRows.some(old => old?.证据ID === actual.证据ID)) { reject('MODULE_CONTACT_EVIDENCE_UNPROVEN', input.eventId); continue; }
    if (!target(state, value.类型, value.键, value.身份)) { reject('MODULE_CONTACT_IDENTITY_UNPROVEN', input.eventId); continue; }
    used.add(actual);
    pending.push({ actual, value, binding, eventId: input.eventId, key: JSON.stringify([value.类型, value.键]) });
  }
  const conflicting = new Set();
  for (const entry of pending) if (pending.some(other => other !== entry && other.key === entry.key && canonical(other.value) !== canonical(entry.value))) conflicting.add(entry.key);
  for (const entry of pending) {
    if (conflicting.has(entry.key)) { reject('MODULE_CONTACT_CONFLICT', entry.eventId); continue; }
    const old = block?.可靠相遇?.[entry.key];
    if (old && integer(old.线) === line && gameTime(old.时) > now) { reject('MODULE_CONTACT_TIME_REVERSED', entry.eventId); continue; }
    const hadIdentity = own(parsedContact(entry.actual), '身份');
    if (entry.binding && !hadIdentity) { entry.actual.值 = JSON.stringify(entry.value); report.bound++; }
    const next = { 身份: entry.value.身份, 接触: entry.value.接触, 时: entry.value.时, 线: line, 楼: index, 页: page, 来源: '变量', 正文签名: bodySignature, 消息签名: messageSignature,
      证据名称: entry.key, 证据签名: recordSignature(entry.actual), 平台正文签名: signature(platformText(message.mes)) };
    Object.defineProperty(next, '_来源消息120', { value: message, enumerable: false });
    report.accepted++;
    if (JSON.stringify(old) !== JSON.stringify(next)) {
      const current = header.现场块状态 ?? (header.现场块状态 = {}), table = current.可靠相遇 ?? (current.可靠相遇 = {});
      table[entry.key] = next; report.changed++;
    }
  }
  return report;
}
