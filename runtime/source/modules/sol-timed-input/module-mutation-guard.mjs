const blocked = new Set(['__proto__', 'prototype', 'constructor']);
const operationTypes = new Set(['生火请求', '装备请求', '饮食请求', '充电请求', '丢弃请求', '拆分请求', '储藏点请求', '赠予请求', '设备开关请求', '使用请求', '洗澡请求', '制作请求', '制作标记请求']);
const commandTypes = new Set(['set', 'insert', 'assign', 'remove', 'unset', 'delete', 'add', 'move']);
const sequencePath = ['顶层', '_派生', '操作序列'];
const own = (value, key) => value !== null && typeof value === 'object' && Object.hasOwn(value, key);
const object = value => value !== null && typeof value === 'object';
const safePart = value => typeof value === 'string' && value.length > 0 && !blocked.has(value);
const fail = (code, path) => ({ ok: false, code, ...(path ? { path: [...path] } : {}) });
function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (!object(a) || !object(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => own(b, key) && equal(a[key], b[key]));
}
function read(root, path) {
  let value = root;
  for (const key of path) { if (!own(value, key)) return { present: false }; value = value[key]; }
  return { present: true, value };
}
function parsePath(value) {
  if (Array.isArray(value)) {
    if (value.every(safePart)) return [...value];
    throw Error('MODULE_COMMAND_PATH_INVALID');
  }
  if (typeof value !== 'string') throw Error('MODULE_COMMAND_PATH_INVALID');
  const text = value.trim(), parts = [];
  if (!text) return parts;
  if (text.startsWith('/')) {
    for (const part of text.slice(1).split('/')) {
      if (/~(?![01])/u.test(part)) throw Error('MODULE_COMMAND_PATH_INVALID');
      const decoded = part.replace(/~1/g, '/').replace(/~0/g, '~');
      if (!safePart(decoded)) throw Error('MODULE_COMMAND_PATH_INVALID');
      parts.push(decoded);
    }
    return parts;
  }
  let index = 0, needPart = true;
  while (index < text.length) {
    if (text[index] === '.') {
      if (needPart) throw Error('MODULE_COMMAND_PATH_INVALID');
      index++; needPart = true; continue;
    }
    if (text[index] === '[') {
      index++;
      let part;
      if (text[index] === '"' || text[index] === "'") {
        const quote = text[index++]; part = '';
        let closed = false;
        while (index < text.length) {
          const character = text[index++];
          if (character === quote) { closed = true; break; }
          if (character === '\\') {
            if (index >= text.length) throw Error('MODULE_COMMAND_PATH_INVALID');
            part += text[index++];
          } else part += character;
        }
        if (!closed || text[index++] !== ']') throw Error('MODULE_COMMAND_PATH_INVALID');
      } else {
        const end = text.indexOf(']', index);
        if (end < 0) throw Error('MODULE_COMMAND_PATH_INVALID');
        part = text.slice(index, end).trim(); index = end + 1;
        if (/[\[\]'"\s]/u.test(part)) throw Error('MODULE_COMMAND_PATH_INVALID');
      }
      if (!safePart(part)) throw Error('MODULE_COMMAND_PATH_INVALID');
      parts.push(part); needPart = false;
    } else {
      if (!needPart) throw Error('MODULE_COMMAND_PATH_INVALID');
      const start = index;
      while (index < text.length && !['.', '[', ']'].includes(text[index])) index++;
      const part = text.slice(start, index);
      if (!safePart(part) || part !== part.trim() || text[index] === ']') throw Error('MODULE_COMMAND_PATH_INVALID');
      parts.push(part); needPart = false;
    }
    if (index < text.length && !['.', '['].includes(text[index])) throw Error('MODULE_COMMAND_PATH_INVALID');
  }
  if (needPart) throw Error('MODULE_COMMAND_PATH_INVALID');
  return parts;
}
function compilePath(value) {
  if (typeof value !== 'string' || !value) throw Error('MODULE_WRITABLE_PATH_INVALID');
  return Object.freeze(value.split('.').map(part => {
    if (!safePart(part)) throw Error('MODULE_WRITABLE_PATH_INVALID');
    const dynamic = /^\$\{([^{}]+)\}$/u.exec(part);
    if (dynamic) {
      if (['角色名', '敌人ID'].includes(dynamic[1])) return Object.freeze({ any: true });
      const alternatives = dynamic[1].split('|');
      if (alternatives.length < 2 || !alternatives.every(item => safePart(item) && !/[.$*{}\[\]]/u.test(item))) throw Error('MODULE_WRITABLE_PATH_INVALID');
      return Object.freeze({ alternatives: Object.freeze(alternatives) });
    }
    if (/[.$*{}\[\]]/u.test(part)) throw Error('MODULE_WRITABLE_PATH_INVALID');
    return Object.freeze({ literal: part });
  }));
}
const entityRoot = path => path.length === 3 && (
  path[0] === '角色' && ['重要角色', '路人角色'].includes(path[1]) ||
  path[0] === '敌人' && ['人类敌人', '感染者敌人'].includes(path[1]));
const matches = (pattern, path) => pattern.length <= path.length && pattern.every((part, index) => safePart(path[index]) && (part.any || part.literal === path[index] || part.alternatives?.includes(path[index])));

export function createModuleMutationGuard({ writablePaths } = {}) {
  if (!Array.isArray(writablePaths)) throw Error('MODULE_WRITABLE_PATHS_REQUIRED');
  const patterns = Object.freeze([...new Set(writablePaths)].map(compilePath));
  const validate = ({ before, after, command } = {}) => {
    try {
      if (!object(before) || Array.isArray(before) || !object(after) || Array.isArray(after)) return fail('MODULE_MUTATION_ROOT_INVALID');
      if (!commandTypes.has(command?.type) || !Array.isArray(command.args)) return fail('MODULE_COMMAND_INVALID');
      let operand, destination;
      try {
        operand = parsePath(command.args[0]);
        if (command.type === 'move') destination = parsePath(command.args[1]);
      } catch { return fail('MODULE_COMMAND_PATH_INVALID'); }
      const permitted = path => patterns.some(pattern => {
        if (!matches(pattern, path)) return false;
        const root = path.slice(0, pattern.length);
        if (!entityRoot(root)) return true;
        const old = read(before, root), next = read(after, root);
        return !old.present && next.present || root[0] === '敌人' && old.present && !next.present;
      });
      if (command.type === 'move') {
        if (!permitted(operand)) return fail('MODULE_MOVE_SOURCE_NOT_SELECTED', operand);
        if (!permitted(destination)) return fail('MODULE_MOVE_TARGET_NOT_SELECTED', destination);
      }
      const visit = (old, oldPresent, next, nextPresent, path) => {
        if (oldPresent === nextPresent && equal(old, next)) return null;
        if (path.some(part => !safePart(part))) return fail('MODULE_PATH_UNSAFE', path);
        if (entityRoot(path) && oldPresent !== nextPresent) return permitted(path) ? null : fail('MODULE_ENTITY_ROOT_NOT_SELECTED', path);
        const oldObject = oldPresent && object(old), nextObject = nextPresent && object(next);
        if (oldObject && nextObject && Array.isArray(old) === Array.isArray(next)) {
          if (Array.isArray(old) && old.length !== next.length && !permitted(path)) return fail('MODULE_FIELD_NOT_SELECTED', path);
          for (const key of new Set([...Object.keys(old), ...Object.keys(next)])) {
            const denied = visit(old[key], own(old, key), next[key], own(next, key), path.concat(key));
            if (denied) return denied;
          }
          return null;
        }
        if (permitted(path)) return null;
        const source = oldObject ? old : nextObject ? next : null;
        if (source && !Array.isArray(source) && Object.keys(source).length) {
          for (const key of Object.keys(source)) {
            const denied = visit(oldObject ? old[key] : undefined, oldObject && own(old, key), nextObject ? next[key] : undefined, nextObject && own(next, key), path.concat(key));
            if (denied) return denied;
          }
          return null;
        }
        return fail('MODULE_FIELD_NOT_SELECTED', path);
      };
      const denied = visit(before, true, after, true, []);
      if (denied) return denied;
      const old = read(before, sequencePath), next = read(after, sequencePath);
      if (old.present !== next.present || !equal(old.value, next.value)) {
        for (const value of [old, next]) {
          if (!value.present) continue;
          if (!Array.isArray(value.value)) return fail('MODULE_SEQUENCE_INVALID', sequencePath);
          for (const row of value.value) {
            if (!object(row) || !operationTypes.has(row.操作类型) || !own(row, '请求')) return fail('MODULE_SEQUENCE_INVALID', sequencePath);
            const request = ['顶层', '_派生', row.操作类型];
            if (!permitted(request)) return fail('MODULE_SEQUENCE_REQUEST_NOT_SELECTED', request);
          }
        }
      }
      return { ok: true };
    } catch { return fail('MODULE_MUTATION_INVALID'); }
  };
  return Object.freeze({ validate });
}
