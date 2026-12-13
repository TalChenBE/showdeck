/**
 * Turns an event detail into something `postMessage` can send: DOM events and nodes, functions
 * and cycles would throw a DataCloneError.
 */
export function toCloneable(value: unknown, depth = 4, seen = new WeakSet<object>()): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (typeof value === 'bigint') return `${String(value)}n`;
  if (typeof value === 'function') return '[function]';
  if (typeof value === 'symbol') return String(value);
  if (value instanceof Date) return value.toISOString();
  const obj: object = value;
  if (typeof Node !== 'undefined' && obj instanceof Node)
    return obj instanceof Element ? `<${obj.localName}>` : `[${obj.nodeName}]`;
  if (typeof Event !== 'undefined' && obj instanceof Event) {
    const out: Record<string, unknown> = { type: obj.type };
    if ('detail' in obj) out['detail'] = toCloneable((obj as CustomEvent).detail, depth - 1, seen);
    return out;
  }
  if (seen.has(obj)) return '[circular]';
  if (depth <= 0) return Array.isArray(obj) ? '[array]' : '[object]';
  seen.add(obj);
  if (Array.isArray(obj)) return obj.slice(0, 50).map((v) => toCloneable(v, depth - 1, seen));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj).slice(0, 50)) {
    // React synthetic events carry the native event and lots of internals: keep the useful part.
    if (k.startsWith('_') || k === 'nativeEvent' || k === 'view') continue;
    out[k] = toCloneable(v, depth - 1, seen);
  }
  return out;
}
