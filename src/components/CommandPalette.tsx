import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import type { ModuleId, PublicPortfolioPayload, ThemeId } from '../types/portfolio';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  data: PublicPortfolioPayload;
  onOpenModule: (mod: ModuleId) => void;
  onSelectProject: (projectId: number) => void;
  onSwitchTheme: (theme: ThemeId) => void;
}

interface PaletteItem {
  id: string;
  label: string;
  group: string;
  detail: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  data,
  onOpenModule,
  onSelectProject,
  onSwitchTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const modules: Array<{ id: ModuleId; label: string; detail: string }> = [
      { id: 'profile', label: 'Profile', detail: 'Interactive portrait, identity, and direct links' },
      { id: 'about', label: 'About', detail: 'Biography, principles, and research philosophy' },
      { id: 'skills', label: 'Skills', detail: 'Interactive 3D technology relationship network' },
      { id: 'projects', label: 'Projects', detail: 'Engineering archive and system architectures' },
      { id: 'research', label: 'Research', detail: 'U-Net, MRI slices, and spiking lattice visualizations' },
      { id: 'journey', label: 'Journey', detail: 'Education, milestones, and credentials timeline' },
      { id: 'system', label: 'Activity & Shell', detail: 'Contribution calendar and interactive explorer shell' },
      { id: 'contact', label: 'Contact', detail: 'Direct links and validated message form' },
    ];

    const list: PaletteItem[] = modules.map((m) => ({
      id: `mod-${m.id}`,
      label: m.label,
      group: 'Modules',
      detail: m.detail,
      run: () => {
        onOpenModule(m.id);
        onClose();
      },
    }));

    data.projects.forEach((p) => {
      list.push({
        id: `prj-${p.id}`,
        label: p.name,
        group: 'Projects',
        detail: `${p.code} · ${p.category}`,
        run: () => {
          onSelectProject(p.id);
          onClose();
        },
      });
    });

    data.research.forEach((r) => {
      list.push({
        id: `res-${r.id}`,
        label: r.title,
        group: 'Research',
        detail: `${r.code} · ${r.category}`,
        run: () => {
          onOpenModule('research');
          onClose();
        },
      });
    });

    (['emerald', 'amber', 'monochrome'] as ThemeId[]).forEach((t) => {
      list.push({
        id: `theme-${t}`,
        label: `Switch theme: ${t.charAt(0).toUpperCase()}${t.slice(1)}`,
        group: 'Appearance',
        detail: 'Update interface color palette',
        run: () => {
          onSwitchTheme(t);
          onClose();
        },
      });
    });

    return list;
  }, [data.projects, data.research, onClose, onOpenModule, onSelectProject, onSwitchTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.detail.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].run();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-20 sm:pt-28"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl os-panel-elevated os-subtle-glow"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--os-border-strong)' }}>
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--os-accent)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules, projects, research, or themes..."
            aria-label="Search command palette"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm focus:outline-none"
            style={{ color: 'var(--os-text)' }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 transition-colors hover:text-[var(--os-accent)] cursor-pointer"
            style={{ color: 'var(--os-text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="os-scroll max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              No matching public entries found.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={item.run}
                onMouseEnter={() => setActiveIndex(idx)}
                className="flex w-full items-center justify-between gap-4 px-3 py-2.5 text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: idx === activeIndex ? 'var(--os-accent-glow)' : 'transparent',
                  borderLeft: idx === activeIndex ? '2px solid var(--os-accent)' : '2px solid transparent',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="truncate font-medium" style={{ color: 'var(--os-text)' }}>
                      {item.label}
                    </span>
                    <span className="shrink-0 text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                      {item.group}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--os-text-muted)' }}>
                    {item.detail}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: idx === activeIndex ? 'var(--os-accent)' : 'var(--os-text-dim)' }} />
              </button>
            ))
          )}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 font-mono text-[11px]"
          style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-dim)' }}
        >
          <span>Up/Down to navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
