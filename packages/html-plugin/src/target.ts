import type { ControlsSchema } from '@showdeckjs/core';

/** The element controls apply to: `[data-showdeck-target]`, else the first custom element. */
export function findTarget(root: ParentNode): Element | undefined {
  const marked = root.querySelector('[data-showdeck-target]');
  if (marked) return marked;
  for (const el of root.querySelectorAll('*')) {
    if (el.localName.includes('-')) return el;
  }
  return undefined;
}

function toText(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

function setSlot(el: Element, slot: string | undefined, value: unknown): void {
  const text = toText(value);
  if (!slot) {
    // Default slot: replace the element's own text, keep named-slot children.
    for (const node of [...el.childNodes]) {
      if (
        node.nodeType === Node.TEXT_NODE ||
        (node instanceof Element && !node.hasAttribute('slot'))
      )
        node.remove();
    }
    el.prepend(text);
    return;
  }
  let child = [...el.children].find((c) => c.getAttribute('slot') === slot);
  if (!child) {
    child = el.ownerDocument.createElement('span');
    child.setAttribute('slot', slot);
    el.append(child);
  }
  child.textContent = text;
}

/** Applies control values to a custom element through each control's binding. */
export function applyToElement(
  el: Element,
  values: Record<string, unknown>,
  schema: ControlsSchema = {},
): void {
  for (const [name, value] of Object.entries(values)) {
    const def = schema[name];
    if (def?.bind === 'attr') {
      const attr = def.attr ?? name;
      if (typeof value === 'boolean' || value === null || value === undefined)
        el.toggleAttribute(attr, value === true);
      else el.setAttribute(attr, toText(value));
    } else if (def?.bind === 'slot') {
      setSlot(el, def.slot, value);
    } else {
      const v =
        def?.type === 'date' && typeof value === 'string' && value ? new Date(value) : value;
      (el as unknown as Record<string, unknown>)[name] = v;
    }
  }
}
