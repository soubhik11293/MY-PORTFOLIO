import { useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Maximize2, Minimize2, Minus, Plus, X } from 'lucide-react';

interface OSWindowProps {
  title: string;
  code?: string;
  badge?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  defaultCollapsed?: boolean;
  collapsible?: boolean;
  maximizable?: boolean;
  closable?: boolean;
  onClose?: () => void;
  rightSlot?: ReactNode;
  animateEnter?: boolean;
  delay?: number;
  crosshairs?: boolean;
}

export function OSWindow({
  title,
  code,
  badge,
  children,
  className = '',
  bodyClassName = '',
  defaultCollapsed = false,
  collapsible = true,
  maximizable = true,
  closable = false,
  onClose,
  rightSlot,
  animateEnter = true,
  delay = 0,
  crosshairs = true,
}: OSWindowProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [maximized, setMaximized] = useState(false);

  const windowBody = (
    <motion.div
      layout={false}
      initial={animateEnter ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={animateEnter ? { opacity: 0, y: -8 } : undefined}
      transition={{ duration: 0.28, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`flex flex-col border ${
        crosshairs && !maximized ? 'os-cross-tl os-cross-tr' : ''
      } ${
        maximized
          ? 'fixed inset-3 sm:inset-6 z-50 os-subtle-glow'
          : 'relative'
      } ${className}`}
      style={{
        borderColor: maximized ? 'var(--os-accent)' : 'var(--os-border-strong)',
        backgroundColor: 'var(--os-surface)',
      }}
    >
      {/* Interactive OS Window Title Bar */}
      <div
        className="flex items-center justify-between gap-3 border-b px-3.5 py-2 select-none shrink-0"
        style={{
          borderColor: 'var(--os-border)',
          backgroundColor: 'var(--os-bg)',
        }}
      >
        <div
          className="flex items-center gap-2 min-w-0 font-mono text-[11px] uppercase tracking-[0.08em]"
          onDoubleClick={() => {
            if (maximizable) setMaximized((prev) => !prev);
          }}
        >
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 shrink-0"
            style={{ backgroundColor: 'var(--os-accent)' }}
          />
          <span className="truncate font-semibold" style={{ color: 'var(--os-text)' }}>
            {title}
          </span>
          {code && (
            <span className="hidden sm:inline shrink-0" style={{ color: 'var(--os-accent)' }}>
              / {code}
            </span>
          )}
          {badge && (
            <span
              className="hidden md:inline shrink-0 border px-1.5 py-0.5 text-[9px] tracking-[0.08em]"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-dim)' }}
            >
              {badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {rightSlot}
          {collapsible && !maximized && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
              title={collapsed ? 'Expand window' : 'Collapse window'}
              className="flex h-6 w-6 items-center justify-center border transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
            >
              {collapsed ? <Plus className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
            </button>
          )}
          {maximizable && (
            <button
              type="button"
              onClick={() => {
                setCollapsed(false);
                setMaximized((prev) => !prev);
              }}
              aria-label={maximized ? `Restore ${title}` : `Maximize ${title}`}
              title={maximized ? 'Restore window' : 'Maximize window'}
              className="flex h-6 w-6 items-center justify-center border transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
            >
              {maximized ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            </button>
          )}
          {closable && onClose && (
            <button
              type="button"
              onClick={() => {
                setMaximized(false);
                onClose();
              }}
              aria-label={`Close ${title}`}
              title="Close window"
              className="flex h-6 w-6 items-center justify-center border transition-colors hover:border-[var(--os-danger)] hover:text-[var(--os-danger)] cursor-pointer"
              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Animated Window Body */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            key="body"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`min-w-0 flex-1 ${maximized ? 'overflow-y-auto os-scroll' : 'overflow-hidden'} ${bodyClassName}`}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );

  if (maximized) {
    return (
      <>
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-[2px]"
          onClick={() => setMaximized(false)}
        />
        {windowBody}
      </>
    );
  }

  return windowBody;
}
