import { useState } from 'react';
import { Save } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { FontPreset, WebsiteSettingsData } from '../../../types/portfolio';
import { resolveSectionOrder } from '../../../utils/sectionOrder';
import { AssetUploadButton } from '../AssetUploadButton';
import { AdminSectionHeader, adminInputCls, adminInputStyle } from '../AdminPrimitives';

export function SeoSettingsModule({
  settings,
  onSaved,
  notify,
}: {
  settings: WebsiteSettingsData;
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [form, setForm] = useState({
    siteTitle: settings.siteTitle,
    siteSubtitle: settings.siteSubtitle,
    metaDescription:
      settings.metaDescription ??
      'Personal digital operating system portfolio of Soubhik Roy — AI/ML research, medical imaging, computer vision, and full-stack software systems.',
    ogImageUrl: settings.ogImageUrl ?? '',
    faviconUrl: settings.faviconUrl ?? '',
    canonicalUrl: settings.canonicalUrl ?? '',
    fontPreset: (settings.fontPreset ?? 'mono_editorial') as FontPreset,
    customAccentHex: settings.customAccentHex ?? '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.customAccentHex.trim() && !/^#[0-9a-fA-F]{6}$/.test(form.customAccentHex.trim())) {
      notify('error', 'Custom accent hex must be empty or match #RRGGBB (e.g. #38c976).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        siteTitle: form.siteTitle,
        siteSubtitle: form.siteSubtitle,
        systemVersion: settings.systemVersion,
        defaultTheme: settings.defaultTheme,
        bootEnabled: settings.bootEnabled,
        bootDurationMs: settings.bootDurationMs,
        bootTitle: settings.bootTitle,
        bootSubtitle: settings.bootSubtitle,
        bootLines: settings.bootLines,
        matrixBackground: settings.matrixBackground,
        enableAnimations: settings.enableAnimations,
        animationIntensity: settings.animationIntensity,
        particleDensity: settings.particleDensity,
        rotationSpeed: settings.rotationSpeed,
        neuralMovement: settings.neuralMovement,
        reducedMotionMode: settings.reducedMotionMode,
        defaultSoundEnabled: settings.defaultSoundEnabled,
        visibleSections: settings.visibleSections,
        sectionOrder: resolveSectionOrder(settings.sectionOrder),
        metaDescription: form.metaDescription,
        ogImageUrl: form.ogImageUrl,
        faviconUrl: form.faviconUrl,
        canonicalUrl: form.canonicalUrl,
        fontPreset: form.fontPreset,
        customAccentHex: form.customAccentHex.trim(),
      };
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to publish SEO & typography settings.');
      notify('success', 'SEO, metadata, and typography settings published.');
      onSaved();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="os-panel p-6 space-y-6">
      <AdminSectionHeader
        title="SEO & Typography Settings"
        description="Manage browser metadata, social share cards (OpenGraph), canonical URL, favicon, font preset, and optional accent hex override."
        actions={
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Publish SEO & Style'}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block space-y-1.5 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Site Title</span>
          <input
            className={adminInputCls}
            style={adminInputStyle}
            value={form.siteTitle}
            onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
          />
        </label>
        <label className="block space-y-1.5 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Site Subtitle</span>
          <input
            className={adminInputCls}
            style={adminInputStyle}
            value={form.siteSubtitle}
            onChange={(e) => setForm({ ...form, siteSubtitle: e.target.value })}
          />
        </label>
      </div>

      <label className="block space-y-1.5 font-mono text-xs">
        <div className="flex items-center justify-between">
          <span style={{ color: 'var(--os-text-muted)' }}>Meta Description</span>
          <span className="tabular-nums text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
            {form.metaDescription.length} / 320
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={320}
          className={adminInputCls}
          style={adminInputStyle}
          value={form.metaDescription}
          onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
        />
      </label>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>OpenGraph Share Image URL</span>
          <div className="flex gap-2">
            <input
              className={adminInputCls}
              style={adminInputStyle}
              placeholder="/api/assets/... or https://..."
              value={form.ogImageUrl}
              onChange={(e) => setForm({ ...form, ogImageUrl: e.target.value })}
            />
            <AssetUploadButton
              label="Upload"
              accept="image/png,image/jpeg,image/webp"
              onUploaded={(url) => setForm({ ...form, ogImageUrl: url })}
            />
          </div>
        </div>

        <label className="block space-y-1.5 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Favicon URL (PNG/ICO/SVG via HTTPS or /api/assets/)</span>
          <input
            className={adminInputCls}
            style={adminInputStyle}
            placeholder="https://... or /favicon.png"
            value={form.faviconUrl}
            onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })}
          />
        </label>
      </div>

      <label className="block space-y-1.5 font-mono text-xs">
        <span style={{ color: 'var(--os-text-muted)' }}>Canonical URL</span>
        <input
          className={adminInputCls}
          style={adminInputStyle}
          placeholder="https://yourdomain.com/"
          value={form.canonicalUrl}
          onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
        />
      </label>

      <div className="border-t pt-5 grid grid-cols-1 md:grid-cols-2 gap-4" style={{ borderColor: 'var(--os-border)' }}>
        <label className="block space-y-1.5 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Body Typography Preset</span>
          <select
            className={adminInputCls}
            style={adminInputStyle}
            value={form.fontPreset}
            onChange={(e) => setForm({ ...form, fontPreset: e.target.value as FontPreset })}
          >
            <option value="mono_editorial">Mono Editorial (Plus Jakarta Sans + JetBrains Mono)</option>
            <option value="clean_sans">Clean Sans (Modern Readable)</option>
            <option value="technical">Full Technical Monospace</option>
          </select>
        </label>

        <div className="space-y-1.5 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Custom Accent Hex Override (leave empty for theme default)</span>
          <div className="flex items-center gap-2">
            <input
              className={adminInputCls}
              style={adminInputStyle}
              placeholder="#38c976"
              value={form.customAccentHex}
              onChange={(e) => setForm({ ...form, customAccentHex: e.target.value })}
            />
            {/^#[0-9a-fA-F]{6}$/.test(form.customAccentHex.trim()) && (
              <span
                className="h-8 w-8 border shrink-0"
                style={{ borderColor: 'var(--os-border-strong)', backgroundColor: form.customAccentHex.trim() }}
                aria-hidden="true"
              />
            )}
          </div>
        </div>
      </div>

      {/* Live Search Preview Card */}
      <div className="border p-4 space-y-1" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
        <div className="font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
          Search Snippet Preview
        </div>
        <div className="text-sm font-medium" style={{ color: 'var(--os-accent)' }}>
          {form.siteTitle}{form.siteSubtitle ? ` — ${form.siteSubtitle}` : ''}
        </div>
        <div className="font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
          {form.canonicalUrl || 'https://your-domain.example/'}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
          {form.metaDescription}
        </p>
      </div>
    </form>
  );
}
