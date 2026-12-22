import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase';

interface AssetUploadButtonProps {
  label: string;
  accept?: string;
  category?: string;
  onUploaded: (url: string, mimeType?: string) => void;
}

export function AssetUploadButton({
  label,
  accept = 'image/png,image/jpeg,image/webp,application/pdf',
  category = 'general',
  onUploaded,
}: AssetUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > 4 * 1024 * 1024) {
      setError('File exceeds 4 MB limit.');
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataBase64 = String(reader.result ?? '');
        const res = await authFetch('/api/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name, dataBase64, category }),
        });
        const json = (await res.json()) as { url?: string; mimeType?: string; error?: string };
        if (!res.ok || !json.url) {
          setError(json.error || 'Upload failed.');
        } else {
          onUploaded(json.url, json.mimeType || file.type);
        }
      } catch {
        setError('Upload failed. Please try again.');
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      setError('Could not read selected file.');
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="inline-flex flex-col gap-1">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] disabled:opacity-60 cursor-pointer whitespace-nowrap"
        style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)', backgroundColor: 'var(--os-bg)' }}
      >
        <Upload className="h-3.5 w-3.5" />
        <span>{uploading ? 'Uploading...' : label}</span>
      </button>
      {error && (
        <span className="font-mono text-[11px]" style={{ color: 'var(--os-danger)' }}>
          {error}
        </span>
      )}
    </div>
  );
}
