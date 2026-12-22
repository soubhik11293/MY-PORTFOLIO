import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Code2, Command, Download, Menu, Volume2, VolumeX, X } from 'lucide-react';
import type { FontPreset, ModuleId, PublicPortfolioPayload, ThemeId } from '../types/portfolio';
import { isSafeUrl } from '../utils/validation';
import {
  markBootSessionDone,
  readBootSessionDone,
} from '../utils/bootMachine';
import { isSectionVisible } from '../utils/sectionOrder';
import { BootSequence } from './BootSequence';
import { MatrixBackdrop } from './MatrixBackdrop';
import { CommandPalette } from './CommandPalette';
import type { SceneMotionConfig } from './OSSceneEngine';
import { FullPortfolioOS, SECTION_ID_BY_KEY } from './FullPortfolioOS';
import { LiveIstClock } from './LiveIstClock';

interface NavSectionItem {
  key: string;
  sectionId: string;
  label: string;
}

const PRIMARY_NAV_KEYS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'biography', label: 'About' },
  { key: 'skills', label: 'Skills' },
  { key: 'projects', label: 'Projects' },
  { key: 'research', label: 'Research' },
  { key: 'journey', label: 'Journey' },
  { key: 'github', label: 'Activity' },
  { key: 'contact', label: 'Contact' },
];

const FONT_PRESET_MAP: Record<FontPreset, string> = {
  mono_editorial: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  clean_sans: '"Inter", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  technical: '"JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
};

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (!content) return;
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function hexToRgbTuple(hex: string): string | null {
  const match = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(hex.trim());
  if (!match) return null;
  return `${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}`;
}

function buildPortfolioDossierText(data: PublicPortfolioPayload): string {
  const lines: string[] = [];
  const p = data.profile;
  lines.push((p?.fullName || data.settings.siteTitle).toUpperCase());
  lines.push(p?.title || 'AI Research Engineer & Software Systems Builder');
  if (p?.location || p?.contactEmail) {
    lines.push([p?.location, p?.contactEmail].filter(Boolean).join(' · '));
  }
  lines.push('');

  if (p?.shortIntro || p?.biography) {
    lines.push('PROFILE & BIOGRAPHY');
    lines.push('-------------------');
    if (p.shortIntro) lines.push(p.shortIntro);
    if (p.biography) lines.push(p.biography);
    lines.push('');
  }

  if (data.skills.length > 0) {
    lines.push('TECHNICAL SKILLS');
    lines.push('----------------');
    const byCategory = new Map<string, string[]>();
    for (const s of data.skills) {
      const arr = byCategory.get(s.category) ?? [];
      arr.push(`${s.name} (${s.level}%)`);
      byCategory.set(s.category, arr);
    }
    for (const [cat, items] of byCategory.entries()) {
      lines.push(`${cat}: ${items.join(', ')}`);
    }
    lines.push('');
  }

  if (data.education.length > 0) {
    lines.push('EDUCATION');
    lines.push('---------');
    for (const e of data.education) {
      lines.push(`${e.period} | ${e.degree}${e.field ? ` — ${e.field}` : ''}`);
      lines.push(`  ${e.institution}${e.location ? `, ${e.location}` : ''}`);
      if (e.description) lines.push(`  ${e.description}`);
    }
    lines.push('');
  }

  if (data.timeline.length > 0) {
    lines.push('MILESTONES');
    lines.push('----------');
    for (const t of data.timeline) {
      lines.push(`${t.dateLabel} | ${t.title} (${t.kind})`);
      if (t.summary) lines.push(`  ${t.summary}`);
    }
    lines.push('');
  }

  if (data.projects.length > 0) {
    lines.push('PROJECTS');
    lines.push('--------');
    for (const pr of data.projects) {
      lines.push(`${pr.name} [${pr.category}] (${pr.createdDate})`);
      if (pr.summary) lines.push(`  ${pr.summary}`);
      if (pr.techStack.length > 0) lines.push(`  Stack: ${pr.techStack.join(', ')}`);
      if (pr.repoUrl) lines.push(`  Repo: ${pr.repoUrl}`);
      if (pr.liveUrl) lines.push(`  Live: ${pr.liveUrl}`);
    }
    lines.push('');
  }

  if (data.research.length > 0) {
    lines.push('RESEARCH');
    lines.push('--------');
    for (const r of data.research) {
      lines.push(`${r.code} — ${r.title} (${r.status}, ${r.progress}%)`);
      if (r.summary) lines.push(`  ${r.summary}`);
      if (r.publicationUrl) lines.push(`  Link: ${r.publicationUrl}`);
    }
    lines.push('');
  }

  if (data.achievements.length > 0) {
    lines.push('CREDENTIALS');
    lines.push('-----------');
    for (const a of data.achievements) {
      lines.push(`${a.dateLabel} | ${a.title} — ${a.issuer} (${a.kind})`);
    }
    lines.push('');
  }

  if (data.socialLinks.length > 0) {
    lines.push('LINKS');
    lines.push('-----');
    for (const l of data.socialLinks) {
      lines.push(`${l.label}: ${l.url}`);
    }
  }

  return lines.join('\n');
}

