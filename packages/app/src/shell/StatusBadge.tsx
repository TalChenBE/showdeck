import type { ComponentStatus } from '@showdeck/core';
import { useUI } from './ui-context.tsx';

const TONE = {
  stable: 'success',
  beta: 'info',
  experimental: 'warning',
  deprecated: 'danger',
} as const;

export function StatusBadge({ status }: { status: ComponentStatus | undefined }) {
  const ui = useUI();
  return status ? <ui.Badge tone={TONE[status]}>{status}</ui.Badge> : null;
}
