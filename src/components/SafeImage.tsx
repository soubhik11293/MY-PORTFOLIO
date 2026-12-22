import { useState } from 'react';
import { Terminal } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = 'w-full h-full object-cover', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 p-4 text-center ${className}`}
        style={{
          background: 'linear-gradient(135deg, var(--os-surface-elevated), var(--os-bg))',
          color: 'var(--os-text-muted)',
        }}
        role="img"
        aria-label={alt}
      >
        <Terminal className="h-6 w-6 opacity-70" style={{ color: 'var(--os-accent)' }} />
        <span className="font-mono text-[11px] leading-snug">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
