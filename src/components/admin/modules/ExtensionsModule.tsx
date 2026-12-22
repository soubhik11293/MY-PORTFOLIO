import { ArrowUpRight, Layers, Puzzle } from 'lucide-react';
import {
  getImplementedModules,
  getPlannedExtensions,
  type ImplementedAdminTab,
  isImplementedTab,
} from '../registry';
import { AdminSectionHeader, StatusBadge } from '../AdminPrimitives';

export function ExtensionsModule({
  onOpenModule,
}: {
  onOpenModule: (tab: ImplementedAdminTab) => void;
}) {
  const active = getImplementedModules();
  const planned = getPlannedExtensions();

  return (
    <div className="space-y-6">
      <div className="os-panel p-6 space-y-5">
        <AdminSectionHeader
          title="Extensions & Module Registry"
          description="SOUBHIK OS uses a central module registry so new database tables, API routes, and Admin panels plug in cleanly without rewriting navigation or permissions."
        />

        <div className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
            <Layers className="h-3.5 w-3.5" />
            <span>Installed &amp; Active Modules ({active.length})</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {active.map((mod) => (
              <div
                key={mod.id}
                className="border p-4 flex flex-col gap-2.5"
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-mono text-xs font-semibold" style={{ color: 'var(--os-text)' }}>
                    {mod.label}
                  </div>
                  <StatusBadge tone="active">v{mod.version}</StatusBadge>
                </div>
                <p className="font-mono text-[11px] leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                  {mod.description}
                </p>
                <div className="mt-auto pt-1 flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span style={{ color: 'var(--os-text-dim)' }}>{mod.group}</span>
                  {mod.id !== 'extensions' && isImplementedTab(mod.id) && (
                    <button
                      type="button"
                      onClick={() => onOpenModule(mod.id as ImplementedAdminTab)}
                      className="flex items-center gap-0.5 cursor-pointer hover:underline"
                      style={{ color: 'var(--os-accent)' }}
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="os-panel p-6 space-y-4">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-muted)' }}>
          <Puzzle className="h-3.5 w-3.5" />
          <span>Planned Future Extensions ({planned.length}) — Not Yet Installed</span>
        </div>
        <p className="font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
          These slots document how future capabilities integrate into the Admin registry. None ship with fake forms or placeholder data.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {planned.map((ext) => (
            <div
              key={ext.id}
              className="border border-dashed p-4 space-y-2"
              style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-mono text-xs font-medium" style={{ color: 'var(--os-text)' }}>
                  {ext.label}
                </div>
                <StatusBadge tone="planned">Planned</StatusBadge>
              </div>
              <p className="font-mono text-[11px] leading-relaxed" style={{ color: 'var(--os-text-dim)' }}>
                {ext.description}
              </p>
              <div className="font-mono text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                Group: {ext.group} · Role: {ext.permission}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="os-panel p-5 space-y-2 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
        <div className="font-semibold text-xs" style={{ color: 'var(--os-text)' }}>
          How to add a new module cleanly
        </div>
        <ol className="list-decimal list-inside space-y-1">
          <li>Add the Drizzle table in <code style={{ color: 'var(--os-accent)' }}>src/db/schema.ts</code> and run an additive migration.</li>
          <li>Add a Zod validator in <code style={{ color: 'var(--os-accent)' }}>src/utils/validation.ts</code> and protected routes under <code style={{ color: 'var(--os-accent)' }}>/api/admin/*</code>.</li>
          <li>Register the module metadata in <code style={{ color: 'var(--os-accent)' }}>src/components/admin/registry.ts</code> and mount its component in <code style={{ color: 'var(--os-accent)' }}>AdminControlCenter.tsx</code>.</li>
        </ol>
      </div>
    </div>
  );
}