export function PublicOSApp() {
  const [data, setData] = useState<PublicPortfolioPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string>('sec-profile');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [theme, setTheme] = useState<ThemeId>('emerald');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [matrixEnabled, setMatrixEnabled] = useState(true);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [matrixPulse, setMatrixPulse] = useState(0);

  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const [bootActive, setBootActive] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !readBootSessionDone(window.sessionStorage);
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);



  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/public/portfolio')
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load portfolio data.');
        return (await res.json()) as PublicPortfolioPayload;
      })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        const s = payload.settings;
        if (s) {
          setTheme(s.defaultTheme || 'emerald');
          setMatrixEnabled(s.matrixBackground ?? true);
          setAnimationsEnabled(s.enableAnimations ?? true);
          setSoundEnabled(Boolean(s.defaultSoundEnabled));
          if (!s.bootEnabled) {
            setBootActive(false);
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to reach server.');
        setBootActive(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Dynamically apply DB-managed SEO metadata, typography preset, and optional accent hex
  useEffect(() => {
    const s = data?.settings;
    if (!s) return;
    if (s.siteTitle) {
      document.title = s.siteSubtitle ? `${s.siteTitle} — ${s.siteSubtitle}` : s.siteTitle;
      upsertMetaTag('property', 'og:title', document.title);
    }
    if (s.metaDescription) {
      upsertMetaTag('name', 'description', s.metaDescription);
      upsertMetaTag('property', 'og:description', s.metaDescription);
    }
    if (s.ogImageUrl && isSafeUrl(s.ogImageUrl)) {
      upsertMetaTag('property', 'og:image', s.ogImageUrl);
    }
    if (s.canonicalUrl && isSafeUrl(s.canonicalUrl)) {
      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', s.canonicalUrl);
    }
    if (s.faviconUrl && isSafeUrl(s.faviconUrl)) {
      let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!icon) {
        icon = document.createElement('link');
        icon.setAttribute('rel', 'icon');
        document.head.appendChild(icon);
      }
      icon.setAttribute('href', s.faviconUrl);
    }

    const root = document.documentElement;
    if (s.fontPreset && FONT_PRESET_MAP[s.fontPreset]) {
      root.style.setProperty('--font-sans', FONT_PRESET_MAP[s.fontPreset]);
    } else {
      root.style.removeProperty('--font-sans');
    }

    const customRgb = s.customAccentHex ? hexToRgbTuple(s.customAccentHex) : null;
    if (customRgb && s.customAccentHex) {
      root.style.setProperty('--os-accent', s.customAccentHex);
      root.style.setProperty('--os-accent-bright', s.customAccentHex);
      root.style.setProperty('--os-accent-rgb', customRgb);
      root.style.setProperty('--os-accent-glow', `rgba(${customRgb}, 0.14)`);
    } else {
      root.style.removeProperty('--os-accent');
      root.style.removeProperty('--os-accent-bright');
      root.style.removeProperty('--os-accent-rgb');
      root.style.removeProperty('--os-accent-glow');
    }
  }, [data?.settings]);

  // Natural anchor links driven by DB navigation_items when present, else primary fallback
  const navItems: NavSectionItem[] = useMemo(() => {
    const dbNav = data?.navigationItems;
    if (Array.isArray(dbNav) && dbNav.length > 0) {
      return dbNav
        .filter((item) => item.isEnabled)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
        .map((item) => ({
          key: item.sectionId.replace(/^sec-/, ''),
          sectionId: item.sectionId,
          label: item.label,
        }));
    }
    const vis = data?.settings.visibleSections;
    return PRIMARY_NAV_KEYS.filter(({ key }) => isSectionVisible(vis, key as keyof typeof SECTION_ID_BY_KEY)).map(
      ({ key, label }) => ({
        key,
        sectionId: SECTION_ID_BY_KEY[key as keyof typeof SECTION_ID_BY_KEY],
        label,
      }),
    );
  }, [data?.navigationItems, data?.settings.visibleSections]);

  // Continuous IntersectionObserver scroll spy highlighting active visible section
  useEffect(() => {
    if (!data || typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    const elements = navItems
      .map((item) => document.getElementById(item.sectionId))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const visibleMap = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry.boundingClientRect.top);
          } else {
            visibleMap.delete(entry.target.id);
          }
        }
        if (visibleMap.size > 0) {
          // Pick the visible section closest to the top navigation rail
          let bestId = '';
          let bestScore = Infinity;
          for (const [id, top] of visibleMap.entries()) {
            const score = Math.abs(top - 80);
            if (score < bestScore) {
              bestScore = score;
              bestId = id;
            }
          }
          if (bestId) setActiveSectionId(bestId);
        }
      },
      {
        rootMargin: '-64px 0px -45% 0px',
        threshold: [0, 0.15, 0.4, 0.7],
      },
    );

    elements.forEach((el) => observer.observe(el));

    const onScrollTop = () => {
      if (window.scrollY < 160) {
        setActiveSectionId('sec-profile');
      } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60) {
        const last = navItems[navItems.length - 1];
        if (last) setActiveSectionId(last.sectionId);
      }
    };
    window.addEventListener('scroll', onScrollTop, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollTop);
    };
  }, [data, navItems]);

  const handleJumpSection = useCallback((sectionId: string) => {
    setMobileMenuOpen(false);
    setActiveSectionId(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleModuleJump = useCallback(
    (mod: ModuleId) => {
      const map: Record<ModuleId, string> = {
        home: 'sec-profile',
        profile: 'sec-profile',
        about: 'sec-about',
        skills: 'sec-skills',
        projects: 'sec-projects',
        research: 'sec-research',
        journey: 'sec-journey',
        achievements: 'sec-journey',
        contact: 'sec-contact',
        system: 'sec-activity',
      };
      handleJumpSection(map[mod] || 'sec-profile');
    },
    [handleJumpSection],
  );

  const handleBootComplete = useCallback(() => {
    markBootSessionDone(typeof window !== 'undefined' ? window.sessionStorage : null);
    setBootActive(false);
  }, []);

  const handleDownloadCv = useCallback(() => {
    if (!data) return;
    const slug = (data.profile?.fullName || 'soubhik')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const uploadedResume = (data.profile?.resumeUrl || '').trim();
    if (uploadedResume && isSafeUrl(uploadedResume)) {
      const anchor = document.createElement('a');
      anchor.href = uploadedResume;
      if (uploadedResume.startsWith('/')) {
        anchor.download = `${slug || 'soubhik'}-cv.pdf`;
      } else {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
      }
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      return;
    }

    const text = buildPortfolioDossierText(data);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${slug || 'soubhik'}-cv.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [data]);

  const titleParts = useMemo(() => {
    const raw = (data?.settings.siteTitle || 'SOUBHIK OS').trim();
    const parts = raw.split(/\s+/);
    if (parts.length > 1) {
      return { main: parts.slice(0, -1).join(' '), suffix: parts[parts.length - 1] };
    }
    return { main: raw, suffix: '' };
  }, [data?.settings.siteTitle]);

  const motionConfig: SceneMotionConfig = useMemo(
    () => ({
      enabled: animationsEnabled,
      intensity: data?.settings.animationIntensity ?? 'balanced',
      particleDensity: data?.settings.particleDensity ?? 65,
      rotationSpeed: data?.settings.rotationSpeed ?? 100,
      neuralMovement: data?.settings.neuralMovement ?? true,
      reducedMotionMode: data?.settings.reducedMotionMode ?? 'auto',
    }),
    [
      animationsEnabled,
      data?.settings.animationIntensity,
      data?.settings.particleDensity,
      data?.settings.rotationSpeed,
      data?.settings.neuralMovement,
      data?.settings.reducedMotionMode,
    ],
  );

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 os-grid-bg" style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}>
        <div className="os-panel max-w-md p-6 font-mono text-xs space-y-3">
          <div style={{ color: 'var(--os-danger)' }}>Unable to initialize SOUBHIK OS</div>
          <p style={{ color: 'var(--os-text-muted)' }}>{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="border px-4 py-2 cursor-pointer"
            style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const showBoot = bootActive && (data === null || data.settings.bootEnabled);
  const defaultBootLines = [
    'Initializing system kernel...',
    'Loading personal profile...',
    'Connecting project archive...',
    'Loading technical modules...',
    'Preparing interface...',
  ];

  const bootOverlay = showBoot ? (
    <BootSequence
      title={data?.settings.bootTitle || 'SOUBHIK OS'}
      subtitle={data?.settings.bootSubtitle || 'PERSONAL OPERATING ENVIRONMENT'}
      version={data?.settings.systemVersion || '2.0'}
      lines={data?.settings.bootLines?.length ? data.settings.bootLines : defaultBootLines}
      durationMs={data?.settings.bootDurationMs || 4400}
      reducedMotionMode={data ? motionConfig.reducedMotionMode : 'auto'}
      soundEnabled={soundEnabled}
      runId={1}
      onToggleSound={() => setSoundEnabled((prev) => !prev)}
      onComplete={handleBootComplete}
    />
  ) : null;

  if (showBoot) {
    return (
      <div className="min-h-screen w-full" style={{ backgroundColor: '#030a08' }}>
        {bootOverlay}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 os-grid-bg" style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-accent)' }}>
        <div className="font-mono text-xs tracking-[0.14em] uppercase">Connecting to SOUBHIK OS...</div>
      </div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative min-h-screen flex flex-col os-grid-bg overflow-x-clip"
        style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
      >
        <MatrixBackdrop
          enabled={matrixEnabled && animationsEnabled}
          theme={theme}
          pulseCount={matrixPulse}
          particleDensity={motionConfig.particleDensity}
          intensity={motionConfig.intensity}
          reducedMotionMode={motionConfig.reducedMotionMode}
        />

      {/* CLEAN THREE-ZONE STICKY NAVIGATION BAR WITH SCROLL PROGRESS */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-sm"
        style={{
          borderColor: 'var(--os-border)',
          backgroundColor: 'rgba(4, 7, 6, 0.92)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-12">
          {/* Zone 1: Single-line wordmark with reference code icon */}
          <button
            type="button"
            onClick={() => handleJumpSection('sec-profile')}
            className="flex items-center gap-2 font-mono text-sm font-semibold tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--os-text)' }}
          >
            <Code2 className="h-4 w-4 shrink-0" style={{ color: 'var(--os-accent)' }} aria-hidden="true" />
            <span>
              {titleParts.main}
              {titleParts.suffix && (
                <span style={{ color: 'var(--os-accent)' }}> {titleParts.suffix}</span>
              )}
            </span>
          </button>

          {/* Zone 2: Clean natural anchor shortcuts */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Portfolio sections">
            {navItems.map((item) => {
              const isActive = activeSectionId === item.sectionId;
              return (
                <button
                  key={item.sectionId}
                  type="button"
                  onClick={() => handleJumpSection(item.sectionId)}
                  data-testid={`nav-${item.key}`}
                  aria-current={isActive ? 'location' : undefined}
                  className="relative py-1.5 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 hover:text-[var(--os-text)]"
                  style={{
                    color: isActive ? 'var(--os-accent)' : 'var(--os-text-muted)',
                  }}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="active-scroll-nav"
                      className="absolute inset-x-0 -bottom-[15px] h-[2px]"
                      style={{ backgroundColor: 'var(--os-accent)' }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Real-time Asia/Kolkata clock + primary action + compact menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <LiveIstClock />
            <span
              aria-hidden="true"
              className="hidden sm:block h-4 w-[1px]"
              style={{ backgroundColor: 'var(--os-border-strong)' }}
            />
            <button
              type="button"
              onClick={handleDownloadCv}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--os-accent)', color: '#040706' }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CV</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle section menu"
              className="md:hidden border p-1.5 cursor-pointer"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Continuous scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          className="h-[1px] w-full origin-left pointer-events-none"
          style={{
            backgroundColor: 'var(--os-accent)',
            scaleX: smoothScrollProgress,
            opacity: 0.65,
          }}
        />

        {/* Mobile Section Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="md:hidden overflow-hidden border-t"
              style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)' }}
            >
              <div className="p-4 grid grid-cols-2 gap-2">
                {navItems.map((item) => {
                  const active = activeSectionId === item.sectionId;
                  return (
                    <button
                      key={item.sectionId}
                      type="button"
                      onClick={() => handleJumpSection(item.sectionId)}
                      className="border px-3 py-2 text-left font-mono text-xs cursor-pointer"
                      style={{
                        borderColor: active ? 'var(--os-accent)' : 'var(--os-border)',
                        backgroundColor: active ? 'var(--os-accent-glow)' : 'transparent',
                        color: active ? 'var(--os-accent)' : 'var(--os-text)',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <div className="px-4 pb-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleDownloadCv();
                    setMobileMenuOpen(false);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 py-2 font-mono text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--os-accent)', color: '#040706' }}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download CV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaletteOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  aria-label="Open command palette"
                  className="border px-3 py-2 font-mono text-xs cursor-pointer"
                  style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                >
                  <Command className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* COMPLETE CONTINUOUS SCROLLING 10-SECTION PORTFOLIO */}
      <main className="relative z-10 w-full flex-1">
        <FullPortfolioOS
          data={data}
          theme={theme}
          soundEnabled={soundEnabled}
          motionConfig={motionConfig}
          selectedProjectId={selectedProjectId}
          onSelectProject={setSelectedProjectId}
          onJumpSection={handleJumpSection}
          onSwitchTheme={setTheme}
          onMatrixPulse={() => setMatrixPulse((c) => c + 1)}
          onDownloadCv={handleDownloadCv}
        />
      </main>

      {/* CLEAN FOOTER */}
      <footer
        className="relative z-10 border-t"
        style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(4, 7, 6, 0.94)' }}
      >
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 sm:px-8 lg:px-12 py-5 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span style={{ color: 'var(--os-text-muted)' }}>{data.settings.siteTitle}</span>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hover:text-[var(--os-accent)] cursor-pointer"
            >
              Command menu (Ctrl+K)
            </button>
            <a
              href="/admin"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  window.history.pushState({}, '', '/admin');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="hover:text-[var(--os-accent)] transition-colors"
              data-testid="footer-admin-link"
            >
              Admin Login
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['emerald', 'amber', 'monochrome'] as ThemeId[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className="border px-2 py-0.5 capitalize cursor-pointer"
                style={{
                  borderColor: theme === t ? 'var(--os-accent)' : 'var(--os-border)',
                  color: theme === t ? 'var(--os-accent)' : 'var(--os-text-dim)',
                }}
              >
                {t}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute interface audio' : 'Enable interface audio'}
              className="ml-1 flex items-center gap-1 border px-2 py-0.5 cursor-pointer"
              style={{
                borderColor: 'var(--os-border)',
                color: soundEnabled ? 'var(--os-accent)' : 'var(--os-text-dim)',
              }}
            >
              {soundEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
            </button>
          </div>
        </div>
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        data={data}
        onOpenModule={handleModuleJump}
        onSelectProject={setSelectedProjectId}
        onSwitchTheme={setTheme}
      />
      </motion.div>
    </>
  );
}
