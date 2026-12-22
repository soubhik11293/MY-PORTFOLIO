import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  CornerDownLeft,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ModuleId, PublicPortfolioPayload, ThemeId } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { OSSceneEngine, type SceneMotionConfig, type SceneNode } from '../OSSceneEngine';
import {
  executeTerminalCommand,
  getAutocompleteSuggestions,
  type TerminalLine,
} from '../../utils/terminalEngine';
import { playKeyTick } from '../../utils/sound';

interface SystemEnvironmentProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  soundEnabled: boolean;
  matrixEnabled: boolean;
  motionConfig: SceneMotionConfig;
  onSwitchTheme: (theme: ThemeId) => void;
  onToggleSound: () => void;
  onToggleMatrix: () => void;
  onToggleAnimations: () => void;
  onUpdateSpeed: (speed: number) => void;
  onMatrixPulse: () => void;
  onNavigate: (mod: ModuleId) => void;
  onSelectProject: (id: number) => void;
}

export function SystemEnvironment({
  data,
  theme,
  soundEnabled,
  matrixEnabled,
  motionConfig,
  onSwitchTheme,
  onToggleSound,
  onToggleMatrix,
  onToggleAnimations,
  onUpdateSpeed,
  onMatrixPulse,
  onNavigate,
  onSelectProject,
}: SystemEnvironmentProps) {
  const [termInput, setTermInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 'sys-0',
      kind: 'accent',
      text: `${data.settings.siteTitle} v${data.settings.systemVersion} — Safe Explorer Shell`,
    },
    {
      id: 'sys-1',
      kind: 'muted',
      text: 'Try "help", "projects", "skills", "research", or "theme amber".',
    },
  ]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const coreNodes: SceneNode[] = [
    { id: 'sys-p', label: `Projects (${data.stats.totalProjects})`, category: 'System' },
    { id: 'sys-s', label: `Skills (${data.stats.totalSkills})`, category: 'System' },
    { id: 'sys-r', label: `Research (${data.stats.totalResearch})`, category: 'Research' },
    { id: 'sys-a', label: `Credentials (${data.stats.totalCertifications})`, category: 'System' },
    { id: 'sys-j', label: `Milestones (${data.timeline.length})`, category: 'System' },
    { id: 'sys-e', label: `Education (${data.education.length})`, category: 'System' },
  ];

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    playKeyTick(soundEnabled);
    const res = executeTerminalCommand(cmd, data);
    setHistory((prev) => [cmd, ...prev.slice(0, 40)]);
    setHistoryIdx(-1);
    setTermInput('');

    if (res.clear) {
      setLines([]);
      return;
    }

    setLines((prev) => [
      ...prev.slice(-60),
      { id: `in-${Date.now()}`, kind: 'input', text: cmd },
      ...res.lines,
    ]);
    window.setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 16);

    if (res.openModule) onNavigate(res.openModule);
    if (typeof res.openProjectId === 'number') {
      onSelectProject(res.openProjectId);
      onNavigate('projects');
    }
    if (res.switchTheme) onSwitchTheme(res.switchTheme);
    if (res.triggerMatrixPulse) onMatrixPulse();
  };

  return (
    <div className="space-y-4" data-testid="env-system">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Live 3D Digital Core */}
        <OSWindow
          title="SYSTEM_CORE"
          code="009"
          badge="3D REACTOR"
          className="lg:col-span-6 flex flex-col"
          animateEnter={motionConfig.enabled}
        >
          <div className="flex flex-col h-full justify-between" style={{ backgroundColor: 'var(--os-bg)' }}>
            <OSSceneEngine
              mode="system"
              nodes={coreNodes}
              theme={theme}
              motion={motionConfig}
              heightClass="h-72 sm:h-80 w-full"
              title="Interactive 3D System Digital Core"
              showHint
              onSelectNode={(n) => {
                if (n.id === 'sys-p') onNavigate('projects');
                else if (n.id === 'sys-s') onNavigate('skills');
                else if (n.id === 'sys-r') onNavigate('research');
                else if (n.id === 'sys-a') onNavigate('achievements');
                else if (n.id === 'sys-j' || n.id === 'sys-e') onNavigate('journey');
              }}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 border-t font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
              {[
                { k: 'VERSION', v: `v${data.settings.systemVersion}` },
                { k: 'INTENSITY', v: motionConfig.intensity.toUpperCase() },
                { k: 'PARTICLES', v: `${motionConfig.particleDensity}%` },
                { k: 'ROTATION', v: `${motionConfig.rotationSpeed}%` },
              ].map((item, idx) => (
                <div
                  key={item.k}
                  className={`p-3 ${idx % 2 === 1 ? 'border-l' : ''} ${idx === 2 ? 'sm:border-l border-t sm:border-t-0' : ''} ${idx === 3 ? 'border-t sm:border-t-0' : ''}`}
                  style={{ borderColor: 'var(--os-border)' }}
                >
                  <div className="text-[9px] tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>{item.k}</div>
                  <div className="mt-1 font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>{item.v}</div>
                </div>
              ))}
            </div>
          </div>
        </OSWindow>

        {/* Interactive Display / Session Settings */}
        <OSWindow
          title="DISPLAY_CONTROLS"
          code="PREFS"
          className="lg:col-span-6 flex flex-col"
          animateEnter={motionConfig.enabled}
          delay={0.08}
        >
          <div className="p-6 space-y-6 flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs uppercase mb-3" style={{ color: 'var(--os-text-muted)' }}>
                  <Sliders className="h-3.5 w-3.5" style={{ color: 'var(--os-accent)' }} />
                  <span>Color Theme</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['emerald', 'amber', 'monochrome'] as ThemeId[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onSwitchTheme(t)}
                      className="border py-2.5 font-mono text-xs uppercase tracking-[0.06em] transition-colors cursor-pointer"
                      style={{
                        borderColor: theme === t ? 'var(--os-accent)' : 'var(--os-border-strong)',
                        backgroundColor: theme === t ? 'var(--os-accent-glow)' : 'transparent',
                        color: theme === t ? 'var(--os-accent)' : 'var(--os-text-muted)',
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onToggleAnimations}
                  className="border p-3 text-left font-mono text-[11px] cursor-pointer"
                  style={{
                    borderColor: motionConfig.enabled ? 'var(--os-accent)' : 'var(--os-border-strong)',
                    color: motionConfig.enabled ? 'var(--os-accent)' : 'var(--os-text-muted)',
                  }}
                >
                  <div className="text-[9px] uppercase" style={{ color: 'var(--os-text-dim)' }}>Animations</div>
                  <div className="mt-1 font-bold">{motionConfig.enabled ? 'ENABLED' : 'PAUSED'}</div>
                </button>

                <button
                  type="button"
                  onClick={onToggleMatrix}
                  className="border p-3 text-left font-mono text-[11px] cursor-pointer"
                  style={{
                    borderColor: matrixEnabled ? 'var(--os-accent)' : 'var(--os-border-strong)',
                    color: matrixEnabled ? 'var(--os-accent)' : 'var(--os-text-muted)',
                  }}
                >
                  <div className="text-[9px] uppercase" style={{ color: 'var(--os-text-dim)' }}>Backdrop Grid</div>
                  <div className="mt-1 font-bold">{matrixEnabled ? 'ACTIVE' : 'OFF'}</div>
                </button>

                <button
                  type="button"
                  onClick={onToggleSound}
                  className="border p-3 text-left font-mono text-[11px] cursor-pointer"
                  style={{
                    borderColor: soundEnabled ? 'var(--os-accent)' : 'var(--os-border-strong)',
                    color: soundEnabled ? 'var(--os-accent)' : 'var(--os-text-muted)',
                  }}
                >
                  <div className="flex items-center gap-1 text-[9px] uppercase" style={{ color: 'var(--os-text-dim)' }}>
                    {soundEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                    <span>Audio</span>
                  </div>
                  <div className="mt-1 font-bold">{soundEnabled ? 'ON' : 'OFF'}</div>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between font-mono text-[11px] mb-2">
                  <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>3D Rotation Speed (Session)</span>
                  <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{motionConfig.rotationSpeed}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={10}
                  value={motionConfig.rotationSpeed}
                  onChange={(e) => onUpdateSpeed(Number(e.target.value))}
                  aria-label="3D rotation speed"
                  className="w-full accent-[var(--os-accent)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
              <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--os-text-dim)' }}>
                Source: {data.githubLive.sourceLabel}
              </div>
            </div>
          </div>
        </OSWindow>
      </div>

      {/* Authentic GitHub Repositories (ONLY if connected) + Safe Interactive Terminal */}
      {data.githubLive.connected && data.githubLive.repos.length > 0 && (
        <OSWindow
          title="GITHUB_LIVE_REPOSITORIES"
          code="API"
          badge="LIVE"
          animateEnter={motionConfig.enabled}
          delay={0.12}
        >
          <div className="grid grid-cols-1 md:grid-cols-2">
            {data.githubLive.repos.slice(0, 4).map((repo, idx) => (
              <div
                key={repo.name}
                className={`p-5 border-b ${idx % 2 === 1 ? 'md:border-l' : ''} flex flex-col justify-between gap-3`}
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-sm font-bold">
                    <span>{repo.name}</span>
                    <span className="text-[11px] tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                      ★ {repo.stars} · {repo.language || 'Repo'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                    {repo.description || 'Public GitHub repository.'}
                  </p>
                </div>
                {repo.url && (
                  <a href={repo.url} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 font-mono text-[11px] underline underline-offset-4" style={{ color: 'var(--os-accent)' }}>
                    View on GitHub <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </OSWindow>
      )}

      <OSWindow
        title="COMMAND_SHELL"
        code="SHELL"
        badge="SAFE SANDBOX"
        animateEnter={motionConfig.enabled}
        delay={0.14}
      >
        <div className="p-5" style={{ backgroundColor: 'var(--os-bg)' }} data-testid="interactive-terminal">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {['help', 'profile', 'skills', 'projects', 'research', 'github', 'clear'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCommand(cmd)}
                className="border px-2.5 py-1 font-mono text-[10px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                {cmd}
              </button>
            ))}
          </div>

          <div ref={scrollRef} className="os-scroll max-h-56 overflow-y-auto space-y-1 font-mono text-xs leading-relaxed">
            {lines.map((line) => (
              <div key={line.id} className="whitespace-pre-wrap break-words flex flex-wrap items-center gap-2">
                {line.kind === 'input' ? (
                  <>
                    <span style={{ color: 'var(--os-accent)' }}>guest@soubhik-os:~$</span>
                    <span style={{ color: 'var(--os-text)' }}>{line.text}</span>
                  </>
                ) : (
                  <>
                    <span
                      style={{
                        color:
                          line.kind === 'error'
                            ? 'var(--os-danger)'
                            : line.kind === 'accent'
                              ? 'var(--os-accent)'
                              : line.kind === 'muted'
                                ? 'var(--os-text-dim)'
                                : 'var(--os-text)',
                      }}
                    >
                      {line.text}
                    </span>
                    {line.action && (
                      <button
                        type="button"
                        onClick={() => {
                          if (line.action?.module) onNavigate(line.action.module);
                          if (typeof line.action?.projectId === 'number') {
                            onSelectProject(line.action.projectId);
                            onNavigate('projects');
                          }
                          if (line.action?.url) window.open(line.action.url, '_blank', 'noopener,noreferrer');
                        }}
                        className="underline decoration-dotted underline-offset-4 cursor-pointer"
                        style={{ color: 'var(--os-accent)' }}
                      >
                        {line.action.label}
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(termInput);
            }}
            className="mt-3 flex items-center gap-2 border-t pt-3"
            style={{ borderColor: 'var(--os-border)' }}
          >
            <label htmlFor="sys-term-input" className="font-mono text-xs shrink-0" style={{ color: 'var(--os-accent)' }}>
              guest@soubhik-os:~$
            </label>
            <input
              id="sys-term-input"
              type="text"
              value={termInput}
              onChange={(e) => setTermInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' && history.length > 0) {
                  e.preventDefault();
                  const next = Math.min(history.length - 1, historyIdx + 1);
                  setHistoryIdx(next);
                  setTermInput(history[next] ?? '');
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  if (historyIdx <= 0) {
                    setHistoryIdx(-1);
                    setTermInput('');
                  } else {
                    const next = historyIdx - 1;
                    setHistoryIdx(next);
                    setTermInput(history[next] ?? '');
                  }
                } else if (e.key === 'Tab') {
                  e.preventDefault();
                  const matches = getAutocompleteSuggestions(termInput);
                  if (matches.length === 1) setTermInput(matches[0]);
                }
              }}
              placeholder="Enter command (help, projects, theme amber)..."
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent font-mono text-xs focus:outline-none"
              style={{ color: 'var(--os-text)' }}
            />
            <button
              type="submit"
              aria-label="Run command"
              className="border p-1.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
            >
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </OSWindow>
    </div>
  );
}
