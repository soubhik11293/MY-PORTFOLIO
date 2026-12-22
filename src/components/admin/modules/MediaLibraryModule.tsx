import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, FileText, Trash2, Upload } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { MediaAssetData, MediaCategory } from '../../../types/portfolio';
import {
  AdminSectionHeader,
  ConfirmDialog,
  EmptyState,
  StatusBadge,
  adminInputCls,
  adminInputStyle,
} from '../AdminPrimitives';

const CATEGORIES: ReadonlyArray<{ id: 'all' | MediaCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'project', label: 'Projects' },
  { id: 'research', label: 'Research' },
  { id: 'certificate', label: 'Certificates' },
  { id: 'seo', label: 'SEO / OG' },
  { id: 'general', label: 'General' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryModule({
  notify,
  onChanged,
}: {
  notify: (kind: 'success' | 'error', text: string) => void;
  onChanged: () => void;
}) {
  const [items, setItems] = useState<MediaAssetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | MediaCategory>('all');
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('general');
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MediaAssetData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/media');
      if (!res.ok) throw new Error('Unable to fetch media library.');
      setItems((await res.json()) as MediaAssetData[]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load media library.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const filtered = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.category === filter)),
    [items, filter],
  );

  const handleUpload = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) {
      notify('error', 'File exceeds the 4 MB limit.');
      return;
    }
    setUploading(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          category: uploadCategory,
          dataBase64,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Upload failed.');
      notify('success', `Uploaded "${file.name}".`);
      await loadMedia();
      onChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleCategoryChange = async (asset: MediaAssetData, category: MediaCategory) => {
    const res = await authFetch(`/api/admin/media/${asset.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ category }),
    });
    if (res.ok) {
      notify('success', `Updated category for "${asset.filename}".`);
      await loadMedia();
    } else {
      notify('error', 'Failed to update category.');
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/admin/media/${pendingDelete.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      notify('success', `Deleted "${pendingDelete.filename}".`);
      setPendingDelete(null);
      await loadMedia();
      onChanged();
    } catch {
      notify('error', 'Failed to delete media asset.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notify('success', 'Asset URL copied to clipboard.');
    } catch {
      notify('error', 'Unable to access clipboard.');
    }
  };

  return (
    <div className="os-panel p-6 space-y-6">
      <AdminSectionHeader
        title="Media Library"
        description="Upload and organize PNG, JPEG, WebP images and PDF documents stored securely in PostgreSQL (max 4 MB per file)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Upload category"
              className="border px-2.5 py-1.5 font-mono text-xs"
              style={adminInputStyle}
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as MediaCategory)}
            >
              {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Asset'}</span>
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => {
          const active = filter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setFilter(c.id)}
              className="border px-2.5 py-1 font-mono text-[11px] cursor-pointer"
              style={{
                borderColor: active ? 'var(--os-accent)' : 'var(--os-border)',
                backgroundColor: active ? 'var(--os-accent-glow)' : 'transparent',
                color: active ? 'var(--os-accent)' : 'var(--os-text-muted)',
              }}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-10 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          Loading uploaded assets...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No assets in this category"
          message="Upload a PNG, JPEG, WebP image or PDF document above to reuse across your profile, projects, research, and SEO cards."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((asset) => {
            const isPdf = asset.mimeType === 'application/pdf';
            return (
              <div
                key={asset.id}
                className="border flex flex-col overflow-hidden"
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
              >
                <div
                  className="h-36 flex items-center justify-center border-b overflow-hidden"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-surface)' }}
                >
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-1.5 font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
                      <FileText className="h-8 w-8" />
                      <span>PDF Document</span>
                    </div>
                  ) : (
                    <img
                      src={asset.url}
                      alt={asset.filename}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-medium truncate" title={asset.filename}>
                      {asset.filename}
                    </span>
                    <StatusBadge tone="muted">{formatBytes(asset.sizeBytes)}</StatusBadge>
                  </div>

                  <select
                    aria-label={`Category for ${asset.filename}`}
                    className={adminInputCls}
                    style={adminInputStyle}
                    value={asset.category}
                    onChange={(e) => void handleCategoryChange(asset, e.target.value as MediaCategory)}
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>

                  <div className="mt-auto pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy(asset.url)}
                      className="flex flex-1 items-center justify-center gap-1.5 border py-1.5 font-mono text-[11px] cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy URL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(asset)}
                      aria-label={`Delete ${asset.filename}`}
                      className="border p-1.5 cursor-pointer hover:border-[var(--os-danger)]"
                      style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete Media Asset"
        description={`Remove "${pendingDelete?.filename ?? ''}" from PostgreSQL? Any portfolio item currently referencing its URL will stop displaying this file.`}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
