import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { NavItem } from '@showdeckjs/core';
import { NavTree } from '../src/NavTree.tsx';
import { Tabs } from '../src/Tabs.tsx';

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

let root: Root | undefined;
let host: HTMLElement;
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

function render(node: React.ReactNode, dir: 'ltr' | 'rtl' = 'ltr') {
  host = document.createElement('div');
  host.dir = dir;
  host.style.direction = dir;
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(node));
}

function press(key: string) {
  const target = document.activeElement ?? document.body;
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

const focusedId = () => (document.activeElement as HTMLElement | null)?.dataset['id'];

const items: NavItem[] = [
  {
    id: 'demo',
    label: 'Demo',
    children: [
      { id: 'button', label: 'Button', children: [{ id: 'button/basic', label: 'Basic' }] },
      { id: 'card', label: 'Card' },
    ],
  },
  { id: 'other', label: 'Other' },
];

describe('NavTree', () => {
  it('has one tab stop and moves with arrows, Home, End and type-ahead', () => {
    const onSelect = vi.fn();
    render(<NavTree items={items} activeId="card" onSelect={onSelect} label="Components" />);
    const tree = host.querySelector('[role="tree"]');
    expect(tree?.getAttribute('aria-label')).toBe('Components');
    const stops = host.querySelectorAll('[role="treeitem"][tabindex="0"]');
    expect([...stops].map((s) => (s as HTMLElement).dataset['id'])).toEqual(['card']);

    (stops[0] as HTMLElement).focus();
    press('ArrowUp');
    expect(focusedId()).toBe('button/basic');
    press('Home');
    expect(focusedId()).toBe('demo');
    press('End');
    expect(focusedId()).toBe('other');
    press('b');
    expect(focusedId()).toBe('button');
    press('Enter');
    // Items with children and no href toggle instead of selecting.
    expect(onSelect).not.toHaveBeenCalled();
    expect(host.querySelector('[data-id="button"]')?.getAttribute('aria-expanded')).toBe('false');
    press('ArrowRight');
    expect(host.querySelector('[data-id="button"]')?.getAttribute('aria-expanded')).toBe('true');
    press('ArrowRight');
    expect(focusedId()).toBe('button/basic');
    press(' ');
    expect(onSelect).toHaveBeenCalledWith('button/basic');
    press('ArrowLeft');
    expect(focusedId()).toBe('button');
  });

  it('marks the active item', () => {
    render(<NavTree items={items} activeId="card" onSelect={() => undefined} />);
    const active = host.querySelector('[aria-selected="true"]') as HTMLElement;
    expect(active.dataset['id']).toBe('card');
    expect(active.getAttribute('aria-current')).toBe('page');
  });
});

function ControlledTabs() {
  const [value, setValue] = useState('html');
  return (
    <Tabs
      label="Framework"
      value={value}
      onChange={setValue}
      items={[
        { id: 'html', label: 'HTML' },
        { id: 'react', label: 'React' },
        { id: 'dom', label: 'TS' },
      ]}
    />
  );
}

describe('Tabs', () => {
  const selected = () => host.querySelector('[aria-selected="true"]')?.textContent;

  it('activates with arrows and wraps', () => {
    render(<ControlledTabs />);
    expect(host.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Framework');
    (host.querySelector('[aria-selected="true"]') as HTMLElement).focus();
    press('ArrowRight');
    expect(selected()).toBe('React');
    expect(document.activeElement?.textContent).toBe('React');
    press('End');
    expect(selected()).toBe('TS');
    press('ArrowRight');
    expect(selected()).toBe('HTML');
    press('ArrowLeft');
    expect(selected()).toBe('TS');
    expect(host.querySelectorAll('[role="tab"][tabindex="0"]')).toHaveLength(1);
  });

  it('mirrors arrow keys in RTL', () => {
    render(<ControlledTabs />, 'rtl');
    (host.querySelector('[aria-selected="true"]') as HTMLElement).focus();
    press('ArrowLeft');
    expect(selected()).toBe('React');
  });
});
