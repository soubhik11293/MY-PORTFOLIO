import type { ReactNode } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export const adminInputCls =
  'w-full border px-3 py-2 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none';
export const adminInputStyle = {
  borderColor: 'var(--os-border-strong)',
  backgroundColor: 'var(--os-bg)',
  color: 'var(--os-text)',
};

export function AdminSectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div
      className="flex flex-wrap items-start justify-between gap-4 border-b pb-4"
      style={{ borderColor: 'var(--os-border)' }}
    >
      <div className="space-y-1">
        <h1 className="font-mono text-lg font-bold" style={{ color: 'var(--os-text)' }}>
          {title}
        </h1>
        {description && (
          <p className="font-mono text-[11px] max-w-2xl" style={{ color: 'var(--os-text-muted)' }}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: 'active' | 'planned' | 'muted' | 'danger';
  children: ReactNode;
}) {
  const styles =
    tone === 'active'
      ? { borderColor: 'var(--os-accent)', color: 'var(--os-accent)', backgroundColor: 'var(--os-accent-glow)' }
      : tone === 'danger'
        ? { borderColor: 'var(--os-danger)', color: 'var(--os-danger)', backgroundColor: 'rgba(248,113,113,0.08)' }
        : tone === 'planned'
          ? { borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)', backgroundColor: 'transparent' }
          : { borderColor: 'var(--os-border)', color: 'var(--os-text-dim)', backgroundColor: 'transparent' };

  return (
    <span
      className="inline-flex items-center border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em]"
      style={styles}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div
      className="border border-dashed p-8 text-center space-y-1.5"
      style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}
    >
      <div className="font-mono text-xs font-semibold" style={{ color: 'var(--os-text)' }}>
        {title}
      </div>
      <p className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
        {message}
      </p>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(4, 7, 6, 0.82)' }}
    >
      <div
        className="w-full max-w-md border p-6 space-y-4"
        style={{
          borderColor: 'var(--os-border-strong)',
          backgroundColor: 'var(--os-surface-elevated)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-sm font-semibold" id="confirm-dialog-title">
            <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--os-danger)' }} />
            <span>{title}</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1 cursor-pointer"
            style={{ color: 'var(--os-text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="font-mono text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
          {description}
        </p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="border px-3.5 py-1.5 font-mono text-xs cursor-pointer"
            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="border px-3.5 py-1.5 font-mono text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{
              borderColor: 'var(--os-danger)',
              backgroundColor: 'rgba(248, 113, 113, 0.14)',
              color: 'var(--os-danger)',
            }}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
