import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { NavigationItemData } from '../../../types/portfolio';
import { ALLOWED_NAV_SECTION_IDS } from '../../../utils/validation';
import {
  AdminSectionHeader,
  ConfirmDialog,
  EmptyState,
  StatusBadge,
  adminInputCls,
  adminInputStyle,
} from '../AdminPrimitives';

const SECTION_DESCRIPTIONS: Record<string, string> = {
  'sec-profile': 'Hero / Opening Spread',
  'sec-about': 'Biography & Philosophy',
  'sec-skills': 'Tech Stack Matrix & 3D Network',
  'sec-projects': 'Project Archive Grid',
  'sec-research': 'Research & Experiments Lab',
  'sec-journey': 'Education, Timeline & Credentials',
  'sec-activity': 'Activity Map & Code Profile',
  'sec-contact': 'Contact Form & 3D Globe',
};

export function NavigationManagerModule({
  notify,
  onChanged,
}: {
  notify: (kind: 'success' | 'error', text: string) => void;
  onChanged: () => void;
}) {
  const [items, setItems] = useState<NavigationItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState({
    label: '',
    sectionId: 'sec-about',
    isEnabled: true,
  });
  const [pendingDelete, setPendingDelete] = useState<NavigationItemData | null>(null);
  const [busy, setBusy] = useState(false);

  const loadNav = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/navigation');
      if (!res.ok) throw new Error('Failed to load navigation items.');
      setItems((await res.json()) as NavigationItemData[]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load navigation.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadNav();
  }, [loadNav]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.label.trim()) {
      notify('error', 'Enter a link label.');
      return;
    }
    const res = await authFetch('/api/admin/navigation', {
      method: 'POST',
      body: JSON.stringify({
        label: newItem.label.trim(),
        sectionId: newItem.sectionId,
        sortOrder: items.length,
        isEnabled: newItem.isEnabled,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      setNewItem({ label: '', sectionId: 'sec-about', isEnabled: true });
      notify('success', 'Navigation link added.');
      await loadNav();
      onChanged();
    } else {
      notify('error', json.error || 'Could not add navigation link.');
    }
  };

  const handleUpdate = async (item: NavigationItemData) => {
    const res = await authFetch(`/api/admin/navigation/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        label: item.label,
        sectionId: item.sectionId,
        sortOrder: item.sortOrder,
        isEnabled: item.isEnabled,
      }),
    });
    if (res.ok) {
      notify('success', `Saved "${item.label}".`);
      await loadNav();
      onChanged();
    } else {
      notify('error', 'Failed to update navigation link.');
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((it, idx) => ({ ...it, sortOrder: idx }));
    setItems(reordered);
    try {
      await Promise.all(
        reordered.map((it) =>
          authFetch(`/api/admin/navigation/${it.id}`, {
            method: 'PUT',
            body: JSON.stringify({
              label: it.label,
              sectionId: it.sectionId,
              sortOrder: it.sortOrder,
              isEnabled: it.isEnabled,
            }),
          }),
        ),
      );
      notify('success', 'Navigation order saved.');
      onChanged();
    } catch {
      notify('error', 'Failed to save navigation order.');
      await loadNav();
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/admin/navigation/${pendingDelete.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      notify('success', `Removed "${pendingDelete.label}".`);
      setPendingDelete(null);
      await loadNav();
      onChanged();
    } catch {
      notify('error', 'Failed to delete navigation link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="os-panel p-6 space-y-6">
      <AdminSectionHeader
        title="Navigation Manager"
        description="Control the sticky top navigation bar on the public portfolio. Links are validated against real scrolling section anchors."
      />

      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 border p-4" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
        <input
          className={adminInputCls}
          style={adminInputStyle}
          placeholder="Label (e.g. Lab)"
          value={newItem.label}
          onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
        />
        <select
          aria-label="Target section"
          className={adminInputCls}
          style={adminInputStyle}
          value={newItem.sectionId}
          onChange={(e) => setNewItem({ ...newItem, sectionId: e.target.value })}
        >
          {ALLOWED_NAV_SECTION_IDS.map((id) => (
            <option key={id} value={id}>
              {SECTION_DESCRIPTIONS[id] || id}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 font-mono text-xs px-2" style={{ color: 'var(--os-text-muted)' }}>
          <input
            type="checkbox"
            checked={newItem.isEnabled}
            onChange={(e) => setNewItem({ ...newItem, isEnabled: e.target.checked })}
          />
          <span>Visible in header</span>
        </label>
        <button
          type="submit"
          className="flex items-center justify-center gap-1.5 px-3 py-2 font-mono text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Link</span>
        </button>
      </form>

      {loading ? (
        <div className="py-8 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          Loading navigation records...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No navigation links configured"
          message="Add a section link above. When empty, the public header safely falls back to the default portfolio anchors."
        />
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_auto] items-center gap-3 border p-3"
              style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
            >
              <input
                className={adminInputCls}
                style={adminInputStyle}
                value={item.label}
                aria-label={`Label for link ${idx + 1}`}
                onChange={(e) => {
                  const value = e.target.value;
                  setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, label: value } : it)));
                }}
              />
              <select
                className={adminInputCls}
                style={adminInputStyle}
                value={item.sectionId}
                aria-label={`Target for ${item.label}`}
                onChange={(e) => {
                  const value = e.target.value;
                  setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, sectionId: value } : it)));
                }}
              >
                {ALLOWED_NAV_SECTION_IDS.map((id) => (
                  <option key={id} value={id}>
                    {SECTION_DESCRIPTIONS[id] || id} ({id})
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="flex items-center gap-1.5 font-mono text-[11px] mr-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.isEnabled}
                    onChange={(e) => {
                      const next = { ...item, isEnabled: e.target.checked };
                      setItems((prev) => prev.map((it) => (it.id === item.id ? next : it)));
                    }}
                  />
                  <StatusBadge tone={item.isEnabled ? 'active' : 'muted'}>
                    {item.isEnabled ? 'Shown' : 'Hidden'}
                  </StatusBadge>
                </label>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void handleMove(idx, -1)}
                  aria-label={`Move ${item.label} up`}
                  className="border p-1.5 disabled:opacity-30 cursor-pointer"
                  style={{ borderColor: 'var(--os-border-strong)' }}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => void handleMove(idx, 1)}
                  aria-label={`Move ${item.label} down`}
                  className="border p-1.5 disabled:opacity-30 cursor-pointer"
                  style={{ borderColor: 'var(--os-border-strong)' }}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpdate(item)}
                  aria-label={`Save ${item.label}`}
                  className="border p-1.5 cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                  style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)' }}
                >
                  <Save className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(item)}
                  aria-label={`Delete ${item.label}`}
                  className="border p-1.5 cursor-pointer hover:border-[var(--os-danger)]"
                  style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Remove Navigation Link"
        description={`Delete "${pendingDelete?.label ?? ''}" from the public header? The underlying portfolio section stays visible on the page.`}
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
