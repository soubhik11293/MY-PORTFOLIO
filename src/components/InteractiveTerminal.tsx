import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Trash2 } from 'lucide-react';
import type { ModuleId, PublicPortfolioPayload, ThemeId } from '../types/portfolio';
import {
  executeTerminalCommand,
  getAutocompleteSuggestions,
  type TerminalLine,
} from '../utils/terminalEngine';
import { playKeyTick } from '../utils/sound';

interface InteractiveTerminalProps {
  data: PublicPortfolioPayload;
  soundEnabled: boolean;
  onOpenModule: (mod: ModuleId) => void;
  onSelectProject: (projectId: number) => void;
  onSwitchTheme: (theme: ThemeId) => void;
  onMatrixPulse: () => void;
  compact?: boolean;
}

const SUGGESTIONS = ['help', 'profile', 'projects', 'skills', 'research', 'achievements', 'contact', 'github'];

export function InteractiveTerminal({
  data,
  soundEnabled,
  onOpenModule,
  onSelectProject,
  onSwitchTheme,
  onMatrixPulse,
  compact = false,
}: InteractiveTerminalProps) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 'init-1',
      kind: 'accent',
      text: `${data.settings.siteTitle} interactive shell ready.`,
    },
    {
      id: 'init-2',
      kind: 'muted',
      text: 'Type "help" or click a command below. Up/Down for history, Tab to autocomplete.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const runCommand = (raw: string) => {
    const command = raw.trim();
    if (!command) return;
    playKeyTick(soundEnabled);

    const inputLine: TerminalLine = {
      id: `in-${Date.now()}-${Math.random()}`,
      kind: 'input',
      text: command,
    };

    const result = executeTerminalCommand(command, data);
    setHistory((prev) => [command, ...prev.slice(0, 49)]);
    setHistoryIdx(-1);
    setInput('');

    if (result.clear) {
      setLines([]);
      return;
    }

    setLines((prev) => [...prev.slice(-120), inputLine, ...result.lines]);

    if (result.openModule) {
      onOpenModule(result.openModule);
    }
    if (typeof result.openProjectId === 'number') {
      onSelectProject(result.openProjectId);
    }
    if (result.switchTheme) {
      onSwitchTheme(result.switchTheme);
    }
    if (result.triggerMatrixPulse) {
      onMatrixPulse();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(input);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setInput(history[next] ?? '');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
        return;
      }
      const next = historyIdx - 1;
      setHistoryIdx(next);
      setInput(history[next] ?? '');
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const matches = getAutocompleteSuggestions(input);
      if (matches.length === 1) {
        setInput(matches[0]);
      } else if (matches.length > 1) {
        setLines((prev) => [
          ...prev,
          {
            id: `tab-${Date.now()}`,
            kind: 'muted',
            text: `Suggestions: ${matches.join('  ')}`,
          },
        ]);
      }
    }
  };

  return (
    <section
      className="os-panel flex flex-col"
      aria-label="Interactive portfolio terminal"
      data-testid="interactive-terminal"
    >
      <div
        className="flex items-center justify-between gap-4 border-b px-4 py-2.5"
        style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-surface-elevated)' }}
      >
        <div className="flex items-center gap-2 font-mono text-xs font-medium" style={{ color: 'var(--os-text)' }}>
          <span style={{ color: 'var(--os-accent)' }}>■</span>
          <span>Terminal Explorer</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLines([])}
            aria-label="Clear terminal output"
            className="flex items-center gap-1.5 border px-2 py-1 font-mono text-[11px] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer whitespace-nowrap shrink-0"
            style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
          >
            <Trash2 className="h-3 w-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className={`os-scroll overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed ${
          compact ? 'h-56' : 'h-72 sm:h-80'
        }`}
      >
        {lines.map((line) => (
          <div key={line.id} className="mb-1.5 break-words whitespace-pre-wrap">
            {line.kind === 'input' ? (
              <div className="flex gap-2">
                <span className="shrink-0 select-none" style={{ color: 'var(--os-accent)' }}>
                  &gt;
                </span>
                <span style={{ color: 'var(--os-text)' }}>{line.text}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  style={{
                    color:
                      line.kind === 'error'
                        ? 'var(--os-danger)'
                        : line.kind === 'accent'
                          ? 'var(--os-accent)'
                          : line.kind === 'muted'
                            ? 'var(--os-text-muted)'
                            : 'var(--os-text)',
                  }}
                >
                  {line.text}
                </span>
                {line.action && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (line.action?.module) onOpenModule(line.action.module);
                      if (typeof line.action?.projectId === 'number') {
                        onSelectProject(line.action.projectId);
                      }
                      if (line.action?.command) runCommand(line.action.command);
                      if (line.action?.url) {
                        window.open(line.action.url, '_blank', 'noopener,noreferrer');
                      }
                    }}
                    className="underline decoration-dotted underline-offset-4 transition-colors hover:text-[var(--os-text)] cursor-pointer whitespace-nowrap"
                    style={{ color: 'var(--os-accent)' }}
                  >
                    {line.action.label}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-t px-4 py-2 flex flex-wrap items-center gap-1.5" style={{ borderColor: 'var(--os-border)' }}>
        {SUGGESTIONS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => runCommand(cmd)}
            className="border px-2 py-0.5 font-mono text-[11px] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer whitespace-nowrap shrink-0"
            style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
          >
            {cmd}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
        }}
        className="flex items-center gap-2 border-t px-4 py-2.5"
        style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
      >
        <label htmlFor="os-terminal-input" className="font-mono text-xs shrink-0" style={{ color: 'var(--os-accent)' }}>
          guest@soubhik-os:~$
        </label>
        <input
          id="os-terminal-input"
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          spellCheck={false}
          placeholder="Type help, projects, skills..."
          aria-label="Terminal command input"
          className="min-w-0 flex-1 bg-transparent font-mono text-xs focus:outline-none"
          style={{ color: 'var(--os-text)' }}
        />
        <button
          type="submit"
          aria-label="Run command"
          className="flex items-center justify-center border p-1.5 transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer shrink-0"
          style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
        >
          <CornerDownLeft className="h-3.5 w-3.5" />
        </button>
      </form>
    </section>
  );
}
