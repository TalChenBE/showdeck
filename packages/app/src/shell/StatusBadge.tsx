import type { ComponentStatus } from '@showdeckjs/core';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

const TONE = {
  stable: 'success',
  beta: 'info',
  experimental: 'warning',
  deprecated: 'danger',
} as const;

export function StatusBadge({ status }: { status: ComponentStatus | undefined }) {
  const ui = useUI();
  return status ? (
    <span className={s.badge} data-showdeck-status={status}>
      <ui.Badge tone={TONE[status]}>{status}</ui.Badge>
    </span>
  ) : null;
}
